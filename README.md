# Novaula

Piattaforma di classe: materiali, programma, compiti, verifiche, chat e sportello «Aiuto».
Sito statico (cartella `sito/`) + Supabase. Ogni commit `[release]` su `main` viene pubblicato su https://novaula.pages.dev (Cloudflare Pages). Le pull request che cambiano `sito/` hanno un'anteprima su `https://<ramo>.novaula.pages.dev`. Netlify non si usa più dalla 3.9.2.

- `sito/` — il sito pubblicato
- `setup.sql` — schema iniziale del database
- `aggiornamenti/` — aggiornamenti del database da eseguire nel SQL Editor di Supabase
- `SETUP.md` — guida all'installazione

Storico delle versioni: [CHANGELOG.md](CHANGELOG.md). Ogni modifica aumenta `VERSION` in `sito/app.js` e aggiunge una voce lì.
