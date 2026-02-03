@echo off
title Academic Writing Review UI
echo.
echo  =============================================
echo   Academic Writing Review UI
echo  =============================================
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Please install Python 3.x
    pause
    exit /b 1
)

REM Install dependencies
echo [1/2] Installing dependencies...
pip install -q fastapi uvicorn[standard] python-markdown pymdown-extensions 2>nul

echo [2/2] Starting server...
echo.
echo  Open in browser: http://localhost:8765
echo  Press Ctrl+C to stop
echo.

REM Open browser after a short delay
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8765"

REM Start server
python "%~dp0server.py"
