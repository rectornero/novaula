# Nuovo percorso: brief for lesson writers

You write one or more lessons of Novaula's **Nuovo percorso**, the new lesson track for Nero's classes at an Italian
technical high school (istituto tecnico, settore tecnologico, indirizzo Informatica). Each lesson is two files: a
lesson deck and a separate exercise set. Everything students see is in **Italian**. This brief is in English.

## Who uses it, and how
- **Nero teaches each deck himself at the LIM** (interactive whiteboard), going deep in front of the class. Write for
  a teacher who explains and discusses, not for a student reading alone. Slides carry the concepts, the worked
  examples and the precise definitions; the teacher's notes (`<aside class="notes">`) carry timing, extra depth,
  anecdotes, questions to ask the class and links to the next lesson.
- Students also open the deck on their phone to review (it becomes a scrolling page in portrait), and print the PDFs.
- **Keep it simple.** Nero's words: "very simple". One clear idea per slide, plain Italian, short sentences, no
  jargon without a definition. Depth comes from good examples and precise explanations, not from more words.
- **Project work** (labs, officine, compiti di realtà) always follows one simple progression, after the theory:
  students **make something themselves** (practical), **write a short document** about it (written), and
  **discuss it** (oral). Three assessments: pratica, scritta, orale. Say this explicitly in the exercise set's
  project/compito di realtà slide and give a short rubric for each of the three.

## The quality bar: the approved sample
Nero approved the 5F WBS lesson ("way better than before"). **Read both files in full before writing anything**
and match their density, tone and structure:
- `sito/contenuti/percorso/gpoi-wbs.html` (lesson, 14 slides)
- `sito/contenuti/percorso/gpoi-wbs-esercizi.html` (exercise set, 15 exercises)
Also skim one more deck close to your subject: `info-computer`, `info-ai` (1st year), `tpsi-web` (3rd year),
`tpsi-cve` (5th year), `gpoi-impresa` (5F).

What the sample does, and every lesson must do:
1. **Cover**: kicker `<Materia> · <Unità> · Lezione N di M`, title, a one-paragraph `lead`, and a card "Alla fine
   della lezione saprai" with 4-6 concrete, verifiable outcomes. Notes: duration, which classic topics it covers,
   how to split it over the hours, the next lesson.
2. **Da dove ripartiamo**: link to what the class already knows (previous lesson), and why this topic matters.
3. **Concept slides, concept-first**: each slide's `<h2>` is a full sentence that states the idea (not a label).
   Definitions in `.def`, key terms in bold, the reasoning in short paragraphs, tables or diagrams (CSS/inline SVG).
4. **At least two worked examples** (`.esempio` with numbered steps and `.es-ris` result), one of them on a
   **new case** the textbook doesn't use, close to the students' life (school, sport, a shop, a phone app).
5. **Gli errori più comuni** slide: real mistakes students make in tests, each with the correction.
6. **Riepilogo**: 5-7 points plus a small glossary (`dl.glossario`), and an "In verifica:" callout.
7. Typically 12-18 lesson slides. Dense: use the full 1920x1080 slide (two or three columns, `.g` grid). A slide
   whose content ends above ~560px is too empty: fill it or merge it.

## Nero's rules for the new track (from his feedback, 2026-12-02/03)
- **No exercises in the lesson deck.** Exercises live only in the exercise set. The lesson links them quietly:
  `data-es="3"` (or `"3, 7"`) on the lesson slide that the exercise practises; the engine shows a small
  "✎ Esercizio 3" tag in the corner. Every exercise has `data-rif="<lesson slide number>"`, which shows
  "↩ Spiegazione, slide N". Lesson slide numbers count the cover as 1; exercise numbers count the index slide as 0.
- **Quotes and AI notes are welcome but never take a whole slide.** At most one `p.cit` (short quote, ≤ 30 words,
  with real author and source; only quotes you are sure are authentic, otherwise none) and at most one
  `p.nota-ai` (a two-line "today with AI" aside) per lesson, each inside a content slide.
- **Core concepts must be crystal clear**, so Nero can go deep in class.
- **No "alza la mano" engagement** (Nero, 2026-12-03: "it's cheap engagement"): no opinion polls or surveys with
  no right answer, no "vote by show of hands", "chi di voi…?", "indovina…" warm-ups, in slides or in the notes.
  Open a topic with content (what we know, what is missing, a real case), and practise with real exercises.
