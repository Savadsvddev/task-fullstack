@echo off
title Worklane - Local demo backend
cd /d "%~dp0backend"
call npm run demo
if errorlevel 1 (
  echo.
  echo The backend could not start. Check the error above.
  pause
)
