@echo off
setlocal
title Teanbris Studio - Local Server
cd /d "%~dp0"
set PORT=3000

echo.
echo ========================================
echo  Teanbris Studio local launcher
echo  Folder: %CD%
echo ========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found on PATH.
  echo Install from https://nodejs.org then reopen this file.
  pause
  exit /b 1
)

for /f "delims=" %%v in ('node -v') do echo [OK] Node %%v

if not exist "%CD%\package.json" (
  echo [ERROR] package.json missing in %CD%
  echo Move this .bat into the project root folder.
  pause
  exit /b 1
)

if not exist "%CD%\serve-dev.js" (
  echo [ERROR] serve-dev.js missing in %CD%
  pause
  exit /b 1
)

echo [OK] Project files found

if not exist "%CD%\node_modules" (
  echo [..] Installing npm dependencies, please wait...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

rem free port 3000 if busy
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
  echo [..] Freeing port 3000 PID %%p
  taskkill /PID %%p /F >nul 2>&1
)

echo.
echo [..] Starting http://localhost:3000
echo      Home / Auth / Portal / Admin
echo      Close this window or press Ctrl+C to stop
echo.

start "" "http://localhost:3000/"
node "%CD%\serve-dev.js"
set EXITCODE=%ERRORLEVEL%

if not "%EXITCODE%"=="0" (
  echo.
  echo [ERROR] Server stopped with code %EXITCODE%
  pause
)

endlocal
