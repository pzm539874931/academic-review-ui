#!/bin/bash
# Academic Writing Review UI - Mac/Linux Startup Script

echo "📝 Academic Writing Review UI"
echo "=============================="

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 not found. Please install Python first."
    exit 1
fi

# Install dependencies (quiet mode)
pip3 install -r requirements.txt --quiet 2>/dev/null

# Set default workspace based on OS (can be changed in UI)
if [ -z "$REVIEW_WORKSPACE" ]; then
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS - use OneDrive Moltbot-Workspace
        REVIEW_WORKSPACE="$HOME/Library/CloudStorage/OneDrive-MonashUniversity/Moltbot-Workspace"
    else
        # Linux
        REVIEW_WORKSPACE="$HOME/Documents"
    fi
    export REVIEW_WORKSPACE
fi

echo "📂 工作目录: $REVIEW_WORKSPACE"
echo "   (可在 UI 中随时更改)"

# Open browser
echo "🌐 Opening browser..."
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    open "http://localhost:8765" &
else
    # Linux
    xdg-open "http://localhost:8765" 2>/dev/null &
fi

# Start server
echo "🚀 Starting server on http://localhost:8765"
echo "   Press Ctrl+C to stop"
echo ""
python3 server.py
