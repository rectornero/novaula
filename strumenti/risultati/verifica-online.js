#!/usr/bin/env node
/* Dalle consegne di una verifica online Novaula a un file di correzione novaula-correction/1 (FORMATO.md),
   da aprire con risultati.html sul PC del docente.

   node strumenti/risultati/verifica-online.js --classe 3e --verifica 3e-2026-12-23c5e6dfb3 \
        --consegne consegne.json [--aiuti aiuti.json] [--letture letture.json] --out file.ncr.json

   consegne.json: righe di verifiche_online  [{codice, variante, risposte, iniziata, consegnata}]
   aiuti.json:    righe di verifiche_online_aiuti [{codice, domanda}]
   letture.json:  prima lettura delle domande aperte (bozza, auto:false), per codice:
                  { "K7Q2": { "a0": { "criteri": ["yes","partial","no","yes"], "note": ["…",…], "perche": "…", "sicurezza": "medium" } } }

   Le parti chiuse si correggono solo con il codice (correzione.js, la stessa della pagina docente).
   Le consegne contengono dati personali pseudonimi: tenere i file fuori dal repo e dalla cartella condivisa
   (licensing/notes/2026-12-30-3e-correzione-ai.md). Solo la classe 3E (verifica di tipo base) per ora. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../..");
const ON = path.join(ROOT, "sito/contenuti/verifiche/online");
const C = require(path.join(ON, "correzione.js"));
const S = require(path.join(ON, "scheduler.js"));

function arg(n, d) { const i = process.argv.indexOf("--" + n); return i >= 0 ? process.argv[i + 1] : d; }
const CL = arg("classe", "3e"), VID = arg("verifica"), OUT = arg("out");
if (!VID || !arg("consegne") || !OUT) { console.error("Uso: --classe 3e --verifica ID --consegne f.json [--aiuti f.json] [--letture f.json] --out f.ncr.json"); process.exit(2); }
if (CL !== "3e") { console.error("Per ora solo 3e (verifica di tipo base)."); process.exit(2); }
const D = require(path.join(ROOT, "strumenti/verifiche-online", CL + "-dati.js"));
const W = require(path.join(__dirname, "spiegazioni-" + CL + ".js"));
const rows = JSON.parse(fs.readFileSync(arg("consegne"), "utf8"));
const aiuti = arg("aiuti") ? JSON.parse(fs.readFileSync(arg("aiuti"), "utf8")) : [];
const letture = arg("letture") ? JSON.parse(fs.readFileSync(arg("letture"), "utf8")) : {};
const P = D.PUNTI, fmt = C.fmt;

// soluzioni dei Gantt, come in build.js
const V = JSON.parse(JSON.stringify(D.VERIFICA));
for (const v of Object.values(V)) {
  v.procs = v.processi.tabella.map((x, i) => ({ nome: "P" + (i + 1), arrivo: x[0], durata: x[1] }));
  v.soluzioni_gantt = v.processi.gantt.map(a => {
    const tl = S.schedule(v.procs, a, 2), tm = S.tempi(v.procs, tl);
    return { algo: a, timeline: tl, attese: tm.map(x => x.attesa), media: tm.reduce((s, x) => s + x.attesa, 0) / v.procs.length };
  });
}
const ALGO = { fcfs: "FCFS", sjf: "SJF senza prelazione", srtf: "SJF con prelazione", rr: "Round Robin (q = 2)" };
const SUP = n => String(n).split("").map(d => "₀₁₂₃₄₅₆₇₈₉"[+d]).join("");

/* ---------- criteri delle domande aperte, dalla traccia ---------- */
const criteria = [];
for (const [ver, v] of Object.entries(V)) v.aperte.forEach((q, i) => q.guida.forEach((g, k) => {
  const m = g.match(/^(.*?)\s*\((\d+(?:[.,]\d+)?) punt[oi]\)\.?$/), testo = m ? m[1] : g, pt = m ? +m[2].replace(",", ".") : P.aperte / v.aperte.length / q.guida.length;
  const tit = testo.split(/[:;]/)[0].slice(0, 60);
  criteria.push({ id: `${ver}.a${i}.k${k + 1}`, applies_to: [`${ver}:a${i}`], group: `Versione ${ver} · domanda aperta ${i + 1}`, title: tit, description: testo, points: pt,
    levels: [{ points: pt, label: "pieno" }, { points: pt / 2, label: "in parte" }, { points: 0, label: "assente" }] });
}));

