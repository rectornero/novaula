// Licensing audit of the published site (sito/). No dependencies, no network, no database.
// Run: node strumenti/audit-licenze.mjs   (exit code 1 when something needs fixing)
// Runs in .github/workflows/licenze.yml on every push and pull request, and each weekday morning.
// The full register (with assets outside the repo) is kept by the Licensing office in
// /mnt/project-files/management/licensing/register.md; THIRD-PARTY.md lists what ships with the site.
import { readdirSync, readFileSync, existsSync, appendFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SITO = join(ROOT, "sito");

// Every file in sito/ must match one of these rows. "needs" = license files that must sit next to it.
const RULES = [
  { id: "own-code", re: /^[a-z]+\.(js|css|html)$|^manifest\.webmanifest$/, what: "Novaula app code (Claude for Nero)" },
  { id: "pages-config", re: /^_(redirects|headers)$/, what: "Cloudflare Pages config written by Claude (no third-party content)" },
  { id: "fonts", re: /^fonts\/.+\.woff2$/, what: "OFL 1.1 fonts", needs: ["fonts/OFL.txt"] },
  { id: "license", re: /(^|\/)(LICENSE|OFL\.txt|[\w.-]+\.LICENSE\.md)$/, what: "license text" },
  { id: "pdfjs", re: /^vendor\/pdfjs\/pdf(\.worker)?\.min\.js$/, what: "pdf.js, Apache-2.0", needs: ["vendor/pdfjs/LICENSE"] },
  { id: "pdf-lib", re: /^vendor\/pdf-lib\.min\.js$/, what: "pdf-lib, MIT", needs: ["vendor/pdf-lib.LICENSE.md"] },
  { id: "supabase-js", re: /^vendor\/supabase\.js$/, what: "supabase-js, MIT", needs: ["vendor/supabase.LICENSE.md"] },
  { id: "codemirror", re: /^vendor\/codemirror\.js$/, what: "CodeMirror 6 + Lezer parsers + one-dark theme, MIT (bundled by strumenti/codice/build.mjs)", needs: ["vendor/codemirror.LICENSE.md"] },
  { id: "jscpp", re: /^vendor\/jscpp\.js$/, what: "JSCPP 2.0.9 C/C++ interpreter + printf, pegjs, pegjs-util, lodash, MIT (bundled by strumenti/codice/build.mjs)", needs: ["vendor/jscpp.LICENSE.md"] },
  { id: "pyodide", re: /^vendor\/pyodide\/(pyodide\.js|pyodide\.asm\.js|pyodide\.asm\.wasm|python_stdlib\.zip|pyodide-lock\.json|PYTHON-LICENSE)$/, what: "Pyodide 0.29.0 (MPL-2.0) with CPython 3.13.2 (PSF License), unmodified npm files", needs: ["vendor/pyodide/LICENSE", "vendor/pyodide/PYTHON-LICENSE"] },
  { id: "sqljs", re: /^vendor\/sqljs\/sql-wasm\.(js|wasm)$/, what: "sql.js 1.17.0 (SQLite compiled to WebAssembly; sql.js MIT, SQLite public domain), unmodified npm dist files", needs: ["vendor/sqljs/LICENSE"] },
  { id: "code-lab", re: /^codice\/(index\.html|[\w-]+\.(js|css|py))$/, what: "Codice dal vivo written by Claude (page, workers, Italian examples); runs code only in the browser, stores nothing on a server" },
  { id: "qrcode", re: /^vendor\/qrcode\.js$/, what: "qrcode-generator, MIT (notice in file header)", header: /Licensed under the MIT license/ },
  { id: "icons", re: /^icons\/.+\.(png|svg)$/, what: "app icons made by Claude", c2pa: true },
  { id: "orizzonti-art", re: /^img\/orizzonti\/([\w-]+\.webp|CREDITI\.md)$/, what: "Orizzonti sky art, generated with Gemini (Nano Banana) from Claude's own text prompts, no third-party input (register C10)", needs: ["img/orizzonti/CREDITI.md"], credited: "img/orizzonti/CREDITI.md" },
  { id: "orizzonti-decks", re: /^contenuti\/orizzonti\/[\w-]+-primo-giorno\.(html|pdf)$/, what: "Orizzonti day-one decks written by Claude: own text, C10 sky art, repo OFL fonts, facts only (register C11, Licensing audit 2026-12-15-orizzonti-primo-giorno)" },
  { id: "decks", re: /^contenuti\/(lezioni|percorso)\/[\w-]+\.(html|pdf|xlsx|css|js)$/, what: "lesson decks (classic and Nuovo percorso) and starter files written by Claude" },
  { id: "commons", re: /^contenuti\/percorso\/img\/([\w-]+\.(jpe?g|png)|CREDITI\.md)$/, what: "small reference images from Wikimedia Commons (free licenses, credited)", needs: ["contenuti/percorso/img/CREDITI.md"], credited: "contenuti/percorso/img/CREDITI.md" },
  { id: "sheets", re: /^contenuti\/(compiti|verifiche)\/[\w-]+\.pdf$/, what: "homework and tests written by Claude" },
  { id: "online-tests", re: /^contenuti\/verifiche\/online\/[\w-]+\.(html|css|js)$/, what: "online tests and their engine written by Claude (questions from the decks; only the practice test is public, real tests sit behind secret names; no names collected)" },
  { id: "online-tests-recap", re: /^contenuti\/verifiche\/online\/[\w-]+-ripasso\.pdf$/, what: "recap papers for the online tests, written by Claude from the decks; embedded fonts OFL (Bricolage, DM Sans, Inter, JetBrains Mono, Liberation, Noto Color Emoji) and DejaVu Sans Mono (Bitstream Vera licence), confirmed by Licensing 2026-12-14" },
  { id: "books", re: /^contenuti\/libri\/libro-[\w-]+\.pdf$/, what: "class books (PDF) written by Claude for Artache from the decks; photo credits on the last page, OFL fonts embedded (Licensing audit 2026-12-04-libri-v1.0)" },
  { id: "phone", re: /^contenuti\/telefono\/[\w-]+\.(html|css|js)$/, what: "phone versions of the Nuovo percorso lessons, rewritten by Claude from the decks; same sources and credits as the decks" },
  { id: "game-engine", re: /^giochi\/[\w-]+\/index\.(js|wasm\.gz|audio\.worklet\.js|audio\.position\.worklet\.js)$/, what: "Godot 4.5.1 web export template, MIT (unmodified; wasm gzipped)", needs: ["giochi/netmasters-1/godot.LICENSE.md"] },
  { id: "games", re: /^giochi\/[\w-]+\/(index\.html|index\.pck|index\.icon\.png|index\.apple-touch-icon\.png)$/, what: "course games written by Claude (story, puzzles, code, synth audio, icon); pck embeds OFL fonts and DejaVu Sans Mono", needs: ["giochi/netmasters-1/OFL.txt", "giochi/netmasters-1/dejavu.LICENSE.md"] },
  { id: "studio", re: /^contenuti\/orizzonti\/il-gioco-dell-imparare\.pdf$|^contenuti\/percorso\/domande\/[\w-]+\.json$/, what: "Studio in autonomia (3.26.0), written by Claude: the Orizzonte rules as a PDF (own text, repo OFL fonts) and the tappe questions (own text, facts from our own decks). Licensing pre-check 2027-01-02" },
  { id: "lab", re: /^contenuti\/laboratorio\/[\w-]+\.(html|css|js)$/, what: "Laboratorio: self-study explorers written by Claude (own code and text, repo OFL fonts, no network, nothing stored)" },
  { id: "materials", re: /^contenuti\/[\w-]+\.(pdf|html)$/, what: "class materials (see register)" },
];

// External hosts a page may load code, styles, fonts or frames from. Links to visit are fine anywhere.
const ALLOWED_HOSTS = ["pplpkabznbihovqwzenq.supabase.co"];
const TAG_LOADS = [
  /<script[^>]+src=["'](https?:)?\/\/([^/"']+)/gi,
  /<link[^>]+href=["'](https?:)?\/\/([^/"']+)[^>]*>/gi,
  /<iframe[^>]+src=["'](https?:)?\/\/([^/"']+)/gi,
];
// Only inside CSS (a .css file or a <style> block), so code examples like new URL("https://...") don't count.
const CSS_LOADS = [
  /@import\s+(?:url\()?["']?(https?:)?\/\/([^/"')]+)/gi,
  /url\(["']?(https?:)?\/\/([^/"')]+)/gi,
];
const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif)$/i;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]);
}

const problems = [], counts = {};
for (const abs of walk(SITO)) {
  const rel = relative(SITO, abs);
  const rule = RULES.find((r) => r.re.test(rel));
  if (!rule) { problems.push(`${rel}: not in the register (add a row, or remove the file)`); continue; }
  counts[rule.id] = (counts[rule.id] || 0) + 1;
  for (const need of rule.needs || []) if (!existsSync(join(SITO, need))) problems.push(`${rel}: ${rule.what} without ${need}`);
  if (rule.header && !rule.header.test(readFileSync(abs, "utf8").slice(0, 2000))) problems.push(`${rel}: license header missing`);
  // Images must carry Claude's content credentials (C2PA); anything else is third-party and needs a register row.
  // Free-licensed third-party images instead need their own row (file name, author, license, source) in the credits file.
  if (IMAGE.test(rel) && rule.credited) {
    const name = rel.split("/").pop();
    if (!existsSync(join(SITO, rule.credited)) || !readFileSync(join(SITO, rule.credited), "utf8").includes("`" + name + "`")) problems.push(`${rel}: third-party image without a row in ${rule.credited}`);
  } else if (IMAGE.test(rel) && !readFileSync(abs).includes("c2pa")) problems.push(`${rel}: image without provenance (no C2PA credentials)`);
  if (/\.(html|css)$/.test(rel) || (rel.endsWith(".js") && !rel.startsWith("vendor/"))) {
    const text = readFileSync(abs, "utf8");
    const css = rel.endsWith(".css") ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
    const found = [...TAG_LOADS.flatMap((re) => [...text.matchAll(re)]), ...CSS_LOADS.flatMap((re) => [...css.matchAll(re)])];
    for (const m of found) {
      if (/<link/i.test(m[0]) && !/rel=["']?(stylesheet|preconnect|preload|icon|manifest|modulepreload)/i.test(m[0])) continue;
      if (!ALLOWED_HOSTS.includes(m[2])) problems.push(`${rel}: loads from ${m[2]} (third-party host; self-host it instead)`);
    }
  }
}

const lines = [
  "## Licensing audit of sito/",
  "",
  Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(" · "),
  "",
  problems.length ? `**${problems.length} to fix:**` : "**Clean:** every file is registered, licensed and self-hosted.",
  ...problems.map((p) => `- ${p}`),
];
console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
process.exit(problems.length ? 1 : 0);
