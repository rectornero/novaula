# Risultati · Docente (offline)

`risultati.html` is a single page that opens correction files (`*.ncr.json`, format in FORMATO.md) on the
teacher's PC. It has no network access (CSP `default-src 'none'`), loads nothing from outside, and keeps
everything in the browser's local storage: the opened works, the teacher's edits and the code ↔ name table.

Install: copy `risultati.html` (and FORMATO.md, for reference) to a folder on the PC and open it in Chrome or
Edge. Then «Apri correzioni…» or drag the `.ncr.json` files onto the page.

- Panoramica: every hand-in with section points and the proposed mark; how each question went.
- Consegne: one hand-in at a time with answer, right answer, why, worked steps, criteria for open questions,
  your points and notes. ← → move between hand-ins, ↑ ↓ between works. "Mostra solo errori" hides right answers.
- Items read by Claude (`auto: false`) show «Bozza IA, da confermare» until you confirm or change them.
- Nomi ↔ codici: type, paste or import `codice,nome` rows. Names never go into any file the page writes,
  except the CSV you export yourself.
- Altro: export/import your edits (no names), print all sheets, remove a work, «Cancella tutto».

Producing files: `verifica-online.js` turns online-test hand-ins into a correction file (closed items scored with
`sito/contenuti/verifiche/online/correzione.js`; open answers from a separate readings file). Student data never
goes in the repo or the shared project folder (Licensing, notes/2026-12-30-3e-correzione-ai.md).