/* ---------- aiuto pagato ---------- */
function pay(v, usati, id, lordi) {
  if (usati.indexOf(id) < 0 || !lordi) return { points: lordi, penalty: usati.indexOf(id) >= 0 ? { points: 0, reason: "aiuto chiesto (nessun punto da togliere)" } : null };
  const c = C.costo(v, P, id), p = Math.max(0, lordi - c);
  return { points: p, penalty: { points: lordi - p, reason: "aiuto chiesto: costa metà dei punti della domanda" } };
}

/* ---------- conversioni ---------- */
function convSteps(c) {
  if (c.da === 10) {
    let x = +c.x; const p = [];
    while (x > 0) { p.push(`${x} ÷ ${c.a} = ${Math.floor(x / c.a)} resto ${(x % c.a).toString(c.a).toUpperCase()}`); x = Math.floor(x / c.a); }
    return p.join("\n") + `\nResti letti dal basso verso l'alto: ${C.giusta(c)}`;
  }
  const n = c.x.length;
  return c.x.split("").map((d, i) => `${C.digitVal(d)} × ${c.da}^${n - 1 - i} = ${C.digitVal(d) * Math.pow(c.da, n - 1 - i)}`).join("\n") + `\nSomma: ${parseInt(c.x, c.da)}`;
}
function convWhy(c, a, ok) {
  const g = C.giusta(c), s = String(a || "").replace(/\s+/g, "").toUpperCase();
  if (ok) return c.da === 10 ? `Giusto: dividendo per ${c.a} e leggendo i resti dal basso si ottiene ${g}.` : `Giusto: ogni cifra per la sua potenza di ${c.da}, poi la somma, dà ${g}.`;
  if (!s) return "Nessuna risposta.";
  if (c.da === 10 && s.split("").reverse().join("") === g) return `Le cifre sono quelle giuste ma in ordine inverso: i resti si leggono dall'ultimo al primo (dal basso verso l'alto). Giusto: ${g}.`;
  if (c.da === 10 && /^[0-9A-F]+$/.test(s) && !isNaN(parseInt(s, c.a)) && Math.abs(parseInt(s, c.a) - +c.x) <= Math.max(2, c.x * 0.1) && s.split("").every(ch => C.digitVal(ch) < c.a))
    return `Il procedimento è quasi giusto: ${s}${SUP(c.a)} vale ${parseInt(s, c.a)}, non ${c.x}. Controlla una divisione o un resto. Giusto: ${g}.`;
  if (c.da === 10 && s.split("").some(ch => C.digitVal(ch) >= c.a || C.digitVal(ch) < 0)) return `In base ${c.a} si usano solo le cifre da 0 a ${(c.a - 1).toString(16).toUpperCase()}. Giusto: ${g}.`;
  if (c.a === 10 && C.num(s) !== null) {
    const x = C.num(s), right = parseInt(c.x, c.da), n = c.x.length;
    for (let i = 0; i < n; i++) { const d = C.digitVal(c.x[i]); if (d && Math.abs(x - right) === d * Math.pow(c.da, n - 1 - i)) return `Hai saltato o sbagliato una potenza: la cifra ${c.x[i]} in posizione ${n - 1 - i} vale ${d} × ${c.da}^${n - 1 - i} = ${d * Math.pow(c.da, n - 1 - i)}. Giusto: ${right}.`; }
    if (x === parseInt(c.x.split("").reverse().join(""), c.da)) return `Hai dato le potenze partendo da sinistra: la potenza 0 è la cifra più a destra. Giusto: ${right}.`;
    return `${c.x}${SUP(c.da)} vale ${right}: moltiplica ogni cifra per la sua potenza di ${c.da} (da destra: ${c.da}⁰, ${c.da}¹, …) e somma.`;
  }
  return `Il risultato giusto è ${g}${SUP(c.a)}. Rifai il procedimento passo per passo (vedi sotto).`;
}
function workBlock(c, lav) {
  if (!lav) return null;
  if (c.da === 10) {
    const rows = (lav.q || []).map((q, k) => [k === 0 ? c.x : (lav.d || [])[k] || "", "÷ " + c.a, q || "", (lav.r || [])[k] || ""]).filter(r => r[2] || r[3]);
    return rows.length ? { type: "table", head: ["numero", "", "quoziente", "resto"], rows } : null;
  }
  const n = c.x.length, cols = [];
  for (let j = 0; j < n; j++) if ((lav.v || [])[j] || (lav.c || [])[j]) cols.push([`${c.da}^${n - 1 - j}`, (lav.v || [])[j] || "", (lav.c || [])[j] || ""]);
  return cols.length ? { type: "table", head: ["potenza", "valore scritto", "cifra scritta"], rows: cols } : null;
}

