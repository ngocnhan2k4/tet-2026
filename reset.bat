@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Xoa toan bo tien va do cua moi nguoi (file data.json)?
echo Nho tat server truoc khi reset.
pause
if exist data.json (del data.json & echo Da reset cho. Bat lai start.bat de choi.) else (echo Chua co data.json, khong can reset.)
pause
