#!/usr/bin/env node
/* Costruisce la verifica online 5F GPOI dai dati in 5f-dati.js (stesso motore della 3E: verifica.js + progetto.js + progetto-ui.js).
   node strumenti/verifiche-online/build-5f.js                 → simulazione nel sito + anteprima e chiavi (HTML) in OUT
   node strumenti/verifiche-online/build-5f.js --verifica HASH → anche la verifica vera nel sito (senza soluzioni) e la chiave SQL
   Le chiavi diventano PDF con pdf.js (Playwright). La verifica vera va nel sito solo quando il docente lo dice. */
const fs = require("fs"), path = require("path");
const D = require("./5f-dati.js");
const N = require("../../sito/contenuti/verifiche/online/progetto.js");
const ROOT = path.join(__dirname, "../..");
const SITO = path.join(ROOT, "sito/contenuti/verifiche/online");
const OUT = process.env.OUT || "/tmp/verifiche-online";
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2), hashArg = args.indexOf("--verifica") >= 0 ? args[args.indexOf("--verifica") + 1] : null;
const TITOLO = "Dal Project Charter a WBS, PERT, CPM e Gantt";
const TOT = Object.values(D.PUNTI).reduce((a, b) => a + b, 0);

function completa(varianti) {
  const out = JSON.parse(JSON.stringify(varianti));
  for (const v of Object.values(out)) v.suggerimenti = N.suggerimenti(v);
  return out;
}
function strip(varianti) {
  const v = JSON.parse(JSON.stringify(varianti));
  Object.values(v).forEach(x => { delete x.wbs; delete x.suggerimenti; x.aperte.forEach(a => { delete a.guida; delete a.spunto; }); });
  return v;
}
function page(conf, pratica) {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${pratica ? "Simulazione" : "Verifica"} · 5F GPOI · Novaula</title>
<link rel="stylesheet" href="verifica.css">
</head>
<body>
<main>
  <div class="top"><a href="../../../index.html#/c/5f/verifiche">← Novaula</a></div>
  <div id="app"><p class="muted">Caricamento…</p></div>
  <footer>Novaula · nessun nome, nessun dato personale: solo il codice del foglietto.</footer>
</main>
<script>window.VERIFICA = ${JSON.stringify(conf)};</script>
${pratica ? "" : '<script src="../../../config.js"></script>\n'}<script src="progetto.js"></script>
<script src="correzione.js"></script>
<script src="progetto-ui.js"></script>
<script src="verifica.js"></script>
</body>
</html>
`;
}

const base = { classe: "5F · GPOI", punti: D.PUNTI };
fs.writeFileSync(path.join(SITO, "5f-simulazione.html"),
  page(Object.assign({ id: "5f-2026-12-simulazione", titolo: "Simulazione: " + TITOLO, modo: "pratica", ripasso: "5f-ripasso.pdf", varianti: completa(D.SIMULAZIONE) }, base), true));
console.log("scritto sito/contenuti/verifiche/online/5f-simulazione.html");

if (hashArg) {
  const f = `5f-verifica-${hashArg}.html`, id = "5f-2026-12-" + hashArg;
  fs.writeFileSync(path.join(SITO, f), page(Object.assign({ id, titolo: "Verifica: " + TITOLO, modo: "verifica", varianti: strip(D.VERIFICA) }, base), false));
  console.log("scritto sito/contenuti/verifiche/online/" + f);
  const chiave = { url: "contenuti/verifiche/online/" + f, punti: D.PUNTI, varianti: completa(D.VERIFICA) };
  const q = s => "'" + String(s).replace(/'/g, "''") + "'";
  fs.writeFileSync(path.join(ROOT, "aggiornamenti/2026-12-15-verifica-5f-chiave.sql"),
`-- Novaula · la verifica online della 5F (WBS, PERT, CPM, Gantt), la sua chiave e gli aiuti (solo docente e funzione verifica_aiuto).
-- Dopo 2026-12-10-verifiche-online.sql e 2026-12-14-verifiche-aiuti.sql. Le consegne restano chiuse finché il docente non le apre.
insert into verifiche_online_finestre (verifica, titolo, chiave)
values (${q(id)}, ${q("5F · " + TITOLO)}, ${q(JSON.stringify(chiave))}::jsonb)
on conflict (verifica) do update set titolo = excluded.titolo, chiave = excluded.chiave, aggiornata = now();
`);
  console.log("scritto aggiornamenti/2026-12-15-verifica-5f-chiave.sql");
}
fs.writeFileSync(path.join(OUT, "5f-anteprima-verifica.html"),
  page(Object.assign({ id: "5f-2026-12-anteprima", titolo: "Verifica: " + TITOLO, modo: "verifica", varianti: strip(D.VERIFICA) }, base), false));

/* ---------- Chiavi di correzione ---------- */
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fmt = N.fmt;
const COL = ["#2f6fde", "#d0541f", "#11845f", "#7e45cc"];

function nodoSvg(v, sol) {
  // reticolo disegnato per livelli (colonne = distanza dall'Inizio), solo per la chiave
  const liv = {}; v.attivita.forEach(a => { liv[a.id] = a.pred.length ? 1 + Math.max(...a.pred.map(p => liv[p])) : 1; });
  const maxL = Math.max(...Object.values(liv)), cols = {};
  v.attivita.forEach(a => (cols[liv[a.id]] = cols[liv[a.id]] || []).push(a.id));
  const W = 150 * (maxL + 2), H = 120 * Math.max(...Object.values(cols).map(c => c.length)) + 20, pos = { Inizio: [60, H / 2], Fine: [W - 60, H / 2] };
  Object.entries(cols).forEach(([l, ids]) => ids.forEach((id, i) => { pos[id] = [60 + 150 * +l, (H / (ids.length + 1)) * (i + 1)]; }));
  const NW = 112, NH = 72, crit = new Set(sol.critiche);
  const edge = (a, b) => { const p = pos[a], q = pos[b], dx = q[0] - p[0], dy = q[1] - p[1], s = Math.min((NW / 2 + 2) / Math.abs(dx || 1e-9), (NH / 2 + 2) / Math.abs(dy || 1e-9));
    const c = (a === "Inizio" || crit.has(a)) && (b === "Fine" || crit.has(b));
    return `<line x1="${p[0] + dx * s}" y1="${p[1] + dy * s}" x2="${q[0] - dx * s}" y2="${q[1] - dy * s}" stroke="${c ? "#b42318" : "#172033"}" stroke-width="${c ? 2.6 : 1.6}" marker-end="url(#a${c ? "c" : ""})"/>`; };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="max-height:330px"><defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#172033"/></marker><marker id="ac" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#b42318"/></marker></defs>`;
  N.frecce(v).forEach(k => { const [a, b] = k.split(">"); s += edge(a, b); });
  for (const id of ["Inizio", "Fine"]) s += `<g transform="translate(${pos[id]})"><rect x="-40" y="-20" width="80" height="40" rx="10" fill="#eef1fa" stroke="#172033" stroke-width="1.6"/><text text-anchor="middle" y="5" font-size="14" font-weight="700">${id}</text></g>`;
  v.attivita.forEach(a => {
    const R = sol.righe[a.id], c = crit.has(a.id), x = -NW / 2, y = -NH / 2, w3 = NW / 3;
    s += `<g transform="translate(${pos[a.id]})" font-family="monospace" font-size="12"><rect x="${x}" y="${y}" width="${NW}" height="${NH}" rx="6" fill="#fff" stroke="${c ? "#b42318" : "#172033"}" stroke-width="${c ? 2.6 : 1.6}"/>
<line x1="${x}" y1="${y + 22}" x2="${x + NW}" y2="${y + 22}" stroke="#ccd"/><line x1="${x}" y1="${y + 50}" x2="${x + NW}" y2="${y + 50}" stroke="#ccd"/>
<line x1="${x + w3}" y1="${y}" x2="${x + w3}" y2="${y + 22}" stroke="#ccd"/><line x1="${x + 2 * w3}" y1="${y}" x2="${x + 2 * w3}" y2="${y + 22}" stroke="#ccd"/>
<line x1="${x + w3}" y1="${y + 50}" x2="${x + w3}" y2="${y + NH}" stroke="#ccd"/><line x1="${x + 2 * w3}" y1="${y + 50}" x2="${x + 2 * w3}" y2="${y + NH}" stroke="#ccd"/>
${[R.es, R.durata, R.ef].map((t, i) => `<text x="${x + w3 * i + w3 / 2}" y="${y + 16}" text-anchor="middle">${t}</text>`).join("")}
<text y="5" text-anchor="middle" font-size="16" font-weight="700">${a.id}</text>
${[R.ls, R.slack, R.lf].map((t, i) => `<text x="${x + w3 * i + w3 / 2}" y="${y + 66}" text-anchor="middle">${t}</text>`).join("")}</g>`;
  });
  return s + "</svg>";
}
function ganttHtml(v, sol) {
  const Nd = sol.durata, crit = new Set(sol.critiche);
  let h = `<table class="g"><tr class="ax"><th></th>${Array.from({ length: Nd }, (_, i) => `<td>${i + 1}</td>`).join("")}</tr>`;
  v.attivita.forEach(a => { const R = sol.righe[a.id];
    h += `<tr><th>${a.id}</th>${Array.from({ length: Nd }, (_, u) => `<td style="${R.es <= u && u < R.ef ? "background:" + (crit.has(a.id) ? "#b42318" : "#2f6fde") : ""}"></td>`).join("")}</tr>`; });
  return h + "</table>";
}
function chiave(nome, varianti, simul) {
  const P = D.PUNTI;
  let h = `<section class="cover"><p class="k">Novaula · 5F GPOI · ${simul ? "Simulazione" : "Verifica"} online</p><h1>Soluzioni e griglia di correzione</h1><p class="sub">${TITOLO}</p>
<p>Punteggio: WBS ${P.wbs} (1 per attività), PERT ${P.pert} (durata attesa 2, reticolo 6), CPM ${P.cpm} (1 per riga, un quinto per casella; durata 1; percorso critico 1), Gantt ${P.gantt} (1 per barra), domande aperte ${P.aperte} (3 ciascuna). Totale ${TOT}: <b>voto = punti ÷ ${TOT / 10}</b>.
Le versioni sono assegnate a caso. <b>Reticolo:</b> 6 × (frecce giuste − frecce sbagliate) ÷ frecce della soluzione, arrotondato al mezzo punto, mai sotto 0.
<b>Errore portato:</b> se la durata attesa è sbagliata ma intera, CPM e Gantt si correggono anche con quella e vale il punteggio più alto (la pagina del docente lo fa da sola).
<b>Aiuti:</b> uno per domanda, costa metà dei punti di quella domanda (attività della WBS, riga CPM, durata, percorso critico, barra: −0,5; durata attesa −1; reticolo −3; domanda aperta −1,5); i punti non scendono sotto zero.</p></section>`;
  for (const [k, v0] of Object.entries(varianti)) {
    const v = completa({ x: v0 }).x, sol = N.cpm(v), sg = v.suggerimenti, st = N.stimata(v);
    h += `<section><h2>Versione ${k}: ${esc(v.caso.nome)}</h2>`;
    h += `<table class="t"><tr><th>ID</th><th>Attività</th><th>Durata</th><th>Pred.</th><th>Pacchetto WBS</th></tr>${v.attivita.map(a => `<tr><td>${a.id}</td><td>${esc(a.nome)}</td><td>${a.stime ? `${st.stime.o}/${st.stime.m}/${st.stime.p} → <b>${N.te(a.stime)}</b>` : a.durata}</td><td>${a.pred.join(", ") || "—"}</td><td>${[].concat(v.wbs[a.id]).map(i => (i + 1) + " " + esc(v.pacchetti[i])).join(" <i>oppure</i> ")}</td></tr>`).join("")}</table>`;
    h += `<h3>1. WBS</h3><p>0 ${esc(v.caso.nome)} → ${v.pacchetti.map((p, i) => `<b>${i + 1} ${esc(p)}</b>: ${v.attivita.filter(a => [].concat(v.wbs[a.id])[0] === i).map(a => a.id).join(", ")}`).join(" · ")}</p>
<p class="n">Dove sono indicati due pacchetti, valgono entrambi. Aiuti (−0,5): ${v.attivita.map((a, i) => esc(sg["w" + i])).join(" ")}</p>`;
    h += `<h3>2. PERT</h3><p>tₑ = (${st.stime.o} + 4 × ${st.stime.m} + ${st.stime.p}) ÷ 6 = <b>${N.te(st.stime)}</b> giorni <span class="n">· aiuto (−1): ${esc(sg.p0)}</span></p>
<p>Frecce (${N.frecce(v).length}): ${N.frecce(v).map(x => x.replace(">", "→")).join(", ")}. <span class="n">Aiuto (−3): ${esc(sg.p1)}</span></p>${nodoSvg(v, sol)}`;
    h += `<h3>3. CPM</h3><table class="t"><tr><th>Att.</th><th>Durata</th><th>ES</th><th>EF</th><th>LS</th><th>LF</th><th>Slack</th></tr>${v.attivita.map(a => { const R = sol.righe[a.id]; return `<tr${R.slack === 0 ? ' class="c"' : ""}><td>${a.id}</td><td>${R.durata}</td><td>${R.es}</td><td>${R.ef}</td><td>${R.ls}</td><td>${R.lf}</td><td>${R.slack}</td></tr>`; }).join("")}</table>
<p>Durata del progetto: <b>${sol.durata} giorni</b>. Percorso critico: <b>${sol.critiche.join(" → ")}</b> (in rosso nel reticolo e nel Gantt).</p>
<p class="n">Errori tipici: nel ritorno prendere il LS più grande invece del più piccolo; ES di un'attività con due predecessori preso dal primo invece che dal più grande; slack calcolato come LF − ES. Aiuti righe (−0,5): ${v.attivita.map((a, i) => esc(sg["k" + i])).join(" ")}</p>`;
    h += `<h3>4. Gantt</h3>${ganttHtml(v, sol)}<p class="n">Una barra è giusta se comincia al suo ES (ES = 0 → giorno 1) e dura quanto la sua durata. Aiuti (−0,5): ${v.attivita.map((a, i) => esc(sg["g" + i])).join(" ")}</p>`;
    h += `<h3>5. Domande aperte (3 punti ciascuna)</h3>`;
    v.aperte.forEach((a, i) => h += `<p><b>${i + 1}. ${esc(a.q)}</b></p><ul>${a.guida.map(g => `<li>${esc(g)}</li>`).join("")}</ul><p class="n">Aiuto (−1,5): ${esc(a.spunto)}</p>`);
    h += `<p class="n">Ogni punto vale 1 se è detto con parole proprie e senza errori; 0,5 se è accennato o con un'imprecisione. Se lo slack usato è sbagliato ma coerente con la tabella CPM dello studente, il ragionamento vale.</p></section>`;
  }
  const html = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>${nome}</title><style>
@page{size:A4;margin:14mm 14mm 16mm}
body{font:10.5pt/1.42 "DM Sans",Arial,sans-serif;color:#172033}
h1{font:800 22pt "Bricolage Grotesque",sans-serif;margin:4px 0}h2{font:800 16pt "Bricolage Grotesque",sans-serif;border-bottom:2px solid #2f6fde;padding-bottom:3px;margin-top:0}
h3{font:700 12pt "Bricolage Grotesque",sans-serif;margin:12px 0 4px;color:#2f6fde}
section{page-break-before:always}section.cover{page-break-before:auto}.k{font:700 9pt sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#2f6fde}.sub{font-size:13pt}
table.t{border-collapse:collapse;margin:4px 0;break-inside:avoid}table.t td,table.t th{border:1px solid #ccd;padding:2px 7px;text-align:left}table.t tr.c td{color:#b42318;font-weight:700}
table.g{border-collapse:collapse;margin:4px 0}table.g td{border:1px solid #ccd;width:22px;height:15px;padding:0}table.g th{padding-right:6px;font-family:monospace}
table.g tr.ax td{border:0;font:8pt monospace;color:#666;text-align:center}
.n{color:#596179;font-size:9pt}ul{margin:2px 0;padding-left:20px}li{margin:2px 0}svg{display:block;margin:4px 0}
</style></head><body>${h}</body></html>`;
  fs.writeFileSync(path.join(OUT, nome + ".html"), html);
  console.log("scritto " + path.join(OUT, nome + ".html"));
}
chiave("5F-GPOI-verifica-online-soluzioni", D.VERIFICA, false);
chiave("5F-GPOI-simulazione-online-soluzioni", D.SIMULAZIONE, true);

/* ---------- Ripasso in PDF: ripasso-5f.html con i disegni calcolati ({{reticolo:x}}, {{cpm:x}}, {{gantt:x}}) ---------- */
const ESEMPI = {
  esempio: { attivita: [["A", 1, ""], ["B", 1, "A"], ["C", 2, "A"], ["D", 2, "B"], ["E", 1, "B"], ["F", 1, "C,D,E"]] },
  scacchi: { attivita: [["A", 2, ""], ["B", 3, "A"], ["C", 2, "A"], ["D", 1, "B"], ["E", 1, "C"], ["F", 1, "D,E"]] }
};
for (const e of Object.values(ESEMPI)) e.attivita = e.attivita.map(([id, durata, p]) => ({ id, durata, pred: p ? p.split(",") : [] }));
function cpmTabella(v, sol) {
  return `<table><tr><th>Att.</th><th>Durata</th><th>ES</th><th>EF</th><th>LS</th><th>LF</th><th>Slack</th></tr>${v.attivita.map(a => { const R = sol.righe[a.id];
    return `<tr${R.slack === 0 ? ' class="c"' : ""}><td>${a.id}</td><td>${R.durata}</td><td>${R.es}</td><td>${R.ef}</td><td>${R.ls}</td><td>${R.lf}</td><td>${R.slack}</td></tr>`; }).join("")}</table>`;
}
const RIP = path.join(__dirname, "ripasso-5f.html");
if (fs.existsSync(RIP)) {
  const html = fs.readFileSync(RIP, "utf8").replace(/\{\{(reticolo|cpm|gantt):(\w+)\}\}/g, (m, k, n) => {
    const v = ESEMPI[n], sol = N.cpm(v);
    return k === "reticolo" ? nodoSvg(v, sol) : k === "cpm" ? cpmTabella(v, sol) : ganttHtml(v, sol);
  }).replace(/url\(\.\.\/\.\.\/sito\/fonts\//g, "url(file://" + path.join(ROOT, "sito/fonts") + "/");
  fs.writeFileSync(path.join(OUT, "5f-ripasso.html"), html);
  console.log("scritto " + path.join(OUT, "5f-ripasso.html") + " (PDF con pdf.js, poi copialo in sito/contenuti/verifiche/online/5f-ripasso.pdf)");
}
