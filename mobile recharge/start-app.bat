@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

if not exist ".env" (
  copy ".env.example" ".env" >nul
)

echo Checking project-local MySQL 8.0 on port 3307...
powershell -NoProfile -Command "$c = Test-NetConnection 127.0.0.1 -Port 3307 -WarningAction SilentlyContinue; if (-not $c.TcpTestSucceeded) { exit 1 }"
if errorlevel 1 (
  if not exist "mysql-data" (
    mkdir "mysql-data"
    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --initialize-insecure --datadir="%~dp0mysql-data" --console
  )
  echo Starting project-local MySQL 8.0 daemon on 127.0.0.1:3307...
  start "RechargeHub MySQL 8.0" /min "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --datadir="%~dp0mysql-data" --port=3307 --bind-address=127.0.0.1 --console
  powershell -NoProfile -Command "for ($i=0; $i -lt 20; $i++) { $c = Test-NetConnection 127.0.0.1 -Port 3307 -WarningAction SilentlyContinue; if ($c.TcpTestSucceeded) { exit 0 }; Start-Sleep -Seconds 1 }; exit 1"
)

echo.
echo Starting RechargeHub web server...
echo Open: http://localhost:3000
echo.
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000"
call npm run dev
pause
