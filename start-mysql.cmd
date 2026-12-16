@echo off
title Worklane - MySQL Server
set "MYSQL_BASE=C:\Program Files\MySQL\MySQL Server 8.4"
"%MYSQL_BASE%\bin\mysqladmin.exe" --host=127.0.0.1 --port=3306 ping --silent >nul 2>&1
if not errorlevel 1 (
  echo MySQL is already running on port 3306.
  exit /b 0
)
"%MYSQL_BASE%\bin\mysqld.exe" --no-defaults --basedir="%MYSQL_BASE%" --datadir="%LOCALAPPDATA%\Worklane\mysql-data" --bind-address=127.0.0.1 --port=3306 --mysqlx=OFF --console
if errorlevel 1 pause