/* ---------- Gantt ---------- */
function timelineRows(v, bars, N) {
  return v.procs.map((p, row) => {
    const cells = []; for (let t = 0; t < N; t++) cells.push((bars[row] || []).some(b => b[0] <= t && t < b[1]) ? 1 : 0);
    return { label: p.nome, cells, color: row };
  });
}
function solRows(v, tl, N) { return v.procs.map((p, row) => { const cells = []; for (let t = 0; t < N; t++) cells.push(tl[t] === row ? 1 : 0); return { label: p.nome, cells, color: row }; }); }
function ganttWhy(v, sg, bars, G) {
  const tl = sg.timeline, wrong = [];
  for (let t = 0; t < tl.length; t++) {
    const who = []; bars.forEach((rb, row) => { if ((rb || []).some(b => b[0] <= t && t < b[1])) who.push(row); });
    const ok = who.length === (tl[t] == null ? 0 : 1) && (tl[t] == null || who[0] === tl[t]);
    if (!ok) wrong.push({ t, who, want: tl[t] });
  }
  const empty = bars.every(rb => !(rb || []).length);
  if (empty) return "Gantt non compilato.";
  if (!wrong.length) return `Tutte le ${tl.length} unità di tempo sono giuste: ${ALGO[sg.algo]} applicato bene.`;
  const f = wrong[0], nm = r => "P" + (r + 1);
  let first;
  if (f.who.length > 1) first = `a t = ${f.t} hai messo insieme ${f.who.map(nm).join(" e ")}, ma la CPU è una sola`;
  else if (f.want == null) first = `a t = ${f.t} la CPU doveva restare libera (nessun processo arrivato o tutti finiti)`;
  else first = `a t = ${f.t} la CPU doveva andare a ${nm(f.want)}` + (f.who.length ? `, non a ${nm(f.who[0])}` : ", invece è vuota");
  const rule = D.REGOLE[sg.algo] || "";
  return `${G.giuste} unità giuste su ${G.totale}. Il primo errore: ${first}. Regola: ${rule}`;
}
function mediaFromBars(v, bars) {
  // attesa media calcolata dal Gantt dello studente (per dare mezzo punto se la media è coerente col suo disegno)
  let s = 0;
  for (let i = 0; i < v.procs.length; i++) {
    const b = bars[i] || []; if (!b.length) return null;
    const fine = Math.max(...b.map(x => x[1])), lav = b.reduce((a, x) => a + (x[1] - x[0]), 0);
    if (lav !== v.procs[i].durata) return null;
    s += fine - v.procs[i].arrivo - v.procs[i].durata;
  }
  return s / v.procs.length;
}

