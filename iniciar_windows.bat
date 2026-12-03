@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (start "" http://localhost:8000 & py -m http.server 8000 & exit /b)
where python >nul 2>&1
if %errorlevel%==0 (start "" http://localhost:8000 & python -m http.server 8000 & exit /b)
echo Instale o Python, ou use VS Code Live Server, ou rode: npx serve .
pause
