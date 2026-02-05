#!/bin/bash
# Academic Writing Review UI - Mac/Linux Startup Script

echo "📝 Academic Writing Review UI"
echo "=============================="

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 not found. Please install Python first."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
pip3 install -r requirements.txt --quiet

# Set default workspace if not set
if [ -z "$REVIEW_WORKSPACE" ]; then
    export REVIEW_WORKSPACE="$HOME/Documents"
    echo "📂 Using default workspace: $REVIEW_WORKSPACE"
    echo "   (Set REVIEW_WORKSPACE env var to customize)"
fi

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
