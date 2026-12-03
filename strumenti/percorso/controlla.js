// Nuovo percorso: controlla una lezione e la sua scheda di esercizi prima di consegnarle.
// Uso: node strumenti/percorso/controlla.js <slug> [cartella-screenshot]
//   es. node strumenti/percorso/controlla.js info-logica /tmp/shot/info-logica
// Controlla: struttura dei file, collegamenti lezione <-> esercizi (data-es / data-rif), quiz (data-risposta),
// data-id unici in tutto il percorso, note per il docente, niente risorse esterne, slide che sbordano a 1920x1080,
// errori della pagina e file mancanti (404). Con una cartella salva uno screenshot per slide (01.png, e01.png...).
// Esce con codice 1 se c'è qualcosa da correggere.
const fs = require("fs"), path = require("path"), http = require("http");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..", "..", "sito");
const DIR = path.join(ROOT, "contenuti", "percorso");
const [, , SLUG, OUT] = process.argv;
if (!SLUG) { console.error("uso: node controlla.js <slug> [cartella]"); process.exit(2); }
const L = path.join(DIR, SLUG + ".html"), E = path.join(DIR, SLUG + "-esercizi.html");
const problems = [], warnings = [];
for (const f of [L, E]) if (!fs.existsSync(f)) { console.error("manca " + f); process.exit(1); }
const lt = fs.readFileSync(L, "utf8"), et = fs.readFileSync(E, "utf8");

