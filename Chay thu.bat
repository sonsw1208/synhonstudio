@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "N=%~dp0..\Lumi Studio 3\runtime\node.exe"
if exist "%~dp0runtime\node.exe" set "N=%~dp0runtime\node.exe"
if exist "%N%" goto run
where node >nul 2>nul || (echo Chua co Node.js. Tai ban LTS tai https://nodejs.org roi chay lai. & pause & exit /b 1)
set "N=node"
if not exist node_modules if not exist "..\Lumi Studio 3\node_modules" call npm install
:run
"%N%" server.cjs
if errorlevel 1 pause