/* ---------- una consegna ---------- */
function correct(row) {
  const v = V[row.variante], r = row.risposte || {}, W2 = W[row.variante];
  if (!v) return { code: row.codice, variant: row.variante, items: [], flags: ["versione sconosciuta: " + row.variante] };
  const usati = aiuti.filter(a => a.codice === row.codice).map(a => a.domanda);
  const g = C.grade(v, P, r, usati), items = [];
  // 1. conversioni
  const pc = P.conversioni / v.conversioni.length;
  v.conversioni.forEach((c, i) => {
    const a = (r.conv || [])[i], ok = g.conv[i], py = pay(v, usati, "c" + i, ok ? pc : 0), lav = workBlock(c, (r.lav || {})["c" + i]);
    items.push({ id: "c" + i, section: "conv", number: "1." + (i + 1), prompt: `Converti ${c.x}${SUP(c.da)} in base ${c.a}`,
      answer: [{ type: "text", text: a ? `${a}` : "" }].concat(lav ? [{ type: "note", tone: "info", text: "Schema compilato dallo studente:" }, lav] : []),
      expected: `${C.giusta(c)}${SUP(c.a)}`, steps: [{ type: "code", text: convSteps(c) }],
      status: ok ? "correct" : a ? "wrong" : "blank", points: py.points, max_points: pc, penalty: py.penalty, why: convWhy(c, a, ok), auto: true });
  });
  // 2. sistema operativo
  const ps = P.so / v.so.length;
  v.so.forEach((q, i) => {
    const a = r.so ? r.so[i] : null, ok = g.so[i], py = pay(v, usati, "s" + i, ok ? ps : 0);
    items.push({ id: "s" + i, section: "so", number: "2." + (i + 1), prompt: q.q, answer: [{ type: "choice", options: q.opzioni, selected: a == null ? null : a, correct: q.ok }],
      expected: q.opzioni[q.ok], status: ok ? "correct" : a == null ? "blank" : "wrong", points: py.points, max_points: ps, penalty: py.penalty,
      why: (ok ? "Giusto. " : a == null ? "Nessuna risposta. " : `«${q.opzioni[a]}» non è giusta. `) + W2.so[i], auto: true });
  });
  // 3. HTML e CSS
  let k = 0; const nb = v.web.reduce((s, w) => s + w.accetta.length, 0), pw = P.web / nb;
  v.web.forEach((w, wi) => w.accetta.forEach((acc, j) => {
    const a = (r.web || [])[k], ok = g.web[k], py = pay(v, usati, "w" + k, ok ? pw : 0);
    const code = w.codice.replace(/⟦(\d+)⟧/g, (m, n) => +n === k ? "⟦ ? ⟧" : "…");
    const line = w.codice.split("\n").findIndex(l => l.indexOf("⟦" + k + "⟧") >= 0) + 1;
    items.push({ id: "w" + k, section: "web", number: "3." + (k + 1), prompt: [{ type: "text", text: (j === 0 ? w.intro + "\n" : "") + "Spazio " + (k + 1) + ": " + w.aiuti[j] }, { type: "code", text: code, marks: [{ line, ok }] }],
      answer: [{ type: "code", text: a == null || a === "" ? "" : String(a) }], expected: [{ type: "code", text: acc.join("   oppure   ") }],
      status: ok ? "correct" : a ? "wrong" : "blank", points: py.points, max_points: pw, penalty: py.penalty,
      why: (ok ? "Giusto. " : a ? `«${a}» non va bene. ` : "Nessuna risposta. ") + W2.web[k], auto: true });
    k++;
  }));
  // 4. processi
  const tab = { type: "table", head: ["Processo", "Arrivo", "Durata"], rows: v.procs.map(p => [p.nome, String(p.arrivo), String(p.durata)]) };
  v.soluzioni_gantt.forEach((sg, gi) => {
    const G = g.gantt[gi], N = v.processi.celle, bars = G.bars || [];
    items.push({ id: "g" + gi, section: "proc", number: "4." + (gi * 2 + 1), prompt: [{ type: "text", text: `Disegna il Gantt con ${ALGO[sg.algo]}.` }, tab],
      answer: [{ type: "timeline", axis: N, rows: timelineRows(v, bars, N), compare: { rows: solRows(v, sg.timeline, N) } }],
      status: G.giuste === G.totale ? "correct" : G.lordi > 0 ? "partial" : bars.every(b => !(b || []).length) ? "blank" : "wrong",
      points: G.punti, max_points: C.domande(v, P).find(d => d.id === "g" + gi).punti, penalty: usati.indexOf("g" + gi) >= 0 ? { points: G.lordi - G.punti, reason: "aiuto chiesto: costa metà dei punti della domanda" } : null,
      why: ganttWhy(v, sg, bars, G), auto: true });
    const m = r.proc && r.proc.media ? r.proc.media[gi] : "", mv = C.num(m), mine = mediaFromBars(v, bars);
    let st, pts, why;
    if (g.media[gi]) { st = "correct"; pts = 1; why = `Giusto: attese ${sg.attese.join(" + ")} = ${sg.attese.reduce((a, b) => a + b, 0)}, diviso ${v.procs.length} = ${fmt(sg.media)}.`; }
    else if (mv === null) { st = "blank"; pts = 0; why = "Nessuna attesa media scritta."; }
    else if (mine !== null && Math.abs(mine - mv) < 0.01) { st = "partial"; pts = 0.5; why = `${m} è la media giusta per il TUO Gantt (che però ha errori): mezzo punto per il calcolo coerente. Con il Gantt giusto: ${fmt(sg.media)}.`; }
    else { st = "wrong"; pts = 0; why = `Attesa = completamento − arrivo − durata, per ogni processo; poi la media. Con il Gantt giusto: attese ${sg.attese.join(", ")}, media ${fmt(sg.media)}.` + (mine !== null ? ` Anche dal tuo Gantt verrebbe ${fmt(mine)}.` : ""); }
    items.push({ id: "m" + gi, section: "proc", number: "4." + (gi * 2 + 2), prompt: `Attesa media con ${ALGO[sg.algo]}`, answer: m || "", expected: fmt(sg.media), status: st, points: pts, max_points: 1, why, auto: true });
  });
  // 5. aperte
  const pa = P.aperte / v.aperte.length, L = letture[row.codice] || {};
  v.aperte.forEach((q, i) => {
    const a = (r.aperte || [])[i] || "", l = L["a" + i], ids = q.guida.map((_, kk) => `${row.variante}.a${i}.k${kk + 1}`);
    const crit = ids.map((id, kk) => ({ id, met: l && l.criteri ? l.criteri[kk] : "no", note: l && l.note ? l.note[kk] || "" : "" }));
    let lordi = null, status = "review";
    if (l && l.criteri) {
      lordi = crit.reduce((s, c) => s + (c.met === "yes" ? 1 : c.met === "partial" ? 0.5 : 0) * pa / q.guida.length, 0);
      status = lordi >= pa ? "correct" : lordi > 0 ? "partial" : "wrong";
    }
    if (!a.trim()) { status = "blank"; lordi = 0; }
    const used = usati.indexOf("a" + i) >= 0, pen = used && lordi ? Math.min(lordi, C.costo(v, P, "a" + i)) : 0;
    items.push({ id: "a" + i, section: "open", number: "5." + (i + 1), prompt: q.q, answer: a, expected: [{ type: "list", items: q.guida }],
      status, points: lordi == null ? 0 : lordi - pen, max_points: pa, penalty: used ? { points: pen, reason: "aiuto chiesto: costa metà dei punti della domanda" } : null,
      criteria: crit, why: !a.trim() ? "Nessuna risposta." : l ? l.perche : "Da leggere: segna i criteri soddisfatti.", auto: !a.trim() ? true : false, confidence: l ? l.sicurezza || "medium" : "low" });
  });
  const tot = items.reduce((s, it) => s + it.points, 0);
  const secT = id => items.filter(it => it.section === id).reduce((s, it) => s + it.points, 0);
  const strengths = [], weak = [];
  [["conv", "le conversioni", P.conversioni], ["so", "il sistema operativo", P.so], ["web", "HTML e CSS", P.web], ["proc", "lo scheduling dei processi", P.processi], ["open", "le domande aperte", P.aperte]].forEach(([id, n, mx]) => {
    const r2 = secT(id) / mx; if (id === "open" && !letture[row.codice]) return;
    if (r2 >= 0.8) strengths.push(n[0].toUpperCase() + n.slice(1) + ": " + fmt(secT(id)) + " su " + mx);
    else if (r2 < 0.5) weak.push(n[0].toUpperCase() + n.slice(1) + ": " + fmt(secT(id)) + " su " + mx);
  });
  return { code: row.codice, variant: row.variante, started: row.iniziata, submitted: row.consegnata, hints: usati, items,
    summary: { points: tot, max_points: 40, grade: fmt(Math.round(tot / 4 * 4) / 4), strengths, to_improve: weak, comment: "" }, flags: [] };
}

