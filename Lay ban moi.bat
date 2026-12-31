@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .git (echo Thu muc nay chua noi voi GitHub. Chay "Day len GitHub.bat" truoc. & pause & exit /b 1)
git pull --rebase --autostash origin main
if errorlevel 1 (echo. & echo Co cho sua trung nhau, can xu ly tay.) else (echo. & echo Da co ban moi nhat. Bam nut Cap nhat trong Synhon.)
pause
