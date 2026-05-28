@echo off
setlocal enabledelayedexpansion

:: ============================================================
::   QueueLess BHARAT - One-Click Startup Script (Batch)
:: ============================================================

title QueueLess BHARAT - Launcher

:: ── Colors via ANSI (requires Windows 10+) ──────────────────
for /F "tokens=1,2 delims=#" %%a in ('"prompt #$H#$E# & echo on & for %%b in (1) do rem"') do set "ESC=%%b"
set "GREEN=%ESC%[92m"
set "CYAN=%ESC%[96m"
set "YELLOW=%ESC%[93m"
set "RED=%ESC%[91m"
set "MAGENTA=%ESC%[95m"
set "BOLD=%ESC%[1m"
set "RESET=%ESC%[0m"

:: ── ASCII Banner ─────────────────────────────────────────────
echo.
echo %CYAN%%BOLD%  =====================================================
echo.
echo    ██████╗ ██╗   ██╗███████╗██╗   ██╗███████╗
echo   ██╔═══██╗██║   ██║██╔════╝██║   ██║██╔════╝
echo   ██║   ██║██║   ██║█████╗  ██║   ██║█████╗
echo   ██║▄▄ ██║██║   ██║██╔══╝  ██║   ██║██╔══╝
echo   ╚██████╔╝╚██████╔╝███████╗╚██████╔╝███████╗
echo    ╚══▀▀═╝  ╚═════╝ ╚══════╝ ╚═════╝ ╚══════╝
echo.
echo   ██╗     ███████╗███████╗███████╗
echo   ██║     ██╔════╝██╔════╝██╔════╝
echo   ██║     █████╗  ███████╗███████╗
echo   ██║     ██╔══╝  ╚════██║╚════██║
echo   ███████╗███████╗███████║███████║
echo   ╚══════╝╚══════╝╚══════╝╚══════╝
echo.
echo    ██████╗ ██╗  ██╗ █████╗ ██████╗  █████╗ ████████╗
echo   ██╔══██╗██║  ██║██╔══██╗██╔══██╗██╔══██╗╚══██╔══╝
echo   ██████╔╝███████║███████║██████╔╝███████║   ██║
echo   ██╔══██╗██╔══██║██╔══██║██╔══██╗██╔══██║   ██║
echo   ██████╔╝██║  ██║██║  ██║██║  ██║██║  ██║   ██║
echo   ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝
echo.
echo  =====================================================
echo %RESET%

:: ── Dependency Checks ────────────────────────────────────────
:check_deps
echo %YELLOW%[CHECK] Verifying required tools...%RESET%
echo.

set "DEPS_OK=true"

where python >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%  [MISSING] Python is not installed or not in PATH%RESET%
    set "DEPS_OK=false"
) else (
    for /f "tokens=*" %%v in ('python --version 2^>^&1') do echo %GREEN%  [OK] %%v%RESET%
)

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%  [MISSING] Node.js is not installed or not in PATH%RESET%
    set "DEPS_OK=false"
) else (
    for /f "tokens=*" %%v in ('node --version 2^>^&1') do echo %GREEN%  [OK] Node.js %%v%RESET%
)

where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo %RED%  [MISSING] npm is not installed or not in PATH%RESET%
    set "DEPS_OK=false"
) else (
    for /f "tokens=*" %%v in ('npm --version 2^>^&1') do echo %GREEN%  [OK] npm v%%v%RESET%
)

where uvicorn >nul 2>&1
if %errorlevel% neq 0 (
    echo %YELLOW%  [WARN] uvicorn not found in PATH - may still work if installed in venv%RESET%
) else (
    echo %GREEN%  [OK] uvicorn found%RESET%
)

echo.

if "%DEPS_OK%"=="false" (
    echo %RED%[ERROR] One or more required tools are missing. Please install them and re-run.%RESET%
    echo.
    set /p "choice=Would you like to retry the check? (y/n): "
    if /i "!choice!"=="y" (
        cls
        goto check_deps
    )
    exit /b 1
)

echo %GREEN%[CHECK] All core dependencies found!%RESET%
echo.

:: ── Service URLs ─────────────────────────────────────────────
echo %CYAN%%BOLD%  ┌─────────────────────────────────────────────────────┐
echo  │                    SERVICE URLS                     │
echo  ├─────────────────────────────────────────────────────┤
echo  │  React Frontend      :  http://localhost:5173       │
echo  │  Python FastAPI       :  http://localhost:8000       │
echo  │  Python ML Service   :  http://localhost:8001       │
echo  │  Node.js Backend     :  http://localhost:5001       │
echo  └─────────────────────────────────────────────────────┘%RESET%
echo.

:: ── Launch Services ──────────────────────────────────────────
echo %MAGENTA%[LAUNCH] Starting all services in separate windows...%RESET%
echo.

:: ── 1. Python ML Service ─────────────────────────────────────
echo %YELLOW%  [1/4] Starting Python ML Service (port 8001)...%RESET%
start "QueueLess | ML Service :8001" cmd /k "title QueueLess ^| ML Service ^:8001 && echo. && echo ============================================ && echo  QueueLess BHARAT - Python ML Service && echo  URL: http://localhost:8001 && echo ============================================ && echo. && cd /d "%~dp0py_ml" && python main.py --mode api"
timeout /t 3 /nobreak >nul

:: ── 2. Python FastAPI Backend ─────────────────────────────────
echo %YELLOW%  [2/4] Starting Python FastAPI Backend (port 8000)...%RESET%
start "QueueLess | FastAPI Backend :8000" cmd /k "title QueueLess ^| FastAPI Backend ^:8000 && echo. && echo ============================================ && echo  QueueLess BHARAT - Python FastAPI Backend && echo  URL: http://localhost:8000 && echo ============================================ && echo. && cd /d "%~dp0backend\backend" && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 3 /nobreak >nul

:: ── 3. Node.js Backend ───────────────────────────────────────
echo %YELLOW%  [3/4] Starting Node.js Backend (port 5001)...%RESET%
start "QueueLess | Node.js Backend :5001" cmd /k "title QueueLess ^| Node.js Backend ^:5001 && echo. && echo ============================================ && echo  QueueLess BHARAT - Node.js Backend && echo  URL: http://localhost:5001 && echo ============================================ && echo. && cd /d "%~dp0backend" && (npm run dev 2>nul || node server.js)"
timeout /t 3 /nobreak >nul

:: ── 4. React Frontend ────────────────────────────────────────
echo %YELLOW%  [4/4] Starting React Frontend (port 5173)...%RESET%
start "QueueLess | React Frontend :5173" cmd /k "title QueueLess ^| React Frontend ^:5173 && echo. && echo ============================================ && echo  QueueLess BHARAT - React Frontend && echo  URL: http://localhost:5173 && echo ============================================ && echo. && cd /d "%~dp0" && npm run dev"
timeout /t 3 /nobreak >nul

:: ── Done ─────────────────────────────────────────────────────
echo.
echo %GREEN%%BOLD%  ✔  All 4 services launched successfully!%RESET%
echo.
echo %CYAN%  Services summary:%RESET%
echo %GREEN%    • React Frontend   → http://localhost:5173%RESET%
echo %GREEN%    • FastAPI Backend  → http://localhost:8000%RESET%
echo %GREEN%    • ML Service       → http://localhost:8001%RESET%
echo %GREEN%    • Node.js Backend  → http://localhost:5001%RESET%
echo.
echo %YELLOW%  Tip: Close individual service windows to stop them.%RESET%
echo %YELLOW%  Tip: Press any key here to close this launcher window.%RESET%
echo.
pause >nul
endlocal
