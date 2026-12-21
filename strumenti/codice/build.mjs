// Costruisce i bundle del Codice dal vivo (sito/codice.html).
// Uso: cd /tmp/pg && npm i esbuild JSCPP@2.0.9 pyodide@0.29.0 codemirror @codemirror/lang-python @codemirror/lang-cpp
//      @codemirror/lang-html @codemirror/lang-css @codemirror/lang-javascript @codemirror/theme-one-dark @codemirror/lang-sql sql.js@1.17.0 ; node <repo>/strumenti/codice/build.mjs <repo>
import { createRequire } from "node:module";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { build } = createRequire(join(process.cwd(), "x.js"))("esbuild");
const qui = dirname(fileURLToPath(import.meta.url));
const repo = process.argv[2] || join(qui, "..", "..");
const vendor = join(repo, "sito", "vendor");
const nm = join(process.cwd(), "node_modules");
await build({ entryPoints: [join(qui, "editor-entry.js")], bundle: true, minify: true, format: "iife", globalName: "NovaulaEditor",
  outfile: join(vendor, "codemirror.js"), nodePaths: [nm], legalComments: "eof" });
await build({ entryPoints: [join(qui, "c-entry.js")], bundle: true, minify: true, format: "iife", platform: "browser",
  outfile: join(vendor, "jscpp.js"), nodePaths: [nm], legalComments: "eof", alias: { util: join(qui, "shim-node.js"), stream: join(qui, "shim-node.js") } });
// printf accetta in %c solo codici 0-127: lo allarghiamo a 0-65535 per le lettere accentate ('è', 'à'),
// insieme al limite di char alzato in sito/codice/c-worker.js
const jf = join(vendor, "jscpp.js"), js = readFileSync(jf, "utf8"), patched = js.replace(/(\w+)<0\|\|\1>127/, "$1<0||$1>65535");
if (patched === js) throw new Error("patch di printf %c non applicata");
writeFileSync(jf, patched);
mkdirSync(join(vendor, "sqljs"), { recursive: true });
for (const f of ["sql-wasm.js", "sql-wasm.wasm"]) cpSync(join(nm, "sql.js", "dist", f), join(vendor, "sqljs", f));
cpSync(join(nm, "sql.js", "LICENSE"), join(vendor, "sqljs", "LICENSE"));
mkdirSync(join(vendor, "pyodide"), { recursive: true });
for (const f of ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"])
  cpSync(join(nm, "pyodide", f), join(vendor, "pyodide", f));
console.log("ok");
