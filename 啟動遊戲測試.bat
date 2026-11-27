@echo off
setlocal
cd /d "%~dp0" || goto failed
where node.exe >nul 2>&1 || goto missing_node
where npm.cmd >nul 2>&1 || goto missing_node
if not exist "node_modules\.bin\vite.cmd" (
    call npm.cmd ci --no-audit --no-fund
    if errorlevel 1 goto failed
)
call npm.cmd run dev -- --open
if errorlevel 1 goto failed
exit /b 0

:missing_node
echo Node.js and npm are required. Install them and try again.
:failed
echo Could not start the game test server. See the messages above.
pause
exit /b 1
