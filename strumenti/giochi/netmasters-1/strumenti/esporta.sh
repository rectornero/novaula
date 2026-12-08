#!/bin/bash
# Esporta il gioco per il web in sito/giochi/netmasters-1/ e lo prepara per Cloudflare Pages:
# motore gzippato (limite 25 MiB per file; lo scompatta il fetch dello shell), niente PNG generati
# (le icone sono quelle dell'app, con credenziali C2PA, come vuole l'audit licenze).
# Uso: GODOT=/percorso/godot strumenti/esporta.sh
set -e
cd "$(dirname "$0")/.."
D=../../../sito/giochi/netmasters-1
mkdir -p "$D"
"${GODOT:-godot}" --headless --path . --export-release "Web"
gzip -9 -f "$D/index.wasm"
rm -f "$D/index.png" "$D/index.icon.png" "$D/index.apple-touch-icon.png"
sed -i 's#href="index.icon.png"#href="../../icons/icon-192.png"#; s#href="index.apple-touch-icon.png"#href="../../icons/apple-touch-icon.png"#' "$D/index.html"
ls -la "$D"
