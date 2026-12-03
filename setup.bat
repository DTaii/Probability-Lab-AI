@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Can cai Node.js 24 LTS. & exit /b 1)
where npm.cmd >nul 2>nul || (echo Khong tim thay npm. & exit /b 1)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22 || (a===22 && b>=13)?0:1)" || (echo Can Node.js 22.13 tro len. & exit /b 1)
call npm.cmd ci --no-audit --no-fund || exit /b 1
node scripts/setup.mjs || exit /b 1
echo Chay start.bat de mo Demo Local. Xem docs/AI_CONFIG.md va docs/SUPABASE_SETUP.md de cau hinh tuy chon.
