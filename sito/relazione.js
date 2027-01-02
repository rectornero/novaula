/* Novaula · La relazione del giorno (3.26.0), nella scheda Diari.
   Un editor vero per il proprio progetto: testo formattato (grassetto, corsivo, elenchi, codice in linea, link), blocchi
   di codice con i colori della sintassi (CodeMirror di vendor/), screenshot incollati o caricati, titoli.
   Regole (Licensing S7): la relazione resta SOLO su questo dispositivo (IndexedDB), non va mai al server. Si scarica in
   PDF (stampa) o in un file HTML da consegnare su Classroom; il file si può riaprire qui. Il PDF non ha autore.
   Il testo scritto dallo studente non passa mai da innerHTML: l'editor salva un modello JSON (paragrafi e pezzi di
   testo con grassetto/corsivo/codice/link https) e lo ridisegna con textContent. Si incolla solo testo semplice.
   A Novaula (studio.js) arrivano solo tre segni: la relazione c'è, ha codice, ha uno screenshot, più le lezioni usate.
   window.NovaulaRelazione.monta(box, classe, aiuti) */
(function () {
  "use strict";
  var x, c, doc = null, area = null, salvaT = null, cm = null, lezioni = [];
  var SEZIONI = [
    ["obiettivo", "🎯 Obiettivo di oggi", "Cosa voglio ottenere oggi nel mio progetto?"],
    ["fatto", "🛠️ Cosa ho fatto", "Racconta i passi, con il codice e gli screenshot che servono."],
    ["problemi", "🧱 Problemi e come li ho risolti", "Dove mi sono bloccato? Cosa ho cercato, provato, capito?"],
    ["prossimo", "🔭 Prossimo passo", "Da dove riparto la prossima volta?"]
  ];
  var LINGUE = [["python", "Python"], ["c", "C / C++"], ["html", "HTML"], ["css", "CSS"], ["javascript", "JavaScript"], ["sql", "SQL"], ["testo", "Altro"]];

  /* ---------- Archivio sul dispositivo (IndexedDB) ---------- */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open("novaula-relazioni", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("docs", { keyPath: "id" }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction("docs", mode), s = t.objectStore("docs"), out = fn(s); t.oncomplete = function () { res(typeof IDBRequest !== "undefined" && out instanceof IDBRequest ? out.result : out); }; t.onerror = function () { rej(t.error); }; }); }); }
  function leggi(id) { return tx("readonly", function (s) { return s.get(id); }); }
  function scrivi(d) { return tx("readwrite", function (s) { s.put(d); }); }
  function cancella(id) { return tx("readwrite", function (s) { s.delete(id); }); }
  function tutte() { return tx("readonly", function (s) { return s.getAll(); }); }

  function oggi() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function bello(g) { return new Date(g + "T12:00:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
  function bid() { return Math.random().toString(36).slice(2, 10); }
  function nuovo(giorno, titolo) {
    var b = [];
    SEZIONI.forEach(function (s) { b.push({ id: bid(), t: "titolo", sez: s[0], testo: s[1] }); b.push({ id: bid(), t: "testo", sez: s[0], p: [] }); });
    return { id: c.id + ":" + giorno, cid: c.id, giorno: giorno, progetto: titolo || "", blocchi: b, usa: [], v: 1 };
  }

  /* ---------- Testo formattato: modello sicuro ⇄ DOM ---------- */
  // Un blocco di testo è { p: [ { k: "p"|"ul"|"ol", r: [pezzi] | li: [[pezzi]…] } ] }; un pezzo è { t, b?, i?, c?, a? (https) }
  function pezzi(node, f, out) {
    [].forEach.call(node.childNodes, function (n) {
      if (n.nodeType === 3) { if (n.nodeValue) out.push(Object.assign({ t: n.nodeValue }, f)); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase(), g = Object.assign({}, f);
      if (tag === "br") { out.push({ t: "\n" }); return; }
      if (tag === "b" || tag === "strong" || (n.style && /bold|[6-9]00/.test(n.style.fontWeight))) g.b = 1;
      if (tag === "i" || tag === "em" || (n.style && n.style.fontStyle === "italic")) g.i = 1;
      if (tag === "code") g.c = 1;
      if (tag === "a" && /^https:\/\/[^\s]+$/i.test(n.getAttribute("href") || "")) g.a = n.getAttribute("href").slice(0, 500);
      if (tag === "div" || tag === "p") { if (out.length && out[out.length - 1].t !== "\n") out.push({ t: "\n" }); }
      pezzi(n, g, out);
    });
    return out;
  }
  function serializza(root) {
    var out = [], inl = null;
    function chiudi() { if (inl && inl.r.some(function (x) { return x.t.trim(); })) out.push(inl); inl = null; }
    [].forEach.call(root.childNodes, function (n) {
      var tag = n.nodeType === 1 ? n.tagName.toLowerCase() : "";
      if (tag === "ul" || tag === "ol") { chiudi(); out.push({ k: tag, li: [].filter.call(n.children, function (li) { return li.tagName === "LI"; }).map(function (li) { return pezzi(li, {}, []); }) }); }
      else if (tag === "div" || tag === "p" || /^h[1-6]$/.test(tag)) { chiudi(); var r = pezzi(n, {}, []); if (r.length) out.push({ k: "p", r: r }); }
      else { inl = inl || { k: "p", r: [] }; if (n.nodeType === 3) inl.r.push({ t: n.nodeValue }); else if (tag === "br") { chiudi(); } else pezzi({ childNodes: [n] }, {}, inl.r); }
    });
    chiudi();
    return out;
  }
  function pezzoEl(p) {
    if (p.t === "\n") return document.createElement("br");
    var el = document.createTextNode(p.t);
    if (p.c) { var k = document.createElement("code"); k.appendChild(el); el = k; }
    if (p.i) { var i = document.createElement("em"); i.appendChild(el); el = i; }
    if (p.b) { var b = document.createElement("strong"); b.appendChild(el); el = b; }
    if (p.a && /^https:\/\/[^\s]+$/i.test(p.a)) { var a = document.createElement("a"); a.href = p.a; a.target = "_blank"; a.rel = "noopener nofollow"; a.appendChild(el); el = a; }
    return el;
  }
  function disegnaTesto(par, into) {
    (par || []).forEach(function (q) {
      if (q.k === "ul" || q.k === "ol") { var l = document.createElement(q.k); (q.li || []).forEach(function (r) { var li = document.createElement("li"); r.forEach(function (p) { li.appendChild(pezzoEl(p)); }); l.appendChild(li); }); into.appendChild(l); }
      else { var p = document.createElement("p"); (q.r || []).forEach(function (z) { p.appendChild(pezzoEl(z)); }); into.appendChild(p); }
    });
    return into;
  }
  function parole(par) { var n = 0; (par || []).forEach(function (q) { (q.r || []).concat.apply(q.r || [], q.li || []).forEach(function (p) { n += (p.t.trim().match(/\S+/g) || []).length; }); }); return n; }

  /* ---------- Screenshot: ridotti a 1600 px, in WebP (o PNG) ---------- */
  function immagine(file) {
    return new Promise(function (res, rej) {
      if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return rej(new Error("Solo immagini PNG, JPG, WebP o GIF."));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height)), cv = document.createElement("canvas");
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        var d = cv.toDataURL("image/webp", 0.88);
        if (d.indexOf("data:image/webp") !== 0) d = cv.toDataURL("image/png");
        res(d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("Immagine non leggibile.")); };
      img.src = url;
    });
  }
  function immagineOk(src) { return typeof src === "string" && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(src) && src.length < 4000000; }

  /* ---------- CodeMirror (caricato solo quando serve) ---------- */
  function caricaCM() {
    if (window.NovaulaEditor) return Promise.resolve(window.NovaulaEditor);
    if (cm) return cm;
    cm = new Promise(function (res) { var s = document.createElement("script"); s.src = "vendor/codemirror.js"; s.onload = function () { res(window.NovaulaEditor || null); }; s.onerror = function () { res(null); }; document.head.appendChild(s); });
    return cm;
  }

  /* =====================================================================
     Interfaccia
     ===================================================================== */
  function monta(box, classe, aiuti) {
    x = aiuti; c = classe;
    var h = x.h;
    area = h("section", { class: "rel card", "aria-label": "La relazione del giorno" });
    box.appendChild(area);
    if (!window.indexedDB) { area.appendChild(x.notice("err", "Questo browser non può salvare la relazione sul dispositivo.")); return; }
    area.appendChild(h("p", { class: "empty", text: "Caricamento della relazione…" }));
    x.api.materials(c.id).then(function (items) {
      lezioni = items.filter(function (m) { return /^contenuti\/percorso\/[\w-]+\.html$/.test((m.url || "").split("?")[0]) && !/-esercizi\.html/.test(m.url); })
        .map(function (m) { return { slug: m.url.split("?")[0].split("/").pop().replace(/\.html$/, ""), title: m.title }; });
    }).catch(function () {}).then(function () { return apri(oggi()); });
    if (window.NovaulaStudio) window.NovaulaStudio.attivita("relazione");
  }
  async function apri(giorno) {
    var d = null;
    try { d = await leggi(c.id + ":" + giorno); } catch (e) {}
    if (!d && giorno === oggi()) {
      var prima = (await tutte().catch(function () { return []; })).filter(function (r) { return r.cid === c.id; }).sort(function (a, b) { return a.giorno < b.giorno ? 1 : -1; })[0];
      d = nuovo(giorno, prima ? prima.progetto : "");
    }
    doc = d || nuovo(giorno, "");
    if (integra()) await salva().catch(function () {});
    disegna();
  }
  // 3.27.0: l'obiettivo del giorno riempie «Obiettivo di oggi» (se è vuoto) e la chiusura diventa la parte finale
  function integra() {
    var S = window.NovaulaStudio; if (!S || !doc || doc.giorno !== oggi()) return false;
    var o = S.obiettivo(c.id, doc.giorno); if (!o) return false;
    var cambiato = false;
    var ob = doc.blocchi.filter(function (b) { return b.sez === "obiettivo" && b.t === "testo"; })[0];
    if (ob && !parole(ob.p) && (o.studio || o.ricerca)) {
      var r = [];
      if (o.studio) r.push({ t: "Oggi studio " }, { t: o.studio.title, b: 1 }, { t: ". " });
      if (o.ricerca) r.push({ t: "Ricerco: " }, { t: o.ricerca, b: 1 }, { t: "." });
      ob.p = [{ k: "p", r: r }]; cambiato = true;
    }
    var gia = doc.blocchi.some(function (b) { return b.t === "titolo" && b.testo === "🏁 Chiusura"; });
    if (o.chiuso && (o.capito || o.dubbi || o.studio || o.ricerca) && !gia) {
      var p = [];
      if (o.studio || o.ricerca) p.push({ k: "p", r: [{ t: "Obiettivo: ", b: 1 }, { t: o.fatto ? "raggiunto." : "non del tutto" + (o.ostacolo ? " (mi ha fermato: " + o.ostacolo + ")." : ".") }] });
      if (o.capito) p.push({ k: "p", r: [{ t: "Ho capito: ", b: 1 }, { t: o.capito }] });
      if (o.dubbi) p.push({ k: "p", r: [{ t: "Non mi è ancora chiaro: ", b: 1 }, { t: o.dubbi }] });
      doc.blocchi.push({ id: bid(), t: "titolo", sez: null, testo: "🏁 Chiusura" }, { id: bid(), t: "testo", sez: null, p: p });
      cambiato = true;
    }
    return cambiato;
  }
  document.addEventListener("studio:obiettivo", function () {
    if (!area || !area.isConnected || !doc || doc.giorno !== oggi()) return;
    leggiDom(); if (integra()) salva().then(disegna);
  });
  function salvaPresto() {
    clearTimeout(salvaT);
    var st = area.querySelector(".rel-saved"); if (st) st.textContent = "…";
    salvaT = setTimeout(salva, 700);
  }
  async function salva() {
    leggiDom();
    if (window.NovaulaStudio && NovaulaStudio.ricorda && c) NovaulaStudio.ricorda(c.id, { tipo: "relazione", href: "#/c/" + c.id + "/diari", titolo: "Relazione del " + doc.giorno });
    try { await scrivi(doc); var st = area.querySelector(".rel-saved"); if (st) st.textContent = "Salvata su questo dispositivo ✓"; }
    catch (e) { x.toast("Non riesco a salvare: " + (e.message || e)); }
    avanzamento();
  }
  function leggiDom() {
    [].forEach.call(area.querySelectorAll("[data-b]"), function (el) {
      var b = doc.blocchi.filter(function (z) { return z.id === el.getAttribute("data-b"); })[0]; if (!b) return;
      if (b.t === "testo") b.p = serializza(el.querySelector(".rel-text"));
      if (b.t === "titolo") b.testo = el.querySelector("input").value.slice(0, 120);
      if (b.t === "img" || b.t === "codice") { var cap = el.querySelector(".rel-cap"); if (cap) b.cap = cap.value.slice(0, 200); }
      if (b.t === "codice" && el._ed) b.src = el._ed.get().slice(0, 20000);
      if (b.t === "codice" && !el._ed) { var ta = el.querySelector("textarea"); if (ta) b.src = ta.value.slice(0, 20000); }
    });
    var pr = area.querySelector(".rel-project"); if (pr) doc.progetto = pr.value.slice(0, 120);
  }

  // Quanto è completa la relazione di oggi: le quattro parti scritte, più codice o screenshot
  function controlli() {
    function scritto(sez, min) { return doc.blocchi.filter(function (b) { return b.sez === sez && b.t === "testo"; }).reduce(function (n, b) { return n + parole(b.p); }, 0) >= min; }
    var codice = doc.blocchi.some(function (b) { return b.t === "codice" && (b.src || "").trim().length > 0; });
    var foto = doc.blocchi.some(function (b) { return b.t === "img" && b.src; });
    return { list: [[scritto("obiettivo", 4), "Obiettivo di oggi"], [scritto("fatto", 30), "Cosa ho fatto (almeno 30 parole)"], [scritto("problemi", 8), "Problemi e soluzioni"], [scritto("prossimo", 4), "Prossimo passo"], [codice || foto, "Una prova: codice o screenshot"]], codice: codice, foto: foto };
  }
  function avanzamento() {
    var k = controlli(), n = k.list.filter(function (z) { return z[0]; }).length, el = area.querySelector(".rel-progress");
    if (!el) return;
    var h = x.h;
    el.replaceChildren(
      h("div", { class: "rel-progress-head" }, h("b", { text: n === 5 ? "Relazione completa ✓" : "Relazione di oggi: " + n + " su 5" }), h("span", { class: "rel-saved", text: "Salvata su questo dispositivo ✓" })),
      h("span", { class: "studio-meter big" }, h("i", { style: "width:" + n * 20 + "%" })),
      h("ul", { class: "rel-checks" }, k.list.map(function (z) { return h("li", { class: z[0] ? "ok" : "" }, (z[0] ? "✓ " : "○ ") + z[1]); })));
    if (n >= 4 && doc.giorno === oggi() && window.NovaulaStudio) window.NovaulaStudio.relazioneFatta({ giorno: doc.giorno, codice: k.codice, foto: k.foto, usa: doc.usa || [] });
  }

  function disegna() {
    var h = x.h;
    area.textContent = "";
    var oggiE = doc.giorno === oggi();
    area.appendChild(h("header", { class: "rel-head" },
      h("div", null, h("p", { class: "oz-eyebrow", text: "📝 La relazione del giorno" }),
        h("h2", { text: oggiE ? "Oggi, " + bello(doc.giorno).replace(/^\w+ /, "") : bello(doc.giorno) })),
      h("div", { class: "row rel-days" }, giorniSelect(), h("button", { type: "button", class: "btn ghost", title: "Continua una relazione scaricata su un altro PC", onclick: importa }, "📂 Apri il mio file"))));
    area.appendChild(h("label", { class: "rel-project-l" }, h("span", { text: "Il mio progetto" }),
      h("input", { class: "rel-project", maxlength: 120, value: doc.progetto || "", placeholder: "Es. Un sito per la squadra di pallavolo", oninput: salvaPresto })));
    area.appendChild(h("div", { class: "rel-progress" }));
    area.appendChild(h("p", { class: "rel-hint small", text: "Niente nomi, né tuoi né di altri. Negli screenshot controlla che non ci siano nomi, chat o dati di altre persone. La relazione resta su questo dispositivo: a fine ora scaricala (PDF o HTML) se il PC è condiviso." }));
    var corpo = h("div", { class: "rel-body" });
    doc.blocchi.forEach(function (b) { corpo.appendChild(bloccoEl(b)); });
    area.appendChild(corpo);
    area.appendChild(ricercaEl());
    area.appendChild(usateEl());
    area.appendChild(h("div", { class: "row rel-actions" },
      h("button", { type: "button", class: "btn primary", onclick: function () { leggiDom(); salva().then(stampa); } }, "🖨️ Scarica PDF"),
      h("button", { type: "button", class: "btn", onclick: function () { leggiDom(); salva().then(scaricaHtml); } }, "⬇️ Scarica HTML per Classroom"),
      h("span", { class: "rel-spacer" }),
      h("button", { type: "button", class: "btn ghost", onclick: async function () { if (!confirm("Cancellare questa relazione da questo PC? Se non l'hai scaricata, non si recupera.")) return; await cancella(doc.id); apri(oggi()); } }, "🗑️ Cancella da questo PC")));
    avanzamento();
  }
  function giorniSelect() {
    var h = x.h, sel = h("select", { "aria-label": "Relazioni salvate" }, h("option", { value: oggi(), text: "Oggi" }));
    tutte().then(function (all) {
      all.filter(function (r) { return r.cid === c.id && r.giorno !== oggi(); }).sort(function (a, b) { return a.giorno < b.giorno ? 1 : -1; })
        .forEach(function (r) { sel.appendChild(h("option", { value: r.giorno, text: bello(r.giorno) })); });
      sel.value = doc.giorno;
    }).catch(function () {});
    sel.addEventListener("change", function () { leggiDom(); salva().then(function () { apri(sel.value); }); });
    return sel;
  }

  function bloccoEl(b) {
    var h = x.h, el = h("div", { class: "rel-b rel-" + b.t, "data-b": b.id });
    if (b.t === "titolo") {
      var sez = SEZIONI.filter(function (s) { return s[0] === b.sez; })[0];
      el.appendChild(h("input", { class: "rel-h", value: b.testo || "", maxlength: 120, "aria-label": "Titolo", oninput: salvaPresto }));
      if (sez) el.appendChild(h("p", { class: "small muted", text: sez[2] }));
    } else if (b.t === "testo") {
      var ed = disegnaTesto(b.p, h("div", { class: "rel-text", contenteditable: "true", role: "textbox", "aria-multiline": "true", "data-ph": "Scrivi qui…", spellcheck: "true", lang: "it" }));
      ed.addEventListener("input", salvaPresto);
      ed.addEventListener("paste", function (e) { incolla(e, b); });
      ed.addEventListener("drop", function (e) { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); aggiungiImmagini(e.dataTransfer.files, b); } });
      ed.addEventListener("keydown", function (e) {
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && /^[bi]$/i.test(e.key)) { e.preventDefault(); document.execCommand(e.key.toLowerCase() === "b" ? "bold" : "italic"); }
        if ((e.ctrlKey || e.metaKey) && e.key === "e") { e.preventDefault(); codiceInLinea(); }
      });
      el.appendChild(barraTesto());
      el.appendChild(ed);
    } else if (b.t === "codice") {
      var sel = h("select", { "aria-label": "Linguaggio" }, LINGUE.map(function (l) { return h("option", { value: l[0], text: l[1] }); }));
      sel.value = b.lang || "python";
      var host = h("div", { class: "rel-code-host" });
      el.appendChild(h("div", { class: "rel-code-bar" }, h("span", { text: "💻 Codice" }), sel, h("input", { class: "rel-cap", placeholder: "Nome del file o didascalia (facoltativo)", maxlength: 200, value: b.cap || "", oninput: salvaPresto })));
      el.appendChild(host);
      caricaCM().then(function (E) {
        if (E) { el._ed = E.creaEditor(host, b.src || "", b.lang === "testo" ? "" : (b.lang || "python"), salvaPresto); sel.addEventListener("change", function () { b.lang = sel.value; el._ed.lingua(sel.value === "testo" ? "" : sel.value); salvaPresto(); }); }
        else { var ta = h("textarea", { class: "rel-code-ta", spellcheck: "false", oninput: salvaPresto }); ta.value = b.src || ""; host.appendChild(ta); sel.addEventListener("change", function () { b.lang = sel.value; salvaPresto(); }); }
      });
    } else if (b.t === "img") {
      var im = h("img", { alt: b.cap || "Screenshot", loading: "lazy" });
      if (immagineOk(b.src)) im.src = b.src;
      el.appendChild(h("figure", null, im, h("figcaption", null, h("input", { class: "rel-cap", placeholder: "Didascalia: cosa si vede?", maxlength: 200, value: b.cap || "", oninput: salvaPresto }))));
    }
    if (b.t !== "titolo" || !b.sez) el.appendChild(h("div", { class: "rel-b-tools" },
      h("button", { type: "button", title: "Sposta su", "aria-label": "Sposta su", onclick: function () { sposta(b, -1); } }, "↑"),
      h("button", { type: "button", title: "Sposta giù", "aria-label": "Sposta giù", onclick: function () { sposta(b, 1); } }, "↓"),
      b.t === "testo" && b.sez && doc.blocchi.filter(function (z) { return z.sez === b.sez && z.t === "testo"; }).length < 2 ? null :
        h("button", { type: "button", title: "Togli questo blocco", "aria-label": "Togli", onclick: function () { if (b.t === "testo" && parole(b.p) > 5 && !confirm("Togliere questo testo?")) return; leggiDom(); doc.blocchi = doc.blocchi.filter(function (z) { return z !== b; }); salva(); disegna(); } }, "✕")));
    if (b.t !== "titolo") el.appendChild(aggiungi(b));
    return el;
  }
  function aggiungi(dopo) {
    var h = x.h, file = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", multiple: true, hidden: true });
    file.addEventListener("change", function () { aggiungiImmagini(file.files, dopo); file.value = ""; });
    return h("div", { class: "rel-add" }, file,
      h("span", { class: "small muted", text: "Aggiungi:" }),
      h("button", { type: "button", onclick: function () { inserisci(dopo, { t: "testo", p: [] }); } }, "¶ Testo"),
      h("button", { type: "button", onclick: function () { inserisci(dopo, { t: "codice", lang: ultimaLingua(), src: "" }); } }, "💻 Codice"),
      h("button", { type: "button", onclick: function () { file.click(); } }, "📸 Screenshot"),
      h("button", { type: "button", onclick: function () { inserisci(dopo, { t: "titolo", testo: "Nuovo titolo" }); } }, "H Titolo"));
  }
  function ultimaLingua() { var l = doc.blocchi.filter(function (b) { return b.t === "codice"; }).pop(); return l ? l.lang : "python"; }
  function inserisci(dopo, nb) {
    leggiDom();
    nb.id = bid(); nb.sez = dopo && dopo.sez || null;
    var i = doc.blocchi.indexOf(dopo);
    doc.blocchi.splice(i < 0 ? doc.blocchi.length : i + 1, 0, nb);
    salva(); disegna();
    var el = area.querySelector('[data-b="' + nb.id + '"]');
    if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); var f = el.querySelector(".rel-text,input.rel-h"); if (f) f.focus(); }
  }
  function sposta(b, d) { leggiDom(); var i = doc.blocchi.indexOf(b), j = i + d; if (j < 0 || j >= doc.blocchi.length) return; doc.blocchi.splice(i, 1); doc.blocchi.splice(j, 0, b); salva(); disegna(); }
  async function aggiungiImmagini(files, dopo) {
    for (var i = 0; i < files.length; i++) {
      try { var src = await immagine(files[i]); leggiDom(); var nb = { id: bid(), t: "img", src: src, cap: "", sez: dopo && dopo.sez || null }; var k = doc.blocchi.indexOf(dopo); doc.blocchi.splice(k < 0 ? doc.blocchi.length : k + 1, 0, nb); dopo = nb; }
      catch (e) { x.toast(e.message); }
    }
    await salva(); disegna();
  }
  function incolla(e, b) {
    var cd = e.clipboardData; if (!cd) return;
    var imgs = [].filter.call(cd.files || [], function (f) { return /^image\//.test(f.type); });
    e.preventDefault();
    if (imgs.length) return aggiungiImmagini(imgs, b);
    var t = cd.getData("text/plain");
    if (t) document.execCommand("insertText", false, t);
  }
  function codiceInLinea() {
    var s = window.getSelection(); if (!s.rangeCount || s.isCollapsed) return;
    var r = s.getRangeAt(0), k = document.createElement("code");
    k.textContent = r.toString(); r.deleteContents(); r.insertNode(k); s.removeAllRanges(); salvaPresto();
  }
  function barraTesto() {
    var h = x.h;
    function btn(lab, titolo, fn) { return h("button", { type: "button", title: titolo, "aria-label": titolo, onmousedown: function (e) { e.preventDefault(); }, onclick: function () { fn(); salvaPresto(); } }, lab); }
    return h("div", { class: "rel-tb", role: "toolbar", "aria-label": "Formato del testo" },
      btn(h("b", { text: "G" }), "Grassetto (Ctrl+B)", function () { document.execCommand("bold"); }),
      btn(h("i", { text: "C" }), "Corsivo (Ctrl+I)", function () { document.execCommand("italic"); }),
      btn(h("code", { text: "</>" }), "Codice in una riga (Ctrl+E)", codiceInLinea),
      btn("• Elenco", "Elenco puntato", function () { document.execCommand("insertUnorderedList"); }),
      btn("1. Elenco", "Elenco numerato", function () { document.execCommand("insertOrderedList"); }),
      btn("🔗 Link", "Link a una pagina (https)", function () {
        var u = prompt("Indirizzo della pagina (https://…)"); if (!u) return;
        if (!/^https:\/\/[^\s]+$/i.test(u.trim())) return x.toast("Solo indirizzi che iniziano con https://");
        document.execCommand("createLink", false, u.trim());
      }),
      btn("⌫ Formato", "Togli il formato", function () { document.execCommand("removeFormat"); document.execCommand("unlink"); }));
  }
  /* ---------- Ricerca di oggi (Nero, 2 gen): link trovati in rete, elencati come materiale extra ---------- */
  function linkOk(u) { return typeof u === "string" && u.length <= 500 && /^https:\/\/[^\s<>"]+$/i.test(u); }
  function dominio(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
  function linkEl(l, togli) {
    var h = x.h;
    return h("li", { class: "rel-link" },
      h("a", { href: l.u, target: "_blank", rel: "noopener noreferrer nofollow", text: l.t || dominio(l.u) }),
      h("span", { class: "muted small", text: " · " + dominio(l.u) }),
      l.n ? h("p", { class: "small", text: l.n }) : null,
      togli ? h("button", { type: "button", class: "btn link", "aria-label": "Togli il link", onclick: togli }, "✕") : null);
  }
  function ricercaEl() {
    var h = x.h; doc.link = doc.link || [];
    var lista = h("ul", { class: "rel-links" }), msg = h("p", { class: "small", role: "alert" });
    function paint() {
      lista.replaceChildren.apply(lista, doc.link.length ? doc.link.map(function (l, i) { return linkEl(l, function () { doc.link.splice(i, 1); salva(); paint(); extra(); }); })
        : [h("li", { class: "muted small", text: "Nessun link per ora." })]);
    }
    var form = h("form", { class: "rel-linkform" },
      h("input", { name: "u", type: "url", required: true, maxlength: 500, placeholder: "https://…", "aria-label": "Indirizzo della pagina (https)" }),
      h("input", { name: "t", maxlength: 120, placeholder: "Titolo (es. Guida a flexbox)", "aria-label": "Titolo del link" }),
      h("input", { name: "n", maxlength: 200, placeholder: "Perché mi è servito (facoltativo)", "aria-label": "Nota sul link" }),
      h("button", { class: "btn", type: "submit", text: "＋ Aggiungi" }));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var u = form.u.value.trim();
      if (!linkOk(u)) { msg.textContent = "Serve un indirizzo completo che inizia con https://"; return; }
      if (doc.link.length >= 30) { msg.textContent = "Al massimo 30 link al giorno."; return; }
      if (doc.link.some(function (l) { return l.u === u; })) { msg.textContent = "Questo link c'è già."; return; }
      doc.link.push({ u: u, t: form.t.value.trim().slice(0, 120), n: form.n.value.trim().slice(0, 200) });
      form.reset(); msg.textContent = ""; salva(); paint(); extra();
    });
    // Materiale extra: i link di tutte le ricerche di questa classe salvate su questo dispositivo
    var tutto = h("details", { class: "rel-extra" });
    function extra() {
      tutte().then(function (all) {
        var visti = {}, out = [];
        all.filter(function (r) { return r.cid === c.id; }).sort(function (a, b) { return a.giorno < b.giorno ? 1 : -1; }).forEach(function (r) {
          var ll = r.id === doc.id ? doc.link : (r.link || []);
          ll.forEach(function (l) { if (linkOk(l.u) && !visti[l.u]) { visti[l.u] = 1; out.push(l); } });
        });
        tutto.replaceChildren(h("summary", null, h("b", { text: "📎 Materiale extra " }), h("span", { class: "muted small", text: out.length + (out.length === 1 ? " link" : " link") + " da tutte le tue ricerche" })),
          out.length ? h("ul", { class: "rel-links" }, out.map(function (l) { return linkEl(l); })) : h("p", { class: "muted small", text: "I link che salvi ogni giorno si raccolgono qui." }));
      }).catch(function () {});
    }
    paint(); extra();
    return h("section", { class: "rel-ricerca" },
      h("h3", { text: "🔎 Ricerca di oggi" }),
      h("p", { class: "small muted", text: "Pagine, video e guide che hai trovato in rete per il tuo progetto. Restano nella relazione, su questo dispositivo." }),
      form, msg, lista, tutto);
  }

  function usateEl() {
    var h = x.h, box = h("section", { class: "rel-usate" },
      h("h3", { text: "🧭 Lezioni che ho usato oggi nel progetto" }),
      h("p", { class: "small muted", text: "Se oggi hai messo in pratica una lezione e nella relazione c'è la prova (codice o screenshot), la lezione conta per il traguardo 🧭 Competenza." }));
    if (!lezioni.length) { box.appendChild(h("p", { class: "small muted", text: "Le lezioni della classe compaiono qui quando sono nel programma." })); return box; }
    var cerca = h("input", { type: "search", placeholder: "Cerca una lezione…", "aria-label": "Cerca una lezione" });
    var chips = h("div", { class: "rel-chips" });
    function paint() {
      var q = cerca.value.toLowerCase().trim();
      chips.textContent = "";
      lezioni.filter(function (l) { return (doc.usa || []).indexOf(l.slug) >= 0 || (q && l.title.toLowerCase().indexOf(q) >= 0); }).slice(0, 30).forEach(function (l) {
        var on = (doc.usa || []).indexOf(l.slug) >= 0;
        chips.appendChild(h("button", { type: "button", class: "rel-chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", onclick: function () {
          doc.usa = doc.usa || [];
          if (on) doc.usa = doc.usa.filter(function (s) { return s !== l.slug; }); else doc.usa.push(l.slug);
          salva(); paint();
        } }, (on ? "✓ " : "+ ") + l.title));
      });
      if (!chips.children.length) chips.appendChild(h("p", { class: "small muted", text: "Scrivi qui sopra per cercare tra le lezioni della classe." }));
    }
    cerca.addEventListener("input", paint);
    box.appendChild(cerca); box.appendChild(chips);
    paint();
    return box;
  }

  /* ---------- Vista pulita (per PDF e HTML) ---------- */
  function vista() {
    var h = x.h, cls = x.classParts(c)[0], root = h("article", { class: "rel-doc" });
    root.appendChild(h("header", null, h("p", { class: "rel-doc-k", text: "Relazione · " + cls + (doc.progetto ? " · " + doc.progetto : "") }), h("h1", { text: bello(doc.giorno) })));
    doc.blocchi.forEach(function (b) {
      if (b.t === "titolo") root.appendChild(h("h2", { text: b.testo || "" }));
      else if (b.t === "testo") disegnaTesto(b.p, root);
      else if (b.t === "codice" && (b.src || "").trim()) root.appendChild(h("figure", { class: "rel-doc-code" }, b.cap ? h("figcaption", { text: b.cap }) : null, h("pre", null, h("code", { "data-lang": b.lang || "", text: b.src }))));
      else if (b.t === "img" && immagineOk(b.src)) root.appendChild(h("figure", { class: "rel-doc-img" }, h("img", { src: b.src, alt: b.cap || "Screenshot" }), b.cap ? h("figcaption", { text: b.cap }) : null));
    });
    var ll = (doc.link || []).filter(function (l) { return linkOk(l.u); });
    if (ll.length) root.appendChild(h("section", null, h("h2", { text: "🔎 Ricerca di oggi" }),
      h("ul", null, ll.map(function (l) { return h("li", null, h("a", { href: l.u, rel: "noopener noreferrer nofollow", text: l.t || dominio(l.u) }), l.n ? " · " + l.n : ""); }))));
    var usate = lezioni.filter(function (l) { return (doc.usa || []).indexOf(l.slug) >= 0; });
    if (usate.length) root.appendChild(h("p", { class: "rel-doc-usate" }, h("b", { text: "Lezioni usate: " }), usate.map(function (l) { return l.title; }).join(" · ")));
    return root;
  }
  function stampa() {
    var v = vista(), wrap = x.h("div", { class: "rel-print" }, v), tit = document.title;
    document.body.appendChild(wrap); document.body.classList.add("rel-printing");
    document.title = "Relazione " + doc.giorno; // niente nomi: il titolo del PDF è solo la data
    function fine() { document.body.classList.remove("rel-printing"); wrap.remove(); document.title = tit; window.removeEventListener("afterprint", fine); }
    window.addEventListener("afterprint", fine);
    setTimeout(function () { window.print(); setTimeout(function () { if (!matchMedia("print").matches) fine(); }, 1000); }, 60);
  }
  var CSS_DOC = "body{margin:0;background:#fbf6ef;color:#0f2340;font:17px/1.6 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}" +
    ".rel-doc{max-width:820px;margin:0 auto;padding:40px 28px}.rel-doc-k{margin:0;color:#b55a3e;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:.8rem}" +
    "h1{margin:.2em 0 .8em;font-size:2rem}h2{margin:1.6em 0 .4em;font-size:1.3rem;border-bottom:2px solid #f2b544;padding-bottom:.2em}" +
    "pre{background:#0f2340;color:#eef2f8;padding:14px 16px;border-radius:10px;overflow:auto;font:14px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap}" +
    "code{font-family:ui-monospace,Consolas,monospace;background:#eaf1f8;padding:0 .25em;border-radius:4px}pre code{background:none;padding:0}" +
    "figure{margin:1em 0}figure img{max-width:100%;border:1px solid #e4dccf;border-radius:10px}figcaption{color:#55627c;font-size:.9rem;margin:.3em 0}" +
    ".rel-doc-usate{margin-top:2em;color:#55627c;font-size:.95rem}a{color:#1b3c6e}";
  function scaricaHtml() {
    var v = vista(), pack = JSON.stringify({ novaula: "relazione/1", doc: doc }).replace(/</g, "\\u003c");
    var html = "<!doctype html>\n<html lang=\"it\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
      "<meta name=\"generator\" content=\"Novaula\"><title>Relazione " + doc.giorno + "</title><style>" + CSS_DOC + "</style></head><body>" +
      v.outerHTML + "\n<script type=\"application/json\" id=\"novaula-relazione\">" + pack + "</script></body></html>";
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = "relazione-" + doc.giorno + ".html";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  // Riapre un file HTML scaricato da qui: legge solo il modello JSON e lo ricontrolla pezzo per pezzo
  function importa() {
    var f = document.createElement("input"); f.type = "file"; f.accept = ".html,text/html";
    f.addEventListener("change", async function () {
      var file = f.files[0]; if (!file) return;
      if (file.size > 30000000) return x.toast("File troppo grande.");
      try {
        var t = await file.text(), m = /<script type="application\/json" id="novaula-relazione">([\s\S]*?)<\/script>/.exec(t);
        if (!m) throw new Error("Questo file non è una relazione scaricata da Novaula.");
        var j = JSON.parse(m[1]); if (!j || j.novaula !== "relazione/1" || !j.doc) throw new Error("Formato non riconosciuto.");
        var d = pulito(j.doc);
        var esiste = await leggi(d.id);
        if (esiste && !confirm("Su questo PC c'è già una relazione del " + bello(d.giorno) + ". Sostituirla con quella del file?")) return;
        await scrivi(d); apri(d.giorno); x.toast("Relazione del " + bello(d.giorno) + " aperta.");
      } catch (e) { x.toast(e.message || String(e)); }
    });
    f.click();
  }
  function pulito(d) {
    var g = /^\d{4}-\d{2}-\d{2}$/.test(d.giorno) ? d.giorno : oggi();
    function txt(s, n) { return typeof s === "string" ? s.slice(0, n) : ""; }
    function pz(p) { var o = { t: txt(p && p.t, 5000) }; if (p.b) o.b = 1; if (p.i) o.i = 1; if (p.c) o.c = 1; if (typeof p.a === "string" && /^https:\/\/[^\s]+$/i.test(p.a)) o.a = p.a.slice(0, 500); return o; }
    var bl = (Array.isArray(d.blocchi) ? d.blocchi : []).slice(0, 300).map(function (b) {
      var o = { id: bid(), t: b.t, sez: SEZIONI.some(function (s) { return s[0] === b.sez; }) ? b.sez : null };
      if (b.t === "titolo") o.testo = txt(b.testo, 120);
      else if (b.t === "testo") o.p = (Array.isArray(b.p) ? b.p : []).slice(0, 400).map(function (q) {
        return q && (q.k === "ul" || q.k === "ol") ? { k: q.k, li: (Array.isArray(q.li) ? q.li : []).slice(0, 200).map(function (r) { return (Array.isArray(r) ? r : []).slice(0, 300).map(pz); }) }
          : { k: "p", r: (Array.isArray(q && q.r) ? q.r : []).slice(0, 300).map(pz) };
      });
      else if (b.t === "codice") { o.lang = LINGUE.some(function (l) { return l[0] === b.lang; }) ? b.lang : "testo"; o.src = txt(b.src, 20000); o.cap = txt(b.cap, 200); }
      else if (b.t === "img") { if (!immagineOk(b.src)) return null; o.src = b.src; o.cap = txt(b.cap, 200); }
      else return null;
      return o;
    }).filter(Boolean);
    var link = (Array.isArray(d.link) ? d.link : []).filter(function (l) { return l && linkOk(l.u); }).slice(0, 30).map(function (l) { return { u: l.u, t: txt(l.t, 120), n: txt(l.n, 200) }; });
    return { id: c.id + ":" + g, cid: c.id, giorno: g, progetto: txt(d.progetto, 120), blocchi: bl, link: link, usa: (Array.isArray(d.usa) ? d.usa : []).filter(function (s) { return /^[a-z0-9-]{1,60}$/.test(s); }).slice(0, 50), v: 1 };
  }

  // 3.27.0: «Salva il mio file» dalla chiusura, anche fuori da Diari: integra obiettivo e chiusura, poi scarica l'HTML
  async function scaricaOggi(classe, aiuti) {
    var montata = area && area.isConnected && c && c.id === classe.id;
    if (!montata) { c = classe; x = x || aiuti; }
    var d = null;
    try { d = await leggi(classe.id + ":" + oggi()); } catch (e) {}
    if (montata) leggiDom();
    doc = montata ? doc : (d || nuovo(oggi(), ""));
    integra();
    if (montata) await salva().catch(function () {}); else await scrivi(doc).catch(function () {});
    scaricaHtml();
    if (montata) disegna();
  }
  window.NovaulaRelazione = { monta: monta, scaricaOggi: scaricaOggi, _serializza: serializza, _pulito: function (d, cls) { c = cls; return pulito(d); } };
})();
