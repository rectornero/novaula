# Contrary Quest: Netmasters 1 · «Il Faro» (sample chapter)

Godot 4.5.1 project of the course game for 1D/1E Informatica. Sample: Capitolo 4 «I numeri del Faro»
(binary, octal, hex, base conversions, colours, permissions). Design doc: https://claude.ai/artifact/EhWGrZmqKMdfiFcoaehY4E

- `data/capitolo4.txt`: the script (Italian). `[sezione]`, `CHI: battuta`, `> comando arg`, `* scelta => reazione +`.
- `scripts/`: map, VN, puzzles (`dati_puzzle.gd` generates fresh numbers per player), battle (`confronto.gd`), notebook.
- `strumenti/suoni.py`: synthesises all music, ambience, effects and keyboard voices (numpy + ffmpeg).
- `prove/bot.gd` (`-- --bot=SEED`) plays the whole chapter; `prove/foto.gd` (`-- --foto=DIR`) takes screenshots.
- Export: `GODOT=/path/to/godot strumenti/esporta.sh` writes `sito/giochi/netmasters-1/` (engine gzipped for the
  25 MiB Cloudflare limit; the HTML shell unpacks it with DecompressionStream).
- Art is stand-in (coloured shapes, «ritratto provvisorio»). Images come later through the Chrome integration, on Nero's go.
- Progress is saved only in the browser (`user://`, IndexedDB). No personal data.
