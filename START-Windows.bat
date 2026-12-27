@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Brakuje programu Node.js. Otwieram strone pobierania.
  echo Zainstaluj wersje LTS i uruchom ten plik ponownie.
  start "" https://nodejs.org/
  pause
  exit /b
)
node server\server.js
pause
