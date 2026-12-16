@echo off
title Worklane - MySQL API
cd /d "%~dp0backend"
call npm run dev
if errorlevel 1 (
  echo.
  echo Backend startup failed. Read the error above and check backend\.env.
  pause
)
