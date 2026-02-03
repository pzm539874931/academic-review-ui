# Academic Writing Review UI - Project Plan

## Overview
Build an interactive web-based review tool for Michael to review RA-generated academic writing deliverables. The tool allows text selection, commenting, and feedback that the RA can read and learn from.

## Architecture
- **Backend**: Python (FastAPI or Flask) local server
- **Frontend**: Single-page app with vanilla JS (no framework needed)
- **Storage**: JSON comment files alongside documents
- **Document source**: `D:\OneDrive - Monash University\Moltbot-Workspace\projects\`

## Key Features

### 1. Document Browser
- List all projects/documents from the workspace
- Support .md and .html files
- Render markdown as styled HTML with academic formatting
- Table of contents navigation

### 2. Text Annotation System
- Select any text in the document
- Popup appears to add a comment
- Comment types: `style` | `content` | `grammar` | `praise` | `restructure`
- Each comment has: selected text, comment text, type, timestamp, status (open/resolved)
- Highlighted text in document shows annotations
- Sidebar shows all comments for current document

### 3. Comment Persistence
- Comments stored as JSON: `{document_path}.comments.json`
- Format:
```json
{
  "documentPath": "path/to/file.md",
  "comments": [
    {
      "id": "uuid",
      "selectedText": "the exact text selected",
      "startOffset": 100,
      "endOffset": 150,
      "paragraphContext": "surrounding paragraph for matching",
      "comment": "This phrasing is too informal for a review paper",
      "type": "style",
      "status": "open",
      "createdAt": "2026-02-03T22:30:00Z",
      "resolvedAt": null
    }
  ]
}
```

### 4. RA Integration
- Comments JSON files are in the same workspace the RA can access
- RA reads comments to understand corrections needed
- When RA addresses a comment, Michael can mark it "resolved"
- Summary view: all open comments across documents

## File Structure
```
projects/review-ui/
├── server.py          # FastAPI backend
├── requirements.txt   # Python deps
├── static/
│   ├── index.html     # Main page
│   ├── style.css      # Styling
│   ├── app.js         # Frontend logic
│   └── icons/         # SVG icons if needed
├── start.bat          # One-click start script
└── README.md          # Usage instructions
```

## Tasks

### Task 1: Backend Server
**What:** Create FastAPI server with document listing and comment CRUD API
**How:**
- GET /api/documents - list all .md/.html files in workspace
- GET /api/document?path=... - return rendered document content
- GET /api/comments?path=... - get comments for a document
- POST /api/comments - add a comment
- PATCH /api/comments/{id} - update comment (resolve, edit)
- DELETE /api/comments/{id} - delete a comment
- GET /api/comments/summary - all open comments across docs
- Markdown rendering with python-markdown + extensions (tables, fenced_code, toc)
**Verify:** Server starts, API endpoints respond correctly

### Task 2: Frontend - Document Viewer
**What:** HTML/CSS for rendering documents beautifully
**How:**
- Clean academic paper styling (serif fonts for body, proper spacing)
- Table of contents sidebar (collapsible)
- Document selector/browser at top
- Responsive layout: doc content (70%) + comment sidebar (30%)
**Verify:** Documents render beautifully, TOC works

### Task 3: Frontend - Annotation System
**What:** JavaScript for text selection, comment creation, and display
**How:**
- Listen for text selection events (mouseup)
- Show floating "Add Comment" button near selection
- Modal/popover for entering comment with type selector
- Highlight annotated text in document (color by type)
- Click highlighted text to see/edit comment
- Comment sidebar shows all comments, click to scroll to location
**Verify:** Can select text, add comment, see it highlighted, click to navigate

### Task 4: Comment Sidebar & Management
**What:** Sidebar UI for viewing, filtering, and managing comments
**How:**
- List all comments with type badges
- Filter by type (style/content/grammar/praise/restructure)
- Filter by status (open/resolved/all)
- Click comment to scroll to highlighted text
- Resolve/reopen/delete buttons
- Comment count badge
**Verify:** Filters work, navigation works, CRUD operations work

### Task 5: Polish & Integration
**What:** Final polish, start script, and RA integration docs
**How:**
- start.bat for one-click launch (install deps + start server + open browser)
- Error handling (missing files, etc.)
- Loading states
- Export comments as summary markdown (for RA to read easily)
- README with usage instructions
**Verify:** Fresh install → start.bat → everything works

## Design Notes
- Color scheme: warm academic feel (cream background, dark text)
- Comment type colors: style=blue, content=orange, grammar=red, praise=green, restructure=purple
- Mobile-friendly is NOT required (desktop only)
- Target: Chrome/Edge on Windows
