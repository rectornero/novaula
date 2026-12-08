#!/bin/sh
# macOS / Linux: doppio clic (o «sh avvia.sh» dal Terminale).
cd "$(dirname "$0")" || exit 1
DATI="$HOME/Verifiche OCR"
if [ ! -x .venv/bin/python ]; then
  echo "Prima volta: preparo il programma. Serve Internet solo adesso, per qualche minuto."
  python3 -m venv .venv && .venv/bin/python -m pip install --disable-pip-version-check -q -r requirements.txt || {
    echo "Preparazione non riuscita: serve Python 3 (https://www.python.org/downloads/)."; exit 1; }
fi
MODELLO=""
[ -f _modello/config.json ] && MODELLO="--modello _modello"
exec .venv/bin/python -m verifiche_ocr --cartella "$DATI" $MODELLO
