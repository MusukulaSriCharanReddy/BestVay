@echo off
REM BestVay - double-click to start (or: run.bat test / run.bat build)
cd /d "%~dp0"

where pnpm >nul 2>&1 || (echo pnpm not found. Install it with: npm i -g pnpm & pause & exit /b 1)
if not exist node_modules (echo Installing packages... & call pnpm install || (pause & exit /b 1))

if /i "%~1"=="test"  (call pnpm test  & pause & exit /b)
if /i "%~1"=="build" (call pnpm build & pause & exit /b)

echo Starting BestVay at http://localhost:3000
start "" http://localhost:3000
call pnpm dev
