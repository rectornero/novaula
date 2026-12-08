@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Verifiche OCR - lettura automatica
if not exist ".venv\Scripts\python.exe" (
  echo Prima apri una volta "Avvia Verifiche OCR".
  pause
  exit /b 1
)
echo Installo la lettura automatica della scrittura a mano ^(circa 2 GB, una volta sola^).
echo E l unico momento in cui il programma usa Internet: dopo lavora con la rete bloccata.
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q -r requirements-ocr.txt || goto errore
".venv\Scripts\python.exe" scarica_modello.py _modello || goto errore
echo Fatto. Riapri "Avvia Verifiche OCR".
pause
exit /b 0
:errore
echo Installazione non riuscita. Controlla la connessione e lo spazio su disco, poi riprova.
pause
exit /b 1
