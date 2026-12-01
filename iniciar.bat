@echo off
REM VistaLocal - lanzador de un clic para Windows.
REM Instala las dependencias la primera vez y abre la app en el navegador.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [!] No se ha encontrado Node.js.
  echo      Descargalo de https://nodejs.org ^(version LTS^) y vuelve a ejecutar este archivo.
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Instalando dependencias ^(solo la primera vez, tarda un minuto^)...
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo.
echo  VistaLocal arrancando en http://localhost:1420
echo  Deja esta ventana abierta mientras uses la app. Cierrala para salir.
echo.
call npm run dev -- --open
