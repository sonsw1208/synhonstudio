@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "R=https://github.com/sonsw1208/synhonstudio.git"
where git >nul 2>nul || (echo Chua co Git. Tai tai https://git-scm.com roi chay lai. & pause & exit /b 1)
if not exist .gitignore (echo Thieu tep .gitignore nen dung lai, de tranh dua anh khach len mang. & pause & exit /b 1)
if not exist .git git init -b main
git remote get-url origin >nul 2>nul || git remote add origin %R%
git config user.name >nul || git config user.name "sonsw1208"
git config user.email >nul || git config user.email "sonsw1208@users.noreply.github.com"
git add -A
git diff --cached --quiet || git commit -m "Cap nhat Synhon Studio"
git push -u origin main
if errorlevel 1 (echo. & echo Chua day len duoc. Neu may khac da sua truoc, chay "Lay ban moi.bat" roi thu lai.) else (echo. & echo Da dua len GitHub.)
pause
