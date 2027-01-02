# Novaula changelog

Every change to the app gets a new version here, newest first, and the same number goes in
`VERSION` at the top of `sito/app.js`, where it shows at the bottom of the home page and of Area docente.
Versions follow MAJOR.MINOR.PATCH: MAJOR when the way students or the teacher use the app changes,
MINOR for new features, PATCH for fixes. Each entry names any SQL in `aggiornamenti/` it needs.

## 3.28.1 (2 Jan 2027): check questions visible at home and for the teacher
- Nero (2 Jan 14:48, "Where do I see questions?"): the tappe (check questions) of a deck loaded only inside a
  class-hour study session, so at home and for the teacher they never showed. Now they always load. Without a session
  they don't block the next slide: each tappa opens once by itself when you move past its slide (or reach the last
  one), and a «⛳ Domande» button in the deck bar opens the next unanswered one at any time. Inside a session nothing
  changes (they still gate). Answers stay on the device, as before (progress marks only).
- Phones: the deck bar scrolls sideways instead of running off the screen (the PDF link was cut off).
- Licensing nit on 3.28.0: the stored «Continua» address must start with a single `/` or with `#/`, so a `//host`
  value can never point off-site.

## 3.28.0 (2 Jan 2027): Continue button, Docente opens on the class in lesson, shorter phone header
- Nero (2 Jan 14:26). **«▶ Continua»**: one button at the top of Lezioni that goes back to the last slide (normal
  view, same slide number) or to the relazione, per class, on this device only (localStorage `studio-dove`, kept 14
  days, no content, nothing sent).
- **Docente during lesson hours**: opening Area docente in a class's lesson hour (timetable + holidays) jumps once per
  lesson to «Studio in classe» for that class (`#/docente/studio/<class>`), where the count, help queue, cattedra
  turns, desks and points share one screen; «← Area docente» stays there and shows a «🧭 Ora in aula» shortcut.
  The monitor has «📚 Lezioni di <class>» so the class's lessons stay one tap away.
- **Phones**: shorter sky header, and the «← Porto» pill is hidden (the Novaula logo already goes home).
- Fix: the «A casa non serve il codice» note had pale text on a light card.
- SQL: no new objects; `aggiornamenti/2027-01-02-studio.sql` (still not run) now also clears `studio_sale` and
  `studio_letture` in `studio_fine_anno` (Licensing nit on 3.27.0).

## 3.27.0 (2 Jan 2027): daily goal, test lessons, help between desks, cattedra turns
- Nero (2 Jan 14:18-14:22), Licensing pre-check W1-W7. **Lessons for the next test**: the teacher marks topics in
  Lezioni («📝 Metti nella verifica»); students see «📝 Prossima verifica» and answer «Sono pronto?» (Lo so spiegare /
  Non ancora, only on their device). **Daily goal** (device-only): what I study (a lesson, «non ancora» first) and what
  I research; an unfinished goal comes back next time (continue or change); «Ci sei?» shows it. **Closing popup** in the
  last 5 minutes of the lesson hour or at «Fine»: goal reached?, what I understood, what is still unclear; it becomes a
  «🏁 Chiusura» part of the relazione, and «💾 Aggiungi e salva il mio file» downloads the relazione to reopen it on
  another PC with «📂 Apri il mio file».
- **Help between desks**: a student who finished a lesson can offer help on it (others see only the desk code and the
  lesson); «✋ Aiuto» first asks what was tried and where exactly the block is (device-only), then shows helper desks,
  and only then «Chiedi al prof», at most once every 20 minutes (checked on the server). The helped student gives the
  helper a point (once an hour per pair, three a day); Docente sees today's points per desk code, in code order, «non
  sono voti», deleted with the day. Requests to the teacher sit in a silent queue (only «Passa a vedere» beeps).
