@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo [!] Chua cai Node.js: https://nodejs.org & pause & exit /b)
if not exist "node_modules\mongodb\package.json" (call npm ci --omit=dev || (pause & exit /b))
node test.js
pause
