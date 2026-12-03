@echo off
setlocal
cd /d "%~dp0"
set PY=
where py >nul 2>nul && set PY=py
if not defined PY where python >nul 2>nul && set PY=python
if not defined PY (
  echo Python nao encontrado. Instale o Python ou use outro servidor HTTP local nesta pasta.
  pause
  exit /b 1
)
echo ROTA REVERSA - mantenha esta janela aberta durante o jogo. Para encerrar, feche a janela.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8010/"
%PY% -m http.server 8010 --bind 127.0.0.1
pause
