# Correction file format `novaula-correction/1`

One plain JSON file per piece of classwork (a test, a homework, a lab, a project), with every hand-in
in it. Extension: `.ncr.json`. Risultati (`risultati.html`, offline) reads them, and builds them itself from a
Novaula test export (key comparison on the teacher's PC). Other tools may write them too.
The format is meant to outlive Novaula: any classwork, any subject, any marking scale.

Rules that never change:
- A hand-in is identified only by its **code** (the anonymous code from the teacher's paper table).
  No names, no class lists, no registro numbers in the file. Names live only inside Risultati on the
  teacher's PC.
- Every score in a file is a **proposal**. The teacher can change each one and decides every mark.
- Nero's rule (2026-12-30): no AI is used for corrections. `auto: false` (a reading by an AI) exists in the
  format but is not used.
- Text is in the language of the class (Italian); keys are in English.
- Unknown keys are ignored by readers, so the format can grow without breaking old files.

## Top level

```json
{
  "format": "novaula-correction/1",
  "generated": "2026-12-30T11:00:00Z",
  "generator": "Claude (Novaula) · strumenti/risultati/verifica-online.js",
  "assignment": { ... },
  "submissions": [ ... ]
}
```

## `assignment`

| key | type | meaning |
|---|---|---|
| `id` | string, required | stable id, e.g. `3e-2026-12-23c5e6dfb3`. Teacher edits are saved under it. |
| `title` | string, required | shown in the list |
| `class`, `subject` | string | e.g. `3E`, `TPSI` |
| `kind` | string | `test`, `homework`, `lab`, `project`, `oral`, `other` |
| `date` | ISO date | when it was done |
| `max_points` | number | total points |
| `grade` | object | how points become a mark: `{"type":"divide","by":4}`, `{"type":"linear","min":2,"max":10}` (0 points → min, full → max), `{"type":"table","steps":[[0,"4"],[20,"6"],[30,"8"]]}` (points ≥ first value → label) or `{"type":"none"}` |
| `round` | number | marks are rounded to this step (default 0.25; 0.5 for halves) |
| `sections` | array | `{ "id", "title", "max_points", "note"? }` in display order |
| `criteria` | array | evaluation criteria, see below |
| `rules` | array of strings | general marking rules (hint penalties, partial credit, tolerance…) |
| `variants` | object | optional: `{ "A": {"note": "FCFS + SJF con prelazione"} }` |

### Criteria

```json
{ "id": "a0.k1", "applies_to": ["A:a0"], "title": "User mode", "points": 1,
  "description": "La modalità limitata delle applicazioni: vedono solo la propria memoria…",
  "levels": [ {"points": 1, "label": "pieno"}, {"points": 0.5, "label": "parziale"}, {"points": 0, "label": "assente"} ] }
```
`applies_to` lists `variant:item` ids (or bare item ids when there are no variants). `levels` is optional;
without it the criterion is met (full points), half met, or not met.

## `submissions[]`

| key | meaning |
|---|---|
| `code` | anonymous code, required |
| `variant` | version letter, if any |
| `started`, `submitted` | ISO times |
| `hints` | item ids where the student asked for a hint |
| `items` | the corrected answers, in order |
| `summary` | `{ "points", "max_points", "grade", "strengths": [], "to_improve": [], "comment" }` (proposal) |
| `flags` | notes for the teacher: `["consegna doppia: tenuta l'ultima"]` |

### `items[]`

| key | meaning |
|---|---|
| `id` | item id, unique in the submission (`c0`, `s3`, `a1`…) |
| `section` | a section id |
| `number` | label shown, e.g. `1.3` |
| `prompt` | the question, as blocks (see below) or a string |
| `answer` | what the student gave, as blocks |
| `expected` | the right answer or model answer, as blocks |
| `status` | `correct`, `partial`, `wrong`, `blank`, `review` (open questions waiting for the teacher) |
| `points`, `max_points` | points proposed (after any penalty) and the item's maximum |
| `penalty` | `{ "points": 0.5, "reason": "aiuto usato" }` (already taken off `points`) |
| `why` | the reason it is right or wrong, in plain words for the student |
| `steps` | optional worked solution, as blocks |
| `criteria` | `[{ "id": "a0.k1", "met": "yes" \| "partial" \| "no", "points": 1, "note": "…" }]` |
| `auto` | `true` when scored by code against the key, `false` when it is a reading by Claude |
| `confidence` | for `auto: false`: `high`, `medium`, `low` (low = look at it first) |

### Blocks

A block list is an array; a plain string is the same as `[{"type":"text","text": "…"}]`.

| type | fields |
|---|---|
| `text` | `text` (line breaks kept) |
| `code` | `text`, `lang`, optional `marks: [{"line": 3, "ok": false}]` |
| `choice` | `options: []`, `selected: n \| null`, `correct: n` |
| `list` | `items: []` (strings) |
| `table` | `head: []`, `rows: [[]]` |
| `timeline` | `axis: n` (cells), `rows: [{ "label": "P1", "cells": [0,0,1,1,…], "color": n }]`, optional `compare` (same shape, drawn under it as the solution) |
| `image` | `src` (a `data:` URI only: the app never loads anything from the network), `alt` |
| `note` | `text`, `tone`: `info`, `warn` |

## Teacher edits (`novaula-correction-edits/1`)

Risultati saves the teacher's changes in the browser and can export them as a file:
```json
{ "format": "novaula-correction-edits/1", "assignment": "3e-…", "edits": { "K7Q2": { "items": { "a0": { "points": 3, "note": "…" } }, "comment": "…", "done": true } } }
```
Edits never contain names. The name table is exported separately, as CSV `codice,nome`, and only when the
teacher asks.
