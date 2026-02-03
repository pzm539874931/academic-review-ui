"""Academic Writing Review UI - Backend Server"""

import json
import os
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import markdown
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# === Configuration ===
WORKSPACE_ROOT = os.environ.get(
    "REVIEW_WORKSPACE",
    r"D:\OneDrive - Monash University\Moltbot-Workspace\projects"
)

app = FastAPI(title="Academic Writing Review UI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files
STATIC_DIR = Path(__file__).parent / "static"
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

# === Markdown Rendering ===
MD_EXTENSIONS = [
    "tables",
    "fenced_code",
    "toc",
    "footnotes",
    "attr_list",
    "md_in_html",
    "sane_lists",
    "smarty",
]

MD_EXTENSION_CONFIGS = {
    "toc": {"permalink": False, "toc_depth": "2-4"},
}


def linkify_dois(html: str) -> str:
    """Convert DOI patterns in HTML to clickable links."""
    # Pattern 1: Already a URL like https://doi.org/10.xxxx/xxxxx (not already in an <a> tag)
    html = re.sub(
        r'(?<!href=["\'])(?<!">)(https?://doi\.org/10\.\d{4,9}/[^\s<,;\])"]+)',
        r'<a href="\1" target="_blank" rel="noopener" class="doi-link">\1</a>',
        html
    )

    # Pattern 2: doi: 10.xxxx/xxxxx or DOI: 10.xxxx/xxxxx
    def doi_prefix_replace(m):
        prefix = m.group(1)  # "doi:" / "DOI:" etc.
        doi = m.group(2).rstrip('.')  # the DOI number, strip trailing period
        url = f"https://doi.org/{doi}"
        return f'{prefix} <a href="{url}" target="_blank" rel="noopener" class="doi-link">{doi}</a>'

    html = re.sub(
        r'(?<![/\w])((?:[Dd][Oo][Ii])\s*:\s*)(10\.\d{4,9}/[^\s<,;\])"]+)',
        doi_prefix_replace,
        html
    )

    return html


def linkify_citations(html: str) -> str:
    """Make in-text citations [1], [1,2], [1-5] clickable, and add anchors to references."""

    # Split at the References heading to process body and refs separately
    ref_split = re.split(r'(<h[12][^>]*>.*?[Rr]eferences.*?</h[12]>)', html, maxsplit=1)

    if len(ref_split) < 3:
        return html  # No References section found

    body_html = ref_split[0]
    ref_heading = ref_split[1]
    ref_html = ref_split[2]

    # Step 1: Add anchor IDs to references: <p>[N] ... → <p id="ref-N">[N] ...
    ref_html = re.sub(
        r'<p>\[(\d+)\]',
        lambda m: f'<p id="ref-{m.group(1)}">[{m.group(1)}]',
        ref_html
    )
    ref_html = re.sub(
        r'<li>\[(\d+)\]',
        lambda m: f'<li id="ref-{m.group(1)}">[{m.group(1)}]',
        ref_html
    )

    # Step 2: Convert in-text citations in body to clickable links
    def replace_citation_group(m):
        inner = m.group(1)  # e.g. "1-5" or "1,2,5"
        parts = re.split(r'([,;])', inner)
        result_parts = []
        for part in parts:
            part = part.strip()
            if part in (',', ';', ''):
                result_parts.append(part)
                continue
            range_match = re.match(r'^(\d+)\s*[-\u2013]\s*(\d+)$', part)
            if range_match:
                start, end = range_match.group(1), range_match.group(2)
                result_parts.append(
                    f'<a href="#ref-{start}" class="cite-link" title="References {start}\u2013{end}">{start}\u2013{end}</a>'
                )
            else:
                num_match = re.match(r'^(\d+)$', part)
                if num_match:
                    n = num_match.group(1)
                    result_parts.append(
                        f'<a href="#ref-{n}" class="cite-link" title="Go to reference {n}">{n}</a>'
                    )
                else:
                    result_parts.append(part)
        return '[' + ''.join(result_parts) + ']'

    body_html = re.sub(
        r'\[(\d+(?:\s*[-\u2013,;]\s*\d+)*)\]',
        replace_citation_group,
        body_html
    )

    return body_html + ref_heading + ref_html


def render_markdown(content: str) -> dict:
    """Render markdown to HTML and extract TOC."""
    md = markdown.Markdown(extensions=MD_EXTENSIONS, extension_configs=MD_EXTENSION_CONFIGS)
    html = md.convert(content)
    html = linkify_dois(html)
    html = linkify_citations(html)
    toc = getattr(md, "toc", "")
    return {"html": html, "toc": toc}


# === Comment Storage ===
def comments_path_for(doc_path: str) -> Path:
    """Get the comments JSON file path for a document."""
    workspace = Path(WORKSPACE_ROOT)
    full_path = workspace / doc_path
    return full_path.parent / f"{full_path.stem}.comments.json"


def load_comments(doc_path: str) -> list:
    """Load comments for a document."""
    cpath = comments_path_for(doc_path)
    if cpath.exists():
        with open(cpath, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data.get("comments", [])
    return []


def save_comments(doc_path: str, comments: list):
    """Save comments for a document."""
    cpath = comments_path_for(doc_path)
    cpath.parent.mkdir(parents=True, exist_ok=True)
    with open(cpath, "w", encoding="utf-8") as f:
        json.dump({"documentPath": doc_path, "comments": comments}, f, indent=2, ensure_ascii=False)


# === Pydantic Models ===
class CommentCreate(BaseModel):
    selectedText: str
    paragraphContext: str = ""
    startOffset: int = 0
    endOffset: int = 0
    comment: str
    type: str = "style"  # style | content | grammar | praise | restructure


class CommentUpdate(BaseModel):
    comment: Optional[str] = None
    type: Optional[str] = None
    status: Optional[str] = None  # open | resolved


# === API Routes ===

@app.get("/")
async def index():
    """Serve the main page."""
    index_file = STATIC_DIR / "index.html"
    return HTMLResponse(content=index_file.read_text(encoding="utf-8"))


@app.get("/api/documents")
async def list_documents():
    """List all reviewable documents in the workspace."""
    workspace = Path(WORKSPACE_ROOT)
    if not workspace.exists():
        raise HTTPException(status_code=404, detail=f"Workspace not found: {WORKSPACE_ROOT}")

    documents = []
    for ext in ("*.md", "*.html"):
        for fpath in workspace.rglob(ext):
            # Skip comment files and hidden files
            if fpath.stem.endswith(".comments") or fpath.name.startswith("."):
                continue
            # Skip node_modules, __pycache__, etc.
            rel = fpath.relative_to(workspace)
            parts = rel.parts
            if any(p.startswith(".") or p in ("node_modules", "__pycache__", "venv") for p in parts):
                continue

            stat = fpath.stat()
            # Count existing comments
            comment_count = len(load_comments(str(rel)))

            documents.append({
                "path": str(rel).replace("\\", "/"),
                "name": fpath.name,
                "project": parts[0] if len(parts) > 1 else "",
                "extension": fpath.suffix,
                "size": stat.st_size,
                "modified": datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat(),
                "commentCount": comment_count,
            })

    # Sort by project, then name
    documents.sort(key=lambda d: (d["project"], d["name"]))
    return {"documents": documents, "workspace": WORKSPACE_ROOT}


@app.get("/api/document")
async def get_document(path: str = Query(..., description="Relative path to document")):
    """Get a rendered document."""
    workspace = Path(WORKSPACE_ROOT)
    full_path = workspace / path

    if not full_path.exists():
        raise HTTPException(status_code=404, detail=f"Document not found: {path}")

    # Security: ensure path is within workspace
    try:
        full_path.resolve().relative_to(workspace.resolve())
    except ValueError:
        raise HTTPException(status_code=403, detail="Access denied: path outside workspace")

    content = full_path.read_text(encoding="utf-8")

    if full_path.suffix == ".md":
        rendered = render_markdown(content)
        return {
            "path": path,
            "name": full_path.name,
            "type": "markdown",
            "raw": content,
            "html": rendered["html"],
            "toc": rendered["toc"],
        }
    else:
        return {
            "path": path,
            "name": full_path.name,
            "type": "html",
            "raw": content,
            "html": content,
            "toc": "",
        }


@app.get("/api/comments")
async def get_comments(path: str = Query(..., description="Document path")):
    """Get all comments for a document."""
    comments = load_comments(path)
    return {"path": path, "comments": comments}


@app.post("/api/comments")
async def create_comment(path: str = Query(..., description="Document path"), body: CommentCreate = ...):
    """Create a new comment."""
    comments = load_comments(path)
    new_comment = {
        "id": str(uuid.uuid4()),
        "selectedText": body.selectedText,
        "paragraphContext": body.paragraphContext,
        "startOffset": body.startOffset,
        "endOffset": body.endOffset,
        "comment": body.comment,
        "type": body.type,
        "status": "open",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "resolvedAt": None,
    }
    comments.append(new_comment)
    save_comments(path, comments)
    return new_comment


@app.patch("/api/comments/{comment_id}")
async def update_comment(comment_id: str, path: str = Query(...), body: CommentUpdate = ...):
    """Update a comment."""
    comments = load_comments(path)
    for c in comments:
        if c["id"] == comment_id:
            if body.comment is not None:
                c["comment"] = body.comment
            if body.type is not None:
                c["type"] = body.type
            if body.status is not None:
                c["status"] = body.status
                if body.status == "resolved":
                    c["resolvedAt"] = datetime.now(timezone.utc).isoformat()
                elif body.status == "open":
                    c["resolvedAt"] = None
            save_comments(path, comments)
            return c
    raise HTTPException(status_code=404, detail="Comment not found")


@app.delete("/api/comments/{comment_id}")
async def delete_comment(comment_id: str, path: str = Query(...)):
    """Delete a comment."""
    comments = load_comments(path)
    original_len = len(comments)
    comments = [c for c in comments if c["id"] != comment_id]
    if len(comments) == original_len:
        raise HTTPException(status_code=404, detail="Comment not found")
    save_comments(path, comments)
    return {"deleted": comment_id}


@app.get("/api/comments/summary/all")
async def comments_summary():
    """Get summary of all open comments across all documents."""
    workspace = Path(WORKSPACE_ROOT)
    if not workspace.exists():
        return {"summary": []}

    summary = []
    for cfile in workspace.rglob("*.comments.json"):
        with open(cfile, "r", encoding="utf-8") as f:
            data = json.load(f)
        doc_path = data.get("documentPath", str(cfile.relative_to(workspace)))
        open_comments = [c for c in data.get("comments", []) if c.get("status") == "open"]
        if open_comments:
            summary.append({
                "documentPath": doc_path,
                "openCount": len(open_comments),
                "comments": open_comments,
            })

    return {"summary": summary, "totalOpen": sum(s["openCount"] for s in summary)}


@app.get("/api/export")
async def export_comments(path: str = Query(...)):
    """Export comments as a markdown summary for RA to read."""
    comments = load_comments(path)
    if not comments:
        return {"markdown": f"# No comments for {path}"}

    lines = [f"# Review Comments: {path}", "", f"*Exported: {datetime.now().strftime('%Y-%m-%d %H:%M')}*", ""]

    type_labels = {
        "style": "🎨 Style",
        "content": "📝 Content",
        "grammar": "🔤 Grammar",
        "praise": "⭐ Praise",
        "restructure": "🔄 Restructure",
    }

    open_comments = [c for c in comments if c.get("status") == "open"]
    resolved_comments = [c for c in comments if c.get("status") == "resolved"]

    if open_comments:
        lines.append(f"## Open Comments ({len(open_comments)})")
        lines.append("")
        for i, c in enumerate(open_comments, 1):
            label = type_labels.get(c["type"], c["type"])
            lines.append(f"### {i}. {label}")
            lines.append(f"> \"{c['selectedText']}\"")
            lines.append("")
            lines.append(f"**Feedback:** {c['comment']}")
            lines.append("")

    if resolved_comments:
        lines.append(f"## Resolved Comments ({len(resolved_comments)})")
        lines.append("")
        for i, c in enumerate(resolved_comments, 1):
            label = type_labels.get(c["type"], c["type"])
            lines.append(f"### {i}. {label} ✅")
            lines.append(f"> \"{c['selectedText']}\"")
            lines.append("")
            lines.append(f"**Feedback:** {c['comment']}")
            lines.append("")

    return {"markdown": "\n".join(lines)}


@app.post("/api/send-to-ra")
async def send_to_ra(path: str = Query(...)):
    """Package open comments and save as a review file for the RA."""
    comments_list = load_comments(path)
    open_comments = [c for c in comments_list if c.get("status") == "open"]

    if not open_comments:
        raise HTTPException(status_code=400, detail="No open comments to send")

    type_labels = {
        "style": "Style",
        "content": "Content",
        "grammar": "Grammar",
        "praise": "Praise",
        "restructure": "Restructure",
    }

    # Build structured review markdown
    lines = [
        f"# Review Feedback: {path}",
        f"",
        f"**Reviewer:** Michael",
        f"**Date:** {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        f"**Total Comments:** {len(open_comments)}",
        "",
        "---",
        "",
    ]

    # Group by type
    by_type = {}
    for c in open_comments:
        t = c.get("type", "other")
        if t not in by_type:
            by_type[t] = []
        by_type[t].append(c)

    for t in ["content", "style", "restructure", "grammar", "praise"]:
        if t not in by_type:
            continue
        label = type_labels.get(t, t)
        icon = {"style": "🎨", "content": "📝", "grammar": "🔤", "praise": "⭐", "restructure": "🔄"}.get(t, "📌")
        lines.append(f"## {icon} {label} ({len(by_type[t])})")
        lines.append("")
        for i, c in enumerate(by_type[t], 1):
            lines.append(f"### {i}. Selected Text:")
            lines.append(f"> {c['selectedText'][:500]}")
            lines.append("")
            lines.append(f"**Feedback:** {c['comment']}")
            lines.append("")
        lines.append("---")
        lines.append("")

    review_md = "\n".join(lines)

    # Save the review file alongside the document
    workspace = Path(WORKSPACE_ROOT)
    doc_path = workspace / path
    review_file = doc_path.parent / f"{doc_path.stem}_REVIEW_FEEDBACK.md"
    review_file.write_text(review_md, encoding="utf-8")

    # Also save a signal file that Lulu/cron can detect
    signal_file = workspace / "_pending_reviews.json"
    pending = []
    if signal_file.exists():
        try:
            pending = json.loads(signal_file.read_text(encoding="utf-8"))
        except Exception:
            pending = []

    pending.append({
        "documentPath": path,
        "reviewFile": str(review_file.relative_to(workspace)).replace("\\", "/"),
        "commentCount": len(open_comments),
        "sentAt": datetime.now(timezone.utc).isoformat(),
    })
    signal_file.write_text(json.dumps(pending, indent=2, ensure_ascii=False), encoding="utf-8")

    return {
        "message": f"Sent {len(open_comments)} comments for {Path(path).name}. Review saved to {review_file.name}.",
        "reviewFile": str(review_file),
    }


if __name__ == "__main__":
    import uvicorn
    print(f"\n[*] Academic Writing Review UI")
    print(f"[*] Workspace: {WORKSPACE_ROOT}")
    print(f"[*] Open: http://localhost:8765\n")
    uvicorn.run(app, host="0.0.0.0", port=8765)
