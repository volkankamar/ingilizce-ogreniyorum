@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PY=
py -3.12 -c "" 2>nul && set PY=py -3.12
if not defined PY py -3.13 -c "" 2>nul && set PY=py -3.13
if not defined PY (
  echo Python 3.12 veya 3.13 bulunamadi. https://www.python.org/downloads/ adresinden 64 bit surumu kurun.
  pause
  exit /b 1
)
%PY% -m venv .venv || goto hata
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\python -m pip install -r requirements.txt || goto hata
echo.
echo Kurulum tamam. baslat.bat dosyasina cift tiklayin.
pause
exit /b 0
:hata
echo Kurulum basarisiz. Yukaridaki hata iletisine bakin.
pause
exit /b 1
