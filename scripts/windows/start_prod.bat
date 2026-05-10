@echo off
setlocal EnableExtensions
title VisionGuard — Production (API serves built SPA)
color 0A

for %%I in ("%~dp0..\..") do set "ROOT=%%~fI"
pushd "%ROOT%" >nul || (echo Cannot cd to repo root & exit /b 1)

echo.
echo  ==========================================
echo    VisionGuard — Production Mode
echo    Builds frontend dist, then python run.py
echo  ==========================================
echo.

set "VENV_BAT=%ROOT%\.venv\Scripts\activate.bat"
if not exist "%VENV_BAT%" set "VENV_BAT=%ROOT%\venv\Scripts\activate.bat"
if not exist "%VENV_BAT%" (
  echo Creating .venv...
  python -m venv "%ROOT%\.venv"
  set "VENV_BAT=%ROOT%\.venv\Scripts\activate.bat"
)

call "%VENV_BAT%"

echo Installing Python dependencies...
pip install -r "%ROOT%\requirements.txt" -q --disable-pip-version-check

echo Building frontend...
pushd "%ROOT%\frontend" >nul
if not exist "node_modules" npm install
call npm run build
popd >nul

if not exist "%ROOT%\frontend\dist\index.html" (
  echo [ERROR] frontend\dist\index.html missing — build failed.
  pause & popd & exit /b 1
)

echo.
echo Open: http://localhost:8000
echo Requires .env in repo root — see deploy\README.md
echo.

timeout /t 2 /nobreak >nul
start http://localhost:8000/
python "%ROOT%\run.py"
pause

popd >nul
endlocal
