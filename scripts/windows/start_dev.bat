@echo off
setlocal EnableExtensions
title VisionGuard — Dev (backend + frontend)
color 0A

for %%I in ("%~dp0..\..") do set "ROOT=%%~fI"
pushd "%ROOT%" >nul || (echo Cannot cd to repo root & exit /b 1)

echo.
echo  ==========================================
echo    VisionGuard — Dev Mode
echo    FastAPI API + Vite SPA
echo  ==========================================
echo.

python --version >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Python not found. Install Python 3.10+ from https://python.org
  pause & popd & exit /b 1
)

node --version >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install Node 18+ from https://nodejs.org
  pause & popd & exit /b 1
)

set "VENV_BAT=%ROOT%\.venv\Scripts\activate.bat"
if not exist "%VENV_BAT%" set "VENV_BAT=%ROOT%\venv\Scripts\activate.bat"
if not exist "%VENV_BAT%" (
  echo [1/5] Creating .venv in repo root...
  python -m venv "%ROOT%\.venv"
  set "VENV_BAT=%ROOT%\.venv\Scripts\activate.bat"
)

call "%VENV_BAT%"

echo [2/5] Installing Python deps...
pip install -r "%ROOT%\requirements.txt" -q --disable-pip-version-check

echo [3/5] Installing frontend deps...
pushd "%ROOT%\frontend" >nul || (echo frontend\ missing & popd & exit /b 1)
if not exist "node_modules" npm install
popd >nul

if not exist "%ROOT%\models\best.pt" (
  echo [WARN] models\best.pt missing — inference disabled until weights exist.
)

echo [4/5] Load .env in repo root (copy from .env.example^)
echo [5/5] Launching Backend + Frontend...
echo       Backend : http://localhost:8000
echo       Frontend: http://localhost:3000
echo.

start "VisionGuard API" cmd /k cd /d "%ROOT%" ^& call "%VENV_BAT%" ^& python run.py
timeout /t 2 /nobreak >nul
start "VisionGuard UI" cmd /k cd /d "%ROOT%\frontend" ^& npm run dev
timeout /t 4 /nobreak >nul
start http://localhost:3000/

popd >nul
endlocal
