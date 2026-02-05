# Task: Review UI v2 - Collaborative Review Upgrade

## Context
This is an existing academic writing review tool. We're upgrading it from a single-reviewer tool to a **collaborative review system** where both Michael (human) and Lulu (AI assistant) can add comments and reply to each other.

## Current Codebase
- `server.py` - FastAPI backend
- `static/index.html` - Main page
- `static/style.css` - Styling
- `static/app.js` - Frontend logic

## Required Changes

### 1. Data Model Changes

Update the comment schema to include:
```json
{
  "id": "uuid",
  "selectedText": "...",
  "paragraphContext": "...",
  "startOffset": 100,
  "endOffset": 150,
  "comment": "...",
  "type": "style|content|grammar|praise|restructure",
  "status": "open|resolved",
  "author": "Michael|Lulu",  // NEW
  "createdAt": "...",
  "resolvedAt": null,
  "replies": [  // NEW
    {
      "id": "uuid",
      "author": "Michael|Lulu",
      "text": "...",
      "createdAt": "..."
    }
  ]
}
```

### 2. Backend API Changes (server.py)

**Modify existing endpoints:**
- `POST /api/comments` - Add optional `author` field (default: "Michael")
- `GET /api/comments` - Returns comments with replies

**Add new endpoints:**
- `POST /api/comments/{comment_id}/replies` - Add a reply to a comment
  - Body: `{ "text": "...", "author": "Michael|Lulu" }`
- `DELETE /api/comments/{comment_id}/replies/{reply_id}` - Delete a reply

**Remove:**
- `POST /api/send-to-ra` - No longer needed

### 3. Frontend UI Changes

**3a. Comment Card Visual Distinction**
- Michael's comments: Blue left border, 👤 icon with "Michael" label
- Lulu's comments: Purple left border, 🤖 icon with "Lulu" label
- Use CSS classes `.comment-michael` and `.comment-lulu`

**3b. Sidebar Filter**
- Add author filter: "All | 👤 Michael | 🤖 Lulu"
- Keep existing type and status filters

**3c. Reply Thread UI**
- Show replies below each comment in a threaded style
- "Reply" button on each comment
- Reply input field (simple textarea + submit)
- Replies show author avatar, text, timestamp
- Indent replies slightly from parent comment

**3d. Comment Creation**
- When creating a comment from UI, set author = "Michael" (human is using the UI)
- Add visual confirmation showing who authored the comment

**3e. Remove "Send to RA" button**
- Remove the button from the UI
- Remove any related UI elements

### 4. Styling Requirements

**Color scheme for authors:**
```css
/* Michael - Blue theme */
.comment-michael {
  border-left: 3px solid #3b82f6;
}
.comment-michael .author-badge {
  background: #dbeafe;
  color: #1d4ed8;
}

/* Lulu - Purple theme */
.comment-lulu {
  border-left: 3px solid #8b5cf6;
}
.comment-lulu .author-badge {
  background: #ede9fe;
  color: #6d28d9;
}
```

**Reply styling:**
- Slightly indented (margin-left: 1rem)
- Smaller font
- Lighter background
- Connected visual thread line

### 5. Quality Requirements

- Maintain existing functionality (text selection, highlighting, navigation)
- Ensure backward compatibility with existing .comments.json files (migrate on load if needed)
- Keep the academic paper aesthetic
- Test that all CRUD operations work for both comments and replies

## Files to Modify
1. `server.py` - Backend changes
2. `static/app.js` - Frontend logic
3. `static/style.css` - Styling
4. `static/index.html` - Minor HTML changes if needed

## Testing Checklist
- [ ] Can create comment as Michael (from UI)
- [ ] Comments show correct author badge
- [ ] Can filter by author in sidebar
- [ ] Can add reply to a comment
- [ ] Replies display correctly in thread
- [ ] Can delete reply
- [ ] Old comments without author field still work
- [ ] "Send to RA" button is removed
- [ ] Server starts without errors

## Do NOT
- Don't add new npm/node dependencies
- Don't change the port (8765)
- Don't modify the workspace path logic
- Don't break existing comment highlighting in document
