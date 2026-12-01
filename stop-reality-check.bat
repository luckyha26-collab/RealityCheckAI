@echo off
setlocal

rem ==============================================================
rem  Reality Check - stop the backend and the frontend
rem ==============================================================

set "BACKEND_PORT=8000"
set "FRONTEND_PORT=5173"

echo.
echo  Stopping Reality Check...
echo.

rem ---- close the two windows opened by start-reality-check.bat ----
taskkill /FI "WINDOWTITLE eq Reality Check - Backend*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Reality Check - Frontend*" /T /F >nul 2>nul

rem ---- also stop anything still listening on the two ports ----
for %%P in (%BACKEND_PORT% %FRONTEND_PORT%) do (
    for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":%%P " ^| findstr LISTENING') do (
        taskkill /PID %%A /T /F >nul 2>nul
    )
)

echo  Done. Backend (port %BACKEND_PORT%) and frontend (port %FRONTEND_PORT%) are stopped.
echo.
timeout /t 3 >nul
endlocal