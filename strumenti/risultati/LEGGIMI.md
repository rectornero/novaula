# Risultati · Docente (offline)

`risultati.html` is a single page that runs on the teacher's PC. It has no network access (CSP `default-src 'none'`),
loads nothing from outside, and keeps everything in the browser's local storage: the opened works, the teacher's
edits and the code ↔ name table. Do not edit it by hand: edit `risultati.src.html` and run `node strumenti/risultati/build.js`,
which inlines `correzione.js`, `correggi-verifica.js` and the `spiegazioni-*.js` files.

## Correcting an online test (the normal way)
1. In Novaula, Area docente → Verifiche online → «⬇ Esporta per Risultati». The browser downloads
   `<verifica>.consegne.json` (codes only).
2. Open `risultati.html` in Chrome or Edge and drag that file onto it (or «Apri file…»). The closed parts are scored
   right there, with the key, and every answer gets its reason; open answers show their criteria and the model answer.
3. **Delete the downloaded `.consegne.json` after importing it.** The hand-ins in Novaula are deleted within 30 days
   (for the 3E test of 17 Dec 2026: by 16 Jan 2027).
4. Type or paste `codice,nome` rows in «Nomi ↔ codici». Mark open answers with the criteria or your own points,
   ← → between hand-ins, ↑ ↓ between works, «Mostra solo errori» to skip right answers, «F» marks a hand-in as done.

Only tests of the base type (like the 3E one) are scored for now; 5F/5G/1D/1E need their own adapter.

## Other files
- `FORMATO.md`: the `novaula-correction/1` format (any classwork). Any tool can write `*.ncr.json` files and Risultati
  opens them. No AI is used for corrections (Nero, 2026-12-30): closed parts are a fixed comparison with the key, and
  every score can be changed by the teacher.
- `verifica-online.js`: the same correction from the command line (`--export file.consegne.json --out f.ncr.json`).
- Altro menu: export/import your edits (no names), print all sheets, remove a work, «Cancella tutto».
Student data never goes in the repo or the shared project folder (Licensing, notes/2026-12-30-3e-correzione-ai.md).
