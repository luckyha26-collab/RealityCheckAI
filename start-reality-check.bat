@echo off
setlocal

rem ==============================================================
rem  Reality Check - start the backend and the frontend together
rem
rem  1. Put this file in the folder that contains the
rem     "backend" and "reality-check" folders.
rem  2. Double-click it. Two windows open (backend and frontend),
rem     then Chrome opens the app.
rem ==============================================================

rem ---- settings (change these if your folders or ports differ) ----
set "BACKEND_DIR=%~dp0backend"
set "FRONTEND_DIR=%~dp0reality-check"
set "BACKEND_PORT=8000"
set "FRONTEND_PORT=5173"
set "FRONTEND_URL=http://localhost:%FRONTEND_PORT%"
set "FRONTEND_CMD=npm run dev"
set "WAIT_SECONDS=90"

title Reality Check Launcher
echo.
echo  ==========================================
echo    Reality Check - starting
echo  ==========================================
echo.

rem ---- check that everything needed is there ----
if not exist "%BACKEND_DIR%\app\main.py" (
    echo [ERROR] Backend not found at:
    echo         %BACKEND_DIR%
    echo         Put this file in the folder that contains "backend" and "reality-check",
    echo         or edit BACKEND_DIR at the top of this file.
    echo.
    pause
    exit /b 1
)

if not exist "%BACKEND_DIR%\venv\Scripts\activate.bat" (
    echo [ERROR] Python virtual environment not found at:
    echo         %BACKEND_DIR%\venv
    echo         Create it first, then install the packages:
    echo           cd backend
    echo           python -m venv venv
    echo           venv\Scripts\activate
    echo           pip install -r requirements.txt
    echo.
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo [ERROR] Frontend not found at:
    echo         %FRONTEND_DIR%
    echo         Put this file in the folder that contains "backend" and "reality-check",
    echo         or edit FRONTEND_DIR at the top of this file.
    echo.
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed or not on PATH.
    echo         Install Node.js from https://nodejs.org and try again.
    echo.
    pause
    exit /b 1
)

rem ---- warn if the ports are already in use ----
call :portopen %BACKEND_PORT%
if not errorlevel 1 (
    echo [WARNING] Port %BACKEND_PORT% is already in use. Run stop-reality-check.bat first
    echo           if the backend does not start correctly.
)
call :portopen %FRONTEND_PORT%
if not errorlevel 1 (
    echo [WARNING] Port %FRONTEND_PORT% is already in use. Run stop-reality-check.bat first
    echo           if the frontend does not start correctly.
)

rem ---- install frontend packages on first run (in this window) ----
if not exist "%FRONTEND_DIR%\node_modules" (
    echo Installing frontend packages, please wait...
    pushd "%FRONTEND_DIR%"
    call npm install
    if errorlevel 1 (
        echo.
        echo [ERROR] npm install failed. See the messages above.
        popd
        pause
        exit /b 1
    )
    popd
)

rem ---- start the backend in its own window ----
echo Starting backend  (http://127.0.0.1:%BACKEND_PORT%) ...
start "Reality Check - Backend" /d "%BACKEND_DIR%" cmd /k "call venv\Scripts\activate.bat && python -m uvicorn app.main:app --host 127.0.0.1 --port %BACKEND_PORT% --reload"

rem ---- start the frontend in its own window ----
echo Starting frontend (%FRONTEND_URL%) ...
start "Reality Check - Frontend" /d "%FRONTEND_DIR%" cmd /k %FRONTEND_CMD%

rem ---- wait until both servers answer ----
echo.
echo Waiting for the servers to start (up to %WAIT_SECONDS% seconds)...

call :waitport %BACKEND_PORT% Backend
call :waitport %FRONTEND_PORT% Frontend

rem ---- open Chrome directly with the app address ----
set "CHROME="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if defined CHROME (
    echo Opening Chrome at %FRONTEND_URL% ...
    start "" "%CHROME%" "%FRONTEND_URL%"
) else (
    echo [INFO] Chrome not found, opening your default browser instead.
    start "" "%FRONTEND_URL%"
)

echo.
echo  Reality Check is running.
echo    App:      %FRONTEND_URL%
echo    API docs: http://127.0.0.1:%BACKEND_PORT%/docs
echo.
echo  To stop everything, run "stop-reality-check.bat"
echo  (or close the Backend and Frontend windows).
echo.
timeout /t 5 >nul
endlocal
exit /b 0


rem ==============================================================
rem  helpers
rem ==============================================================

:portopen
rem  returns errorlevel 0 if something is listening on port %1
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', %~1); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>nul
exit /b %errorlevel%

:waitport
rem  usage: call :waitport <port> <label>
set /a _tries=0
:waitloop
call :portopen %~1
if not errorlevel 1 (
    echo   %~2 is up.
    exit /b 0
)
set /a _tries+=1
if %_tries% geq %WAIT_SECONDS% (
    echo   [WARNING] %~2 did not respond on port %~1 in time. Check its window for errors.
    exit /b 1
)
timeout /t 1 /nobreak >nul
goto waitloop