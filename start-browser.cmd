@echo off
title Dual AI Workspace - Web Preview Launcher
cd /d "%~dp0"
echo ===================================================
echo   Starting Dual AI Workspace (Browser Preview Mode)
echo   Accessible at http://localhost:5173
echo ===================================================
start "" http://localhost:5173
call npm.cmd run dev:vite
pause