// Struttura statica
const count = (t) => (t.match(/<section class="slide[\s"]/g) || []).length;
const nL = count(lt), nE = count(et);
if (!lt.includes(`data-esercizi="${SLUG}-esercizi.html"`)) problems.push("lezione: <body> senza data-esercizi=\"" + SLUG + "-esercizi.html\"");
if (!et.includes(`data-lezione="${SLUG}.html"`)) problems.push("esercizi: <body> senza data-lezione=\"" + SLUG + ".html\"");
for (const [n, t] of [["lezione", lt], ["esercizi", et]]) {
  if (!/<title>[^<]+ · Novaula<\/title>/.test(t)) problems.push(n + ": <title> deve finire con « · Novaula»");
  if (!t.includes('<link rel="stylesheet" href="percorso.css">') || !t.includes('<script src="percorso.js"></script>')) problems.push(n + ": manca percorso.css o percorso.js");
  if (/<(script|link|img|iframe)[^>]+(src|href)=["']https?:/i.test(t)) problems.push(n + ": carica una risorsa da un altro sito (vietato: tutto in locale)");
  if (/<style[\s\S]*?url\(["']?https?:/i.test(t)) problems.push(n + ": CSS con url() esterno");
  for (const m of t.matchAll(/<img[^>]+src=["']([^"']+)["']/g)) {
    const src = m[1];
    if (!src.startsWith("img/")) { problems.push(n + ": immagine fuori da img/: " + src); continue; }
    const cred = path.join(DIR, "img", "CREDITI.md");
    if (!fs.existsSync(path.join(DIR, src))) problems.push(n + ": immagine mancante " + src);
    if (!fs.existsSync(cred) || !fs.readFileSync(cred, "utf8").includes("`" + src.slice(4) + "`")) problems.push(n + ": immagine senza riga in img/CREDITI.md: " + src);
  }
  const secs = t.split(/<section class="slide/).slice(1);
  secs.forEach((s, i) => { if (!/<aside class="notes">[\s\S]+?<\/aside>/.test(s)) warnings.push(`${n} slide ${i + 1}: senza note per il docente`); });
}
for (const m of lt.matchAll(/data-es="([^"]+)"/g))
  for (const x of m[1].split(/[,–-]/).map((s) => s.trim() * 1))
    if (!(x >= 1 && x <= nE - 1)) problems.push(`lezione: data-es="${m[1]}" punta a un esercizio che non c'è (gli esercizi sono 1-${nE - 1})`);
const rifs = [...et.matchAll(/data-rif="(\d+)"/g)].map((m) => m[1] * 1);
for (const r of rifs) if (!(r >= 2 && r <= nL)) problems.push(`esercizi: data-rif="${r}" fuori dalla lezione (slide 2-${nL})`);
if (rifs.length < (nE - 1) * 0.6) warnings.push(`esercizi: solo ${rifs.length} esercizi su ${nE - 1} hanno data-rif`);
if (!/<ol class="indice-es" data-auto><\/ol>/.test(et)) problems.push("esercizi: la prima slide deve avere <ol class=\"indice-es\" data-auto></ol>");
// Quiz: risposta valida
for (const m of et.matchAll(/<div class="poll"([^>]*)>([\s\S]*?)<\/ol>/g)) {
  const a = m[1], ris = /data-risposta="([A-Z])"/.exec(a), tipo = /data-tipo="([^"]+)"/.exec(a);
  const opts = (m[2].match(/<li>/g) || []).length;
  if (tipo && tipo[1] === "quiz" && (!ris || ris[1].charCodeAt(0) - 64 > opts)) problems.push(`esercizi: quiz ${/data-id="([^"]+)"/.exec(a)?.[1]} con data-risposta non valida (${opts} opzioni)`);
}
// data-id unici in tutto il percorso
const ids = new Map();
for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith(".html")))
  for (const m of fs.readFileSync(path.join(DIR, f), "utf8").matchAll(/data-id="([^"]+)"/g)) {
    if (ids.has(m[1]) && ids.get(m[1]) !== f) problems.push(`data-id "${m[1]}" usato sia in ${ids.get(m[1])} sia in ${f}`);
    else if (ids.has(m[1]) && (f === SLUG + ".html" || f === SLUG + "-esercizi.html")) problems.push(`data-id "${m[1]}" ripetuto in ${f}`);
    ids.set(m[1], f);
  }

// Rendering
const types = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0].split("#")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); r.end(d); }); });
(async () => {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port, b = await chromium.launch();
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  for (const [name, file, pre] of [["lezione", SLUG + ".html", ""], ["esercizi", SLUG + "-esercizi.html", "e"]]) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    p.on("pageerror", (e) => problems.push(name + ": errore JS " + e.message));
    p.on("response", (r) => { if (r.status() >= 400) problems.push(name + ": " + r.status() + " " + r.url().replace(/^http:\/\/127\.0\.0\.1:\d+/, "")); });
    await p.goto(`http://127.0.0.1:${port}/contenuti/percorso/${file}?pdf`, { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    const rep = await p.evaluate(() => [...document.querySelectorAll("section.slide")].map((s, i) => {
      const sr = s.getBoundingClientRect(); const bad = new Set(); let maxb = 0;
      s.querySelectorAll("*").forEach((e) => {
        if (e.closest("aside") || e.closest(".foot") || e.closest(".es-link") || e.closest(".fine-esercizi")) return;
        const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
        maxb = Math.max(maxb, r.bottom - sr.top);
        if (r.bottom > sr.top + 1000 || r.right > sr.left + 1880) bad.add(e.tagName.toLowerCase() + "." + String(e.className).split(" ")[0]);
      });
      return { i: i + 1, maxb: Math.round(maxb), bad: [...bad].slice(0, 3) };
    }));
    for (const r of rep) {
      if (r.bad.length) problems.push(`${name} slide ${r.i}: sborda (fondo a ${r.maxb}px su 1000; ${r.bad.join(", ")})`);
      else if (name === "lezione" && r.i > 1 && r.maxb < 560) warnings.push(`${name} slide ${r.i}: molto vuota (contenuto fino a ${r.maxb}px): riempila meglio o uniscila a un'altra`);
    }
    if (OUT) { const secs = p.locator("section.slide"); const n = await secs.count(); for (let i = 0; i < n; i++) await secs.nth(i).screenshot({ path: path.join(OUT, pre + String(i + 1).padStart(2, "0") + ".png") }); }
    await p.close();
  }
  await b.close(); srv.close();
  console.log(`${SLUG}: lezione ${nL} slide, esercizi ${nE - 1}`);
  warnings.forEach((w) => console.log("  attenzione: " + w));
  problems.forEach((w) => console.log("  DA CORREGGERE: " + w));
  console.log(problems.length ? `${problems.length} da correggere` : "OK");
  process.exit(problems.length ? 1 : 0);
})();
