@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 is required to run Brian. No paid API is used.
  pause
  exit /b 1
)
echo Starting Brian dashboard locally with read-only status endpoints...
start "Brian Dashboard" cmd /k "node brain\bin\serve-dashboard.cjs"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/"
echo Dashboard started. Close the Brian Dashboard terminal to stop the server.
endlocal
