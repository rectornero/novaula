#!/usr/bin/env node
/* Costruisce una verifica online «a sezioni» (5G, 1D, 1E…) dai dati in <classe>-dati.js
   (motore: verifica.js + sezioni.js + correzione.js + sezioni-ui.js).
   node strumenti/verifiche-online/build-sezioni.js 1d                 → simulazione nel sito + anteprima e chiavi (HTML) in OUT
   node strumenti/verifiche-online/build-sezioni.js 1d --verifica HASH → anche la verifica vera nel sito (senza soluzioni) e la chiave SQL
   Le chiavi diventano PDF con pdf.js (Playwright). Il ripasso è ripasso-<classe>.html (PDF a parte).
   Regole: le versioni hanno le stesse sezioni (tipo e punti); le aperte sono l'ultima sezione; i passi da ordinare
   si scrivono nell'ordine giusto e la build li mescola (ok = ordine giusto), così la pagina vera non lo mostra. */
const fs = require("fs"), path = require("path");
const S = require("../../sito/contenuti/verifiche/online/sezioni.js");
const ROOT = path.join(__dirname, "../..");
const SITO = path.join(ROOT, "sito/contenuti/verifiche/online");
const OUT = process.env.OUT || "/tmp/verifiche-online";
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2), CL = args[0];
if (!/^[a-z0-9]+$/.test(CL || "")) { console.error("uso: build-sezioni.js <classe> [--verifica HASH]"); process.exit(1); }
const hashArg = args.indexOf("--verifica") >= 0 ? args[args.indexOf("--verifica") + 1] : null;
const D = require(`./${CL}-dati.js`), I = D.INFO, UP = CL.toUpperCase();

/* ---------- Preparazione: passi mescolati, aperte, punti per lettera ---------- */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function prepara(varianti, seme) {
  const out = JSON.parse(JSON.stringify(varianti)), R = rng(seme);
  for (const v of Object.values(out)) {
    v.sezioni.forEach(s => {
      if (s.tipo !== "ordina" || s.ok) return;
      let o; do { o = s.passi.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } } while (o.every((x, i) => x === i));
      const giusti = s.passi; s.passi = o.map(i => giusti[i]); s.ok = giusti.map((_, k) => o.indexOf(k));
    });
    const ap = v.sezioni.filter(s => s.tipo === "aperte");
    if (ap.length !== 1 || v.sezioni[v.sezioni.length - 1] !== ap[0]) throw new Error("serve una sola sezione di aperte, l'ultima");
    v.aperte = ap[0].domande;
  }
  return out;
}
function punti(varianti) {
  const vs = Object.values(varianti), P = {};
  vs[0].sezioni.forEach((s, k) => { P[S.lettera(k, s) === "a" ? "aperte" : S.lettera(k, s)] = s.punti; });
  vs.forEach(v => { if (v.sezioni.length !== vs[0].sezioni.length || v.sezioni.some((s, k) => s.tipo !== vs[0].sezioni[k].tipo || s.punti !== vs[0].sezioni[k].punti)) throw new Error("le versioni non hanno le stesse sezioni"); });
  return P;
}
function completa(varianti) { const out = JSON.parse(JSON.stringify(varianti)); for (const v of Object.values(out)) v.suggerimenti = S.suggerimenti(v); return out; }
function strip(varianti) {
  const out = JSON.parse(JSON.stringify(varianti));
  for (const v of Object.values(out)) {
    delete v.suggerimenti;
    v.sezioni.forEach(s => {
      if (s.tipo === "scelta") s.domande.forEach(q => delete q.ok);
      if (s.tipo === "numeri") s.domande.forEach(q => { delete q.ok; delete q.aiuto; delete q.tolleranza; });
      if (s.tipo === "categorie") s.carte.forEach(c => delete c.ok);
      if (s.tipo === "ordina") delete s.ok;
      if (s.tipo === "spazi") s.blocchi.forEach(b => { delete b.accetta; delete b.suggerimenti; });
      if (s.tipo === "aperte") s.domande.forEach(q => { delete q.guida; delete q.spunto; });
      S.items(s).forEach(x => { if (x && typeof x === "object") delete x.aiuto; });
    });
    v.aperte = v.sezioni[v.sezioni.length - 1].domande;
  }
  return out;
}

