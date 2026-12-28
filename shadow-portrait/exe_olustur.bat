@echo off
rem Istege bagli: tek klasorluk .exe surumu
chcp 65001 >nul
cd /d "%~dp0"
.venv\Scripts\python -m pip install pyinstaller || exit /b 1
.venv\Scripts\python -m PyInstaller --noconfirm --windowed --name ShadowPortrait --collect-data cv2 --collect-all embreex --collect-all manifold3d shadow_portrait\__main__.py
echo Cikti: dist\ShadowPortrait\ShadowPortrait.exe
pause