- **Never mention a concept without explaining it** (Nero, 2026-12-03: "you talk about quantum computers but don't
  explain what they are; never do that in any deck"). This holds for slides AND teacher notes, exercises included.
  Every term, technology, acronym, law or name you mention must be explained where it appears (a short plain-Italian
  definition), explained earlier in the same deck, or taught in an earlier lesson of the same class that the deck
  points back to. If it isn't worth a sentence of explanation, leave it out. No name-dropping.
- **Understandable with no prior knowledge** (Nero, 2026-12-03: the slide on cryptography and quantum computers "is
  still hard to understand without basics; change every slide like that in every deck"). A student who has only the
  earlier lessons of this class must be able to follow every slide on their own. Build each idea from the ground up:
  start from something they already know or a concrete everyday example, then add one new idea at a time, in simple
  words and short sentences, and give the technical term only once the idea is clear. Never pack several new concepts
  into one slide, a table cell or a chain of parenthetical glosses: split the idea over more slides (more slides are
  fine) or cut what isn't core. Side topics that need a lot of background (future technology, research, history full
  of names) get one plain sentence or go.
- **Quotes keep their source visible**: the `.cit` line shows author AND work or occasion (art. 70 LdA; PDFs have no
  notes). A role word for the author can be added, never in place of the work.
- **Images**: none for now. Do not download anything. If a picture would really help, leave an empty
  `<figure class="img-slot" data-prompt="…Italian description…"><figcaption>…</figcaption></figure>` (it only shows with `?bozza`); at most two per
  lesson. Never hotlink anything from another site (the licensing audit fails).
- **Old material stays untouched.** Never edit anything in `sito/contenuti/lezioni/`, `compiti/`, `verifiche/`.

## The exercise set
Match `gpoi-wbs-esercizi.html`: first slide `dark` with the level legend and `<ol class="indice-es" data-auto></ol>`,
then about 15-20 exercises in this order: **Ripasso** of earlier lessons (spaced retrieval, 3 quick quizzes) →
**Base** (quiz, trabocchetto, drag/categorize/match/order puzzles) → **Intermedio** (apply to a case, faded
worked example "Esempio da completare", "Trova l'errore", short open questions in test style "Domande da
verifica" with `.soluzione`) → **Avanzato** (laboratorio with clear steps and deliverable; one **compito di
realtà** following the make / write / discuss progression with a rubric) → **Biglietto d'uscita** (exit ticket).
Levels: `<p class="liv" data-l="1|2|3">Base|Intermedio|Avanzato · tipo</p>`.
Interactive components (copy the markup from the existing sets, don't invent new ones): `.poll` quizzes with
`data-tipo="quiz" data-risposta="A-D"` and a `.why` explanation, `.puzzle-trascina`, `.puzzle-categorie`,
`.puzzle-abbina`, `.puzzle-ordina`, `.puzzle-completa`, `.lab-tag`, `.timer`, `.check`. Every `data-id` must be
unique across the whole folder: prefix it with the lesson slug (e.g. `data-id="e-logica-q3"`).
Lab software must be free and usable at school (LibreOffice, browser tools, OnlineGDB, Flowgorithm, Scratch,
App Inventor, Tinkercad, VS Code, Java/Python, Packet Tracer, ProjectLibre…). No accounts with student personal data.

## Files and markup
- Slug: `<materia>-<argomento>` in lowercase with hyphens, e.g. `info-logica`, `tpsi-html`, `gpoi-mercato`,
  `tpsi5-rest` (Materia prefixes: `info` 1st year, `tpsi` 3E, `tpsi5` 5G, `gpoi` 5F). Check the name is free.
- Lesson: `sito/contenuti/percorso/<slug>.html`, `<body data-accent="…" data-esercizi="<slug>-esercizi.html">`.
  Exercises: `<slug>-esercizi.html`, `<body data-accent="…" data-lezione="<slug>.html">`. Same accent in both:
  `viola` for 1D/1E, `verde` 3E, `rosa` 5G, `arancio` or `blu` 5F (alternate by unit).
- Copy the `<head>` exactly from the sample (title `<Titolo> · Novaula`, `percorso.css`), end with
  `<script src="percorso.js"></script>`. Use only the classes in `percorso.css` and inline `style` for grid
  tweaks; **do not edit `percorso.css` or `percorso.js`** (if you need a new component, say so in your report).
- Every slide has `<aside class="notes">` in Italian, for the teacher.
- Don't touch shared files: `programma.json`, `genera.py`, `CHANGELOG.md`, `sito/app.js`, `sito/sw.js`, the
  audit script, the PDFs of other lessons. The coordinator of the writers does those.

## Sources and accuracy
- What the lesson must cover: its entry in `strumenti/percorso/programma.json` (title `t`; `da` = the classic
  topics it merges, ALL of whose content must be covered). `strumenti/percorso/fonti.json` lists, per lesson
  (`"<class>|<title>"`), the old classic decks for those topics: read them, keep everything that is correct and
  useful (concepts, examples, Nero's projects and context), drop what clutters, and go deeper.
- How Italian schools teach it: `/mnt/project-files/storywriting/research/reports/Italian technical school IT teaching.md`
  (Linee guida outcomes per year, textbook structure, exercise and test types, evidence on worked examples,
  retrieval practice and cognitive load). Read the parts for your subject and year.
- Write it yourself. Never copy text, figures or exercises from a textbook or website. Facts, dates, numbers,
  laws, standards and quotes must be correct and current (2026); if you are not sure, leave it out or say it
  more generally. Italian law and EU rules where relevant (GDPR, AI Act, CRA, D.Lgs. 81/08…).
- **No personal data**: never put real student names or data anywhere; invent neutral names when needed.

## Checks before you hand in (each lesson)
1. `node strumenti/percorso/controlla.js <slug> /tmp/claude-0/-home-user/0b6c69ae-f79d-555c-b508-328cf1d58846/scratchpad/shots/<slug>`
   must print `OK`. It checks links, quizzes, ids, notes, external resources, overflow at 1920x1080 and JS errors,
   and warns about empty slides. Fix every "DA CORREGGERE" and the warnings that make sense.
2. Look at the screenshots of every slide (`Read` the PNGs) and fix anything cramped, empty, overlapping or ugly.
3. Read your Italian once more for clarity and correctness (accents, apostrophes, «virgolette»).
4. Make the PDFs: `node strumenti/percorso/pdf.js sito contenuti/percorso/<slug>.html contenuti/percorso/<slug>-esercizi.html`
   (run from the repo root).
5. Do not commit, push or open PRs. Report: slug, the programma entry it implements (class + exact title `t`), slide
   and exercise counts, a one-sentence Italian description for the Programma (the `d` field, like the existing ones),
   anything you were unsure about.
