#!/usr/bin/env node
/* Dalle consegne di una verifica online Novaula a un file di correzione novaula-correction/1 (FORMATO.md).
   La stessa correzione gira offline dentro risultati.html («Importa consegne»): è la via normale, sul PC del docente.

   node strumenti/risultati/verifica-online.js --classe 3e --verifica ID \
        --consegne consegne.json [--aiuti aiuti.json] [--letture letture.json] --out file.ncr.json
   oppure --export file.json  (il file «Esporta per Risultati» della pagina docente, con chiave, consegne e aiuti)

   letture.json: prima lettura delle aperte (bozza), per codice:
     { "K7Q2": { "a0": { "criteri": ["yes","partial","no","yes"], "note": ["…"], "perche": "…", "sicurezza": "medium" } } }
   Le consegne sono dati personali pseudonimi: mai nel repo né nella cartella condivisa
   (licensing/notes/2026-12-30-3e-correzione-ai.md). Per ora solo verifiche di tipo base (3E). */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../..");
const ON = path.join(ROOT, "sito/contenuti/verifiche/online");
const C = require(path.join(ON, "correzione.js")), S = require(path.join(ON, "scheduler.js"));
const R = require("./correggi-verifica.js");
function arg(n, d) { const i = process.argv.indexOf("--" + n); return i >= 0 ? process.argv[i + 1] : d; }
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const OUT = arg("out");
let o;
if (arg("export")) {
  const e = read(arg("export"));
  o = { id: e.verifica, titolo: e.titolo, chiave: e.chiave, consegne: e.consegne, aiuti: e.aiuti };
} else {
  const CL = arg("classe", "3e"), D = require(path.join(ROOT, "strumenti/verifiche-online", CL + "-dati.js"));
  const V = JSON.parse(JSON.stringify(D.VERIFICA));
  for (const v of Object.values(V)) {
    const procs = v.processi.tabella.map((x, i) => ({ nome: "P" + (i + 1), arrivo: x[0], durata: x[1] }));
    v.soluzioni_gantt = v.processi.gantt.map(a => { const tl = S.schedule(procs, a, 2), tm = S.tempi(procs, tl); return { algo: a, timeline: tl, attese: tm.map(x => x.attesa), media: tm.reduce((s, x) => s + x.attesa, 0) / procs.length }; });
  }
  o = { id: arg("verifica"), titolo: "Verifica online", chiave: { punti: D.PUNTI, regole: D.REGOLE, varianti: V }, consegne: read(arg("consegne")), aiuti: arg("aiuti") ? read(arg("aiuti")) : [] };
}
if (!o.id || !OUT) { console.error("Uso: --export f.json | --classe 3e --verifica ID --consegne f.json; sempre --out f.ncr.json"); process.exit(2); }
const cl = String(o.id).split("-")[0];
let W = null; try { W = require("./spiegazioni-" + cl + ".js"); } catch (e) {}
o.C = C; o.spiegazioni = W; o.letture = arg("letture") ? read(arg("letture")) : {};
o.classe = cl.toUpperCase(); o.materia = cl === "3e" ? "TPSI" : ""; o.generatore = "strumenti/risultati/verifica-online.js (confronto con la chiave)";
const out = R.build(o);
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`${out.submissions.length} consegne → ${OUT}`);
