/* Codice dal vivo di Novaula: scrivere e provare codice nel browser.
   - Python: Pyodide in un Web Worker (py-worker.js); input() interattivo se la pagina è "cross-origin isolated"
     (intestazioni in sito/_headers), altrimenti legge le righe dal riquadro «Dati in ingresso».
   - C/C++: JSCPP in un Web Worker (c-worker.js), input dal riquadro.
   - Web: HTML + CSS + JS in un iframe sandbox (solo allow-scripts, allow-modals, allow-forms; mai allow-same-origin),
     con la console della pagina riportata qui.
   Niente dati personali e niente server: il codice resta in localStorage su questo dispositivo, oppure dentro il
   frammento #codice=... del link Condividi (il frammento non arriva mai al server). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var ES = window.NovaulaEsempi;
  var MAX_OUT = 200000;
  var INTERATTIVO = !!(window.crossOriginIsolated && window.SharedArrayBuffer);
  var LINGUE = ["python", "c", "web", "sql"];
  var WORKER = { python: "py-worker.js", c: "c-worker.js", sql: "sql-worker.js" };

  var params = new URLSearchParams(location.search);
  var classe = (params.get("classe") || "").replace(/[^a-z0-9]/gi, "").slice(0, 8);
  if (classe) { $("indietro").href = "../#/c/" + classe + "/orizzonte"; $("indietro").textContent = "← Torna alla classe"; }

  function leggi(k) { try { return localStorage.getItem("codice-" + k); } catch (e) { return null; } }
  function salva(k, v) { try { localStorage.setItem("codice-" + k, v); } catch (e) { /* spazio pieno o privato: pazienza */ } }

  var stato = {
    lingua: LINGUE.indexOf(params.get("lingua")) >= 0 ? params.get("lingua") : (leggi("lingua") || "python"),
    scheda: "html",
    web: null,
    inEsecuzione: false
  };
  if (LINGUE.indexOf(stato.lingua) < 0) stato.lingua = "python";

  function webSalvato() {
    try { var w = JSON.parse(leggi("web") || "null"); if (w && typeof w.html === "string") return w; } catch (e) { /* vuoto */ }
    var d = ES.web[0][1]; return { html: d.html, css: d.css, js: d.js };
  }
  function testoIniziale(l) {
    if (l === "web") return null;
    var s = leggi(l);
    return s !== null ? s : ES[l][0][1];
  }

  /* ---------------- editor ---------------- */
  var ed = null, salvaTimer = null, webTimer = null, avviato = false, bloccoLink = false;
  function linguaEditor() { return stato.lingua === "web" ? { html: "html", css: "css", js: "javascript" }[stato.scheda] : stato.lingua; }
  function testoCorrente() { return stato.lingua === "web" ? stato.web[stato.scheda] : testoIniziale(stato.lingua); }
  function cambiato() {
    if (!avviato) return;
    clearTimeout(salvaTimer);
    salvaTimer = setTimeout(salvaOra, 400);
    if (stato.lingua === "web" && !bloccoLink) { clearTimeout(webTimer); webTimer = setTimeout(eseguiWeb, 800); }
  }
  function salvaOra() {
    if (stato.lingua === "web") { stato.web[stato.scheda] = ed.get(); salva("web", JSON.stringify(stato.web)); }
    else salva(stato.lingua, ed.get());
    if (stato.lingua === "c") salva("c-input", $("ingresso").value);
  }

  /* ---------------- console ---------------- */
  var cons = $("console"), lunghezza = 0;
  function stampa(s, classe, forza) {
    if (!s) return;
    lunghezza += s.length;
    if (lunghezza > MAX_OUT && !forza) {
      if (stato.inEsecuzione) ferma("⛔ Troppo testo in uscita: programma fermato. Forse c'è un ciclo infinito?");
      return;
    }
    var last = cons.lastChild;
    if (last && last.nodeType === 1 && last.className === (classe || "")) last.textContent += s;
    else { var sp = document.createElement("span"); if (classe) sp.className = classe; sp.textContent = s; cons.appendChild(sp); }
    cons.scrollTop = cons.scrollHeight;
  }
  function pulisci() { cons.textContent = ""; lunghezza = 0; }

  // un errore con il numero di riga: un pulsante porta il cursore su quella riga del codice
  function vaiAllErrore(testo) {
    var m, n = 0, re = /File "programma\.py", line (\d+)|alla riga (\d+)|^Riga (\d+), colonna/gm;
    while ((m = re.exec(testo))) n = +(m[1] || m[2] || m[3]);
    if (!n || !ed.vaiAllaRiga) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "lab-riga"; b.textContent = "↪ Vai alla riga " + n;
    b.addEventListener("click", function () { ed.vaiAllaRiga(n); });
    cons.appendChild(b);
    cons.appendChild(document.createTextNode("\n"));
  }

  // il risultato di una SELECT: una tabella (testo con textContent, mai HTML)
  function tabella(m) {
    var box = document.createElement("div"); box.className = "lab-tab";
    var q = document.createElement("div"); q.className = "lab-tab-sql"; q.textContent = m.sql.replace(/\s+/g, " ");
    box.appendChild(q);
    var wrap = document.createElement("div"); wrap.className = "lab-tab-wrap";
    var t = document.createElement("table"), tr = document.createElement("tr");
    m.cols.forEach(function (c) { var th = document.createElement("th"); th.textContent = c; tr.appendChild(th); });
    var thead = document.createElement("thead"); thead.appendChild(tr); t.appendChild(thead);
    var tb = document.createElement("tbody");
    m.rows.forEach(function (r) {
      var riga = document.createElement("tr");
      r.forEach(function (v) {
        var td = document.createElement("td");
        if (v === null) { td.textContent = "NULL"; td.className = "null"; }
        else { td.textContent = String(v); if (typeof v === "number") td.className = "num"; }
        riga.appendChild(td);
      });
      tb.appendChild(riga);
    });
    t.appendChild(tb); wrap.appendChild(t); box.appendChild(wrap);
    var n = document.createElement("div"); n.className = "lab-tab-n";
    n.textContent = m.tot === 0 ? "Nessuna riga" : m.tot === 1 ? "1 riga" : m.tot + " righe" + (m.tot > m.rows.length ? " (ne mostro le prime " + m.rows.length + ")" : "");
    box.appendChild(n);
    cons.appendChild(box);
    lunghezza += 50 * m.rows.length;
    cons.scrollTop = cons.scrollHeight;
  }
  function statoTesto(t, tipo) { var s = $("stato"); s.textContent = t || ""; s.className = "lab-status" + (tipo ? " " + tipo : ""); }

  /* ---------------- worker Python e C ---------------- */
  var workers = {}, pronti = {}, attesaTimer = null, t0 = 0, sab = null;
  function worker(l) {
    if (workers[l]) return workers[l];
    var w = new Worker(WORKER[l]);
    workers[l] = w; pronti[l] = false;
    w.onmessage = function (e) {
      var m = e.data;
      if (m.t === "ready") { pronti[l] = true; if (stato.inEsecuzione) statoTesto("In esecuzione…", "run"); }
      else if (m.t === "out") stampa(m.s);
      else if (m.t === "err") { stampa(m.s, "err"); vaiAllErrore(m.s); }
      else if (m.t === "table") tabella(m);
      else if (m.t === "disegno") Disegno.aggiungi(m.cmds);
      else if (m.t === "ask") chiedi(m.prompt);
      else if (m.t === "done") fine(m.ok, m.ms);
    };
    w.onerror = function (e) { stampa("\n" + (e.message || "Errore interno del laboratorio") + "\n", "err"); fine(false, 0); };
    return w;
  }

  function esegui() {
    if (stato.inEsecuzione) return;
    bloccoLink = false;
    salvaOra();
    if (stato.lingua === "web") { eseguiWeb(); return; }
    pulisci();
    stato.inEsecuzione = true;
    $("esegui").hidden = true; $("ferma").hidden = false;
    var l = stato.lingua, w = worker(l);
    statoTesto(pronti[l] ? "In esecuzione…" : (l === "python" ? "Avvio di Python… la prima volta scarica circa 12 MB, poi è subito pronto." : l === "sql" ? "Avvio di SQLite…" : "Avvio…"), "run");
    if (l === "python") Disegno.nuovo(/\b(turtle|tartaruga)\b/.test(ed.get()));
    t0 = Date.now();
    clearInterval(attesaTimer);
    attesaTimer = setInterval(function () {
      var s = Math.round((Date.now() - t0) / 1000);
      if (s >= 6 && $("domanda").hidden && pronti[l]) statoTesto("Gira da " + s + " s. Se è un ciclo infinito, premi ⏹ Ferma.", "run");
    }, 1000);
    var msg = { t: "run", code: ed.get(), input: $("ingresso").value };
    // scanf e cin non fanno l'eco di quello che leggono: mostriamo i dati usati, così l'uscita si capisce
    if (l === "c" && msg.input.trim()) stampa("⌨️ Dati in ingresso: " + msg.input.trim().split(/\r?\n/).join(" · ") + "\n\n", "info");
    if (l === "python" && INTERATTIVO) { sab = new SharedArrayBuffer(8 + 65536); msg.sab = sab; msg.input = ""; }
    if (l === "sql" && /^\s*--\s*database vuoto/i.test(msg.code)) msg.vuoto = true;
    w.postMessage(msg);
    if (window.matchMedia("(max-width: 860px)").matches) document.querySelector(".lab-out").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function fine(ok, ms) {
    if (!stato.inEsecuzione) return;
    stato.inEsecuzione = false;
    clearInterval(attesaTimer);
    $("esegui").hidden = false; $("ferma").hidden = true; $("domanda").hidden = true;
    statoTesto(ok ? "✓ Finito in " + (ms / 1000).toLocaleString("it-IT", { maximumFractionDigits: 2 }) + " s" : "✗ Si è fermato con un errore", ok ? "ok" : "err");
  }

  function ferma(motivo) {
    var l = stato.lingua;
    if (sab) { var c = new Int32Array(sab, 0, 2); Atomics.store(c, 0, 2); Atomics.notify(c, 0); }
    if (workers[l]) { workers[l].terminate(); workers[l] = null; pronti[l] = false; }
    if (l === "python") Disegno.ferma();
    stampa("\n" + (typeof motivo === "string" ? motivo : "⏹ Programma fermato.") + "\n", "err", true);
    fine(false, 0);
    statoTesto("⏹ Fermato", "");
  }

  /* input() interattivo di Python */
  function chiedi(prompt) {
    var f = $("domanda");
    $("domanda-testo").textContent = prompt ? prompt.trim() : "Il programma aspetta un dato:";
    f.hidden = false;
    statoTesto("Aspetta la tua risposta ⌨️", "run");
    $("risposta").value = "";
    $("risposta").focus();
  }
  $("domanda").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!sab) return;
    var byte = new TextEncoder().encode($("risposta").value).slice(0, 65536);
    new Uint8Array(sab, 8).set(byte);
    var c = new Int32Array(sab, 0, 2);
    Atomics.store(c, 1, byte.length); Atomics.store(c, 0, 1); Atomics.notify(c, 0);
    $("domanda").hidden = true;
    statoTesto("In esecuzione…", "run");
    t0 = Date.now();
    ed.focus();
  });

  /* ---------------- web: HTML + CSS + JS nell'iframe sandbox ---------------- */
  function ponte(off) { return "<script>(function(){var OFF=" + off + ";var p=function(t,a){try{parent.postMessage({novaulaLab:1,tipo:t,testo:Array.prototype.map.call(a,function(x){if(typeof x==='string')return x;try{return JSON.stringify(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}};" +
    "['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){p(k,arguments);o&&o.apply(console,arguments)}});" +
    "addEventListener('error',function(e){p('error',[(e.message||'Errore')+(e.lineno>OFF?' (script.js, riga '+(e.lineno-OFF)+')':'')])});" +
    "addEventListener('unhandledrejection',function(e){p('error',['Promise rifiutata: '+(e.reason&&e.reason.message||e.reason)])});})();<\/script>"; }

  function paginaWeb() {
    var w = stato.web, html = w.html || "";
    var stile = "<style>\n" + (w.css || "") + "\n</style>";
    var script = w.js && w.js.trim() ? "<script>\n" + w.js.replace(/<\/script/gi, "<\\/script") + "\n<\/script>" : "";
    var testa = '<meta charset="utf-8">' + ponte("@@OFF@@") + stile;
    if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, function (m) { return m + testa; });
    else if (/<html[^>]*>/i.test(html)) html = html.replace(/<html[^>]*>/i, function (m) { return m + "<head>" + testa + "</head>"; });
    else html = "<!doctype html><html lang=\"it\"><head>" + testa + "</head><body>\n" + html + "\n</body></html>";
    if (/<\/body>/i.test(html)) html = html.replace(/<\/body>(?![\s\S]*<\/body>)/i, script + "</body>");
    else html += script;
    // riga in cui inizia script.js dentro la pagina, per dare agli errori il numero di riga giusto
    var i = script ? html.lastIndexOf(script) : -1;
    var off = i < 0 ? 1e9 : html.slice(0, i).split("\n").length;
    return html.replace("@@OFF@@", String(off));
  }
  function eseguiWeb() {
    if (stato.lingua !== "web") return;
    stato.web[stato.scheda] = ed.get();
    pulisci();
    $("anteprima").srcdoc = paginaWeb();
    statoTesto("↻ Aggiornata", "ok");
  }
  window.addEventListener("message", function (e) {
    if (e.source !== $("anteprima").contentWindow || !e.data || !e.data.novaulaLab) return;
    stampa((e.data.tipo === "warn" ? "⚠ " : "") + e.data.testo + "\n", e.data.tipo === "error" ? "err" : e.data.tipo === "warn" ? "warn" : "");
  });

  /* ---------------- cambio di linguaggio e schede ---------------- */
  function mostra() {
    var l = stato.lingua, web = l === "web", sqlm = l === "sql";
    document.body.dataset.lingua = l;
    Array.prototype.forEach.call(document.querySelectorAll("#lingue button"), function (b) { b.setAttribute("aria-pressed", b.dataset.lingua === l ? "true" : "false"); });
    Array.prototype.forEach.call(document.querySelectorAll("#schede button"), function (b) { b.setAttribute("aria-pressed", b.dataset.file === stato.scheda ? "true" : "false"); });
    $("schede").hidden = !web;
    $("anteprima").hidden = !web;
    $("out-titolo").textContent = web ? "Anteprima e console" : sqlm ? "Risultati" : "Console";
    if (l !== "python") $("disegno").hidden = true;
    $("esegui").textContent = web ? "↻ Aggiorna" : "▶ Esegui";
    var serveIngresso = l === "c" || (l === "python" && !INTERATTIVO);
    $("ingresso-box").hidden = !serveIngresso;
    $("ingresso-nota").textContent = l === "c" ? "(per scanf e cin: un dato per riga)" : "(per input(): una riga per ogni risposta)";
    riempiProgrammi();
    statoTesto("");
  }
  function scegliLingua(l) {
    if (stato.inEsecuzione) ferma();
    if (avviato) salvaOra();
    stato.lingua = l; salva("lingua", l);
    if (l === "c") $("ingresso").value = leggi("c-input") !== null ? leggi("c-input") : (ES.c[0][2] || "");
    else if (l === "python") $("ingresso").value = "";
    mostra();
    ed.lingua(linguaEditor());
    ed.set(testoCorrente());
    pulisci();
    if (l === "web" && !bloccoLink) eseguiWeb();
  }
  function scegliScheda(f) {
    stato.web[stato.scheda] = ed.get();
    stato.scheda = f;
    mostra();
    ed.lingua(linguaEditor());
    ed.set(stato.web[f]);
    ed.focus();
  }

  /* ---------------- esempi, file, link ---------------- */
  function vuoiSostituire() {
    return confirm("Sostituire il codice che hai scritto? Se ti serve, prima premi ⬇ Scarica.");
  }
  // mette nell'editor un programma: codice (testo, oppure {html, css, js} per il web) e dati in ingresso per il C
  function carica(codice, input, avviso) {
    bloccoLink = false;
    if (stato.lingua === "web") {
      stato.web = { html: String(codice.html || ""), css: String(codice.css || ""), js: String(codice.js || "") };
      stato.scheda = "html"; mostra(); ed.lingua("html"); ed.set(stato.web.html); salva("web", JSON.stringify(stato.web)); eseguiWeb();
    } else {
      ed.set(String(codice));
      if (stato.lingua === "c") $("ingresso").value = input || "";
      salvaOra(); pulisci(); statoTesto(avviso || "Esempio caricato: premi ▶ Esegui");
    }
  }
  function caricaEsempio(i) { var es = ES[stato.lingua][i]; if (es) carica(es[1], es[2]); }

  /* «I miei programmi»: salvati con un nome in localStorage, solo su questo dispositivo */
  function miei() { try { var a = JSON.parse(leggi("miei-" + stato.lingua) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function salvaMiei(a) { salva("miei-" + stato.lingua, JSON.stringify(a)); }
  function riempiProgrammi() {
    var sel = $("esempi"), l = stato.lingua, lista = miei();
    sel.length = 1;
    function gruppo(nome) { var g = document.createElement("optgroup"); g.label = nome; sel.appendChild(g); return g; }
    function voce(g, val, testo) { var o = document.createElement("option"); o.value = val; o.textContent = testo; g.appendChild(o); }
    if (lista.length) {
      var gm = gruppo("💾 I miei programmi (su questo dispositivo)");
      lista.forEach(function (p, i) { voce(gm, "m" + i, p.nome); });
    }
    var ge = gruppo("📘 Esempi");
    ES[l].forEach(function (es, i) { voce(ge, "e" + i, es[0]); });
    if (lista.length) voce(gruppo("Gestisci"), "canc", "🗑 Elimina un mio programma…");
  }
  $("esempi").addEventListener("change", function () {
    var v = this.value; this.value = "";
    if (!v) return;
    if (v === "canc") {
      var lista = miei(), nomi = lista.map(function (p, i) { return (i + 1) + ". " + p.nome; }).join("\n");
      var r = prompt("Quale programma vuoi eliminare? Scrivi il numero.\n\n" + nomi);
      var i = parseInt(r, 10) - 1;
      if (lista[i] && confirm("Eliminare «" + lista[i].nome + "»?")) { lista.splice(i, 1); salvaMiei(lista); riempiProgrammi(); statoTesto("🗑 Eliminato"); }
      return;
    }
    if (!vuoiSostituire()) return;
    if (v[0] === "e") caricaEsempio(+v.slice(1));
    else { var p = miei()[+v.slice(1)]; if (p) carica(p.codice, p.input, "📂 Aperto «" + p.nome + "»"); }
  });
  $("salva").addEventListener("click", function () {
    salvaOra();
    var lista = miei();
    var nome = (prompt("Nome del programma (resta solo su questo dispositivo):", "") || "").trim().slice(0, 60);
    if (!nome) return;
    var dato = { nome: nome, codice: stato.lingua === "web" ? stato.web : ed.get(), input: stato.lingua === "c" ? $("ingresso").value : "" };
    var i = lista.findIndex(function (p) { return p.nome.toLowerCase() === nome.toLowerCase(); });
    if (i >= 0) { if (!confirm("Esiste già «" + lista[i].nome + "». Sostituirlo?")) return; lista[i] = dato; }
    else { if (lista.length >= 50) { alert("Hai già 50 programmi salvati: eliminane uno prima."); return; } lista.unshift(dato); }
    salvaMiei(lista); riempiProgrammi();
    statoTesto("💾 Salvato «" + nome + "» su questo dispositivo", "ok");
  });
  $("ricomincia").addEventListener("click", function () { if (vuoiSostituire()) caricaEsempio(0); });

  function nomeFile() {
    if (stato.lingua === "python") return "programma.py";
    if (stato.lingua === "sql") return "script.sql";
    if (stato.lingua === "c") return /#include\s*<(iostream|string|vector)>|using\s+namespace|std::|cout\s*<</.test(ed.get()) ? "programma.cpp" : "programma.c";
    return "pagina.html";
  }
  $("scarica").addEventListener("click", function () {
    salvaOra();
    var testo = stato.lingua === "web" ? paginaPulita() : ed.get();
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([testo], { type: "text/plain;charset=utf-8" }));
    a.download = nomeFile();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  });
  // la pagina scaricata: un solo file .html con <style> e <script> dentro, senza il ponte della console
  function paginaPulita() {
    var w = stato.web, html = w.html || "";
    var stile = w.css && w.css.trim() ? "<style>\n" + w.css + "\n</style>\n" : "";
    var script = w.js && w.js.trim() ? "<script>\n" + w.js + "\n<\/script>\n" : "";
    if (!/<html/i.test(html)) html = "<!doctype html>\n<html lang=\"it\">\n<head>\n<meta charset=\"utf-8\">\n<title>La mia pagina</title>\n</head>\n<body>\n" + html + "\n</body>\n</html>\n";
    if (stile) html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, stile + "</head>") : stile + html;
    if (script) html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, script + "</body>") : html + script;
    return html;
  }

  $("apri").addEventListener("click", function () {
    $("file").accept = { python: ".py,.txt", c: ".c,.cpp,.h,.txt", web: ".html,.htm,.css,.js,.txt", sql: ".sql,.txt" }[stato.lingua];
    $("file").click();
  });
  $("file").addEventListener("change", function () {
    var f = this.files && this.files[0]; this.value = "";
    if (!f) return;
    if (f.size > 500000) { alert("Il file è troppo grande per il laboratorio (massimo 500 KB)."); return; }
    bloccoLink = false;
    f.text().then(function (t) {
      if (stato.lingua === "web") {
        var k = /\.css$/i.test(f.name) ? "css" : /\.js$/i.test(f.name) ? "js" : "html";
        stato.web[stato.scheda] = ed.get();
        stato.web[k] = t; stato.scheda = k; mostra(); ed.lingua(linguaEditor()); ed.set(t); salvaOra(); eseguiWeb();
      } else { ed.set(t); salvaOra(); }
      statoTesto("📂 Aperto " + f.name);
    });
  });

  // Link: il codice compresso nel frammento #codice=... (non arriva al server, nessun salvataggio online)
  function b64url(bytes) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function daB64url(t) { var s = atob(t.replace(/-/g, "+").replace(/_/g, "/")); var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  function comprimi(testo) {
    var dati = new TextEncoder().encode(testo);
    if (!window.CompressionStream) return Promise.resolve("b" + b64url(dati));
    var cs = new Blob([dati]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Response(cs).arrayBuffer().then(function (ab) { return "z" + b64url(new Uint8Array(ab)); });
  }
  function decomprimi(t) {
    var tipo = t[0], dati = daB64url(t.slice(1));
    if (tipo === "b") return Promise.resolve(new TextDecoder().decode(dati));
    var ds = new Blob([dati]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(ds).text();
  }
  $("condividi").addEventListener("click", function () {
    salvaOra();
    var pacco = { l: stato.lingua, c: stato.lingua === "web" ? stato.web : ed.get() };
    if (stato.lingua === "c" && $("ingresso").value) pacco.i = $("ingresso").value;
    comprimi(JSON.stringify(pacco)).then(function (z) {
      var url = location.origin + location.pathname + (classe ? "?classe=" + classe : "") + "#codice=" + z;
      var fatto = function () { statoTesto("🔗 Link copiato: chi lo apre vede questo codice.", "ok"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(fatto, function () { prompt("Copia il link:", url); });
      else prompt("Copia il link:", url);
    });
  });
  function daLink() {
    var m = /#codice=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!m) return Promise.resolve(false);
    return decomprimi(m[1]).then(function (t) {
      var p = JSON.parse(t);
      if (LINGUE.indexOf(p.l) < 0) return false;
      stato.lingua = p.l;
      if (p.l === "web") stato.web = { html: String(p.c.html || ""), css: String(p.c.css || ""), js: String(p.c.js || "") };
      else salva(p.l, String(p.c));
      if (p.l === "web") salva("web", JSON.stringify(stato.web));
      if (p.l === "c") salva("c-input", p.i || "");
      salva("lingua", p.l);
      history.replaceState(null, "", location.pathname + location.search);
      return true;
    }).catch(function () { return false; });
  }

  /* ---------------- la tartaruga: disegno animato su due canvas (disegno + tartarughe sopra) ---------------- */
  var Disegno = (function () {
    var tela = $("tela"), sopra = $("tela-t"), box = $("disegno");
    var coda = [], fatti = [], tarta = {}, velocita = 6, anim = 0, LATO = 600;
    var PASSI = [1e9, 1, 1, 2, 3, 4, 6, 9, 14, 22, 40];   // comandi per fotogramma, per velocità 0..10
    function misura() {
      var dpr = window.devicePixelRatio || 1, w = Math.max(200, Math.round(box.clientWidth * dpr));
      [tela, sopra].forEach(function (c) { if (c.width !== w) { c.width = w; c.height = w; } });
      return w;
    }
    function px(x) { return tela.width / 2 + x * tela.width / LATO; }
    function py(y) { return tela.height / 2 - y * tela.width / LATO; }
    function sc(v) { return v * tela.width / LATO; }
    function disegna(c) {
      var g = tela.getContext("2d");
      switch (c[0]) {
        case "s": g.strokeStyle = c[5]; g.lineWidth = Math.max(1, sc(c[6])); g.lineCap = "round"; g.lineJoin = "round";
          g.beginPath(); g.moveTo(px(c[1]), py(c[2])); g.lineTo(px(c[3]), py(c[4])); g.stroke(); break;
        case "f": g.fillStyle = c[2]; g.beginPath();
          for (var i = 0; i < c[1].length; i += 2) { if (i) g.lineTo(px(c[1][i]), py(c[1][i + 1])); else g.moveTo(px(c[1][i]), py(c[1][i + 1])); }
          g.closePath(); g.fill(); break;
        case "d": g.fillStyle = c[4]; g.beginPath(); g.arc(px(c[1]), py(c[2]), Math.max(1, sc(c[3]) / 2), 0, 2 * Math.PI); g.fill(); break;
        case "w": g.fillStyle = c[4]; g.textAlign = c[5] === "center" ? "center" : c[5] === "right" ? "right" : "left";
          g.font = (c[8] === "bold" ? "bold " : c[8] === "italic" ? "italic " : "") + Math.max(6, sc(c[7] * 1.33)) + "px " + JSON.stringify(String(c[6])) + ", sans-serif";
          g.fillText(c[3], px(c[1]), py(c[2])); break;
        case "k": freccia(g, c[1], c[2], c[3], c[4], c[5]); break;
        case "b": box.style.background = c[1]; break;
        case "c": g.clearRect(0, 0, tela.width, tela.height); break;
      }
    }
    function freccia(g, x, y, dir, penna, riempi) {
      var r = dir * Math.PI / 180, L = Math.max(8, sc(14)), X = px(x), Y = py(y);
      function p(a, d) { return [X + d * Math.cos(r + a), Y - d * Math.sin(r + a)]; }
      var a = p(0, L), b = p(2.6, L * 0.7), c = p(-2.6, L * 0.7), m = p(Math.PI, L * 0.25);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(m[0], m[1]); g.lineTo(c[0], c[1]); g.closePath();
      g.fillStyle = riempi || "#000"; g.fill(); g.lineWidth = Math.max(1, sc(1.2)); g.strokeStyle = penna || "#000"; g.stroke();
    }
    function tartarughe() {
      var g = sopra.getContext("2d");
      g.clearRect(0, 0, sopra.width, sopra.height);
      Object.keys(tarta).forEach(function (k) { var t = tarta[k]; if (t[5]) freccia(g, t[2], t[3], t[4], t[6], t[7]); });
    }
    function passo() {
      anim = 0;
      var n = PASSI[velocita] || 6, lavoro = 0;
      while (coda.length && lavoro < n) {
        var c = coda.shift();
        if (c[0] === "t") { tarta[c[1]] = c; continue; }
        if (c[0] === "v") { velocita = c[1]; n = PASSI[velocita]; continue; }
        disegna(c); fatti.push(c); lavoro++;
      }
      tartarughe();
      if (coda.length) anim = requestAnimationFrame(passo);
    }
    function ridisegna() {
      misura();
      tela.getContext("2d").clearRect(0, 0, tela.width, tela.height);
      fatti.forEach(disegna); tartarughe();
    }
    if (window.ResizeObserver) new ResizeObserver(function () { if (!box.hidden) ridisegna(); }).observe(box);
    $("scarica-disegno").addEventListener("click", function () {
      var c = document.createElement("canvas"); c.width = tela.width; c.height = tela.height;
      var g = c.getContext("2d"); g.fillStyle = getComputedStyle(box).backgroundColor || "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(tela, 0, 0); g.drawImage(sopra, 0, 0);
      var a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = "disegno.png";
      document.body.appendChild(a); a.click(); a.remove();
    });
    return {
      nuovo: function (mostra) {
        cancelAnimationFrame(anim); anim = 0; coda = []; fatti = []; tarta = {}; velocita = 6;
        box.style.background = ""; box.hidden = !mostra;
        if (mostra) ridisegna();
      },
      aggiungi: function (cmds) {
        if (box.hidden) { box.hidden = false; ridisegna(); }
        if (fatti.length + coda.length > 300000) return;   // un disegno infinito non blocca la pagina
        Array.prototype.push.apply(coda, cmds);
        if (!anim) anim = requestAnimationFrame(passo);
      },
      ferma: function () { cancelAnimationFrame(anim); anim = 0; coda = []; tartarughe(); }
    };
  })();

  /* ---------------- vista: testo più grande per la LIM, schermo intero ---------------- */
  var grandezza = +(leggi("testo") || 15);
  function applicaTesto() { document.documentElement.style.setProperty("--code-size", grandezza + "px"); salva("testo", String(grandezza)); }
  $("testo-meno").addEventListener("click", function () { grandezza = Math.max(12, grandezza - 2); applicaTesto(); });
  $("testo-piu").addEventListener("click", function () { grandezza = Math.min(32, grandezza + 2); applicaTesto(); });
  $("schermo").addEventListener("click", function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
  });
  if (!document.documentElement.requestFullscreen) $("schermo").hidden = true;
  applicaTesto();

  /* ---------------- avvio ---------------- */
  daLink().then(function (dalLink) {
    if (!stato.web) stato.web = webSalvato();
    bloccoLink = dalLink;
    ed = window.NovaulaEditor.creaEditor($("editor"), "", "python", cambiato);
    Array.prototype.forEach.call(document.querySelectorAll("#lingue button"), function (b) { b.addEventListener("click", function () { scegliLingua(b.dataset.lingua); }); });
    Array.prototype.forEach.call(document.querySelectorAll("#schede button"), function (b) { b.addEventListener("click", function () { scegliScheda(b.dataset.file); }); });
    $("esegui").addEventListener("click", esegui);
    $("ferma").addEventListener("click", function () { ferma(); });
    $("pulisci").addEventListener("click", function () { pulisci(); statoTesto(""); });
    $("ingresso").addEventListener("input", function () { if (stato.lingua === "c") salva("c-input", this.value); });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); esegui(); }
      if (e.key === "Escape" && stato.inEsecuzione) ferma();
    });
    scegliLingua(stato.lingua);
    avviato = true;
    if (dalLink) {
      // un link non esegue mai il codice da solo (Licensing): lo studente lo legge e poi decide
      statoTesto("🔗 Codice ricevuto da un link: leggilo prima di eseguirlo.", "warn");
      stampa("🔗 Codice ricevuto da un link: leggilo prima di eseguirlo. Parte solo quando premi " + (stato.lingua === "web" ? "↻ Aggiorna" : "▶ Esegui") + ".\n", "info", true);
    }
    // Python si prepara in sottofondo, così il primo ▶ Esegui è quasi immediato
    if (stato.lingua === "python") worker("python");
  });
})();
