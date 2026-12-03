@echo off
setlocal
cd /d "%~dp0" || goto failed
set "LAB_URL=http://127.0.0.1:3000/teacher"
powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 8 -Uri '%LAB_URL%'; if ($r.Content -match '<title>Math Lab AI') {exit 0}; exit 1 } catch {exit 1}"
if not errorlevel 1 goto running
if exist node_modules\next\package.json goto launch
call setup.bat
if errorlevel 1 goto failed
:launch
echo Mo %LAB_URL% trong trinh duyet. Giu cua so nay khi su dung.
call npm.cmd run dev -- --port 3000
if errorlevel 1 goto failed
exit /b 0
:running
echo Math Lab AI dang chay: %LAB_URL%
if not defined LAB_NO_BROWSER start "" "%LAB_URL%"
exit /b 0
:failed
echo Khoi dong that bai. Vui long chup dong loi phia tren.
pause
exit /b 1
