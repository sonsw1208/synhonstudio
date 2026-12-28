@echo off
cd /d "%~dp0"
set "S=%~dp0..\Lumi Studio 3"
if not exist "%S%\runtime\node.exe" (echo Khong thay thu muc Lumi Studio 3 nam canh. & pause & exit /b 1)
echo Se chep khoang 33 GB mo hinh vao Synhon Studio de mang sang may khac.
pause
for %%D in (runtime models node_modules looks Advanced) do robocopy "%S%\%%D" "%~dp0%%D" /E /NFL /NDL /NP /R:1 /W:1
echo Xong.
pause
