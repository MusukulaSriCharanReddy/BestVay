@echo off
setlocal
cd /d "%~dp0"

REM BestVay Windows Launcher
REM Usage: run.bat [dev|test|build|start|check]

if not exist "%~dp0node_modules" (
    echo [*] Initial setup: Checking Node.js installation...
    node -v >nul 2>&1
    if %errorlevel% neq 0 (
        echo [ERROR] Node.js is not found in PATH. Please install Node.js v18+.
        pause
        exit /b 1
    )
)

node "%~dp0run.mjs" %*
if %errorlevel% neq 0 (
    if "%1"=="" (
        pause
    )
)
