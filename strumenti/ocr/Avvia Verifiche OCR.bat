@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Verifiche OCR
set "DATI=%USERPROFILE%\Verifiche OCR"
if not exist ".venv\Scripts\python.exe" (
  echo Prima volta: preparo il programma. Serve Internet solo adesso, per qualche minuto.
  where py >nul 2>nul
  if errorlevel 1 (
    echo.
    echo Manca Python. Installalo da https://www.python.org/downloads/ ^(spunta "Add python.exe to PATH"^), poi riapri questo file.
    pause
    exit /b 1
  )
  py -3 -m venv .venv || goto errore
  ".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q -r requirements.txt || goto errore
)
echo Apro Verifiche OCR nel browser. Per chiudere, chiudi questa finestra.
set "MODELLO="
if exist "_modello\config.json" set "MODELLO=--modello _modello"
".venv\Scripts\python.exe" -m verifiche_ocr --cartella "%DATI%" %MODELLO%
pause
exit /b 0
:errore
echo Qualcosa non ha funzionato durante la preparazione. Controlla la connessione e riprova.
pause
exit /b 1
