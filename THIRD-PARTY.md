# Third-party code and fonts in Novaula

Everything else in `sito/` was written for Novaula: the app by Claude for Nero, the lesson decks, homework, tests
and class materials by Claude on Nero's course plans, and the app icons by Claude (they carry Anthropic C2PA
content credentials). The only third-party images are the credited Commons photos listed below. The site loads nothing from other hosts except the school's Supabase project.

| File | What | License | Notice |
|---|---|---|---|
| `sito/vendor/supabase.js` | supabase-js 2.117.2 | MIT | `sito/vendor/supabase.LICENSE.md` |
| `sito/vendor/pdfjs/pdf.min.js`, `pdf.worker.min.js` | pdf.js (Mozilla) | Apache-2.0 | `sito/vendor/pdfjs/LICENSE` |
| `sito/vendor/pdf-lib.min.js` | pdf-lib (Andrew Dillon) | MIT | `sito/vendor/pdf-lib.LICENSE.md` |
| `sito/vendor/pyodide/*` (pyodide.js, pyodide.asm.js, pyodide.asm.wasm, python_stdlib.zip, pyodide-lock.json) | Pyodide 0.29.0, unmodified npm files, with CPython 3.13.2 inside | MPL-2.0 (Pyodide), PSF License (Python) | `sito/vendor/pyodide/LICENSE`, `sito/vendor/pyodide/PYTHON-LICENSE` |
| `sito/vendor/jscpp.js` | JSCPP 2.0.9 C/C++ interpreter with printf, pegjs, pegjs-util and lodash, bundled by `strumenti/codice/build.mjs` (one line of printf widened so `%c` accepts accented letters) | MIT | `sito/vendor/jscpp.LICENSE.md` |
| `sito/vendor/sqljs/sql-wasm.js`, `sql-wasm.wasm` | sql.js 1.17.0 (SQLite compiled to WebAssembly), unmodified npm dist files | MIT (sql.js); SQLite is public domain | `sito/vendor/sqljs/LICENSE` |
| `sito/vendor/codemirror.js` | CodeMirror 6 editor, Lezer parsers (Python, C++, HTML, CSS, JavaScript, SQL), one-dark theme, bundled by `strumenti/codice/build.mjs` | MIT | `sito/vendor/codemirror.LICENSE.md` |
| `sito/vendor/qrcode.js` | QR Code Generator (Kazuhiko Arase) | MIT | header of the file |
| `sito/fonts/atkinson-hyperlegible-*.woff2` | Atkinson Hyperlegible (Braille Institute) | OFL 1.1 | `sito/fonts/OFL.txt` |
| `sito/fonts/bricolage-grotesque-*.woff2` | Bricolage Grotesque | OFL 1.1 | `sito/fonts/OFL.txt` |
| `sito/fonts/dm-sans-*.woff2` | DM Sans | OFL 1.1 | `sito/fonts/OFL.txt` |
| `sito/fonts/jetbrains-mono-*.woff2` | JetBrains Mono | OFL 1.1 | `sito/fonts/OFL.txt` |
| `sito/giochi/netmasters-1/index.js`, `index.wasm.gz`, `index.audio*.worklet.js` | Godot Engine 4.5.1 web export template (unmodified, wasm gzipped for the 25 MiB file limit) | MIT (+ bundled third-party notices) | `sito/giochi/netmasters-1/godot.LICENSE.md` |
| inside `sito/giochi/netmasters-1/index.pck` | Oxanium, Nunito, JetBrains Mono | OFL 1.1 | `sito/giochi/netmasters-1/OFL.txt` |
| inside `sito/giochi/netmasters-1/index.pck` | DejaVu Sans Mono (unmodified, symbol fallback) | Bitstream Vera license / public domain | `sito/giochi/netmasters-1/dejavu.LICENSE.md` |
| `sito/contenuti/percorso/img/*.jpg`, `*.png` | 7 small reference photos and a logo from Wikimedia Commons, used in the Nuovo percorso decks | public domain, CC0, CC BY 2.0, CC BY-SA 3.0 (per file) | `sito/contenuti/percorso/img/CREDITI.md` + caption on the slide |
| `sito/img/orizzonti/*.webp` | Orizzonti sky backgrounds (dawn, night), AI-generated with Google Gemini (Nano Banana) from Claude's own text prompts, no third-party images as input | AI-generated, no third-party input; Google claims no ownership of the output; no copyright or licence claimed (register C10) | `sito/img/orizzonti/CREDITI.md` |

"QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

`node strumenti/audit-licenze.mjs` checks that every file in `sito/` is covered here or is Novaula's own work, that
each license file is present, that images carry provenance, and that no page loads code, styles or fonts from another
host. It runs on every push and pull request and each weekday morning (`.github/workflows/licenze.yml`).
Add a row here, and a rule in the script, before adding any new third-party file.
