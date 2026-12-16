@echo off
title Worklane - Start project
cd /d "%~dp0"
node backend\scripts\start-project.js
if errorlevel 1 pause
