@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe (
  echo Once kur.bat dosyasini calistirin.
  pause
  exit /b 1
)
.venv\Scripts\python -m shadow_portrait %*
if errorlevel 1 pause
