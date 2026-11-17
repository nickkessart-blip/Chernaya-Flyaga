@echo off
cd /d "%~dp0"
title CHERNAYA FLYAGA
py -3 --version >nul 2>nul
if %errorlevel% equ 0 (
  py -3 server.py
  pause
  exit /b
)
python --version >nul 2>nul
if %errorlevel% equ 0 (
  python server.py
  pause
  exit /b
)
echo Python 3 not found. Install Python 3 and select Add Python to PATH.
pause
exit /b 1
