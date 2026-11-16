@echo off
chcp 65001 >nul
title auto-apply
cd /d "%~dp0"

echo ============================================================
echo  auto-apply
echo ============================================================
echo.
echo  ШАГ 1: Скопируй патч из чата (Ctrl+A, Ctrl+C).
echo         Затем нажми любую клавишу здесь.
echo.
pause >nul

REM --- ищем Python ---
set "PY="

python --version >nul 2>nul && set "PY=python"
if not "%PY%"=="" goto :found

py -3 --version >nul 2>nul && set "PY=py -3"
if not "%PY%"=="" goto :found

python3 --version >nul 2>nul && set "PY=python3"
if not "%PY%"=="" goto :found

echo.
echo  [ !! ] Python не найден.
echo  [ ?? ] Установи с https://python.org
echo         При установке отметь "Add Python to PATH".
echo.
pause >nul
exit /b 1

:found
echo.
echo  [ OK ] Python: %PY%
echo.

%PY% apply.py
set "RC=%ERRORLEVEL%"

echo.
echo  ШАГ 2: Прочитал результат? Нажми любую клавишу, чтобы закрыть.
echo.
pause >nul

exit /b %RC%