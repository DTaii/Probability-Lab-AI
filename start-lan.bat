@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\next\package.json call setup.bat
if errorlevel 1 exit /b 1
node scripts/lan.mjs
