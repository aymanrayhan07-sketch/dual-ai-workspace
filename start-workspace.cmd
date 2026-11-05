@echo off
title Dual AI Workspace Launcher
cd /d "%~dp0"
echo ===================================================
echo Starting Dual AI Workspace...
echo ===================================================
call npm.cmd run dev
pause
