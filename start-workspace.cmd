@echo off
title Dual AI Workspace - Desktop App Launcher
cd /d "%~dp0"
echo ===================================================
echo   Starting Dual AI Workspace (Windows Desktop App)
echo ===================================================
echo Using npm.cmd to bypass PowerShell execution policy.
call npm.cmd run dev
if %ERRORLEVEL% neq 0 (
    echo.
    echo If Electron had trouble launching, you can also launch the Web Browser mode:
    echo   Double-click start-browser.cmd
    echo.
    pause
)