const VER = prepara(D.VERIFICA, 7 + CL.charCodeAt(0)), SIM = prepara(D.SIMULAZIONE, 11 + CL.charCodeAt(1));
const P = punti(VER), PS = punti(SIM), TOT = Object.values(P).reduce((a, b) => a + b, 0);
if (JSON.stringify(P) !== JSON.stringify(PS)) throw new Error("simulazione e verifica hanno punti diversi");

function page(conf, pratica) {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${pratica ? "Simulazione" : "Verifica"} · ${I.classe} · Novaula</title>
<link rel="stylesheet" href="verifica.css">
</head>
<body>
<main>
  <div class="top"><a href="../../../index.html#/c/${I.id}/verifiche">← Novaula</a></div>
  <div id="app"><p class="muted">Caricamento…</p></div>
  <footer>Novaula · nessun nome, nessun dato personale: solo il codice del foglietto.</footer>
</main>
<script>window.VERIFICA = ${JSON.stringify(conf).replace(/</g, "\\u003c")};</script>
${pratica ? "" : '<script src="../../../config.js"></script>\n'}<script src="sezioni.js"></script>
<script src="correzione.js"></script>
<script src="sezioni-ui.js"></script>
<script src="verifica.js"></script>
</body>
</html>
`;
}

const base = { classe: I.classe, punti: P, esercizi: I.esercizi };
const ripasso = fs.existsSync(path.join(__dirname, `ripasso-${CL}.html`)) ? `${CL}-ripasso.pdf` : undefined;
fs.writeFileSync(path.join(SITO, `${CL}-simulazione.html`),
  page(Object.assign({ id: `${CL}-2026-12-simulazione`, titolo: "Simulazione: " + I.titolo, modo: "pratica", ripasso, varianti: completa(SIM) }, base), true));
console.log(`scritto sito/contenuti/verifiche/online/${CL}-simulazione.html`);

if (hashArg) {
  if (!/^[0-9a-f]{10}$/.test(hashArg)) throw new Error("HASH: 10 cifre esadecimali");
  const f = `${CL}-verifica-${hashArg}.html`, id = `${CL}-2026-12-${hashArg}`;
  fs.writeFileSync(path.join(SITO, f), page(Object.assign({ id, titolo: "Verifica: " + I.titolo, modo: "verifica", varianti: strip(VER) }, base), false));
  console.log("scritto sito/contenuti/verifiche/online/" + f);
  const chiave = { url: "contenuti/verifiche/online/" + f, punti: P, varianti: completa(VER) };
  const q = s => "'" + String(s).replace(/'/g, "''") + "'";
  const sql = path.join(ROOT, `aggiornamenti/2026-12-15-verifica-${CL}-chiave.sql`);
  fs.writeFileSync(sql,
`-- Novaula · la verifica online della ${UP} («${I.titolo}»), la sua chiave e gli aiuti (solo docente e funzione verifica_aiuto).
-- Dopo 2026-12-10-verifiche-online.sql e 2026-12-14-verifiche-aiuti.sql. Le consegne restano chiuse finché il docente non le apre.
insert into verifiche_online_finestre (verifica, titolo, chiave)
values (${q(id)}, ${q(UP + " · " + I.titolo)}, ${q(JSON.stringify(chiave))}::jsonb)
on conflict (verifica) do update set titolo = excluded.titolo, chiave = excluded.chiave, aggiornata = now();
`);
  console.log("scritto " + path.relative(ROOT, sql));
}
fs.writeFileSync(path.join(OUT, `${CL}-anteprima-verifica.html`),
  page(Object.assign({ id: `${CL}-2026-12-anteprima`, titolo: "Verifica: " + I.titolo, modo: "verifica", varianti: strip(VER) }, base), false));

/* ---------- Chiavi di correzione ---------- */
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const f = S.fmt;
function sezioneChiave(v, s, k, sg) {
  const L = S.lettera(k, s), it = S.items(s), p = s.punti / it.length, A = id => sg[id] ? `<span class="n"> · aiuto (−${f(p / 2)}): ${esc(sg[id])}</span>` : "";
  let h = `<h3>${k + 1}. ${esc(s.titolo)} <span class="n">(${s.punti} punti, ${f(p)} per voce)</span></h3>`;
  if (s.tipo === "categorie") h += `<table class="t"><tr><th>Carta</th><th>Gruppo giusto</th></tr>${s.carte.map((c, i) => `<tr><td>${esc(c.t)}</td><td><b>${[].concat(c.ok).map(j => esc(s.gruppi[j])).join(" oppure ")}</b>${A(L + i)}</td></tr>`).join("")}</table>`;
  else if (s.tipo === "scelta") h += `<ol>${s.domande.map((q, i) => `<li>${esc(q.q)} → <b>${esc(q.opzioni[q.ok])}</b>${A(L + i)}</li>`).join("")}</ol>`;
  else if (s.tipo === "conversioni") h += `<ol type="a">${s.numeri.map((c, i) => `<li>${esc(c.x)}<sub>${c.da}</sub> = <b>${S.giusta(c)}</b><sub>${c.a}</sub>${A(L + i)}</li>`).join("")}</ol><p class="n">Lo schema dei passaggi non dà punti: conta solo il risultato. Gli zeri a sinistra non contano.</p>`;
  else if (s.tipo === "somme") h += `<ol type="a">${s.conti.map((c, i) => `<li>${c.a} ${c.op === "-" ? "−" : "+"} ${c.b} = <b>${S.somma(c)}</b>${A(L + i)}</li>`).join("")}</ol>`;
  else if (s.tipo === "spazi") { const acc = S.accetta(s); let n = 0;
    s.blocchi.forEach(b => { h += (b.intro ? `<p>${esc(b.intro)}</p>` : "") + `<pre>${esc(b.testo).replace(/⟦(\d+)⟧/g, (m, j) => `<b>[${+j + 1}: ${esc(acc[+j][0])}]</b>`)}</pre>`;
      h += `<ol start="${n + 1}">${b.aiuti.map((a, j) => `<li>${esc(a)}: <b>${acc[n + j].map(esc).join("</b> oppure <b>")}</b>${A(L + (n + j))}</li>`).join("")}</ol>`; n += b.aiuti.length; });
    h += `<p class="n">Maiuscole e spazi non contano.</p>`; }
  else if (s.tipo === "ordina") h += `<ol>${s.ok.map((idx, pos) => `<li>${esc(s.passi[idx])}${A(L + pos)}</li>`).join("")}</ol><p class="n">Un punto parziale per ogni passo al posto giusto.</p>`;
  else if (s.tipo === "verita") h += `<div class="vv">${s.espressioni.map((e, i) => { const vv = S.vars(s, e), rows = S.righe(vv), t = S.tabella(s, e);
      return `<div><p><b>${String.fromCharCode(97 + i)}) ${esc(e.e)}</b></p><table class="t"><tr>${vv.map(x => `<th>${x}</th>`).join("")}<th>${esc(e.e)}</th></tr>${rows.map((r, j) => `<tr>${vv.map(x => `<td>${r[x]}</td>`).join("")}<td><b>${t[j]}</b></td></tr>`).join("")}</table><p class="n">${esc(sg[L + i] || "")}</p></div>`; }).join("")}</div><p class="n">Ogni tabella vale ${f(p)} in parti uguali per riga (arrotondate al quarto di punto). Aiuto: −${f(p / 2)}.</p>`;
  else if (s.tipo === "numeri") h += `<ol>${s.domande.map((q, i) => `<li>${esc(q.q)} → <b>${f(q.ok)}${q.unita ? " " + esc(q.unita) : ""}</b>${A(L + i)}</li>`).join("")}</ol>`;
  else if (s.tipo === "aperte") { const pa = s.punti / s.domande.length;
    s.domande.forEach((q, i) => h += `<p><b>${i + 1}. ${esc(q.q)}</b> (${f(pa)} punti)</p><ul>${q.guida.map(g => `<li>${esc(g)}</li>`).join("")}</ul><p class="n">Aiuto (−${f(pa / 2)}): ${esc(q.spunto)}</p>`);
    h += `<p class="n">Ogni punto vale 1 se è detto con parole proprie e senza errori; 0,5 se è accennato o con un'imprecisione.</p>`; }
  return h;
}
function chiave(nome, varianti, simul) {
  const vs = completa(varianti), first = Object.values(vs)[0];
  let h = `<section class="cover"><p class="k">Novaula · ${esc(I.classe)} · ${simul ? "Simulazione" : "Verifica"} online</p><h1>Soluzioni e griglia di correzione</h1><p class="sub">${esc(I.titolo)}</p>
<p>Punteggio: ${first.sezioni.map((s, k) => `${esc(s.titolo)} ${s.punti}`).join(", ")}. Totale ${TOT}: <b>voto = punti ÷ ${TOT / 10}</b>. Le versioni sono assegnate a caso.
<b>Aiuti:</b> uno per voce, costa metà dei punti di quella voce; i punti non scendono sotto zero. La pagina del docente corregge da sola le parti chiuse e toglie gli aiuti; le domande aperte le corregge il docente con la traccia qui sotto.</p></section>`;
  for (const [k, v] of Object.entries(vs)) {
    h += `<section><h2>Versione ${k}</h2>`;
    v.sezioni.forEach((s, i) => h += sezioneChiave(v, s, i, v.suggerimenti));
    h += `</section>`;
  }
  const html = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>${nome}</title><style>
@page{size:A4;margin:14mm 14mm 16mm}
body{font:10.5pt/1.42 "DM Sans",Arial,sans-serif;color:#172033}
h1{font:800 22pt "Bricolage Grotesque",sans-serif;margin:4px 0}h2{font:800 16pt "Bricolage Grotesque",sans-serif;border-bottom:2px solid #2f6fde;padding-bottom:3px;margin-top:0}
h3{font:700 12pt "Bricolage Grotesque",sans-serif;margin:12px 0 4px;color:#2f6fde;break-after:avoid}
section{page-break-before:always}section.cover{page-break-before:auto}.k{font:700 9pt sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#2f6fde}.sub{font-size:13pt}
table.t{border-collapse:collapse;margin:4px 0;break-inside:avoid}table.t td,table.t th{border:1px solid #ccd;padding:2px 7px;text-align:left}
pre{background:#f4f6fb;border:1px solid #dde;padding:6px 9px;white-space:pre-wrap;font-size:9.5pt}.vv{display:flex;gap:28px;flex-wrap:wrap}
.n{color:#596179;font-size:9pt}ol,ul{margin:2px 0;padding-left:22px}li{margin:2px 0}
</style></head><body>${h}</body></html>`;
  fs.writeFileSync(path.join(OUT, nome + ".html"), html);
  console.log("scritto " + path.join(OUT, nome + ".html"));
}
const NOME = { "1d": "1D-Informatica", "1e": "1E-Informatica", "5g": "5G-TPSI" }[CL] || UP;
chiave(`${NOME}-verifica-online-soluzioni`, VER, false);
chiave(`${NOME}-simulazione-online-soluzioni`, SIM, true);

const RIP = path.join(__dirname, `ripasso-${CL}.html`);
if (fs.existsSync(RIP)) {
  const html = fs.readFileSync(RIP, "utf8").replace(/url\(\.\.\/\.\.\/sito\/fonts\//g, "url(file://" + path.join(ROOT, "sito/fonts") + "/");
  fs.writeFileSync(path.join(OUT, `${CL}-ripasso.html`), html);
  console.log(`scritto ${path.join(OUT, CL + "-ripasso.html")} (PDF con pdf.js, poi copialo in sito/contenuti/verifiche/online/${CL}-ripasso.pdf)`);
}
