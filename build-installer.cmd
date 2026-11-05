@echo off
title Dual AI Workspace - Windows Installer Compiler
cd /d "%~dp0"
echo ===================================================
echo   Compiling Windows NSIS Installer (.exe)
echo   Output Directory: release\
echo ===================================================
call npm.cmd run build
echo.
echo Packaging complete! Check the release\ directory for your installer executable.
pause
