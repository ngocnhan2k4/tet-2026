@echo off
chcp 65001 >nul
title CHO TET BIP BOM - server :3979
cd /d "%~dp0"
where node >nul 2>nul || (echo [!] Chua cai Node.js 20.19+: https://nodejs.org & pause & exit /b)
if not exist ".env" (
  echo [!] Chua co file .env. Copy .env.example thanh .env roi dien MONGODB_URI.
  pause & exit /b
)
if not exist "node_modules\mongodb\package.json" (
  echo Dang cai thu vien bang npm ci...
  call npm ci --omit=dev || (echo [!] Cai thu vien loi. Kiem tra mang roi chay lai. & pause & exit /b)
)
node server.js
pause
