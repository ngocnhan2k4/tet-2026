@echo off
chcp 65001 >nul
title CHO TET BIP BOM - server :3979
cd /d "%~dp0"
where node >nul 2>nul || (echo [!] Chua cai Node.js: https://nodejs.org & pause & exit /b)
if not exist "node_modules\ws\package.json" (
  echo Lan dau chay: dang cai thu vien bang npm ci...
  call npm ci --omit=dev || (echo [!] Cai thu vien loi. Kiem tra mang roi chay lai. & pause & exit /b)
)
node server.js
pause