- **Turni alla cattedra** on Docente → Studio in classe: minutes per student, timer, who is on and who is next, skip,
  +1 min, «Svuota»; desks not reached come first at the next lesson (teacher's device only, 14 days at most). Queue,
  desks, points and turns hide on the LIM/fullscreen (W3). Privacy v10.
- SQL (same file, still to run): `studio_classi.verifica`, `studio_segna_verifica`/`studio_verifica`,
  `studio_segnali.aiuta`/`aiuto_at`, `studio_punti`, `studio_sale`, `studio_letture`, `studio_aiuto_offri`,
  `studio_aiutanti`, `studio_grazie`. Cache `classe-v83`.

## 3.26.0 (2 Jan 2027): Studio in autonomia, Lezioni tab, relazione del giorno
- Nero's ask (2 Jan): track independent study while he guides one or two students at a time. **Lezioni** replaces the
  Orizzonte tab (old `#/c/<id>/orizzonte` and `#/c/<id>/programma` links open it) and shows the class programme as
  before (same marine look, «La tua settimana» on top), so there is one lesson list: the Biblioteca shelf «Lezioni» is
  gone. After Nero's review of the first sample (2 Jan 14:04: "replicated lezioni", "the external progress bar is
  useless", "the optional study start makes it hard to say if everyone clicked") the outer progress bars and mission
  list were dropped and **starting the study session is required in class**: during that class's lesson hours
  (timetable in `orario.js`, holidays from `agenda.js`) or when the teacher switches on «Studio in classe» for today,
  lessons (in Lezioni and when a deck is opened directly for a known class) and the relazione open only after the
  student types the desk/PC code. At home and outside lesson hours everything opens freely, no session starts and
  nothing is sent («A casa non serve il codice»); a session still open when the hour ends closes itself (Licensing
  R1/R2). Teachers signed in are never asked.
  Traguardi (12 path traguardi plus three per lesson: 📘 tappe passed, 🛠️ exercises done, 🧭 lesson used in the
  relazione) sit in a folded card under the list, with unlock toasts. The old Orizzonte rules are now a PDF,
  `contenuti/orizzonti/il-gioco-dell-imparare.pdf`, linked from Lezioni together with «Il mio orizzonte», Codice dal
  vivo and Cerchi di idee. New `sito/studio.js` + `studio.css`.
- Decks (`contenuti/percorso/percorso.js`, only during a study session or with `?studio`): each slide needs a minimum
  reading time from its word count before «next», and **tappe** (easy multiple-choice questions, shuffled, with an
  explanation for every answer and «rileggi la slide N») gate the following part. The questions live in
  `contenuti/percorso/domande/<slug>.json`, listed in `domande/indice.json`. Sample: 1D/1E «I sistemi di numerazione»
  (5 tappe, 14 questions). Exercise sheets get «☐ L'ho fatto e ho controllato» on each exercise.
- Inactivity (Licensing pre-check S1-S9, notes/2027-01-02-studio-in-autonomia-pre-check.md): measured only on the device.
  After 5 minutes without input, «Ci sei?» asks the student to pick *riprendo / quaderno o fuori (15 min) / bloccato /
  pausa (5 min)*. If nobody answers within 3 more minutes, a single `assente` is sent with the desk code, and the code
  shows in large type on the screen. «✋ Aiuto» reaches the teacher at once. Area docente → **🧭 Studio in classe**
  shows the desks live (Realtime, no polling) with «Ci sono passato», a beep, per-class times, and how many desks have
  started today (with «In aula oggi», a number kept only on the teacher's device, it says how many are missing), and
  a switch to turn the study on for a class for the rest of today outside its lesson hours (`studio_accendi`). Rows are same-day
  only, the latest state per session.
- Traguardi can follow the student across PCs with a notebook key (three words + number, bcrypt, counts only; Nero's
  pick, 2 Jan). The teacher never sees them. Without the key they stay on the device.
- Diari: the **relazione del giorno** editor comes first. It has formatted text (bold, italic, lists, inline code,
  https links), code blocks with CodeMirror highlighting, pasted or uploaded screenshots (WebP, 1600 px), four
  template sections with a completeness bar, lessons used today, PDF (no author, title = date) and an HTML download
  for Classroom that can be reopened here, and a «🔎 Ricerca di oggi» section for web links (https only, title and note; Nero,
  2 Jan 14:15) gathered from all days into «📎 Materiale extra». It stays on the device (IndexedDB) and is never sent anywhere. The class
  diary stays below as «aggiornamenti veloci», and its entries now render `code`, ``` blocks, *italic* and numbered lists.
- SQL: `aggiornamenti/2027-01-02-studio.sql` (studio_classi, studio_segnali, studio_traguardi + RPCs, Realtime,
  teacher-only SELECT, end-of-day cleanup inside writes, `studio_fine_anno()`, and `studio_dati_ok()`, a shape check
  that lets saved traguardi hold only counts, bit strings, lesson slugs and traguardo ids, never free text). Until it
  runs, everything stays on the device. The relazione text boxes are taller (14 lines, 11 on phones, resizable).
  Privacy v9 adds the «Studio in autonomia» row (Licensing wording). Cache `classe-v82`.
## 3.25.5 (2 Jan 2027): «Attività» opens the slides, also on phones
- In Programma, the «Attività» chip of a Nuovo percorso lesson now always opens the slides in the normal slide view,
  even on a phone held upright (it used to switch to the scroll-down reading page there). The reading page is still
  one tap away with the Aa button, and the «Ripasso» phone icon still opens the phone version. Links shared outside
  the app behave as before. Service worker cache `classe-v78`. No SQL.

## 3.25.4 (2 Jan 2027): money counter no longer covers the class tabs on phones
- On a phone, the floating money counter («dock», bottom right) sat on top of the class section bar (Biblioteca and
  the tabs to its right). In class pages it now floats just above the bar, and the page gets extra bottom space so
  the last card isn't hidden behind it. PC and LIM are unchanged. Service worker cache `classe-v77`. No SQL.

## 3.25.3 (30 Dec 2026): privacy notice v8, no AI in corrections
- Nero decided (30 Dec, 12:00) that no AI is used for corrections. `privacy.html` v8 (Licensing wording): online-test
  answers are read and corrected only by the teacher, without AI tools; he downloads them, codes only, to his own
  computer, where closed questions are compared automatically with the key, offline, and the file is deleted after
  import. The «Anthropic (Claude)» supplier row is removed. Risultati docs say the same. No SQL.

## 3.25.2 (30 Dec 2026): online tests, «Esporta per Risultati»
- Area docente → Verifiche online: each test with hand-ins gets «⬇ Esporta per Risultati», a browser download of
  one JSON file (codes only: key, hand-ins, hint log) to open in Risultati, the offline teacher app in
  `strumenti/risultati/`, which scores the closed parts on the teacher's PC with a reason for every answer and lays
  out the open answers next to their criteria. Nothing is uploaded anywhere (Licensing, note 2026-12-30). No SQL.

## 3.25.1 (30 Dec 2026): privacy notice v7, online tests
- `privacy.html` v7 (Licensing wording, note 2026-12-30-3e-correzione-ai): the «Verifiche online» row now says open
  answers, with the anonymous code only, may get a first reading by an AI assistant (Claude, by Anthropic) that
  proposes a comment; the mark is always the teacher's, and anyone who prefers not can tell the teacher.
  New «Fornitori tecnici» row for Anthropic (Claude). No SQL.

## 3.25.0 (30 Dec 2026): Materiali, four student-voice study guides (3E, 5F, 5G, 1D/1E)
- Nero asked on 21 Dec for more free-study materials like the 5G Kotlin diary, one per class. Each is a fictional
  student's notes on the Google searches, dead ends and fixes that led to a real result, with every concept explained
  from basics. HTML + PDF, self-contained (inline screenshots, repo fonts), notebook look, light and dark, phone layout:
  - 3E TPSI `sito/contenuti/sito-con-il-blocco-note.*`: «Il mio primo sito, solo con il Blocco note». A valid,
    responsive HTML + CSS page from Windows Notepad alone: `index.html.txt`, ANSI mojibake vs UTF-8, a wrong CSS path
    found with F12, Flexbox, `viewport` and a media query, the W3C validator.
  - 5F GPOI `sito/contenuti/gita-con-il-foglio-di-calcolo.*`: «Ho pianificato la gita con un foglio di calcolo». WBS,
    CPM forward and backward pass, slack, critical path, working-day dates with holidays and a Gantt chart by
    conditional formatting in LibreOffice Calc (Italian function names and «;», `$` references, Err:522, `#N/D`),
    checked against the Panificio Rossi example from the reticoli deck.
  - 5G TPSI `sito/contenuti/prima-api-rest.*`: «La mia prima API REST, senza installare niente». PyPI's JSON API
    from the address bar, the DevTools console (`fetch`, Promise, `await`, status codes, headers, CORS, query strings)
    and a small page built in Codice dal vivo; why writing needs a token, without making one.
  - 1D/1E Informatica `sito/contenuti/primo-gioco-python.*`: «Il mio primo gioco in Python: indovina il numero». Eleven
    versions in Codice dal vivo: string vs number, `int()`, `random`, `while`, IndentationError, ValueError and
    `isdigit()`, counting attempts, «vuoi rigiocare?».
- Everything was really run: Chromium and the Nu validator (3E), LibreOffice Calc 24.2 in Italian (5F), curl and
  Chromium against pypi.org (5G), Codice dal vivo's Pyodide 3.13 and local Python 3.13 (1D/1E). Outputs and error
  messages are quoted verbatim.
- Needs `materials` rows at release: classes `3g`, `5f`, `5g`, `1d`, `1e` (SQL in
  `aggiornamenti/2026-12-21-materiali-diari.sql`). Cache `classe-v74`.

## 3.24.0 (21 Dec 2026): Laboratorio, tools to explore on your own
- New **🧪 Laboratorio** shelf in every class's Biblioteca: interactive explorers for free study, opened in a new tab
  at `contenuti/laboratorio/` (filtered by class, every tool open to all). No quizzes, no scores, no checks: students
  change inputs and watch the consequences, with a "Prima di cominciare" card that explains the idea from zero and
  "Cose da provare" prompts whose explanations open with a tap. Nothing is saved or sent; no network requests.
- 1D, 1E: **💡 Il banco dei bit** (bases 2/8/10/16, carry, shifts, overflow, two's complement, repeated division,
  a byte as character/grey/percentage; also 3E), **🔌 Il banco della logica** (gates, live truth tables, two-gate
  chains, pin a column to compare and discover De Morgan), **🔐 La stanza dei cifrari** (Caesar with a rotating
  strip, Vigenère, breaking Caesar by letter frequencies, why AES is different).
- 3E: **⏱️ La sala d'attesa della CPU** (FCFS, SJF, SRTF, Round Robin, priority; Gantt, waiting and turnaround
  times, ready queue step by step), **📄 Pagine e cornici** (logical to physical addresses, FIFO/LRU/Optimal page
  replacement, Belady's anomaly), **🔢 Numeri con la virgola** (IEEE 754 float bits, why 0.1 is not exact, ∞, NaN).
- 5F: **🏗️ Il cantiere del progetto** (activity table → AoN network, forward/backward pass, critical path, Gantt
  with slack, PERT with probability of finishing by a date), **⚖️ Il punto di pareggio** (break-even chart and
  "what if" comparisons; examples from the decks).
- 5G: **🔑 Quanto resiste una password** (combinations, entropy, attack times, weak patterns, SHA-256 avalanche,
  salt), **🗝️ RSA in miniatura** (keys from two small primes, extended Euclid, encrypt, sign, factor n),
  **🌐 Il quartiere delle reti** (IPv4 bits and mask, network/broadcast/hosts, subnets, private ranges, same network?).
- More: **🎨 La tavolozza dei pixel** (RGB and hex, a 16×16 image as numbers, image sizes; 1D, 1E, 3E),
  **📦 Il viaggio di un pacchetto** (packets, routers and routing tables, TTL, NAT, broken links, loss and resend;
  1D, 1E), **🎵 Il suono in numeri** (sampling, bit depth, Nyquist and aliasing, file sizes, listen; 3E),
  **🧱 La scatola del CSS** (box model, content-box vs border-box, Flexbox playground with generated CSS; 3E),
  **🧯 La mappa dei rischi** (P × D matrix, responses and residual risk; 5F), **🧑‍🤝‍🧑 Quanti fili in una squadra**
  (communication lines, team structures, Brooks's law model; 5F), **🎟️ Dentro un token (JWT)** (build, sign, tamper,
  expire, alg none; 5G), **💉 Il laboratorio delle iniezioni** (SQL injection and XSS in a safe simulation, with
  parametrized queries and escaping; 5G). 19 tools in all.
- Licensing audit rule `lab` for `contenuti/laboratorio/`. No SQL. Cache `classe-v73`.

## 3.23.1 (21 Dec 2026): sturdier «Indovina il numero» example
- Codice dal vivo: the Python example «Indovina il numero» no longer stops with a ValueError when the player types a
  word (for example «cinquanta»): it asks again for a number written with digits. Cache `classe-v72`.

## 3.23.0 (21 Dec 2026): Codice dal vivo grows: SQL, turtle drawings, saved programs
- **SQL** as a fourth language (SQLite in the browser, sql.js): queries run on a sample «Biblioteca» database (tables
  Autori, Libri, Copie: real books and authors, invented inventory) that starts fresh at every ▶ Esegui; results come
  as tables, INSERT/UPDATE/DELETE say how many rows changed, errors get an Italian hint (missing table, text without
  quotes…). A script that starts with `-- database vuoto` gets an empty database for CREATE TABLE practice.
- **Turtle drawings in Python**: `import turtle` (or `tartaruga`, with Italian names like `avanti`, `sinistra`)
  draws on an animated canvas next to the console, with speed, colours, fill, circles, dots and text; ⬇ PNG saves the
  picture.
- **💾 Salva**: programs saved with a name on the device («I miei programmi» in the menu, up to 50 per language,
  delete from the same menu). Still nothing leaves the device.
- **A− / A+** text size (for the LIM, remembered) and **⛶** full screen.
- Errors with a line number get a «↪ Vai alla riga N» button that selects that line in the editor.
- C: `%ld`, `%lf`, `%lld` now work in printf/scanf; `struct` (not supported by the interpreter) gets a clear message.
- 15 new examples: 3 turtle, dictionaries, recursion (Python); recursion, strings, matrices (C); 7 SQL lessons.
- New third-party files: `vendor/sqljs/` (sql.js MIT, SQLite public domain) and the SQL mode of CodeMirror (MIT).
  No SQL on Supabase. Cache `classe-v71`.

## 3.21.0 (21 Dec 2026): Codice dal vivo, a code playground
- New page `codice/` (button «💻 Codice dal vivo» on every class's Orizzonte tab): students write and run code
  in the browser, with nothing to install and no account. Three languages: **Python 3.13** (Pyodide, with `input()`
  answered in the console as in a real terminal), **C and C++** (JSCPP, a teaching interpreter that covers stdio,
  math, string, cin/cout; data for scanf/cin go in a «Dati in ingresso» box), and **HTML + CSS + JavaScript** (three
  tabs, live preview that refreshes as you type, the page's console.log and errors shown under it).
- Errors come with a line in Italian that says what probably went wrong (missing colon, undeclared variable, empty
  input…). ⏹ Ferma stops endless loops; a program that floods the console is stopped on its own.
- Esempi (starter programs in Italian), 📂 Apri and ⬇ Scarica files, 🔗 Link that puts the code itself inside the
  address (the `#` part never reaches a server), so a teacher or a classmate can share an exercise.
- No personal data: the code is kept only in the browser's local storage on that device; nothing is sent to Novaula
  or anyone else. Student HTML/JS runs in a sandboxed frame that cannot reach Novaula's storage. Everything is
  self-hosted (Pyodide ~12 MB, downloaded once on first use of Python; CodeMirror editor; JSCPP), licenses in
  `THIRD-PARTY.md`. `sito/_headers` turns on cross-origin isolation for `/codice/*` only (needed for interactive
  `input()`; Safari falls back to the input box). Bundles rebuilt with `strumenti/codice/build.mjs`. No SQL.
  Cache `classe-v69`.

## 3.20.0 (17 Dec 2026): three money counters in one card, switched with ↻
- Back: **📅 Today**, the daily income counter (month pay / Mon–Fri days of the month, weekday holidays included, as
  in the daily push). It rises from the first to the last lesson of the day, then shows the day's cheer, the coin
  rain and the month's piggy-bank coins, like the old end-of-day gold card.
- The three counters (Today, At school, Always on) now share one card: the ↻ button on the card shows the next one
  that is on, and the choice is remembered. In the dock on other pages, tapping the counter does the same.
- Fix: a counter switched off disappears at once (its card stayed on screen until a reload, because the card's own
  `display` beat the `hidden` attribute). Cache `classe-v68`.

## 3.19.0 (17 Dec 2026): money counters, switchable and always on
- Two live wage counters for the teacher replace the end-of-day gold card, on top of the home page and Area docente,
  shown all day: **At school** (gold, the month's pay earned by lesson hours; it ticks only during lessons and skips
  weekends, the Ponte dell'Immacolata, the Christmas and Easter holidays, national holidays and the summer, from the
  2026/27 Lazio list at the top of `sito/paga.js`) and **Always on** (night green, the month's pay spread over every
  hour of the month, never stops). Side by side on PC and LIM, stacked on the phone. Coin rain once a day after the
  last lesson. Built from the UI office's PR #67 (never released).
- Each counter has its own switch above the cards (🏫 At school, 🌍 Always on), remembered on the device.
- 📌 On every page: on every other screen the counters that are on stay ticking in a small dock at the bottom right
  (tap to open the full cards). Its × hides the dock at once, for example before projecting on the LIM; the switch
  on the home page brings it back.
- All computed on the device: the pay comes from `teacher_wage_today()` at most once every 30 days and is cached; the
  per-second tick makes no network requests and pauses on hidden tabs. No SQL; the daily wage push is unchanged.
  Cache `classe-v67`.

## 3.18.1 (17 Dec 2026): short links for the online tests
- `sito/_redirects` (Cloudflare Pages) adds a short link for each real online test, easy to write on the board:
  `novaula.pages.dev/v/<class>-<3 random characters>` (1D, 1E, 3E, 5F, 5G). Temporary 302 redirects to the
  secret-hash pages; the random part keeps the tests from being guessed by class name alone. No SQL.

## 3.18.0 (15 Dec 2026): online tests for 1D, 1E and 5G
- Same format as the 3E and 5F online tests: two balanced versions assigned at random, interactive exercises,
  paid hints (one per item, half its points, never below 0), a recap PDF with self-checks, students type only the
  anonymous code from the teacher's paper table. New shared engine «a sezioni» (`sezioni.js`, `sezioni-ui.js`):
  cards to drag into groups, multiple choice, base conversions with the working grid, Calc or Python code with gaps,
  truth tables, steps to put in order, numeric answers, open questions. Area docente shows each hand-in item by item.
- 1D «Il computer, i numeri binari e Calc» (parts of the computer, bit and byte, decimal and binary, Calc formulas);
  1E «Numeri, logica e sistema operativo» (bases 2, 8, 16, truth tables, software, the operating system);
  5G «Sicurezza informatica» (attacks, the six principles, defences, brute-force counts, SQL injection and XSS in
  Python, big data). Simulazioni with solutions on each class page; the real tests are at secret links, with hand-ins
  closed until the teacher opens them. Keys: `aggiornamenti/2026-12-15-verifica-1d-chiave.sql`, `-1e-`, `-5g-`.
  Builder `strumenti/verifiche-online/build-sezioni.js`. Cache `classe-v65`.

## 3.17.1 (15 Dec 2026): clearer 3E and 5G day-one slides
- The 3E and 5G day-one decks explain Linux, server, browser, bit and web services on the slides themselves, not only
  in the speaker notes (Licensing's note, rule: never mention a concept without explaining it). Cache `classe-v64`.

## 3.17.0 (15 Dec 2026): the Orizzonti method in every class, and a new look
- New look (redesign thread, PR #80, merged here): the home is now a full-screen sky over the sea (dawn by day,
  starry night in dark mode, art made with Gemini Nano Banana), and the classes are boarding passes on a dark sea.
  Class pages open under a wide sky header, and their sections sit in a sea-blue deck bar that becomes a bottom dock
  on phones. New palette: sea ink, dawn sky, sun gold, coral. The teacher area is unchanged.
- Nero's January 2027 shift to student-led learning (plan: https://claude.ai/artifact/7gvVgerqeaPLmsYd5tXQ3z).
  Started as a 1D/1E sample; Nero asked at 08:50 UTC to "restructure it completely" (Area docente unchanged), so every
  class now gets the new tabs (`CLASSI = null` in orizzonti.js; a list brings back a sample). 3E, 5F and 5G also show
  the credito scolastico table (d.lgs. 62/2017 allegato A, top of band only with condotta ≥ 9, L. 150/2024) on the
  Orizzonte tab and the printable page. Home shows an Orizzonti banner and a tag on each class card. The tabs: **Orizzonte** (the game in simple words, the horizon motto, marks as a goal each
  student chooses and proves, what to do when stuck, and the printable A4 page «Il mio orizzonte», filled by hand,
  nothing saved), **Diari** (open, unsigned project logs: tried / found / built / wondering / dropped / stuck; only
  the holder of the diary's random word key can write), **Biblioteca** (search plus shelves for the existing
  lessons, class book, materials and tests, all untouched, and pages written by the class: unsigned, anyone can
  improve them, every version kept, the teacher can hide one), then Aiuto and Chat. Old routes still work and sit
  under Biblioteca. New files `sito/orizzonti.js`, `sito/orizzonti.css`.
- LIM tools (`lim.js`): new «Cerchi di idee» tab draws random groups by register number (never names), group
  size 2 to 8, skips absent numbers, links to the timer; nothing saved. Also opens from the Orizzonte tab.
- No marks, goals or names are stored. Text boxes refuse emails and phone numbers and remind not to write names.
- Licensing conditions (audit `management/licensing/audits/2026-12-15-pr79-orizzonti.md`), built with the
  recommended class-only option while Nero decides C1 on the desk: diaries and class pages are read only with a
  «parola della classe» the teacher sets on the Orizzonte tab (no table SELECT for anon, reads through RPCs);
  «⚑ Segnala» on diaries, entries, pages and single versions hides them until the teacher looks; the teacher can hide
  any single page version; hidden items are deleted after 30 days and everything from before 1 September of the
  current school year is no longer read and is deleted inside writes (no cron), plus `orizzonti_fine_anno()` to run
  by 31 August; C4 wording and the CC BY-SA 4.0 line on every writing screen; keys and class word as salted bcrypt.
  privacy.html v6 has a section on text written by the class. Re-check fixes: a page is shown only through a
  visible version (never the page row's own text), class word at least 8 characters, «Esci da questo dispositivo»
  clears the class word and diary keys on shared PCs.
- `aggiornamenti/2026-12-15-orizzonti.sql` (NOT run yet, after Licensing + a DB backup; tested twice on a local
  Postgres 16): tables orizzonti_classi, orizzonti_diari, orizzonti_voci, biblioteca_pagine, biblioteca_versioni and
  their RPCs, per-class rate limit. Until it runs, diaries and pages stay on the device with examples, an
  «Anteprima» notice and the class word «orizzonte»; the page switches to the database by itself once the tables
  exist. Service worker cache `classe-v63`. Released together with 3.16.0 (5F online test) in one Cloudflare release.
- Day-one decks, one per class (HTML player + PDF, in `contenuti/orizzonti/`): 1D/1E «il primo giorno», 3E
  «esploratori» (IT exploration), 5F «al comando», 5G «costruttori» (building apps and games by oneself). The 6 is
  framed as a brave choice («Il 6 è un eroe che vuole viaggiare»), on Nero's word of 15 Dec. Materials rows:
  `aggiornamenti/2026-12-15-orizzonti-primo-giorno.sql` (inserts only).

## 3.16.0 (15 Dec 2026): a 5F online test built on a Project Charter: WBS, PERT, CPM and Gantt
- Nero asked on 15 Dec for an online test per class in the 3E format (interactive parts, paid hints, recap sheet,
  two versions), 5F first: "with deliverables, starting from the Project Charter and activities… Gantt, PERT, CPM,
  WBS, to be built on that". The student gets a signed Charter and the activity table, then builds:
  - the WBS: drag each activity under the deliverable (work package) it produces; codes 1.1, 1.2… appear by themselves;
  - PERT: the expected duration of the one uncertain activity, then the activity-on-node network, drawn by tapping two
    nodes for each arrow (nodes can be dragged into place);
  - CPM: ES, EF, LS, LF and slack per activity, project length and critical path;
  - the Gantt: one bar per activity, drawn and dragged on a day grid.
  Plus two open questions (a delay against the slack, and one on why or how). 40 points, mark = points ÷ 4.
- Scoring is automatic for everything but the open questions, with carried-forward errors: a wrong but whole expected
  duration is also tried in the CPM and Gantt, and the higher score counts. Network: arrows right minus arrows wrong.
- Same engine as the 3E test: `verifica.js` hands project tests (`tipo: "progetto"`) to the new `progetto.js`
  (calculations, scoring, hints) and `progetto-ui.js` (student parts and the teacher's detail in Area docente →
  Verifiche online). Hints keep the same price rule and the same `verifica_aiuto` function; no new SQL.
- Live: the simulazione (`contenuti/verifiche/online/5f-simulazione.html`, two cases), its recap sheet
  `5f-ripasso.pdf`, and the real test at its secret link (two other cases, no solutions in the page; Nero, 15 Dec:
  "Now! With the new release"). Its key goes in the database with `aggiornamenti/2026-12-15-verifica-5f-chiave.sql`
  (teacher-only, read by `verifica_aiuto` for hints); hand-ins stay closed until Nero opens them in Area docente.
  Service worker cache `classe-v61`.

## 3.15.1 (14 Dec 2026): base 8 and 16 in the 3E online conversions
- Nero chose on 14 Dec to add octal and hex now that the workspace handles any base. Each version (real test and
  simulazione) keeps four binary conversions and swaps two: version A has base 10 → 8 and 16 → 10, version B has
  base 10 → 16 and 8 → 10. Same level, as in the 3E numerazione deck; the recap paper already covers both.
- `aggiornamenti/2026-12-14-verifica-3e-chiave.sql` regenerated with the new key and hints (still to run after
  `2026-12-14-verifiche-aiuti.sql`). Keys in PDF updated in the shared folder. Service worker cache `classe-v60`.

## 3.15.0 (14 Dec 2026): online tests get a calculator, conversion workspaces, paid hints and a recap paper
- Nero asked on 14 Dec. The 3E simulazione and the real test page (same secret link, still closed) now have:
  - a calculator (🧮, bottom right): + − × ÷ and brackets, keyboard too, no `eval`;
  - a workspace under every conversion, which the student fills: a division ladder for base 10 → base b (more rows
    than needed, so it doesn't give away the length) and a three-row table for base b → base 10 (power b^n, its value,
    the digit), one column per digit. Any base works (A–F for 16). The workspace gives no points;
  - one hint «💡» per question, costing half of that question's points (conversion, multiple choice, code blank −0.5;
    Gantt −2, on the Gantt's points; open question −2); a question's points never go below zero.
- Shared scoring in `sito/contenuti/verifiche/online/correzione.js`, used by the simulazione, the marking page and
  `strumenti/verifiche-online/build.js` (which also writes every hint from the solutions; open questions have a
  hand-written `spunto`). Conversions in `3e-dati.js` are now a list of `{ x, da, a }`.
- In the real test the hint text is not in the page: `verifica_aiuto` (new, `aggiornamenti/2026-12-14-verifiche-aiuti.sql`)
  returns it only while hand-ins are open and records code + question in `verifiche_online_aiuti` (no names, teacher
  reads and deletes, cleared with the hand-ins and after 30 days). Then `aggiornamenti/2026-12-14-verifica-3e-chiave.sql`
  updates the key with the hints. Run both after the release, in that order.
- Marking page: hints used per code (server record plus what the page sent), deducted automatically, open-question
  points typed by the teacher minus the hint cost, the student's workspace shown in one line, and codes that asked
  for hints without handing in are listed.
- Recap paper `sito/contenuti/verifiche/online/3e-ripasso.pdf` (8 pages, source `strumenti/verifiche-online/ripasso-3e.html`):
  everything the test asks, with a «Controlla» check after each part and solutions at the end; linked from the
  simulazione.
- Service worker cache `classe-v59`.

## 3.14.0 (14 Dec 2026): 5G Materiali, «La mia prima app Kotlin, senza Android Studio»
- Nero asked on 14 Dec for a 5G example document: a student's notes on the Google searches that led to a first
  Kotlin app on a lab PC with no Android Studio or Gradle. New `sito/contenuti/kotlin-senza-android-studio.html`
  (+ `.pdf`, printed from the page): eight searches in order, the dead ends (Android Studio zip in the lab, online
  APK builders, MIT App Inventor), Kotlin Playground for the logic (and why `import android...` fails there), then a
  hand-written 10-file project built to an APK by GitHub Actions, installing it on the phone, and Codespaces as plan B.
  Every concept is explained; notebook look, light and dark, phone layout.
- The code is real: the project was built on GitHub Actions on 14 Dec (AGP 9.4.0 with built-in Kotlin, Gradle 9.9.4,
  Java 21, compileSdk 36, minSdk 24: BUILD SUCCESSFUL in 1m 27s) and the Playground snippets were run with kotlinc 2.5.0.
- Shown in Materiali for 5G through a `materials` row (class `5g`, url + pdf_url), added after the release. No SQL file.
- Licensing cleared it on 14 Dec (`management/licensing/audits/2026-12-14-pr75-kotlin.md`): the GitHub account is
  optional (Kotlin Playground needs none) and students are told to keep their e-mail private in commits.
- Service worker cache `classe-v58`.

## 3.13.0 (10 Dec 2026): online tests are handed in, with the code only
- Nero chose the route on 10 Dec: answers reach Novaula's database under the anonymous code, nothing else.
  `aggiornamenti/2026-12-10-verifiche-online.sql` adds `verifiche_online_finestre` (one row per online test: title,
  hand-in window, the key, teacher-only) and `verifiche_online` (test, code, version, answers, times; no IP, no
  device data, no names). Students write only through `verifica_consegna`, which checks the window, the code
  format, the size and at most 3 hand-ins per code. Only the teacher reads and deletes.
- `aggiornamenti/2026-12-10-verifica-3e-chiave.sql` adds the 3E test and its key (run after the first file).
- Area docente › «📝 Verifiche online» (`consegne.js`): open hand-ins for 1 or 2 hours, close them, the
  student link, each hand-in next to the key with the closed parts already scored (the Gantt drawn against the
  solution), the open answers with the marking guide and points that are not saved, print one hand-in, and
  «Voti registrati: cancella» with a confirm. Area docente asks to delete hand-ins older than 30 days. No cron.
- The real 3E test page is on the site at a secret name, without solutions. Hand-ins stay closed until the
  teacher opens them. Open questions now warn «non scrivere nomi». Privacy page v5 has a «Verifiche online» row.
- Novità entries for 3.12.0 and 3.13.0. Licensing conditions: `management/licensing/audits/2026-12-10-pr73-verifiche-online.md`.
## 3.12.0 (10 Dec 2026): online tests, first one the 3E simulazione
- New `sito/contenuti/verifiche/online/`: a test that students do in the browser. `verifica.js` + `verifica.css`
  draw it from the data in the page: conversions, multiple choice (options shuffled per student), HTML/CSS
  complete-the-code blanks, process scheduling with an interactive Gantt (tap a cell to place a bar, drag to extend,
  drag the edges to resize, × to remove, red warning when two processes share a time unit) and open questions.
- Students type only the anonymous code from the teacher's paper table, never a name (letters and digits only).
  The version (A or B) is picked at random. Answers stay in the browser until the test is finished.
- `3e-simulazione.html`: the 3E practice test, with different data from the real one. It sends nothing; «Correggi»
  marks everything except the open questions, shows the right Gantt under the student's one and the guide for the
  open questions, then offers the other version. `scheduler.js` computes FCFS, SJF with and without preemption and
  Round Robin with the conventions of the «Processi e scheduling» slides.
- The two real 3E versions (A: FCFS + SJF with preemption; B: SJF without preemption + Round Robin) and the
  Italian correction keys are built by `strumenti/verifiche-online/build.js` from `3e-dati.js`. The real test is not
  on the site yet; handing it in online waits for Licensing.
- Verifiche tab: a test whose simulazione is an HTML page shows «Simulazione online». No SQL in the repo; the
  3E test row is added in the database after the release.
## 3.11.0 (8 Dec 2026): course game sample, Netmasters 1 «Il Faro»
- New `sito/giochi/netmasters-1/`: a playable sample chapter of the 1D/1E course game «Contrary Quest: Netmasters»
  (Godot 4.5.1, web export). Capitolo 4 «I numeri del Faro»: a 2D map of Portoluce, visual-novel dialogue with
  keyboard-click voices, about 30 real exercises on binary, octal, hexadecimal, base conversions, #RRGGBB colours and
  Unix permissions (fresh numbers for every player, targeted hints for typical mistakes, a worked example after 3
  tries), 3-option choices, a knowledge-based battle and a notebook that explains every concept from zero. Music,
  ambience and voices are synthesised in code. In-game keypad, so phones never open their keyboard.
- The engine ships gzipped (9 MB instead of 38 MB, under the 25 MiB Cloudflare file limit) and the page unpacks it.
- Progress stays in the browser only. Art is stand-in until images are made. Not linked from the app yet.
- Licence register: Godot (MIT), Oxanium, Nunito, JetBrains Mono (OFL), DejaVu Sans Mono; new audit rules. Licensing
  cleared it (8 Dec: no Battle Network terms, own art and audio). No SQL.
## 3.10.1 (8 Dec 2026): offline handwriting tool for tests (Verifiche OCR)
- New teacher tool in `strumenti/ocr/`, outside the site: it runs only on the teacher's PC (127.0.0.1, network
  blocked in-process, launchers for Windows and macOS/Linux), with an Artache-branded Italian interface.
- From the blank test (PDF or images) and a stack of phone photos it straightens each photo, recognises the page,
  splits the stack into one paper per student, reads the name only in memory to propose the code from the teacher's
  name → code list (the teacher confirms every match), blanks the name zone, finds the handwritten parts and writes
  a PDF per code: the printed pages as they are, with typed answers in place of the handwriting and
  `[lost in translation]` where the reader was unsure. Shuffled answers per question, «Cancella verifica».
- Reading engine: manual, or TrOCR (MIT) offline once installed. No AI correction and no marks.
- Licensing cleared the design with conditions (no names on disk, list in memory only, PDFs stay on the PC) and
  reviews the PR before the first real run. Tests use synthetic handwriting only. The site itself is unchanged. No SQL.

## 3.10.0 (8 Dec 2026): phone lessons for 5F GPOI
- Every 5F GPOI lesson of the Nuovo percorso (39) now has a phone version in `sito/contenuti/telefono/`: a lesson page
  rewritten for a narrow screen (short «tappe», small graphs, worked examples, «Controlla di aver capito») and its own
  exercise page with tap-to-answer exercises and solutions (progress only in the browser's localStorage). Written
  from the content-checked decks, on the model Nero approved on 7 Dec (`gpoi-wbs`).
- Programma: a «Ripasso» chip next to each lesson that has a phone version (`TELEFONO` list in `app.js`; no SQL).
- `strumenti/telefono/controlla.js` checks the phone pages (360 px width, links, JS errors, every exercise solvable).
- 5G, 3E and 1D/1E follow, one release per class. Licensing cleared it (full credits for the Pascal and Drucker
  quotes, also fixed in the two decks). No SQL.

## 3.9.3 (7 Dec 2026): class books 5F v1.6, 5G v1.7, 3E v1.6, 1D/1E v1.5
- Class books: 28 more chapters rewritten with a running case, 7 to 10 worked examples, more definitions and 3 new
  exercises each (5F startup-pmi, analisi-mercato, ict-lean, avvio-progetto, gantt, officina-cpm, rischi-controllo,
  business-plan, sviluppo-prodotto, progettazione-prodotto, test-avviamento; 5G android-layout, android-intent,
  orientamento, password-hash, tls, wireshark, forense; 3E html, computer-vision, suono, progetti, software,
  responsive; 1D/1E flowchart, c-io, python-selezione, ergonomia).
- Both passes of the 7 Dec slide content check are carried into the books (about 75 small fixes: e.g. the business-plan
  cash formula, the CWE Top 25 2025 table, the interpreter syntax-error wording, `ping 127.0.0.1`). Suggestions the
  check left open for Nero are not applied. Licensing cleared it. No SQL.

## 3.9.2 (7 Dec 2026): Cloudflare only, Netlify retired
Nero decided to stop using Netlify. Novaula now lives only at https://novaula.pages.dev.
- Production stays as before: a commit titled `Novaula X.Y.Z [release]` on `main` publishes to Cloudflare Pages.
- Pull request previews move from Netlify to Cloudflare (`cloudflare-preview.yml`): every PR that changes `sito/` gets
  `https://<branch>.novaula.pages.dev`, linked in one comment on the PR.
- The old novaula.netlify.app gets one last deploy (folder `netlify-addio/`): every address redirects to the same page
  on pages.dev, and a farewell service worker clears the old installed app and moves open tabs over. After that
  Netlify never builds again.
- Privacy page version 4: Cloudflare is the host; Netlify only redirects the old address until it is closed.
- CLAUDE.md, README and SETUP describe the Cloudflare-only flow. No SQL.

## 3.9.1 (7 Dec 2026): class books 5F v1.5, 5G v1.6, 3E v1.5, and roomier exercise slides
- Class books: 13 more chapters rewritten with a running case, 7 worked examples, more definitions and 3 new
  exercises each (5F processi, costi e preventivi, certificazioni, sicurezza; 5G web security, ping, socket, Kotlin,
  pubblicazione, XSS/CSRF, OAuth/JWT/passkey; 3E debugger, sistema operativo). 5G ch. 32 fact fix: foto.example and
  bacheca.example are different sites. 1D/1E unchanged (v1.4). Licensing cleared both parts.
- Exercise slides (Nuovo percorso): Nero found them cramped. Quiz answers in narrow columns now stack one per row
  instead of a 2x2 grid (no more words split mid-word or spilling off the slide), with slightly smaller buttons;
  long matching and ordering lists use lower rows. `strumenti/percorso/stretti.js` lists crowded exercise slides
  (227 before, none visibly crowded after). No SQL.

## 3.9.0 (5 Dec 2026): declutter, and Orario one tap away
Nero asked to retire the scheduling features that got in the way and to make the timetable easier to reach.
Nothing is deleted from the database (no SQL needed); the old tables simply stop being shown.
- Orario: a blue "📅 Orario" button in the top bar on every page (teacher only), the short address `#/orario`,
  and a home-screen shortcut (long-press the installed app icon). New "🖥️ LIM" toggle on the Orario page for a wide,
  big-type view, remembered per device. Fixed a stray "null" printed under the live lesson card.
- Retired the teacher's "La tua giornata" checklist (home and Agenda page). Agenda keeps the calendar, colloqui,
  student suggestions and Classroom links.
- Retired the Compiti tab and the automatic homework schedule (sheets released two weeks after a topic was marked
  done). Old `#/c/<id>/compiti` links open Programma. The `assignments` table is untouched.
- Test dates: the "Verifiche della settimana" boxes, the students' countdowns and revision plan, and the date
  proposals in Piano valutazioni are gone. That page is now "Stampa verifiche" (copies without names, email to the
  cartoleria). Students see a test's date only once it is done; the teacher still sets dates in the Verifiche tab.
- Retired the weekly "Riepilogo" box (`riepilogo.js/.css` removed; the weekly summary was cancelled on 2026-11-29).
- Service worker cache classe-v51.
- Licensing cleared the release (audit 2026-12-05-3.9.0).

## 3.8.3 (5 Dec 2026): the next tier of book chapters
Third content-quality pass on the class books (chapters that had 3 worked examples). No SQL needed.
- 13 chapters rewritten: 5F ch. 9, 17, 24, 27 (Officine, still workshop-shaped), 18, 34; 5G ch. 12-14 (SOAP, REST and
  REST client now follow one school-library service) and 28; 3E ch. 16 and 35; 1D/1E ch. 2.
- The 5F Officine now follow the same MerendaGo team and prices in every chapter (ch. 21 aligned).
- Books: 5F, 3E and 1D/1E version 1.4, 5G version 1.5 (12.6-16.3 MiB). Licensing cleared them.

## 3.8.2 (4 Dec 2026): more book chapters reworked, lighter files
Second content-quality pass on the class books, weakest first. No SQL needed.
- 17 more chapters rewritten (5F ch. 11, 13, 14, 28, 37; 5G ch. 9, 21, 26, 27, 29, 36; 3E ch. 17, 19, 23, 26, 28;
  1D/1E ch. 34), each with a running case, worked examples, definition boxes, common mistakes and new exercises.
  Books: 5F, 3E and 1D/1E version 1.3, 5G version 1.4.
- The PDFs are compacted losslessly after the build: 12.6-15.9 MiB instead of 20-25 MiB, far from Cloudflare's 25 MiB
  per-file limit, and faster to download on phones.
- 5G had printed at 90% size since the first edition (two long codes made the page wider than A4); its text is now the
  same size as the other books. 5G invented domains moved to .example (Licensing).
- Licensing cleared 5F/3E/1D-1E v1.3 and asked for the 5G domain change now in v1.4.
- Novità note for 3.8.2.

## 3.8.1 (4 Dec 2026): stronger book chapters
Nero asked to iterate on content quality, weakest first. The class books move to version 1.2. No SQL needed.
- The 16 weakest chapters (mostly the ones built from classic decks) are rewritten: 3E ch. 1-5, 5F ch. 1-4 and 41,
  5G ch. 1-4, 1D/1E ch. 1 and 3. Each now follows one invented running case, with 5-8 worked examples, a definition
  box for every key term, an «Attenzione» box with 8 frequent mistakes and their fixes, and new exercises with
  solutions. Nothing from the slides was removed.
- Books are now 929 (5F), 791 (5G), 824 (3E) and 770 (1D/1E) pages. 5F is 24.9 MiB, just under Cloudflare's
  25 MiB per-file limit (the logo was re-encoded to fit); the next 5F edition needs a size fix before it grows.
- Licensing cleared v1.2 (`management/licensing/audits/2026-12-04-libri-v1.0.md`).
- Novità: notes for 3.8.0 and 3.8.1.

## 3.8.0 (4 Dec 2026): the class books, by Artache
Nero asked for one book per class, in PDF: the slides' content, extended and easier to study, with the exercise book
and the solutions at the end. No SQL needed.
- `sito/contenuti/libri/`: «Progetti, imprese, persone» (5F, 42 chapters), «Servizi, reti, sicurezza» (5G, 38),
  «Il web, i dati, il sistema» (3E, 36) and «Pensare, calcolare, programmare» (1D and 1E, 35), version 1.1.
  Each chapter follows its deck in the Nuovo percorso order and adds the reasoning from the teacher notes, worked
  examples, a summary and review questions. About half of each book is exercises and solutions.
- Programma tab: a «Il libro della classe» line with a «Scarica il PDF» link, for every class.
- The service worker never caches PDFs, so the 21-25 MB books don't fill students' phones.
- Licensing cleared v1.1 (`management/licensing/audits/2026-12-04-libri-v1.0.md`): photo credits page at the end of each
  book, fallback fonts listed in the colophon. New `books` row in `strumenti/audit-licenze.mjs`.
- The books are built outside the repo (sources in `storywriting/libri/sorgenti/` in the project files).

## 3.7.5 (3 Dec 2026): new 5G lesson «Crittografia, oggi e domani»; classic decks explain every term; no "alza la mano"
New `aggiornamenti/2026-12-03f-nuovo-percorso.sql` (supersedes 12-03e: all 137 decks; same rules: backup first, additive, idempotent).
(Was 3.7.2, then 3.7.4; renumbered after 3.7.1, 3.7.3 and 3.7.4 shipped first.)
- Service worker cache `classe-v47`.
- Nero asked for a Crittografia lesson for 5G cybersecurity, because it is the hot topic of the week. New Nuovo
  percorso lesson `sito/contenuti/percorso/tpsi5-crittografia.html` (20 slides) with its separate exercise set
  (20 exercises) and PDFs: symmetric and asymmetric encryption, hash and signature, Diffie-Hellman, TLS, security in
  bits, what a quantum computer is, built up from basics over three slides (why factoring is hard, bit vs qubit, interference) so a student with no background can follow (Nero asked that no deck mention a concept without explaining it, and that hard slides be understandable without prior knowledge); every term in the slides, the exercises and the teacher's notes is explained where it appears and what it breaks, post-quantum standards (ML-KEM, ML-DSA, SLH-DSA), the news of 30 Nov - 3 Dec 2026 read
  critically, crypto-agility and AES-GCM in Java. The project follows Nero's progression: a Java cipher (practical),
  a short report (written) and a discussion (oral), with a rubric for each.
- It exists only in the Nuovo percorso (new entry in `strumenti/percorso/programma.json`, after «Network e Web App
  Security, Capture the Flag», collecting no classic topic). The classic crittografia deck and homework are unchanged.
- Nero (3 Dec): "Remove all the 'alza la mano' slides: it's cheap engagement." The classic decks in
  `sito/contenuti/lezioni/` lose their 248 opinion-poll slides (the «Per cominciare» or «E tu?» votes with no right
  answer) and their PDFs are regenerated. Three polls that shared a slide with real content (an «Oggi» box or a
  paragraph on copyright) lose only the poll. Teacher's notes no longer suggest show-of-hands votes or going back to
  the opening poll, and slide numbers quoted in the notes are updated. Quizzes with a right answer, flip cards,
  puzzles and every lesson stay. The Nuovo percorso was cleaned in 3.3.4.
- Nero (3 Dec): «Parli di computer quantistici, ma non spieghi cosa sono. Non farlo mai in nessuno slide deck.» All
  259 classic decks in `sito/contenuti/lezioni/` were read slide by slide, and every concept, technical term, acronym
  or named technology that the visible text used without explaining is now explained, in plain Italian, at or before
  its first use, judged for the class year. Most fixes are a short parenthesis or clause (e.g. «WCAG (Web Content
  Accessibility Guidelines, le linee guida internazionali per l'accessibilità dei siti)»); a few are a small
  paragraph. Two decks gain one slide: `tls-certificati` («Che cos'è un computer quantistico», before the
  post-quantum slide) and `gpoi-officina-cpm` («Le parole dell'Officina 4»: WBS, reticolo, CPM, slack, ES/EF/LS/LF,
  Gantt). Nothing was removed, quiz answers are not given away, teacher's notes are unchanged, and every PDF was
  regenerated and checked for overflow. The Nuovo percorso decks got the same sweep in 3.7.1.
- Nero (3 Dec): «La slide sulla crittografia e i computer quantistici è ancora difficile da capire senza basi. Cambia
  tutte le slide che sono così in tutti i deck.» A second pass over all 259 classic decks: every dense, abstract or
  definition-first slide is rebuilt so a student of that class year can follow it reading alone, starting from an
  everyday example or a tiny worked case, one idea at a time, and only then the technical term. 118 decks change and
  38 slides are added where a slide packed several hard ideas (`crittografia` +3 and `tls-certificati` +3 for the
  quantum part, built up like the new 5G lesson: why factoring is hard, bit vs qubit, interference; `firma-digitale`
  +2; one each in 30 more decks). Side details that need a lot of background moved into the teacher's notes. Nothing
  was removed, quiz answers are unchanged, and every PDF was regenerated and checked for overflow.

## 3.7.4 (4 Dec 2026): novaula.pages.dev becomes the main address
Nero tested the Cloudflare Pages copy (PR #59) and wants students on it. Cleared by Licensing
(`management/licensing/notes/2026-12-04-cloudflare-pages.md`). No SQL needed.
- Privacy notice version 3: Cloudflare is listed among the technical providers (Netlify stays while both sites are live).
- Phone notifications (`supabase/functions/notifiche`, SITE) and Artache release posts link to https://novaula.pages.dev.
  The Edge Function is redeployed with this release. Phones that turned notifications on at the Netlify address must
  turn them on again at the new one.
- Service worker cache `classe-v46`.

## 3.7.3 (3 Dec 2026): Nuovo percorso, understandable with no prior knowledge
Released 3 Dec 2026 together with 3.1.1 to 3.7.1 (first release since 3.3.0), after the Licensing audits. Then the SQL, pasted
by Nero in this order: `2026-11-11-5f-officine-in-testa.sql`, `2026-12-03e-nuovo-percorso.sql` (supersedes the 12-02, 12-03,
12-03b and 12-03d files), `2026-12-03-5g-cyber-extra.sql`.
No SQL needed. Nero, after 3.7.1: the slide on cryptography and quantum computers "is still hard to understand without
basics; change every slide like that in every deck". All 136 Nuovo percorso decks were reworked so a student who has
seen only the earlier lessons of the class can follow every slide. (3.7.5 is the separate 5G cryptography lesson.)
- Hard ideas are now built from an everyday example first (a secret note in class, a shared locker, open padlocks,
  mixing colours, a phone book, hotel rooms, a pump and pipes, painting ten rooms), then one step at a time, with the
  technical name last. Dense slides were split, so many decks gained one to four slides.
- The glosses packed into tables by 3.7.1 were cleaned up: side topics, history tables full of names, law and norm
  numbers, future-tech and research asides were cut to one plain sentence or moved to the teacher notes.
- Exercises that relied on cut content were rewritten, and every link between lesson slides and exercises
  (`data-rif`, `data-es`) was renumbered after the splits.
- Every lesson has at most one quote and one AI note; every quote shows its author and its work or occasion, as
  Licensing asked (the last nine quotes that lacked a work now have one).
- The rule is in the writers' brief (`strumenti/percorso/BRIEF.md`, "Understandable with no prior knowledge").
  Every deck passed `controlla.js` and its PDFs were rebuilt.

## 3.7.1 (3 Dec 2026): Nuovo percorso, every concept explained
No SQL needed. Nero's new rule for every deck: never mention a concept without explaining it ("you talk about quantum
computers but don't explain what they are"). All 136 Nuovo percorso decks were checked against it, slides, teacher notes
and exercise sets alike.
- Every term, technology, acronym, law, standard or person mentioned now has a short plain-Italian explanation where it
  appears, earlier in the same deck, or in an earlier lesson of the same class; name-drops not worth a sentence were
  removed. Quantum computers are now explained in the 1st-year cryptography lesson.
- Wrong "you already know this" claims were fixed (Taylor and PESTEL in 5F, SLA and REST in 5G), and 5G decks no
  longer point to the 1st-year cryptography lesson.
- Long quote attributions were shortened to who the author is, with the source moved to the teacher notes.
- The rule is now in the writers' brief (`strumenti/percorso/BRIEF.md`). Every changed deck passed `controlla.js`
  and its PDFs were rebuilt.

## 3.7.0 (3 Dec 2026): Nuovo percorso, waves 4 to 12 (94 more lessons)
Needs `aggiornamenti/2026-12-03e-nuovo-percorso.sql`, applied only AFTER the release that publishes these decks
(backup first). It is the wave-3 SQL (`2026-12-03d`) plus the 94 new decks (136 in all), additive and idempotent; of
the `2026-12-03x` files, apply only the one with the highest letter.
- 94 new lessons, each with its separate exercise set and both PDFs, checked with `controlla.js` and slide by slide:
  - 1D/1E: Algoritmi e linguaggi, Flow chart e Flowgorithm, Selezione e iterazione con Flowgorithm
  - 3E: Il box model e i layout CSS, Immagini vettoriali e in movimento, Il suono digitale
  - 5F: Il progetto e il project management, Il ciclo di vita e l'avvio del progetto, Officina 3 · WBS, OBS e RACI
  - 5G: Kotlin e la prima app, Layout e interattività (TextView, ImageView, Button, Toast), Intent e nuove Activity
  - 1D/1E: Scratch: programmi, variabili e input/output, Videogiochi con Scratch e i sensori, App per cellulari con App Inventor
  - 3E: Multimedia, HTML semantico e accessibilità, Il software e l'ingegneria del software, Ciclo di vita e metodologie
  - 5F: Il team: leadership, risorse umane, team building, Reticoli PERT e CPM, Il Gantt e ProjectLibre
  - 5G: Il progetto di un sito, Web design, SEO e accessibilità, Test, pubblicazione e aggiornamento
  - 1D/1E: Arduino e Tinkercad, Primi programmi in C: input e output, La selezione in C
  - 3E: La gestione dei progetti, Il posizionamento in CSS, Flexbox e Grid
  - 5F: Officina 4 · Reticolo CPM e Gantt, Valore, costi e preventivi, Rischi, monitoraggio e controllo
  - 5G: Selezione e ricerca di prodotti, Valutare prodotti e fornitori, Learning by project: casa domotica e AB-Green
  - 1D/1E: I cicli in C, Funzioni e parametri in C, I vettori: ricerca e ordinamento
  - 3E: Il sito responsive, Progetto: la casa intelligente, Il sistema operativo: ruolo, kernel, shell e modalità
  - 5F: Officina 5 · Preventivo, pareggio e rischi, Comunicazione, relazione tecnica e chiusura, Il business plan
  - 5G: Principi di sicurezza e cybersecurity aziendale, Attaccanti e difensori, Network e Web App Security, Capture the Flag
  - 1D/1E: Python: primi passi e selezione, Python: i cicli while e for, Python: funzioni e liste
  - 3E: Tipi di sistemi operativi e prestazioni, Processi e scheduling, Gli interrupt
  - 5F: Officina 6 · Business plan e pitch, Industria 4.0: digital twin e integrazione, Industrial IoT, cloud, big data e robotica
  - 5G: Lavoro e società digitale, L'Esame di Stato: la seconda prova, L'Esame di Stato: il colloquio
  - 1D/1E: Telecomunicazioni e reti, Come si usano le reti: indirizzi IP, Sicurezza in rete e crittografia
  - 3E: La memoria: fisica, virtuale, a partizioni, Paginazione e segmentazione, Il file system e lo spazio su disco
  - 5F: Lo sviluppo del prodotto, Progettare il prodotto e il processo produttivo, Test, avviamento e laboratorio di prodotto
  - 5G (optional extras): Cybersecurity avanzata 2 (XSS, CSRF e CSP), 3 (password, hash e salt), 4 (TLS e certificati)
  - 1D/1E (course complete): Autenticazione e firma digitale, Diritto d'autore e privacy, I rischi della rete: cyberbullismo e grooming, Sicurezza ed ergonomia
  - 3E (course complete): Periferiche, protezione e sicurezza dei dati, Progetto: un sito per l'ambiente, RAEE e sicurezza sul lavoro
  - 5F: Qualità in produzione e Six Sigma, I documenti tecnici e la loro codifica, Document management e manuali
  - 5F: Le certificazioni e gli enti, Sistemi di gestione: struttura di alto livello e risk based thinking, La qualità: ISO 9001
  - 5G (optional extras): Cybersecurity avanzata 5 (OAuth, JWT e passkey), 6 (anatomia di un'e-mail), 7 (Wireshark)
  - 5F (course complete): Ambiente, sicurezza, responsabilità sociale (ISO 14001, ISO 45001, SA 8000), La sicurezza sul lavoro: normativa e figure, Pericolo, rischio e valutazione, Videoterminali e rischio elettrico
  - 5G (course complete): Orientamento: cosa fare dopo l'Esame di Stato; optional extra Cybersecurity avanzata 8 (informatica forense)
- The Esame di Stato lessons follow the 2025 reform and tell the teacher to check the yearly decree; the sample
  traccia is invented, its SQL and PHP were run on SQLite.
- Cybersecurity labs are defensive and legal: CyberChef, MITRE ATT&CK, OverTheWire Bandit and OWASP Juice Shop run
  only on 127.0.0.1, with the rules of art. 615-ter c.p. stated before any practice.
- C and Python code in the 1st-year lessons was compiled and run (gcc, python3); scheduling Gantt charts were simulated; CPM, PERT, costs, break-even, earned value and TCO
  figures (plus business plan, cash flow and CSS sizes) were recomputed.
- Wave 9 checks: subnetting, Caesar and password-time figures, paging translations, FIFO/LRU/optimal page-fault
  counts, block waste and FAT32 limits, BOM, FMEA, line balancing, MTBF and learning-curve figures were recomputed. The
  5G web-security, password and TLS labs were run offline on 127.0.0.1 (a local test CA, invented passwords only).
- Wave 10 checks: control-chart limits, Cp/Cpk, DPMO and sigma levels, EAN-13 check digits, Gulpease scores, public-domain
  years, the toy RSA, DMA and password figures, e-waste and power-strip figures were recomputed; laws cited (L. 71/2017 as
  amended by L. 70/2024, D.Lgs. 81/2008, GDPR, eIDAS, EU repair and USB-C rules) were checked. The cyberbullying lesson
  uses invented situations only and tells the teacher never to ask for personal episodes.
- Wave 11 checks: certification costs and dates, risk matrices, supplier scores and NPS were recomputed; ISO texts are
  paraphrased and cited by clause only. The JWT, PKCE, DKIM and frame-decoding labs were run offline (PKCE against the
  RFC 7636 test vector); all mail and traffic samples are invented and captures are loopback-only.
- Wave 12 checks: risk matrices, injury frequency and severity indices, Ohm's law, earthing (Ra × IΔn) and power-strip
  loads, decision-matrix scores, CFU hours and gross-to-monthly pay, hash times, FAT directory bytes, cluster offsets and
  2026 daylight-saving dates were recomputed; D.Lgs. 81/2008, ITS law 99/2022, L. 48/2008, the e-evidence Regulation
  (EU) 2023/1543 and the GDPR were checked. The forensics labs use only a disk image and logs the student creates;
  the careers lesson uses invented profiles and visits official portals read-only. One unsure quote translation was
  replaced by a plain statement of Locard's principle.
- One wording fix in the notes of Il Gantt e ProjectLibre: 30 €/h is the selling rate (cost, overheads and margin).
- Kotlin console code in the 5G lessons was compiled and run; Android code was compiled against the Android 15
  platform classes (the teacher notes say to try it in Android Studio first).
- Account-free labs: App Inventor runs as a teacher demo at the LIM (or with school accounts only), Scratch is saved
  to file without signing in, and site publishing is a teacher demo on GitHub Pages.
- No classic deck, topic or homework changes.

## 3.6.0 (3 Dec 2026): Nuovo percorso, wave 3 (12 more lessons)
Needs `aggiornamenti/2026-12-03d-nuovo-percorso.sql`, applied only AFTER the release that publishes these decks
(backup first). It is the wave-2 SQL (`2026-12-03b`) plus the 12 new decks, additive and idempotent; of the
`2026-12-03x` files, apply only the one with the highest letter.
- 12 new lessons, each with its separate exercise set and both PDFs, checked with `controlla.js` and slide by slide:
  - 1D/1E: I grafici dei fogli di calcolo, I database Access e Base, Creare con l'AI: immagini e documenti
  - 3E: Sistemi di numerazione, Numeri interi relativi e numeri reali, Laboratorio: il debugger e le variabili
  - 5F: Struttura organizzativa e sistemi informativi, ICT, nuovi modelli e lean production, Sostenibilità
  - 5G: Il ping e il controllo della rete, Socket e WebSocket: la chat, Il mobile e Android
- Inline code marked `.mono` now uses the code font everywhere in the Nuovo percorso, not only inside tables
  (`percorso.css`); every existing deck was rechecked for overflow.
- No classic deck, topic or homework changes.

## 3.5.0 (3 Dec 2026): Nuovo percorso, wave 2 (12 more lessons)
Needs `aggiornamenti/2026-12-03b-nuovo-percorso.sql`, applied only AFTER the release that publishes these decks
(backup first). It is the wave-1 SQL (`2026-12-03-nuovo-percorso.sql`) plus the 12 new decks, additive and
idempotent, so it works whether or not the 12-02 or 12-03 files were applied; if this release ships before 12-03 is
applied, apply only 12-03b.
- 12 new lessons, each with its separate exercise set and both PDFs, checked with `controlla.js` and slide by slide:
  - 1D/1E: Documenti e moduli con Word e Writer, Presentazioni con PowerPoint e Impress, Il foglio di calcolo
  - 3E: Le immagini raster, Diritto d'autore e materiale in rete, Intelligenza artificiale e computer vision
  - 5F: Le analisi di mercato, Officina 2 · Mercato e SWOT, I processi aziendali
  - 5G: Web service SOAP e WSDL in Java, Web service REST in Java, Usare e testare un servizio REST
- Small fixes to wave-1 decks: the 5F unit «L'impresa e il mercato» now has 4 lessons, so the covers of L'impresa,
  Il prodotto, le startup e le PMI and Economia e mercato say «di 4». PDFs regenerated.
- No classic deck, topic or homework changes.

## 3.4.0 (3 Dec 2026): Nuovo percorso, wave 1 of the parallel writers (12 new lessons)
Needs `aggiornamenti/2026-12-03-nuovo-percorso.sql`, applied only AFTER the release that publishes these decks
(backup first). It is the same additive, idempotent SQL as `2026-12-02-nuovo-percorso.sql` plus the new decks, so it
also works if the 12-02 file was already applied: the new lessons switch from the classic materials to their deck.
- 12 new lessons, each with its separate exercise set and both PDFs, written from the shared brief (Nero's WBS
  lesson as the quality bar) and checked with `controlla.js` and slide by slide:
  - 1D/1E: I sistemi di numerazione, La logica, Il sistema operativo
  - 3E: HTML, CSS, La codifica dei caratteri
  - 5F: Officina 1 · Business Model Canvas, Il prodotto, le startup e le PMI, Economia e mercato
  - 5G: Claude Code, Sistemi distribuiti e RPC, Architetture SOA, web service e HTTP
- No classic deck, topic or homework changes.

## 3.3.4 (3 Dec 2026): no "alza la mano" in the Nuovo percorso
No SQL.
- Nero (3 Dec): "Remove all the 'alza la mano' slides: it's cheap engagement." The opinion poll on slide 2 of the
  WBS lesson becomes content (what the charter doesn't say yet, and which tool answers each question), and the
  teacher's notes in the WBS, L'impresa and Il web lessons no longer suggest show-of-hands surveys. The writers'
  brief now forbids them. The classic decks are handled separately.

## 3.3.3 (3 Dec 2026): Nuovo percorso SQL keeps the 5G extras at the end; tools for the lesson writers
`aggiornamenti/2026-12-02-nuovo-percorso.sql` is regenerated (still not applied; same rules: backup first, additive).
- The 8 «Cybersecurity avanzata» lessons of 5G are marked as extras in `strumenti/percorso/programma.json`, so the
  Nuovo percorso puts them at positions 1010-1080 with «Extra facoltativo» in front of their description, like
  `2026-12-03-5g-cyber-extra.sql` does. The two SQL files now agree whichever runs first.
- Nero chose parallel writers for the rest of the Nuovo percorso (desk, 3 Dec). New in `strumenti/percorso/`: the
  writers' brief (`BRIEF.md`, with the approved WBS lesson as the quality bar), `fonti.json` (the classic decks
  behind each new lesson), `controlla.js` (checks links, quizzes, ids, overflow and errors of a lesson and its
  exercises) and `pdf.js` (makes the PDFs). No change to the app.

## 3.3.2 (3 Dec 2026): 5G advanced cyber lessons become extras
Needs `aggiornamenti/2026-12-03-5g-cyber-extra.sql` (moves and renames rows, deletes nothing).
- Nero's desk answer (3 Dec): "The advanced lessons aren't needed. Make them extras." The 8 «Cybersecurity avanzata»
  topics leave the sequence between the CTF and Unit 2 and go to the end of the 5G Programma (positions
  1010-1080, in both the classic programme and the Nuovo percorso), with «Extra facoltativo» at the start of their
  description. Titles stay the same, because the Nuovo percorso SQL matches topics by title. Their test becomes «Verifica extra (facoltativa)», after Unit 6, with no date. The Unit 2-6
  test dates stay as they are. Decks, homework and test files are unchanged.

## 3.3.1 (2 Dec 2026): small reference images in the Nuovo percorso decks
No SQL.
- Nero asked for images from the web, small enough not to clutter the slides. Eight free-licensed images from
  Wikimedia Commons now sit as small captioned thumbnails inside existing slides, never on a slide of their own:
  ENIAC, an open hard disk (Il computer); the Mark I Perceptron, Deep Blue, ELIZA (L'intelligenza artificiale);
  the first web server at CERN (Il web); the Heartbleed logo (Dalla falla al CVE); the Olivetti Lettera 22
  (L'impresa). Each caption names the author, links the license and the Commons file page, and says when an
  attribution-licensed image was resized.
- The images are self-hosted in `sito/contenuti/percorso/img/`, resized only, and listed with author, license and
  source in `img/CREDITI.md`. The licensing audit now checks that every image there has a row in that file.
- The five lesson PDFs are regenerated with the images.

## 3.3.0 (2 Dec 2026): Nuovo percorso, a second lesson track with new decks
Needs `aggiornamenti/2026-12-02-nuovo-percorso.sql` (adds the `topics.percorso` column and the new-track topics;
additive, idempotent, checks itself and stops if a classic topic is missing or used twice; deletes nothing). Run the
database backup first. Release the site before the SQL, so the new topics never link to files that are not online.
- Nero asked for cleaner, deeper lesson decks with fewer entries. Every class now has a **Nuovo percorso** next to the
  **Programma classico**: 185 lessons (1D and 1E 35 each, 3E 36, 5F 42, 5G 37) that merge the old topics into fewer,
  larger lessons. No old topic or material is removed: each new lesson links the old materials until its new deck
  exists, and the "done" ticks carry over.
- The Programma tab shows a Nuovo percorso / Programma classico switch when a class has both (the phone remembers the
  choice per class). The agenda follows the chosen track too. New topics added by the teacher go to the track on
  screen, and the material form labels topics by track.
- New deck format in `sito/contenuti/percorso/`: concept-first slides with definitions, worked examples, common
  mistakes and a summary; exercises live in a separate set per lesson (levels base, intermedio, avanzato; quizzes,
  puzzles, exam-style questions with solutions, labs and a compito di realtà), linked from a small corner chip on each
  slide. AI notes and quotes sit inside the slides, never on slides of their own. Lesson and exercise PDFs included.
- First decks: 5F La WBS and L'impresa; 3E Il World Wide Web; 1D/1E Il computer and L'intelligenza artificiale e i
  chatbot; 5G Dalla falla al CVE. The other lessons get their decks in the next waves.
- The SQL is generated from `strumenti/percorso/programma.json` by `strumenti/percorso/genera.py`.

## 3.2.0 (11 Nov 2026): Teoria and Officina as two tracks in the Programma
No SQL needed. Ships with 3.1.1 (its SQL first).
- When a class has topics titled "Officina …" (today only 5F), the Programma tab splits them into two separate
  tracks behind a Teoria / Officina switch, instead of one mixed list. Each track has its own numbering and a
  "done / total" count. For 5F the tracks say "Teoria · 1 ora a settimana" and "Officina · 2 ore a settimana,
  consegne di gruppo". The phone remembers the last track opened for each class.
- The teacher's ↑ ↓ buttons move a topic within its own track. Other classes look exactly as before.

## 3.1.1 (11 Nov 2026): 5F Officine first in each phase, full canvas in Officina 1
Needs `aggiornamenti/2026-11-11-5f-officine-in-testa.sql` (moves 6 topics, deletes nothing).
- 3.1.0 put each 5F Officina after its theory topics, so Officina 1 sat 15 topics down and the Programma looked
  like the old book order. Theory (1 h) and Officina (2 h) run in parallel every week, so each Officina now opens its
  phase: Officina 1 is the next 5F topic.
- Officina 1 deck (`gpoi-officina-canvas`, now 22 slides) explains the whole Business Model Canvas: the full nine-block
  canvas, the right side (customer, value, revenue) and the left side (resources, activities, partners, costs) with
  the RipetiQui example, and RipetiQui's completed canvas. Nero asked for it on 11 Nov.

## 3.1.0 (10 Nov 2026): new programmes for 3E, 5F and 5G
Nero's desk decisions of 9 Nov 2026 (Storywriting). Content only: no app code changes beyond this version number.
Needs `aggiornamenti/2026-11-10-programmi-3e-5f-5g.sql` (idempotent, deletes nothing; run the database backup first).
Released 10 Nov 2026 after the Licensing audit (`management/licensing/audits/2026-11-10-3.1.0.md`) and its two
follow-ups (#43: a fictional startup name in two GPOI decks, the canvas credit in Officina 1). The site went live
before the SQL, so the new topics never link to files that are not online yet.
The old topic order of the three classes is kept in the table `topics_ordine_2026_11_10`. No lesson is removed.
- 5G «Cybersecurity avanzata»: 8 new decks right after the CTF and before Unit 2 (`vulnerabilita-cve`, `xss-csrf-csp`,
  `password-hash`, `tls-certificati`, `oauth-jwt-passkey`, `email-spf-dkim-dmarc`, `wireshark-traffico`,
  `informatica-forense`), each with a homework PDF, plus a test (practice, test and solutions PDFs, position 15). Test
  date left empty: the block takes about 8 weeks, so the later 5G test dates need moving in the planner.
- 5F GPOI «Officina»: 6 workshop decks (`gpoi-officina-canvas`, `-mercato`, `-wbs`, `-cpm`, `-preventivo`, `-pitch`)
  with 2-page group sheets (kind `progetto`, group work), interleaved with the theory in a new order.
- 3E TPSI: hooks-first order of the topics not yet done (web first, then numbers and media, then projects and
  responsive sites, then the operating system). No new decks.
- Licensing follow-ups: the example startup in `gpoi-analisi-mercato` is now the invented «Tutorino» (the old name
  was a real brand), and the Officina 1 deck credits the redrawn Business Model Canvas (Strategyzer AG, CC BY-SA 3.0)
  on every slide that shows it.
- Service worker cache `classe-v42`.

## 3.0.0 (5 Nov 2026): Novaula without personal data
Nero's decision: Novaula becomes a materials-only platform. Lessons, programme, materials, homework as a task list,
tests and practice tests, quizzes, agenda and timetable stay; everything that stored who a student is or how they did
goes, and hand-ins and marks move to Google Classroom and the school register. Spec:
`management/licensing/no-personal-data.md` (Licensing). MAJOR because the way students use the app changes.
- Removed: student profiles, PINs and «Chi sei?» (`profili.js/css`), the Pagella and scrutinio pack (`pagella.js/css`),
  Claude corrections and scanned tests (`correzioni.js/css`, `supabase/functions/correzioni`, `strumenti/correggi.py`
  and its guides; see `strumenti/ARCHIVIO.md`), the hand-in form, the teacher's hand-in lists and slide hand-ins.
- Homework and lab slides: students see «Consegna su Classroom ↗» (the class's Classroom link) instead of an upload
  form or the 📎 Consegna panel.
- Evaluation planner (`valutazioni.js`): tests only. Proposed test dates on lesson days, dates to move, tests to mark
  as done (so students see text and solutions). No students, marks, orals, roster or scan inbox. Printing makes
  identical copies with a blank «Nome e cognome» line, no names or codes. Terms are now edited here (Pagella is gone).
- Agenda (`agenda.js`): no absences, make-up tests, PDP/PEI flags or scrutinio pack. «Registro di quest'ora» keeps
  only the topic line. Test-day reminders say to prepare the PDP/PEI measures without naming anyone.
- Help desk, help-desk replies, class chat and slide questions are anonymous: database triggers store «Studente» or
  «Docente» whatever the browser sends, and no help-desk images. Chat and help desk older than 7 days are deleted
  when the teacher opens Area docente or a class chat (`anon_cleanup()`, no cron). The screens show the line
  «Non scrivere nomi, voti o dati personali» and have no name field or photo upload.
- Push notifications go to the teacher only (client and the `notifiche` Edge Function). «Notifica a tutti» to
  students is gone; class announcements stay on the class page.
- LIM tools: the draw picks a register number (1 to N, set per class on the device); the seating plan is gone.
- Weekly summary (`weekly_summary_data`, the Area docente summary box): counts only (open help-desk questions, stuck, open slide
  questions), next week's homework and tests, and the term outlook. No names, hand-ins or marks.
- SQL, in this order: `aggiornamenti/2026-11-05-anonimo.sql` (additive: anonymising triggers, `helpdesk_ask` without
  name or image, `anon_cleanup`, slim `evaluation_plan` and `weekly_summary_data`), then after the release Nero runs
  `aggiornamenti/2026-11-05-senza-dati-personali.sql` (World Build: drops the student tables, functions and buckets).
  Deploy the teacher-only `notifiche` Edge Function with the release.
- Privacy page rewritten for 3.0.0 (`sito/privacy.html`, version 2): no student personal data, anonymous messages
  cleared after about 7 days, technical logs only, Netlify/Supabase/GitHub as providers, and how the pre-3.0.0 data is
  deleted. Licensing audit fixes to the wipe SQL: it also strips «Assenti: …» from the 2.19.0 lesson-log lines, and
  the `stampe` bucket is emptied but kept (the planner's print-shop PDF still uses it).
- Released 5 Nov 2026 together with 2.19.1. Database backups: no backup with student data was ever stored. The
  backup job ran only its keep-alive (its secrets were never set), and Nero chose to wipe without a backup, so there
  are no old backup artifacts to delete.

## 2.19.1 (29 Oct 2026): the route between lessons is back at the bell
- Fix: the «🧭 Percorso» to the next room only sat on the «Dopo» card, which disappears the moment the bell rings and
  the next lesson becomes «Adesso». So at the one time the teacher is walking between rooms, the route was gone
  (and for the day's last lesson it never showed at the bell at all). The «Adesso» card now shows the route from the
  previous room for the first 10 minutes of a lesson, when the previous lesson ended at most 10 minutes earlier.
- «La tua giornata»: each lesson after the first shows the route from the previous lesson's room
  («🧭 2B01 → 1C03: …»), highlighted in red when the room is far away and there is no break.
- No SQL.

## 2.19.0 (29 Oct 2026): «Definitely not EoS»: daily agenda, students' week, Google Classroom, patch notes
Named by Nero with a wink at a game reaching its end of service (EoS): Novaula keeps patching what its users ask
for, and stays on. Agenda, class and Classroom now come together in one place.
- Students: the Programma tab of each class opens with **«La tua settimana»**: the next lesson and its room, tests in
  the next 3 weeks with a revision plan (one recent topic and its slides per evening, then the practice test),
  homework due within a week and the next school holiday (Lazio 2026/27 calendar).
- Google Classroom without a Google login: a «Classroom ↗» button on each class page once the teacher saves the
  class link, and «Condividi su Classroom» on homework and tests for the teacher (Google's own share link, prefilled).
- New public **«Novità»** page (`#/novita`, `sito/novita.js`): every release since 1.0.0 in plain Italian for
  students, newest first, linked from the version line at the bottom of the home page and of Area docente. Releases
  newer than `VERSION` stay hidden. From now on every release adds an entry there too.
- Teacher home: new **«La tua giornata»**, a checklist of the day ticked on the phone. Before lessons: circulars,
  the parent-meeting hour, councils. In class: every lesson with room and register duties, plus that day's test,
  orals and the PDP/PEI measures to prepare. After lessons: tests to mark (a warning from day 10 of the usual 15),
  copies to print for tomorrow, hand-ins that just closed, and the Friday/Monday routine. «In arrivo» lists the next
  21 days of deadlines and counts down to the end of the term, with how many students are still short of marks.
- New **🗓️ Agenda e calendario** page in Area docente: the 2026/27 school year (Lazio calendar, national holidays, PEI
  by 31 October, the 15 May document for fifth years; usual-practice dates marked «da confermare»), a form for the
  school's own dates (scrutini, pagellino, bridges), the weekly parent-meeting hour, PDP/PEI flags per student with
  the measures to prepare (teacher only), the Google Classroom link of each class, and where each rule comes from.
- Pagella: new **📋 Pacchetto scrutinio**: the proposed mark and an editable draft comment for every student (level,
  trend, written vs oral, homework, too few marks, PDP/PEI), with «Copia» per student and «Copia tutto» for Excel or
  the register.
- Each lesson in «La tua giornata» has a **📋 Registro di quest'ora** panel: tap who is absent, tap the topic (the
  last topics done and the next ones in the programme, or type it), and «Salva e copia» saves it and copies one line
  («Argomento: … Assenti: …») to paste into the registro elettronico. Choosing the next topic can also mark it done in
  the programme.
- Absences feed **make-ups**: a student absent on the day of a test from the last 45 days, with no mark for it,
  shows up under «Dopo le lezioni» as «Recupero della verifica …» (red after 14 days).
- Students: a **💡 Suggerisci** button in «La tua settimana» sends an idea or a problem, anonymous, to the teacher only.
  New ones appear in the day's checklist and in «Suggerimenti degli studenti» on the agenda page (Visto / Fatto).
- New **Informativa privacy** for students and families (`sito/privacy.html`, a static page that also opens outside
  the app): what data Novaula keeps, why (the school's teaching task; PDP/PEI flags under art. 9), the AI-assisted
  corrections, Supabase (Frankfurt), Netlify and Anthropic as processors, retention until 30 September after the
  school year, rights and contacts. Linked from the version line and from the student profile and «Chi sei?»
  screens. The controller is the school (ITIS Enrico Fermi, through the Dirigente Scolastico); school and DPO contacts point to
  the school's own Privacy page until Nero sends the DPO's email. Also lists GitHub (encrypted database backups, kept
  35 days) and the lesson absences.
- The daily wage notification no longer goes out on school holidays (`school_day_off()`).
  SQL: `aggiornamenti/2026-10-29-registro.sql` (tables `absences`, `lesson_log`, teacher only, and `feedback`, which
  students can only send, at most 30 an hour) and `aggiornamenti/2026-10-29-agenda.sql` (table `calendar_events`, `classes.classroom_url`,
  `students.learning_plan` and `plan_note`, `school_day_off()`, `wage_push()` updated). No cron and no polling: the
  agenda reads the database only when a page opens. Service worker cache `classe-v39`.
- Released 29 Oct 2026 with both SQL files applied to Supabase the same morning. Also ships 2.18.1 and 2.18.2.

## 2.18.2 (28 Oct 2026): license notices and a licensing check
- The fonts now ship with their SIL Open Font License text (`sito/fonts/OFL.txt`) and supabase-js with its MIT
  license (`sito/vendor/supabase.LICENSE.md`), as both licenses require. `THIRD-PARTY.md` lists every third-party
  file in the site.
- The «Quiz ciclo di progetto» no longer loads its fonts from Google Fonts, so opening it no longer sends students'
  IP addresses to Google. It now uses the app's own Bricolage Grotesque and Atkinson Hyperlegible.
- New licensing check (`strumenti/audit-licenze.mjs`, GitHub Actions, no Netlify credits): on every push, pull
  request and weekday morning it checks that each file in `sito/` is registered and licensed, images carry
  provenance, and no page loads from third-party hosts. No SQL needed.

## 2.18.1 (27 Oct 2026): planner works even without the timetable
- The Piano valutazioni no longer stops with "permission denied for table timetable": without the timetable it still
  shows marks, tests, printing and the scan inbox, only without lesson-day suggestions. The database fix (read access
  to `timetable` for the logged-in teacher, still teacher-only through its rule) is at the end of
  `aggiornamenti/2026-10-27-valutazioni.sql`. Service worker cache `classe-v38`.

## 2.18.0 (27 Oct 2026): evaluation planner, printing for the print shop, scan inbox
- New **📝 Piano valutazioni** in Area docente (teacher only), made for the phone. For each class it shows the
  current term and how long is left, every student's confirmed marks in the term against a target (default 3 marks,
  at least 1 written test and 1 oral, editable in «Impostazioni»), and who is behind, on track or fine.
- «Da fare» lists what needs doing: tests already given with no marks yet (enter the whole class in one go), test
  dates that fall on a day without a lesson with that class (one tap moves them to the nearest lesson), and missing
  written tests in the term, with a proposed date on a lesson day away from other tests and the topics estimated from
  the Programma. «✓ Conferma la verifica» creates it, and students see it in the Verifiche tab.
- «Da interrogare» spreads the students who still need an oral (or enough marks) over the remaining lessons; tap a
  name, tap the mark (4…10, ½, +/-) and save. Any student row opens the same quick mark.
- «🖨 Stampa» on each test builds one PDF with a copy for every student (absent students can be unticked) plus spare
  copies with a blank name line. Every page has a band with name, class, test date, page and a short code, so Claude
  can tell whose page it is in a scan. Fronte/retro keeps each copy on its own sheets. Then «⬇ Scarica»,
  «Condividi» (the phone's share sheet, with the PDF attached) or «✉ Email alla cartoleria», which opens the mail
  app with the print shop's address, subject (class, test, copies) and message filled in and a download link that
  lasts 7 days (a mail link can't carry an attachment). The PDF library (`vendor/pdf-lib.min.js`) loads only when
  printing.
- «📥 Scansioni» on each test is the inbox for scanned papers (one PDF for the whole class, or photos). They wait
  until Nero asks Claude in the project ("correct the scans"): Claude splits them per student by the printed
  code and marks them like hand-ins (`strumenti/SCANSIONI.md`, new `correggi.py scansioni` / `dividi`). Proposed
  marks stay hidden until Nero accepts them. No scheduled job.
- «Elenco della classe»: paste a class list from the register or Excel (surname first or name first, CAPS surnames
  and «De Luca» style surnames handled, editable preview); existing students are skipped.
- A «Valutazioni della settimana» box on the teacher's home page and in Area docente lists the next 7 days' tests
  and orals by day, plus tests to mark, dates to confirm, missing class lists and scans waiting for Claude. The
  Friday weekly summary also gets each class's term status (`evaluation` in `weekly_summary_data`).
  Everything is read only when a page opens: no timers, no polling, no new background job.
  SQL: `aggiornamenti/2026-10-27-valutazioni.sql`. Edge Function `correzioni` updated. Service worker cache
  `classe-v37`.

## 2.17.0 (27 Oct 2026): send a phone notification to every student
- New "📣 Notifica a tutti" box in Area docente, visible only to the teacher: type a message (up to 300
  characters), pick "Tutte le classi" or one class, and it arrives straight away as a phone notification for every
  student who turned notifications on. The teacher gets a copy as confirmation and sees how many phones it reached.
  A second tap confirms the send, since a notification can't be taken back.
- Unlike a class announcement, it doesn't stay pinned on the class page. It is event-driven: one call to the
  existing `notifiche` Edge Function per send, no schedules or polling.
  SQL: `aggiornamenti/2026-10-27-notifica-tutti.sql` (new `teacher_push_broadcast` function), already applied.
  Edge Function `notifiche` redeployed with the new `messaggio` type. Service worker cache `classe-v36`.

## 2.16.1 (26 Oct 2026): new teacher timetable
- The teacher timetable is replaced with the new one from the school site (ORARIO DOCENTE Di_54): 15 lessons, with
  the 3E, 5F and 5G hours moved and new rooms and lab codes. The old timetable is gone.
- New bell times: 8.00, 8.55, 9.50, 10.50, 11.50, 12.45, 13.35 (the third, fourth and fifth hours now start 5 minutes
  earlier). The live lesson card, the full timetable page and the week grid use them.
- The phone notification settings no longer promise an alert at the start of each lesson (switched off in 2.15.1).
- The daily wage push follows the new last-lesson times on its own (trigger on `timetable`); lesson-start alerts stay off.
  SQL: `aggiornamenti/2026-10-26-orario-nuovo.sql`. Service worker cache `classe-v35`.

## 2.16.0 (26 Oct 2026): 5F GPOI full course with drag-and-drop exercises
- 5F GPOI now has the whole textbook program: 73 interactive lesson decks, one per textbook lesson across the ten
  units (from "L'impresa" to "Il rischio elettrico"), each with its PDF. They appear in the class's Materiali and are
  linked to 73 new "In programma" topics in the Programma tab, after the topics already covered.
- New drag-and-drop exercises in every lesson deck (`interattivo.js`), working with mouse, finger and the LIM pen:
  «Dividi in categorie» (drag cards into the right box: classifications, true/false, risk matrices) and «Trascina
  le parole» (drag words into the gaps of a text or onto the labels of a diagram, such as a CPM network or the
  break-even chart). Each has Controlla, Soluzione and Ricomincia; tapping a card and then its place also works.
- The existing order and match puzzles can now be dragged too (tapping two items to swap them still works).
  SQL: `aggiornamenti/2026-10-26-corso-5f-programma.sql`, already applied. Service worker cache `classe-v34`.

## 2.15.1 (25 Oct 2026): lower hosting and background costs
- Netlify now skips a production deploy when a push to `main` doesn't change the site (`sito/` or `netlify.toml`), and
  production deploys are batched to at most one per school day. Deploys were the platform's main hosting cost.
- The help desk refreshes every 60 seconds instead of 15 (live updates still arrive instantly through Supabase
  Realtime), and the teacher's meeting alarm checks every 60 seconds instead of 30, only while the page is visible.
- Background jobs no longer run every minute: lesson-start alerts and the daily wage alert run only at the lesson
  start and end minutes in the timetable (recomputed when the timetable changes), and meeting alerts run only at the
  next alert time (switched off when no meeting is coming). About 15,000 runs a week drop to about 150.
  SQL: `aggiornamenti/2026-10-25-cron-risparmio.sql`, already applied. Service worker cache `classe-v33`.
- New cost rules for every future change in `CLAUDE.md` ("Netlify credits").

## 2.15.0 (23 Oct 2026): daily wage card
- Teacher only: when the last lesson of the day ends (14:00 on days without lessons), a golden «Today's wage» card
  appears above the lessons on the home page and in Area docente, and stays until midnight. It shows the day's wage
  in big (+€84.09), a short cheer, and a piggy bank for the month: how much is earned so far out of the monthly
  salary, a progress bar and one coin per Monday–Friday day (today's coin pops in). The first time it is seen each
  day a few coins rain down (not with reduced motion). It appears by itself at the end time if the page is open.
- The «💶 Daily wage earned» phone notification now stays on screen until it is swiped away.
- Same maths as the notification: monthly salary / that month's Monday–Friday days, weekday holidays included.
  SQL: `aggiornamenti/2026-10-23-paga-card.sql` (function `teacher_wage_today`), already applied.
  Service worker cache `classe-v32`.

## 2.14.1 (23 Oct 2026): meetings on the teacher's home page
- When the teacher is logged in, the home page now shows «🎥 Prossime riunioni» right under the lesson cards: the
  meetings of the next 7 days (up to three), grouped by day, with an «Entra» button for the link, plus a link to the
  full Riunioni page to add more. Service worker cache `classe-v31`.

## 2.14.0 (23 Oct 2026): teacher meetings with an alarm before each one
- New page «🎥 Riunioni» in Area docente (`#/docente/riunioni`) for class councils (CdC) and GLO meetings: date, time,
  class, Meet link, length and an optional note. Upcoming meetings are grouped by day (Oggi, Domani, …) with a big
  «Entra» button that opens the link; past ones are folded away at the bottom. Each meeting can be edited, deleted
  or added to Google Calendar («📅 Aggiungi al calendario»), so the phone calendar can ring too.
- Adding one takes a few taps: a CdC / GLO menu, a class menu, day buttons for the next two weeks (Oggi, Domani,
  lun 26…), start-time buttons from 14.00 to 19.30 every half hour, length buttons (30 min to 2 hours) and the
  alarm lead time (5 minutes to 1 hour, default 10). Any other date or time can still be typed.
- Area docente also shows a «🎥 Riunioni» box with the next three meetings.
- Alarm-style phone notification for the teacher, meetings only: «⏰ Tra 10 min: Consiglio di classe 5G». It stays
  on screen until tapped, vibrates longer than normal alerts, and comes back at start time («⏰ Inizia ora»).
  Tapping it opens the Meet link directly. Web notifications can't use a custom ringtone, so it uses the phone's
  notification sound.
- When Novaula is open on any page, a full-screen alarm also appears and beeps until «Apri Meet» or «Silenzia».
- SQL: `aggiornamenti/2026-10-23-riunioni.sql` (table `meetings`, teacher-only RLS, `meetings_push()` and pg_cron job
  `novaula-riunioni` every minute), already applied with this week's councils. Edge Function `notifiche` gains the
  `riunione` type (already deployed). Service worker cache `classe-v30`.

## 2.13.0 (23 Oct 2026): class announcements and daily wage notification
- The teacher can post a short announcement («avviso», up to 500 characters) to one or more classes, from the yellow
  «Docente: nuovo avviso» panel under the class title or from the new «📌 Avvisi di classe» box in Area docente
  (with a tick list of classes). It stays pinned at the top of the class page, above the tabs, so it shows on every
  tab including the chat, until midnight (or until tomorrow night, if chosen), then disappears by itself.
- The pinned note is a big yellow card with the time it was posted and how long it stays; links in the text are
  clickable, and on the LIM the text is larger. It appears live on open pages (Realtime) and drops off at expiry
  even if the page stays open. The teacher can remove it early with «Togli».
- Every new announcement sends a phone notification («📌 Avviso · 5G TPSI») to the class students who turned
  notifications on, and one to the teacher as a test («📌 Avviso inviato», one per text even when sent to several
  classes). Tapping it opens the class page. The notification expires with the announcement.
- On the home page, classes with an active announcement show a «📌 Avviso» tag.
- Teacher only: at the end of every weekday (when the last lesson of the day ends, 14:00 if there are none) a phone
  notification «💶 Daily wage earned: €84.09», with what the month has paid so far («October so far: €1,429.55 (17 of
  22 working days)»). Daily wage = monthly salary (`private_settings.paga_mensile`, 1850) divided by that month's
  Monday–Friday days; weekday holidays count as paid days, Saturday and Sunday never. pg_cron job `novaula-paga`.
  SQL: `aggiornamenti/2026-10-23-paga.sql`, already applied.
- SQL: `aggiornamenti/2026-10-23-avvisi.sql` (table `announcements`, RLS, Realtime, push trigger), already applied.
  Edge Function `notifiche` gains the `avviso` type (already deployed). Service worker cache `classe-v29`.

## 2.12.0 (22 Oct 2026): full teacher timetable
- New page «Orario completo» in Area docente (`#/docente/orario`, also linked under the "Adesso / Dopo" cards):
  the teacher's whole weekly timetable, one day at a time. A day menu at the top (opens on today; on weekends on
  Monday) plus ‹ › buttons and the left/right arrow keys switch day. The chosen day stays in the link
  (`#/docente/orario/3` = Wednesday), so it can be bookmarked.
- Each day shows how many hours, from when to when and which classes, then every lesson in order: start and end
  time, which period (1ª–7ª ora, double periods marked), class in its colour, subject, the room in big yellow with
  building and floor, and the timetable note. Free periods between lessons are shown as «Ora libera», and between
  two lessons the route from one room to the next (same logic as the "Dopo" card), flagged in red when the move is
  long and there is no break. On today's page the lesson in progress is highlighted with a progress bar and the
  lessons already done are dimmed; it refreshes every 30 seconds.
- Below, «Tutta la settimana»: a Monday–Friday grid by period with class and room in every cell (double periods
  span two rows), the hours per class and in total, and a «Stampa» button that prints just the grid.
- Works on the phone and on the LIM, light and dark theme. Reads the same `timetable` table (no SQL). Service worker
  cache `classe-v28`.

## 2.11.0 (22 Oct 2026): slide bookmark, bigger rooms and routes on the timetable
- Every lesson deck now has a «🔖» button in the slide bar (or press B) that puts a bookmark on the current slide,
  so a lesson that ran out of time can pick up where it stopped. One bookmark per deck; pressing it on another slide
  moves it there, pressing it again on the same slide removes it.
- When the deck is opened again, a small banner offers «Riprendi da lì» (jump to the bookmarked slide) or
  «Dall'inizio». Links that already point to a slide number open that slide as before.
- The bookmarked slide shows 🔖 next to its number, and the bar button shows which slide holds the bookmark.
- The bookmark is saved on the device (the LIM, the teacher's laptop or a student's phone), so students can use it
  for their own revision too. It comes from the shared deck engine (`deck.js`, `deck.css`), so every deck has it.
- Teacher timetable ("Adesso / Dopo" cards): the room is now shown big, with the building and floor spelled out
  (for example «2B01 · Edificio B · 2º piano · TB1»; `T` = piano terra). The strip of today's lessons shows the rooms in bold.
- The "Dopo" card suggests a route from the room you are in (or the last room of the day) to the next one: change floor
  in the same building, cross between B and C through the connecting passage, or go outside for building A, which is
  not connected. A long move with no break between lessons is flagged in red. Room codes are read as floor + building
  + room number. The floors of the B–C passage can be set in `LINK_FLOORS` in `sito/orario.js` (now: every floor).
- No SQL. Service worker cache `classe-v27`.

## 2.10.0 (21 Oct 2026): hand-in button on lab slides
- Every "Al computer" lab slide in every deck (1D, 1E, 3E, 5G and future ones) now shows a yellow «📎 Consegna»
  button in the slide bar. It comes from the shared deck engine (`deck.js`, `interattivo.js`, `deck.css`), so no
  deck was edited by hand. Any other slide can get it with `data-consegna`; `data-consegna="no"` removes it.
- The hand-in form asks for Nome, Cognome, a text box for a comment or the written answer, and files: several at
  once (photos from the camera or gallery, PDFs, code, any type; up to 10 files, 20 MB each). Works on Android and iPhone.
- Profiles and PIN: a student already signed in on the site hands in as their profile. If the typed name matches a
  profile with a PIN, the form asks for the PIN; a profile without PIN is linked automatically. Names without a
  profile are still accepted.
- The first hand-in on a slide creates a hidden "Lavoro in classe" for that class (title "Lesson · slide N: …",
  description = the slide text, so automatic corrections know the exercise). Teachers find them in Compiti under
  «Docente: consegne dalle slide», grouped by lesson, with the usual «Consegne ricevute», downloads for every file,
  Claude's corrections and marks. Students don't see them in Compiti but find them in «Le mie consegne».
- On the LIM, the teacher's «📎 Consegna» button lists who has already handed in that slide.
- SQL: `aggiornamenti/2026-10-21-consegne-slide.sql` (applied): `assignments.deck/slide`, `submissions.files`,
  RPCs `slide_submit` and `slide_status`. Service worker cache `classe-v26`.

## 2.9.0 (21 Oct 2026): lesson-start notifications
- When a lesson in the timetable starts, the students of that class who turned on notifications get
  "Inizia la lezione" with subject, room and times, and so does the teacher. Tapping it opens the class page.
- Checked every minute by pg_cron (Mon–Sat, Rome time). An alert that can't be delivered within 15 minutes is dropped.
- A phone subscribed both as teacher and as a student gets one alert, not two.
- Numbered 2.9.0 because 2.7.0 and 2.8.0 are taken by other open PRs.
- SQL: `aggiornamenti/2026-10-21-notifiche-lezioni.sql` (applied). Edge Function `notifiche` v2 (deployed).

## 2.8.0 (20 Oct 2026): updates posted to Artache
- Every new Novaula version is now posted to the Artache Updates feed by itself: a GitHub Action
  (`.github/workflows/artache.yml`) runs on each push to `main` that changes this changelog and posts the newest entry
  as a release, then updates the "Novaula" platform item in the Artache Studio. Re-runs never post the same version twice.
- Only this changelog text is sent, never anything from the database about students; the script refuses to post
  anything that looks like a key or token. It needs the repository secret `ARTACHE_TOKEN`; without it nothing is sent.
- `CLAUDE.md` tells Claude sessions when to post milestones, questions and notes to Artache themselves.
- No change for students or in the app besides the version number (and the offline cache name). No SQL.

## 2.7.0 (20 Oct 2026): automatic corrections on hand-in
- A scheduled Claude task (no API key, a fresh Claude session each run) checks for new hand-ins every hour,
  Monday to Saturday 8:00–20:00, and corrects them like the on-request corrections: annotated PDF (green/orange/red),
  summary and proposed mark, hidden from students until the teacher accepts it or sets another.
- "Correzioni da controllare" in Area docente marks these with "⚡ Automatica" and the time, lists them first, and
  shows hand-ins Claude could not mark (video, unreadable file…) as "Da correggere a mano" with the reason and a
  "Riprova al prossimo giro" button.
- Each assignment's "Consegne ricevute" has a "Correzione automatica di Claude" switch (on by default).
- A hand-in is never corrected twice and an automatic run never replaces an existing correction. Hand-ins made only
  of a note are turned into a PDF and marked too.
- Hand-ins with several files (e.g. photos from a lab slide's hand-in button) are joined into one PDF and marked as a whole.
- Instructions for the task: `strumenti/CORREZIONE-AUTOMATICA.md`. Edge Function `correzioni` updated (deployed).
- SQL: `aggiornamenti/2026-10-20-correzioni-automatiche.sql` (applied).

## 2.6.0 (20 Oct 2026): phone notifications
- Students can turn on notifications in «Il mio profilo» («🔔 Notifiche sul telefono»). They get an alert for a new
  visible mark, a "Da rifare" or new material for their class or for them personally. Claude's proposed marks never
  notify: only marks the teacher confirmed. Students with a PIN see "Nuovo voto" without the mark on the lock screen.
- The teacher turns them on in Area docente and gets an alert for every new question in the Aiuto tab.
- A test notification arrives right after turning them on. Tapping a notification opens the right page.
- On iPhone notifications only work after «Aggiungi alla schermata Home» (iOS 16.4+): the profile shows the steps in Italian.
- Free Web Push from the app itself: database triggers call the new Edge Function `notifiche`, which writes the texts
  and sends them. Grading a whole class at once sends one alert per student, and a batch of materials sends one alert.
- SQL: `aggiornamenti/2026-10-20-notifiche.sql` (applied). Edge Function: `supabase/functions/notifiche` (deployed).

## 2.5.0 (20 Oct 2026): class tools on the LIM
- Under the teacher's "Adesso / Dopo" lesson card there is a new "Strumenti per la classe" bar (class of the current
  lesson preselected, any class can be chosen) with three full-screen tools, built for the LIM and for phones.
- Sorteggia: random student picker. Students with fewer confirmed marks are much more likely to be picked
  (weight 1/(1+marks)², the chance is shown next to each name). Tap a name to mark them absent; absent and already
  picked students are left out for the rest of the day on that device. After a pick: number of marks, desk from the
  seating plan, last oral test, "Assente, estrai un altro", and a quick "Salva interrogazione" that saves an oral mark.
  Space bar draws.
- Timer: presets from 1 to 30 minutes, "Fino a fine ora", ±1 minute, pause; big ring countdown, beeps and flashes at
  the end, keeps the screen on. It keeps running when the window is closed or the page changes (a chip in the corner shows it).
- Posti: seating plan per class with rows and desks per row, tap a name then a desk to place, move or swap,
  "Mescola" for a random plan, view from the desk or from the students. Saved automatically.
- SQL: `aggiornamenti/2026-10-20-strumenti-lim.sql` (new `seating_plans` table, teacher only; applied).

## 2.4.0 (20 Oct 2026): Pagella
- New "Pagella" page in Area docente (button next to "Vai alle classi", or `#/docente/pagella`): for each class and
  term, every student's average per mark type, the weighted average and a proposed whole mark for the register.
- Only marks the teacher confirmed count. Claude's unreviewed proposals and "Da rifare" are left out; the page and the
  file show how many are still waiting per student.
- Weights per mark type (default: test and oral 2, project 1.5, the rest 1), the same for all classes or set per class.
  The weighted average weighs each mark by its type; weight 0 leaves a type out.
- Terms default to trimestre (1 Sep–31 Dec) and pentamestre (1 Jan–30 Jun), plus "Anno intero"; names and dates can be changed.
- "Scarica Excel" downloads a real .xlsx for the class: one sheet per term plus a "Voti" sheet listing every confirmed mark.
- SQL: `aggiornamenti/2026-10-20-pagella.sql` (new `grade_settings` table, teacher only; applied).

## 2.3.0 (20 Oct 2026): weekly summary
- Area docente has a new "Riepilogo della settimana" box: for each class, open help desk questions (and unanswered
  slide questions), missing hand-ins for homework due in the last 7 days, things to check (identical files or same
  device between different students, late hand-ins, Claude's proposed marks to confirm, "Da rifare" pending) and the
  homework and tests due next week (homework still waiting for its topic is shown as "previsto").
- Every Friday afternoon Claude posts the same summary in English in the Novaula project.
- SQL: `aggiornamenti/2026-10-20-riepilogo.sql` (applied): functions `weekly_summary_data` (not callable from the site)
  and `teacher_weekly_summary` (teacher only).

## 2.2.0 (19 Oct 2026): the 3E TPSI course
- 3E's Programma now follows the textbook: 60 new topics after the 5 already there (Units 1–7, two group projects,
  three Educazione civica lessons), including the book's online lessons and labs.
- 60 new interactive decks for 3E, each with a PDF, polls, quizzes, puzzles, at least three computer labs and the
  "? Domande" button. Labs use free online tools with no account (OnlineGDB and Java Tutor for Java, CodePen,
  Photopea, AudioMass, JSLinux, Teachable Machine…). The older binary, conversion and hex decks are linked to the
  matching book topics.
- The two projects are our own on the book's themes: "DomoDash" (a smart-home dashboard) and "Il nostro Comune a
  raggi X" (a site on local waste and energy with real open data).
- 60 homework sheets, hidden until their topic is marked done, then due 14 days later; the two projects are group work.
- 7 unit tests, each with a practice test for students and the real test and answer key for the teacher.
- SQL: `aggiornamenti/2026-10-19-corso-3e-1-programma.sql` and `2026-10-19-corso-3e-2-compiti.sql` (applied).

## 2.1.0 (19 Oct 2026): the 5G TPSI course
- 5G's Programma now follows the textbook: 53 new topics after the 7 already done (Units 1–6, Learning by project,
  Educazione civica, Esame di Stato e orientamento), plus the Claude Code lesson.
- 42 new interactive decks for 5G (Units 1–6 and the three civic education lessons), each with a PDF, polls, quizzes,
  puzzles, three computer labs and the "? Domande" button. The older cybersecurity decks are linked to the matching book topics.
- 42 homework sheets, hidden until their topic is marked done, then due 14 days later. Unit 5 and the two chat labs
  are group work, as are two Learning by project assignments (no sheet).
- 6 unit tests in Verifiche: practice test public, real test and answer key under secret file names until the test is ticked.
- Teacher notes in every deck open with the N key, only for the logged-in teacher (deck engine update that had not been deployed yet).
- SQL: `aggiornamenti/2026-10-19-corso-5g-1-programma.sql` and `2026-10-19-corso-5g-2-compiti.sql` (applied).

## 2.0.0 (19 Oct 2026): student profiles and marks
- Students create their own profile per class («Il mio profilo»), with an optional 4-digit PIN that protects
  the private part. PINs are stored hashed, and 5 wrong tries lock the profile for 10 minutes. The teacher can reset a PIN.
- The profile shows marks by type with averages, every submission (including "Da rifare" attempts),
  personal materials and requests for material.
- Work is handed in under the profile. Group assignments let students add teammates.
- Marks by type (homework, classwork, test, oral, project, other), entered per student or for a whole class.
- Claude's grades from corrections become hidden proposals. The teacher accepts them, replaces them or sets "Da rifare".
- "Controlli di coerenza e copiature": identical files, the same device for different students, late work,
  homework far above in-class work, and marks far from a student's average.
- Assignments have a type and an optional "group work" flag.
- SQL: `aggiornamenti/2026-10-19-profili.sql` (applied).

## 1.7.0 (19 Oct 2026): corrections by Claude
- Claude marks submitted PDFs (green = right, red = wrong) with a proposed grade, shown only to the
  teacher in Area docente → "Correzioni da controllare". SQL: `2026-10-19-correzioni.sql`.

## 1.6.0 (19 Oct 2026): live timetable
- Area docente shows the lesson in progress and the next one. SQL: `2026-10-19-orario.sql`.

## 1.5.0 (19 Oct 2026): "Aiuto" help desk
- Quick in-class questions with photos and screenshots, classmates' comments and an FAQ board. SQL: `2026-10-19-helpdesk.sql`.

## 1.4.0 (19 Oct 2026): 1D/1E course
- 53 interactive decks, 53 homework sheets released when a topic is marked done, and 10 tests in the new
  Verifiche tab. Also questions on slides and phone voting (/vota.html). 3G renamed 3E TPSI. SQL: `2026-10-19-corso.sql`.
- Published from GitHub: pushes to `main` deploy novaula.netlify.app.

## 1.3.0 (16 Oct 2026): textbook programme
- Programma rebuilt on the textbook's units. SQL: `2026-10-16-programma-libro.sql`.

## 1.2.0 (13 Oct 2026): PDF viewer
- PDFs open inside the site (pdf.html) with a Close button, which fixes opening files on Android.

## 1.1.0 (12 Oct 2026): Programma tab
- Timeline of topics with linked materials, new lesson decks with PDF downloads, and a "Scarica" button.
  SQL: `2026-10-12-programma.sql`, `2026-10-12-pdf-presentazioni.sql`.

## 1.0.0 (12 Oct 2026): launch
- Per-class materials, homework hand-in without accounts, class chat, teacher login. Installable as an app on phones.
