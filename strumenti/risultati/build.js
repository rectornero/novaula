#!/usr/bin/env node
/* Costruisce risultati.html (un solo file, offline) da risultati.src.html, inserendo i moduli:
   correzione.js della verifica online, la correzione per Risultati e le spiegazioni per classe.
   node strumenti/risultati/build.js */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../..");
const files = [
  path.join(ROOT, "sito/contenuti/verifiche/online/correzione.js"),
  path.join(__dirname, "correggi-verifica.js"),
  ...fs.readdirSync(__dirname).filter(f => /^spiegazioni-.*\.js$/.test(f)).sort().map(f => path.join(__dirname, f))
];
const mods = files.map(f => `<script>/* ${path.relative(ROOT, f)} */\n${fs.readFileSync(f, "utf8").replace(/<\/script/gi, "<\\/script")}\n</script>`).join("\n");
const src = fs.readFileSync(path.join(__dirname, "risultati.src.html"), "utf8");
if (src.indexOf("<!-- MODULI -->") < 0) throw new Error("manca <!-- MODULI -->");
fs.writeFileSync(path.join(__dirname, "risultati.html"), src.replace("<html lang=\"it\">", "<html lang=\"it\">\n<!-- Generato da build.js: modifica risultati.src.html -->").replace("<!-- MODULI -->", () => mods));
console.log("scritto strumenti/risultati/risultati.html");
