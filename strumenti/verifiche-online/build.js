#!/usr/bin/env node
/* Costruisce la verifica online 3E dai dati in 3e-dati.js.
   node strumenti/verifiche-online/build.js                 → simulazione nel sito + chiavi (HTML) in OUT
   node strumenti/verifiche-online/build.js --verifica HASH → anche la verifica vera nel sito (senza soluzioni)
   Le chiavi diventano PDF con pdf.js (Playwright). La verifica vera va nel sito solo quando il docente lo dice. */
const fs = require("fs"), path = require("path");
const D = require("./3e-dati.js");
const S = require("../../sito/contenuti/verifiche/online/scheduler.js");
const C = require("../../sito/contenuti/verifiche/online/correzione.js");
const ROOT = path.join(__dirname, "../..");
const SITO = path.join(ROOT, "sito/contenuti/verifiche/online");
const OUT = process.env.OUT || "/tmp/verifiche-online";
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2), hashArg = args.indexOf("--verifica") >= 0 ? args[args.indexOf("--verifica") + 1] : null;
const TITOLO = "Numeri, sistema operativo, HTML e CSS, processi";

// Soluzioni dei Gantt e aiuti, calcolati una volta per versione
function completa(varianti) {
  const out = JSON.parse(JSON.stringify(varianti));
  for (const v of Object.values(out)) {
    const procs = v.processi.tabella.map((x, i) => ({ nome: "P" + (i + 1), arrivo: x[0], durata: x[1] }));
    v.soluzioni_gantt = v.processi.gantt.map(a => {
      const tl = S.schedule(procs, a, 2), tm = S.tempi(procs, tl);
      return { algo: a, timeline: tl, attese: tm.map(x => x.attesa), media: tm.reduce((s, x) => s + x.attesa, 0) / procs.length };
    });
    v.suggerimenti = C.suggerimenti(v);
  }
  return out;
}
function strip(varianti) {
  const v = JSON.parse(JSON.stringify(varianti));
  Object.values(v).forEach(x => {
    x.so.forEach(q => delete q.ok);
    x.web.forEach(w => delete w.accetta);
    x.aperte.forEach(a => { delete a.guida; delete a.spunto; });
    delete x.soluzioni_gantt; delete x.suggerimenti;
  });
  return v;
}
function page(conf, withSolver) {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${conf.modo === "pratica" ? "Simulazione" : "Verifica"} · 3E TPSI · Novaula</title>
<link rel="stylesheet" href="verifica.css">
</head>
<body>
<main>
  <div class="top"><a href="../../../index.html#/c/3g/verifiche">← Novaula</a></div>
  <div id="app"><p class="muted">Caricamento…</p></div>
  <footer>Novaula · nessun nome, nessun dato personale: solo il codice del foglietto.</footer>
</main>
<script>window.VERIFICA = ${JSON.stringify(conf)};</script>
${withSolver ? '<script src="scheduler.js"></script>\n' : '<script src="../../../config.js"></script>\n'}<script src="correzione.js"></script>
<script src="verifica.js"></script>
</body>
</html>
`;
}

// Simulazione: con le soluzioni (si corregge da sola)
const base = { classe: "3E · TPSI", punti: D.PUNTI, regole: D.REGOLE };
fs.writeFileSync(path.join(SITO, "3e-simulazione.html"),
  page(Object.assign({ id: "3e-2026-12-simulazione", titolo: "Simulazione: " + TITOLO, modo: "pratica", ripasso: "3e-ripasso.pdf", varianti: completa(D.SIMULAZIONE) }, base), true));
console.log("scritto sito/contenuti/verifiche/online/3e-simulazione.html");

// Verifica vera: senza soluzioni, nome segreto; solo su richiesta
if (hashArg) {
  const f = `3e-verifica-${hashArg}.html`;
  fs.writeFileSync(path.join(SITO, f), page(Object.assign({ id: "3e-2026-12-" + hashArg, titolo: "Verifica: " + TITOLO, modo: "verifica", varianti: strip(D.VERIFICA) }, base), false));
  console.log("scritto sito/contenuti/verifiche/online/" + f);
  // La chiave va nel database (la legge solo il docente), mai nel sito.
  const chiave = { url: "contenuti/verifiche/online/" + f, punti: D.PUNTI, regole: D.REGOLE, varianti: {} };
  chiave.varianti = completa(D.VERIFICA);
  const id = "3e-2026-12-" + hashArg, q = s => "'" + String(s).replace(/'/g, "''") + "'";
  const sql = `-- Novaula 3.15.0 · la verifica online della 3E, la sua chiave e gli aiuti (solo docente e funzione verifica_aiuto).
-- Dopo 2026-12-10-verifiche-online.sql e 2026-12-14-verifiche-aiuti.sql.
-- Le consegne restano chiuse finché il docente non le apre dall'Area docente.
insert into verifiche_online_finestre (verifica, titolo, chiave)
values (${q(id)}, ${q("3E · " + TITOLO)}, ${q(JSON.stringify(chiave))}::jsonb)
on conflict (verifica) do update set titolo = excluded.titolo, chiave = excluded.chiave, aggiornata = now();
`;
  fs.writeFileSync(path.join(ROOT, "aggiornamenti/2026-12-14-verifica-3e-chiave.sql"), sql);
  console.log("scritto aggiornamenti/2026-12-14-verifica-3e-chiave.sql");
}
// Anteprima della verifica vera fuori dal sito (per il docente)
fs.writeFileSync(path.join(OUT, "anteprima-verifica.html"),
  page(Object.assign({ id: "3e-2026-12-anteprima", titolo: "Verifica: " + TITOLO, modo: "verifica", varianti: strip(D.VERIFICA) }, base), false));

/* ---------- Chiavi di correzione ---------- */
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ALGO = { fcfs: "FCFS, senza prelazione", sjf: "SJF senza prelazione", srtf: "SJF con prelazione", rr: "Round Robin, q = 2" };
const COL = ["#2f6fde", "#d0541f", "#11845f", "#7e45cc"];
const fmt = x => String(Math.round(x * 100) / 100).replace(".", ",");

function ganttHtml(procs, tl, N) {
  let rows = procs.map((p, i) => {
    let cells = "";
    for (let t = 0; t < N; t++) cells += `<td style="${tl[t] === i ? "background:" + COL[i] : ""}"></td>`;
    return `<tr><th>${p.nome}</th>${cells}</tr>`;
  }).join("");
  let axis = ""; for (let t = 0; t < N; t++) axis += `<td>${t}</td>`;
  return `<table class="g">${rows}<tr class="ax"><th></th>${axis}</tr></table>`;
}
function passi(procs, algo) {
  const tl = S.schedule(procs, algo, 2), seg = S.segmenti(tl);
  return seg.map(s => (s.p == null ? "CPU libera" : procs[s.p].nome) + " " + s.inizio + "–" + s.fine).join(" · ");
}
function passiConv(c) {
  if (c.da === 10) {
    let x = +c.x, p = [];
    while (x > 0) { p.push(`${x} ÷ ${c.a} = ${Math.floor(x / c.a)} r ${(x % c.a).toString(c.a).toUpperCase()}`); x = Math.floor(x / c.a); }
    return p.join("; ");
  }
  const n = c.x.length;
  return c.x.split("").map((d, i) => [C.digitVal(d), Math.pow(c.da, n - 1 - i)]).filter(x => x[0]).map(x => (x[0] === 1 ? "" : x[0] + "×") + x[1]).join(" + ") + " = " + parseInt(c.x, c.da);
}
function chiave(nome, varianti, simul) {
  let h = `<section class="cover"><p class="k">Novaula · 3E TPSI · ${simul ? "Simulazione" : "Verifica"} online</p><h1>Soluzioni e griglia di correzione</h1><p class="sub">${TITOLO}</p>
<p>Punteggio: conversioni ${D.PUNTI.conversioni}, sistema operativo ${D.PUNTI.so}, HTML e CSS ${D.PUNTI.web}, processi ${D.PUNTI.processi} (ogni Gantt 4, ogni attesa media 1), domande aperte ${D.PUNTI.aperte}. Totale 40: <b>voto = punti ÷ 4</b>.
Le versioni sono assegnate a caso; ognuna ha un Gantt senza prelazione e uno con prelazione.
<b>Aiuti:</b> uno per domanda, costa metà dei punti di quella domanda (conversione, risposta multipla, spazio: −0,5; Gantt: −2, solo sui punti del Gantt; domanda aperta: −2); i punti della domanda non scendono sotto zero. La pagina del docente li toglie da sola; qui sotto il testo di ogni aiuto. Le risposte multiple compaiono in ordine diverso per ogni studente: qui sono nell'ordine originale.</p></section>`;
  const sugg = {};
  for (const [k, v] of Object.entries(varianti)) {
    sugg[k] = C.suggerimenti(completa({ x: v }).x);
    h += `<section><h2>Versione ${k}</h2>`;
    h += `<h3>1. Conversioni (1 punto ciascuna)</h3><table class="t"><tr><th>Testo</th><th>Risultato</th><th>Passaggi</th><th>Aiuto (−0,5)</th></tr>`;
    v.conversioni.forEach((c, i) => h += `<tr><td>${c.x}<sub>${c.da}</sub> → base ${c.a}</td><td><b>${C.giusta(c)}<sub>${c.a}</sub></b></td><td>${passiConv(c)}</td><td class="n">${esc(sugg[k]["c" + i])}</td></tr>`);
    h += `</table><p class="n">Zeri a sinistra accettati (00001101 = 1101), maiuscole e minuscole uguali per le cifre A–F. Lo schema dei passaggi non dà punti. Errore tipico: resti letti dall'alto invece che dal basso.</p>`;
    h += `<h3>2. Sistema operativo (1 punto ciascuna)</h3><ol>`;
    v.so.forEach((q, i) => h += `<li>${esc(q.q)}<br><b>${esc(q.opzioni[q.ok])}</b> <span class="n">· aiuto: ${esc(sugg[k]["s" + i])}</span></li>`);
    h += `</ol><h3>3. HTML e CSS (1 punto per spazio)</h3>`;
    let n = 0;
    v.web.forEach(w => {
      h += `<p>${esc(w.intro)}</p><pre>${esc(w.codice).replace(/⟦(\d+)⟧/g, (m, i) => `<b class="sp">[${+i + 1}] ${esc(w.accetta[+i - n][0])}</b>`)}</pre><ol start="${n + 1}">`;
      w.aiuti.forEach((a, j) => h += `<li>${esc(a)}: <b>${w.accetta[j].map(esc).join("</b> oppure <b>")}</b> <span class="n">· aiuto: ${esc(sugg[k]["w" + (n + j)])}</span></li>`);
      h += `</ol>`; n += w.aiuti.length;
    });
    h += `<p class="n">Maiuscole e spazi non contano. Mezzo punto se l'idea è giusta ma c'è un errore di scrittura (per esempio css/stile.css senza ../, oppure &lt;/p&gt;&lt;/strong&gt; nell'ordine sbagliato vale 0: l'annidamento è il punto dell'esercizio).</p>`;
    const procs = v.processi.tabella.map((x, i) => ({ nome: "P" + (i + 1), arrivo: x[0], durata: x[1] }));
    h += `<h3>4. Processi</h3><table class="t"><tr><th>Processo</th><th>Creazione</th><th>Durata</th></tr>${procs.map(p => `<tr><td>${p.nome}</td><td>${p.arrivo}</td><td>${p.durata}</td></tr>`).join("")}</table>`;
    v.processi.gantt.forEach((algo, gi) => {
      const tl = S.schedule(procs, algo, 2), tm = S.tempi(procs, tl), media = tm.reduce((a, x) => a + x.attesa, 0) / 4;
      h += `<h4>${String.fromCharCode(65 + gi)}) ${ALGO[algo]}</h4><p class="n">${esc(D.REGOLE[algo])}</p>${ganttHtml(procs, tl, v.processi.celle)}
<p><b>Ordine:</b> ${passi(procs, algo)}</p><p class="n">Aiuto (−2): ${esc(sugg[k]["g" + gi])}</p>
<table class="t"><tr><th></th>${procs.map(p => `<th>${p.nome}</th>`).join("")}<th>Media</th></tr>
<tr><td>Fine</td>${tm.map(x => `<td>${x.fine}</td>`).join("")}<td></td></tr>
<tr><td>Completamento (fine − creazione)</td>${tm.map(x => `<td>${x.completamento}</td>`).join("")}<td>${fmt(tm.reduce((a, x) => a + x.completamento, 0) / 4)}</td></tr>
<tr><td>Attesa (completamento − durata)</td>${tm.map(x => `<td>${x.attesa}</td>`).join("")}<td><b>${fmt(media)}</b></td></tr></table>`;
    });
    h += `<p class="n">Gantt: 4 punti × (unità di tempo giuste ÷ unità totali), arrotondato al mezzo punto. Un'unità è giusta se lavora il processo giusto, e uno solo. Attesa media: 1 punto se giusta; se è sbagliata solo perché viene da un Gantt sbagliato ma il calcolo è coerente, 0,5. Errori tipici: dimenticare la prelazione all'arrivo di un processo più corto; in Round Robin rimettere in coda il processo interrotto prima di chi arriva nello stesso istante; attesa calcolata come inizio − creazione anche quando il processo è stato interrotto.</p>`;
    h += `<h3>5. Domande aperte (4 punti ciascuna)</h3>`;
    v.aperte.forEach((a, i) => h += `<p><b>${i + 1}. ${esc(a.q)}</b></p><ul>${a.guida.map(g => `<li>${esc(g)}</li>`).join("")}</ul><p class="n">Aiuto (−2): ${esc(a.spunto)}</p>`);
    h += `<p class="n">Ogni punto vale 1 se è detto con parole proprie e senza errori; 0,5 se è accennato o con un'imprecisione.</p></section>`;
  }
  const html = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>${nome}</title><style>
@page{size:A4;margin:14mm 14mm 16mm}
body{font:10.5pt/1.42 "DM Sans",Arial,sans-serif;color:#172033}
h1{font:800 22pt "Bricolage Grotesque",sans-serif;margin:4px 0}h2{font:800 16pt "Bricolage Grotesque",sans-serif;border-bottom:2px solid #2f6fde;padding-bottom:3px;margin-top:0}
h3{font:700 12pt "Bricolage Grotesque",sans-serif;margin:14px 0 4px;color:#2f6fde}h4{margin:10px 0 2px}
section{page-break-before:always}section.cover{page-break-before:auto}.k{font:700 9pt sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#2f6fde}.sub{font-size:13pt}
table.t{border-collapse:collapse;margin:4px 0}table.t td,table.t th{border:1px solid #ccd;padding:2px 7px;text-align:left}
table.g{border-collapse:collapse;margin:4px 0}table.g td{border:1px solid #ccd;width:20px;height:16px;padding:0}table.g th{padding-right:6px;font-family:monospace}
table.g tr.ax td{border:0;font:8pt monospace;color:#666;text-align:left}
pre{background:#f1f3f8;padding:6px 10px;border-radius:6px;font:9pt/1.45 "JetBrains Mono",monospace;white-space:pre-wrap}.sp{background:#ffe45c}
.n{color:#596179;font-size:9.5pt}ol,ul{margin:2px 0;padding-left:20px}li{margin:2px 0}
</style></head><body>${h}</body></html>`;
  fs.writeFileSync(path.join(OUT, nome + ".html"), html);
  console.log("scritto " + path.join(OUT, nome + ".html"));
}
chiave("3E-TPSI-verifica-online-soluzioni", D.VERIFICA, false);
chiave("3E-TPSI-simulazione-online-soluzioni", D.SIMULAZIONE, true);
