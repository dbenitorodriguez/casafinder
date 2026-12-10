@echo off
title CasaFinder - Portal Inmobiliario
color 0B
echo ====================================================
echo        CASAFINDER - INICIANDO ENTORNO LOCAL
echo ====================================================
echo.

set PATH=C:\Program Files\nodejs;%PATH%
cd /d "%~dp0"

echo [+] Verificando Node.js...
node -v
if %errorlevel% neq 0 (
    echo [!] Error: Node.js no encontrado en C:\Program Files\nodejs.
    pause
    exit /b 1
)

echo.
echo [+] Limpiando cache previa para asegurar estilos Tailwind CSS...
if exist "apps\web\.next" (
    rd /s /q "apps\web\.next" 2>nul
)

echo.
echo [+] Arrancando servidor de desarrollo en http://localhost:3000 ...
echo [+] Presiona Ctrl+C para detener el servidor.
echo.

npm run dev
pause
