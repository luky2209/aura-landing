@echo off
setlocal
title AURA - Pagina futurista

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo ERROR: Node.js no esta instalado.
  echo Instalalo desde https://nodejs.org y volve a intentar.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo.
  echo Instalando dependencias por primera vez...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo ERROR: no se pudieron instalar las dependencias.
    echo.
    pause
    exit /b 1
  )
)

echo.
echo Iniciando AURA...
echo La pagina se va a abrir sola en http://localhost:5173
echo.
echo Para detener el servidor, cerra esta ventana.
echo.

call npm run dev -- --open --port 5173 --strictPort

echo.
echo El servidor se detuvo.
pause
