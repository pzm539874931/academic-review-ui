# Task for Claude Code

Read the PLAN.md in this directory carefully. Build the entire Academic Writing Review UI project.

## Important Context
- This is a local web app for reviewing academic papers
- Documents are in: `D:\OneDrive - Monash University\Moltbot-Workspace\projects\`
- The app should work as a standalone tool launched via start.bat
- All code goes in this directory: `C:\Users\User\clawd\projects\review-ui\`

## Requirements Summary
1. **Python FastAPI backend** with document listing + comment CRUD API
2. **Beautiful document viewer** that renders .md files as styled HTML
3. **Text selection annotation** - select text, add typed comments (style/content/grammar/praise/restructure)
4. **Comment sidebar** with filtering, navigation, and management
5. **Persistent JSON storage** for comments (stored alongside documents in the workspace)
6. **One-click start.bat** that installs deps, starts server, opens browser

## Technical Constraints
- Python 3.x (already installed on system)
- No npm/node dependencies - vanilla JS frontend only
- FastAPI + uvicorn for backend
- python-markdown for MD rendering
- Comments stored as `{filename}.comments.json` in same directory as document
- Desktop Chrome/Edge only, no mobile needed

## Quality Bar
- The UI should feel polished and professional - like a real review tool
- Academic paper styling: proper typography, spacing, readability
- Smooth annotation UX: select text → floating button → comment modal → instant highlight
- Comment highlights should use distinct colors per type
- The sidebar should be useful for navigating and managing feedback

## Deliver
Build everything, test that the server starts, and confirm all features work. Create a clear README.md with screenshots/usage instructions.