/* ---------- consegne doppie: tengo l'ultima ---------- */
const by = {};
rows.forEach(r => { (by[r.codice] = by[r.codice] || []).push(r); });
const subs = Object.keys(by).sort().map(c => {
  const list = by[c].sort((a, b) => String(a.consegnata).localeCompare(String(b.consegnata))), s = correct(list[list.length - 1]);
  if (list.length > 1) s.flags.push(`${list.length} consegne con questo codice: corretta l'ultima (${list[list.length - 1].consegnata}).`);
  return s;
});

const out = {
  format: "novaula-correction/1", generated: new Date().toISOString(), generator: "Claude (Novaula) · strumenti/risultati/verifica-online.js",
  assignment: {
    id: VID, title: "Verifica online · Numeri, sistema operativo, HTML e CSS, processi", class: "3E", subject: "TPSI", kind: "test",
    date: (rows[0] && rows[0].consegnata || "").slice(0, 10), max_points: 40, grade: { type: "divide", by: 4, max: 10 }, round: 0.25,
    sections: [
      { id: "conv", title: "1. Conversioni", max_points: P.conversioni },
      { id: "so", title: "2. Sistema operativo", max_points: P.so },
      { id: "web", title: "3. HTML e CSS", max_points: P.web },
      { id: "proc", title: "4. Processi", max_points: P.processi, note: "Ogni Gantt 4 punti in proporzione alle unità di tempo giuste (−1 per ogni unità disegnata oltre la fine); ogni attesa media 1 punto." },
      { id: "open", title: "5. Domande aperte", max_points: P.aperte, note: "4 criteri da 1 punto per domanda, dalla traccia di correzione." }],
    criteria,
    rules: [
      "Voto = punti ÷ 4 (40 punti = 10), arrotondato al quarto di voto.",
      "Ogni aiuto chiesto costa metà dei punti della sua domanda; i punti di una domanda non scendono mai sotto zero.",
      "Conversioni: vale solo il risultato; gli zeri davanti non contano. Lo schema compilato serve a capire l'errore.",
      "HTML e CSS: si confronta senza spazi e senza maiuscole; sono accettate le forme equivalenti (per esempio #f80 per #ff8800).",
      "Gantt: si contano le unità di tempo in cui la CPU è assegnata come nella soluzione; un'unità con due processi o con la CPU vuota quando non doveva è sbagliata.",
      "Attesa media: 1 punto se giusta; 0,5 se è coerente con il Gantt (sbagliato) disegnato dallo studente.",
      "Domande aperte: ogni criterio pieno 1 punto, in parte 0,5. La prima lettura di Claude è una bozza: il voto lo decide il docente."],
    variants: { A: { note: "FCFS + SJF con prelazione" }, B: { note: "SJF senza prelazione + Round Robin (q = 2)" } }
  },
  submissions: subs
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`${subs.length} consegne → ${OUT}`);
