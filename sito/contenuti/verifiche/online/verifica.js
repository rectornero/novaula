/* Novaula · verifica online.
   La pagina definisce window.VERIFICA = { id, titolo, classe, modo: "pratica" | "verifica", punti, regole, varianti }.
   - "pratica" (simulazione): i dati contengono le soluzioni; alla fine si corregge da sola. Non invia niente.
   - "verifica": i dati NON contengono soluzioni. Le risposte si consegnano con VERIFICA.consegna (vedi sotto).
   Nessun nome: lo studente scrive solo il codice anonimo del foglietto del docente.
   Le risposte restano nel browser (localStorage) finché la prova non è consegnata o ricominciata. */
(function () {
  "use strict";
  var V = window.VERIFICA, S = window.NovaulaScheduler, C = window.NovaulaCorrezione, PRATICA = V.modo === "pratica";
  var KEY = "novaula-verifica:" + V.id;
  var app = document.getElementById("app");
  var stato = load();

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(stato)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "text") el.textContent = v;
      else if (k === "class") el.className = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  // numeri casuali ripetibili: stesso seme, stesso ordine delle risposte dopo un ricaricamento
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function norm(s) { return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim().replace(/;$/, "").replace(/\s*([<>\/="])\s*/g, "$1"); }
  function num(s) { var x = parseFloat(String(s == null ? "" : s).replace(",", ".").trim()); return isNaN(x) ? null : x; }
  function fmt(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }
  function punti(x) { return fmt(x) + (x === 1 ? " punto" : " punti"); }

  /* ---------- Avvio: codice anonimo ---------- */
  function start() {
    app.textContent = "";
    var input = h("input", { type: "text", class: "codice-id", maxlength: 10, autocomplete: "off", spellcheck: "false", "aria-label": "Il tuo codice", placeholder: "es. K7Q2" });
    var msg = h("p", { class: "err", role: "alert" });
    var form = h("form", { class: "card" },
      h("h2", { text: "Prima di iniziare" }),
      h("p", null, "Scrivi il ", h("b", { text: "codice" }), " che trovi sul foglietto del professore. ",
        h("b", { text: "Non scrivere nome e cognome:" }), " il codice basta, e solo il professore sa a chi corrisponde."),
      PRATICA ? h("p", { class: "nota small", text: "Questa è la simulazione: non viene inviato niente e il codice resta solo su questo dispositivo. Se non hai un codice, scrivi PROVA." }) : null,
      h("div", { class: "row" }, input, h("button", { class: "btn primary", type: "submit", text: "Inizia" })),
      msg);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var c = input.value.trim().toUpperCase();
      if (!/^[A-Z0-9-]{2,10}$/.test(c)) { msg.textContent = "Il codice ha solo lettere e cifre, senza spazi (da 2 a 10 caratteri). Non scrivere il tuo nome."; return; }
      var varianti = Object.keys(V.varianti);
      stato = { codice: c, variante: varianti[Math.floor(Math.random() * varianti.length)], seme: Math.floor(Math.random() * 1e9), risposte: {}, aiuti: {}, inizio: new Date().toISOString() };
      save(); render();
    });
    app.appendChild(intro());
    app.appendChild(form);
    input.focus();
  }

  function intro() {
    var tot = Object.keys(V.punti).reduce(function (a, k) { return a + V.punti[k]; }, 0);
    return h("div", null,
      h("p", { class: "kicker", text: V.classe }),
      h("h1", { text: V.titolo }),
      h("div", { class: "row", style: "margin-top:8px" },
        PRATICA ? h("span", { class: "badge pratica", text: "Simulazione" }) : h("span", { class: "badge", text: "Verifica" }),
        h("span", { class: "muted small", text: (V.esercizi || "Cinque") + " esercizi, " + tot + " punti in tutto: il voto è punti ÷ " + tot / 10 + "." }),
        V.ripasso ? h("a", { class: "btn small", href: V.ripasso, target: "_blank", rel: "noopener", text: "📄 Ripasso in PDF" }) : null));
  }

  /* ---------- La prova ---------- */
  var corr = null; // risultato della correzione (solo pratica)

  function render() {
    app.textContent = "";
    var d = V.varianti[stato.variante], r = stato.risposte;
    if (!stato.consegnata) calcolatrice();
    var R = rng(stato.seme);
    app.appendChild(intro());
    app.appendChild(h("p", { class: "muted small", style: "margin-top:6px" }, "Codice ", h("b", { text: stato.codice }), " · versione " + stato.variante + " · le risposte si salvano da sole su questo dispositivo."));
    if (!stato.consegnata && !corr) app.appendChild(h("p", { class: "nota small" }, h("b", { text: "Strumenti. " }),
      "In basso a destra c'è la calcolatrice. Ogni domanda ha un aiuto «💡»: si può usare una volta sola e costa metà dei punti di quella domanda (i punti non vanno mai sotto zero). Usalo solo se sei bloccato."));
    if (stato.consegnata) { app.appendChild(fine()); return; }
    if (corr) app.appendChild(h("section", { class: "card" }, h("h2", { text: "Risultato: " + fmt(corr.totale) + " su " + fmt(corr.max) + " punti" }),
      h("p", { class: "muted", text: corr.righe.join(" · ") + ". In fondo alla pagina: riprova o prova l'altra versione." })));
    var wrap = h("div", { class: corr ? "locked" : "" });
    app.appendChild(wrap);

    // Verifiche di progetto (5F: Charter → WBS, PERT, CPM, Gantt): le parti sono in progetto-ui.js
    if (d.tipo === "progetto") { window.NovaulaProgettoUI.studente(ctx(wrap)); app.appendChild(fine()); return; }
    // Verifiche «a sezioni» (5G, 1D, 1E…): le parti sono in sezioni-ui.js
    if (d.tipo === "sezioni") { window.NovaulaSezioniUI.studente(ctx(wrap)); app.appendChild(fine()); return; }

    /* 1. Conversioni */
    r.conv = Array.isArray(r.conv) ? r.conv : [];
    r.lav = r.lav || {};
    var c1 = section(wrap, "1. Conversioni", V.punti.conversioni, "Converti ogni numero e scrivi il risultato nel riquadro «Risultato». Sotto ogni numero c'è lo schema per i passaggi: riempilo tu, aiuta a non sbagliare ma non dà punti. Ogni conversione vale " + punti(V.punti.conversioni / d.conversioni.length) + ".");
    c1.appendChild(h("p", { class: "nota small" }, h("b", { text: "Due metodi. " }),
      "Da base 10 a un'altra base: dividi per la base, scrivi quoziente e resto, continua con il quoziente finché arriva a 0, poi leggi i resti dal basso verso l'alto. ",
      "Da un'altra base a base 10: sotto ogni cifra scrivi il valore della sua potenza, moltiplica per la cifra e somma. Nelle basi oltre 10 le cifre A, B, C, D, E, F valgono 10, 11, 12, 13, 14, 15."));
    d.conversioni.forEach(function (cv, i) { c1.appendChild(convBlock(cv, i, r, corr && corr.conv[i])); });

    /* 2. Sistema operativo */
    r.so = r.so || [];
    var c2 = section(wrap, "2. Il sistema operativo", V.punti.so, "Per ogni domanda scegli una sola risposta. Ogni risposta giusta vale " + punti(V.punti.so / d.so.length) + "; quella sbagliata o vuota 0.");
    d.so.forEach(function (q, i) {
      var order = shuffle(q.opzioni.map(function (_, k) { return k; }), R);
      var box = h("fieldset", { class: "mc", style: "border:0;padding:0;margin:0" }, h("legend", { class: "q", text: (i + 1) + ". " + q.q }), h("div", null, hintBtn("s" + i)), hintBox("s" + i));
      order.forEach(function (k) {
        var inp = h("input", { type: "radio", name: "so" + i, value: k });
        if (r.so[i] === k) inp.checked = true;
        inp.addEventListener("change", function () { r.so[i] = k; save(); });
        var cls = corr ? (k === q.ok ? "giusta" : r.so[i] === k ? "sbagliata" : "") : "";
        box.appendChild(h("label", { class: cls }, inp, h("span", { text: q.opzioni[k] })));
      });
      c2.appendChild(box);
    });

    /* 3. HTML e CSS */
    r.web = r.web || [];
    var c3 = section(wrap, "3. HTML e CSS: completa il codice", V.punti.web, "Scrivi negli spazi gialli quello che manca (" + punti(V.punti.web / 8) + " per spazio). Sotto il codice trovi che cosa deve fare ogni spazio: ragiona sul percorso dei file, sull'annidamento e sui conti, non serve ricordare a memoria.");
    var nb = 0;
    d.web.forEach(function (w, wi) {
      c3.appendChild(h("p", { text: w.intro }));
      var pre = h("pre", { class: "code" });
      w.codice.split(/(⟦\d+⟧)/).forEach(function (part) {
        var m = /^⟦(\d+)⟧$/.exec(part);
        if (!m) { pre.appendChild(document.createTextNode(part)); return; }
        var k = +m[1];
        var inp = h("input", { type: "text", autocomplete: "off", spellcheck: "false", autocapitalize: "off", "aria-label": "Spazio " + (k + 1), value: r.web[k] || "" });
        inp.addEventListener("input", function () { r.web[k] = inp.value; save(); });
        if (corr) inp.className = corr.web[k] ? "is-ok" : "is-bad";
        pre.appendChild(h("span", { class: "n", text: String(k + 1) }));
        pre.appendChild(inp);
      });
      c3.appendChild(pre);
      var ol = h("ol", { class: "aiuti", start: nb + 1 });
      w.aiuti.forEach(function (a, j) {
        var li = h("li", null, a, " ", hintBtn("w" + (nb + j)), hintBox("w" + (nb + j)));
        if (corr && w.accetta) li.appendChild(h("span", { class: corr.web[nb + j] ? "ok-mark" : "bad-mark", text: (corr.web[nb + j] ? "  ✓ " : "  ✗ soluzione: ") + (corr.web[nb + j] ? "" : w.accetta[j][0]) }));
        ol.appendChild(li);
      });
      nb += w.aiuti.length;
      c3.appendChild(ol);
    });

    /* 4. Processi */
    r.proc = r.proc || { residui: [], gantt: [], media: [] };
    var P = d.processi, procs = P.tabella.map(function (x, i) { return { nome: "P" + (i + 1), arrivo: x[0], durata: x[1] }; });
    var c4 = section(wrap, "4. Processi e scheduling", V.punti.processi,
      "Quattro processi, con il momento in cui vengono creati (arrivano) e la durata (il tempo di CPU che serve a ognuno). Disegna due diagrammi di Gantt, uno per algoritmo. " +
      "Ogni Gantt vale " + punti(V.punti.processi / P.gantt.length - 1) + ", ogni tempo di attesa medio 1 punto.");
    c4.appendChild(h("div", { class: "nota small" },
      h("b", { text: "Come si usa il Gantt. " }),
      "Ogni riga è un processo, ogni casella un'unità di tempo. Premi su una casella per mettere una barra; trascina per allungarla. ",
      "Trascina il bordo di una barra per allungarla o accorciarla, trascina il centro per spostarla. Tocca una barra e premi × per toglierla. ",
      "Se un processo lavora in due momenti diversi, metti due barre sulla stessa riga."));
    P.gantt.forEach(function (algo, gi) {
      c4.appendChild(h("h3", { text: String.fromCharCode(65 + gi) + ") " + nomeAlgo(algo) }));
      c4.appendChild(h("p", { class: "regola small", text: V.regole[algo] }));
      c4.appendChild(h("div", null, hintBtn("g" + gi)));
      var hb = hintBox("g" + gi); if (hb) c4.appendChild(hb);
      r.proc.residui[gi] = r.proc.residui[gi] || [];
      c4.appendChild(tabella(procs, r.proc.residui[gi]));
      r.proc.gantt[gi] = r.proc.gantt[gi] || [[], [], [], []];
      var sol = corr && corr.proc[gi] ? corr.proc[gi].timeline : null;
      c4.appendChild(gantt(procs, P.celle, r.proc.gantt[gi], sol));
      var med = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": "Tempo di attesa medio", value: r.proc.media[gi] || "" });
      med.addEventListener("input", function () { r.proc.media[gi] = med.value; save(); });
      if (corr) med.className = corr.proc[gi].media ? "is-ok" : "is-bad";
      c4.appendChild(h("div", { class: "media" }, h("label", null, "Tempo di attesa medio:", med,
        h("span", { class: "muted small", text: "attesa di un processo = (fine − creazione) − durata; poi fai la media dei quattro" }))));
      if (corr) c4.appendChild(h("p", { class: "sol" },
        h("b", { text: "Gantt: " + fmt(corr.proc[gi].punti) + " su " + fmt(V.punti.processi / P.gantt.length - 1) + " punti (" + corr.proc[gi].giuste + " unità giuste su " + corr.proc[gi].totale + (corr.proc[gi].punti !== corr.proc[gi].lordi ? ", aiuto tolto" : "") + "). " }),
        "Attese: " + corr.proc[gi].attese.map(function (a, i) { return "P" + (i + 1) + " " + a; }).join(", ") + "; media " + fmt(corr.proc[gi].mediaGiusta) + ". Nella riga verde la soluzione, in rosso le unità sbagliate."));
    });

    /* 5. Domande aperte */
    r.aperte = r.aperte || [];
    var c5 = section(wrap, "5. Domande aperte", V.punti.aperte, "Rispondi con frasi complete, con parole tue. Ogni domanda vale " + punti(V.punti.aperte / d.aperte.length) + ".");
    c5.appendChild(h("p", { class: "nota small", text: "Non scrivere nomi, né il tuo né quelli dei compagni: rispondi solo alla domanda." }));
    d.aperte.forEach(function (q, i) {
      var ta = h("textarea", { "aria-label": "Risposta " + (i + 1), maxlength: 4000 });
      ta.value = r.aperte[i] || "";
      ta.addEventListener("input", function () { r.aperte[i] = ta.value; save(); });
      c5.appendChild(h("p", null, h("b", { text: (i + 1) + ". " }), q.q, " ", hintBtn("a" + i)));
      var hb5 = hintBox("a" + i); if (hb5) c5.appendChild(hb5);
      c5.appendChild(ta);
      if (corr && q.guida) c5.appendChild(h("div", { class: "sol" }, h("b", { text: "Che cosa doveva esserci (correggi da solo" + (hintText("a" + i) ? ", poi togli " + punti(C.costo(d, V.punti, "a" + i)) + " per l'aiuto" : "") + "):" }),
        h("ul", { style: "margin:4px 0 0;padding-left:20px" }, q.guida.map(function (g) { return h("li", { text: g }); }))));
    });

    /* Fine */
    app.appendChild(fine());
  }

  function ctx(wrap) {
    return { wrap: wrap, d: V.varianti[stato.variante], r: stato.risposte, V: V, stato: stato, corr: corr, h: h, add: add, section: section,
      hintBtn: hintBtn, hintBox: hintBox, hintText: hintText, save: save, punti: punti, fmt: fmt };
  }
  function section(parent, title, pt, intro) {
    var c = h("section", { class: "card" }, h("h2", null, title, h("span", { class: "pt", text: pt + " punti" })), intro ? h("p", { class: "muted", text: intro }) : null);
    parent.appendChild(c);
    return c;
  }
  /* Una conversione: il numero, lo schema dei passaggi (lo riempie lo studente), il risultato */
  function cell(arr, k, label, cls) {
    var inp = h("input", { type: "text", autocomplete: "off", spellcheck: "false", autocapitalize: "characters", class: cls || "", "aria-label": label, value: arr[k] || "" });
    inp.addEventListener("input", function () { arr[k] = inp.value; save(); });
    return inp;
  }
  function convBlock(cv, i, r, ok) {
    var lav = r.lav["c" + i] = r.lav["c" + i] || {}, box = h("div", { class: "cv" });
    var inp = h("input", { type: "text", autocomplete: "off", spellcheck: "false", autocapitalize: "characters", class: "cv-res", "aria-label": cv.x + " in base " + cv.a, value: r.conv[i] || "" });
    inp.addEventListener("input", function () { r.conv[i] = inp.value; save(); });
    if (corr) inp.className = "cv-res " + (ok ? "is-ok" : "is-bad");
    box.appendChild(h("div", { class: "cv-head" },
      h("span", { class: "cv-n" }, String.fromCharCode(97 + i) + ") ", h("b", null, cv.x, h("sub", { text: String(cv.da) })), " in base " + cv.a),
      hintBtn("c" + i)));
    add(box, hintBox("c" + i));
    if (cv.da === 10) {
      // scala delle divisioni: righe in più, così lo schema non dice quante cifre ha il risultato
      var giusto = parseInt(cv.x, 10).toString(cv.a).length, righe = giusto + 2;
      lav.d = lav.d || []; lav.q = lav.q || []; lav.r = lav.r || [];
      var t = h("table", { class: "ladder" }, h("tr", null, h("th", { text: "Numero" }), h("th"), h("th", { text: "Quoziente" }), h("th", { text: "Resto" })));
      for (var k = 0; k < righe; k++) t.appendChild(h("tr", null,
        h("td", null, k === 0 ? h("b", { class: "mono", text: cv.x }) : cell(lav.d, k, "Numero, riga " + (k + 1))),
        h("td", { class: "op", text: "÷ " + cv.a + " =" }),
        h("td", null, cell(lav.q, k, "Quoziente, riga " + (k + 1))),
        h("td", { class: "resto" }, cell(lav.r, k, "Resto, riga " + (k + 1)))));
      box.appendChild(h("div", { class: "cv-work" }, t, h("p", { class: "muted small cv-arrow", text: "↑ leggi i resti dal basso verso l'alto" })));
    } else {
      var n = cv.x.length;
      lav.v = lav.v || []; lav.c = lav.c || [];
      var tb = h("table", { class: "pesi" }), r1 = h("tr", null, h("th", { text: "Potenza" })), r2 = h("tr", null, h("th", { text: "Valore (peso)" })), r3 = h("tr", null, h("th", { text: "Cifra" }));
      for (var j = 0; j < n; j++) {
        r1.appendChild(h("td", { class: "pot" }, String(cv.da), h("sup", { text: String(n - 1 - j) })));
        r2.appendChild(h("td", null, cell(lav.v, j, "Valore di " + cv.da + " alla " + (n - 1 - j))));
        r3.appendChild(h("td", null, cell(lav.c, j, "Cifra sotto " + cv.da + " alla " + (n - 1 - j), "cifra")));
      }
      add(tb, [r1, r2, r3]);
      box.appendChild(h("div", { class: "cv-work" }, h("div", { class: "gantt-wrap" }, tb),
        h("p", { class: "muted small", text: "Somma i valori moltiplicati per la loro cifra (le cifre 0 non contano)." })));
    }
    var res = h("label", { class: "cv-out" }, "Risultato: ", h("span", { class: "mono" }, cv.x, h("sub", { text: String(cv.da) }), " = "), inp, h("sub", { text: String(cv.a) }));
    if (corr && !ok) res.appendChild(h("span", { class: "bad-mark small", text: " soluzione: " + C.giusta(cv) }));
    box.appendChild(res);
    return box;
  }

  /* ---------- Aiuti: uno per domanda, costano metà dei punti della domanda ---------- */
  function hintText(id) { return stato.aiuti && stato.aiuti[id]; }
  function hintBox(id) {
    var t = hintText(id);
    return t ? h("p", { class: "hint-box", "data-hint": id }, h("b", { text: "💡 Aiuto (−" + punti(C.costo(V.varianti[stato.variante], V.punti, id)) + "): " }), t) : null;
  }
  function hintBtn(id, corto) {
    if (stato.consegnata || hintText(id)) return null;
    if (corr) return null;
    var c = C.costo(V.varianti[stato.variante], V.punti, id);
    var wrap = h("span", { class: "hint" });
    var b = h("button", { class: "btn small hint-btn", type: "button", title: "Aiuto: costa " + punti(c), text: corto ? "💡 −" + fmt(c) : "💡 Aiuto (−" + punti(c) + ")", onclick: function () {
      wrap.textContent = "";
      var msg = h("span", { class: "err small", role: "alert" });
      add(wrap, [h("span", { class: "small", text: "Costa " + punti(c) + " di questa domanda. Sicuro? " }),
        h("button", { class: "btn small primary", type: "button", text: "Sì, usa l'aiuto", onclick: async function (e) {
          e.target.disabled = true;
          try {
            var t = await prendiAiuto(id);
            stato.aiuti = stato.aiuti || {}; stato.aiuti[id] = t;
            stato.risposte.aiuti = Object.keys(stato.aiuti);
            save(); var y = window.scrollY; render(); window.scrollTo(0, y);
          } catch (err) { e.target.disabled = false; msg.textContent = (err && err.message) || "Aiuto non disponibile ora."; }
        } }),
        h("button", { class: "btn small", type: "button", text: "No", onclick: function () { wrap.replaceWith(hintBtn(id, corto)); } }), msg]);
    } });
    wrap.appendChild(b);
    return wrap;
  }
  async function prendiAiuto(id) {
    var dv = V.varianti[stato.variante];
    if (PRATICA) return dv.suggerimenti[id];
    // verifica vera: l'aiuto lo dà il server, che segna chi l'ha chiesto (solo il codice), così il costo è sicuro
    var cfg = window.PIATTAFORMA_CONFIG || {};
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) throw new Error("Aiuti non attivi: chiedi al professore.");
    var res;
    try {
      res = await fetch(cfg.SUPABASE_URL + "/rest/v1/rpc/verifica_aiuto", {
        method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY },
        body: JSON.stringify({ p_verifica: V.id, p_codice: stato.codice, p_variante: stato.variante, p_domanda: id })
      });
    } catch (e) { throw new Error("Nessuna connessione: riprova tra poco."); }
    var j = null; try { j = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error((j && j.message) || "Aiuto non disponibile ora.");
    return j;
  }

  /* ---------- Calcolatrice ---------- */
  function calcolatrice() {
    if (document.querySelector(".calc-fab")) return;
    var expr = "", last = "";
    var disp = h("output", { class: "calc-disp", "aria-live": "polite" }), memo = h("div", { class: "calc-memo" });
    function show() { disp.textContent = expr || last || "0"; }
    function press(k) {
      if (k === "C") { expr = ""; last = ""; memo.textContent = ""; }
      else if (k === "⌫") expr = expr.slice(0, -1);
      else if (k === "=") {
        if (!expr) return;
        try { var v = calc(expr); memo.textContent = expr + " ="; last = fmtCalc(v); expr = ""; }
        catch (e) { memo.textContent = "Espressione non valida"; }
      } else {
        if (!expr && last && /[+−×÷]/.test(k)) expr = last;
        expr += k;
      }
      show();
    }
    var keys = ["C", "(", ")", "⌫", "7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ",", "=", "+"];
    var pad = h("div", { class: "calc-keys" }, keys.map(function (k) {
      return h("button", { type: "button", class: "calc-k" + (/[+−×÷=]/.test(k) ? " op" : "") + (k === "=" ? " eq" : ""), text: k, onclick: function () { press(k); } });
    }));
    var panel = h("div", { class: "calc", role: "dialog", "aria-label": "Calcolatrice", hidden: true },
      h("div", { class: "calc-top" }, h("b", { text: "Calcolatrice" }), h("button", { type: "button", class: "calc-x", "aria-label": "Chiudi", text: "×", onclick: function () { panel.hidden = true; } })),
      memo, disp, pad, h("p", { class: "calc-tip", text: "÷ dà anche i decimali: per il resto fai quoziente intero × base e sottrai." }));
    panel.addEventListener("keydown", function (e) {
      var m = { "*": "×", "x": "×", "/": "÷", ":": "÷", "-": "−", "+": "+", ".": ",", ",": ",", "Enter": "=", "=": "=", "Backspace": "⌫", "Escape": "C", "(": "(", ")": ")" };
      var k = /^[0-9]$/.test(e.key) ? e.key : m[e.key];
      if (k) { e.preventDefault(); press(k); }
    });
    var fab = h("button", { type: "button", class: "calc-fab", text: "🧮 Calcolatrice", onclick: function () { panel.hidden = !panel.hidden; if (!panel.hidden) panel.querySelector(".calc-k").focus(); } });
    document.body.appendChild(panel);
    document.body.appendChild(fab);
    show();
  }
  function fmtCalc(v) { return String(Math.round(v * 1e9) / 1e9).replace(".", ","); }
  // niente eval: piccolo analizzatore di + − × ÷ e parentesi
  function calc(s) {
    var t = s.replace(/,/g, ".").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/"), i = 0;
    function peek() { return t[i]; }
    function number() { var m = /^\d+(\.\d+)?|^\.\d+/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
    function factor() {
      if (peek() === "-") { i++; return -factor(); }
      if (peek() === "(") { i++; var v = sum(); if (peek() !== ")") throw 0; i++; return v; }
      return number();
    }
    function term() { var v = factor(); while (peek() === "*" || peek() === "/") { var o = t[i++], w = factor(); if (o === "/" && w === 0) throw 0; v = o === "*" ? v * w : v / w; } return v; }
    function sum() { var v = term(); while (peek() === "+" || peek() === "-") { var o = t[i++], w = term(); v = o === "+" ? v + w : v - w; } return v; }
    var v = sum(); if (i !== t.length || !isFinite(v)) throw 0; return v;
  }
  function nomeAlgo(a) { return { fcfs: "FCFS, senza prelazione", sjf: "SJF senza prelazione", srtf: "SJF con prelazione", rr: "Round Robin, quanto q = 2" }[a]; }

  function tabella(procs, res) {
    var cols = 5;
    var t = h("table", { class: "proc" },
      h("tr", null, h("th", { text: "Processo" }), h("th", { text: "Creazione" }), h("th", { text: "Durata" }), h("th", { colspan: cols, text: "Durata residua: aggiornala mentre disegni (per te, non dà punti)" })));
    procs.forEach(function (p, i) {
      res[i] = res[i] || [];
      var tr = h("tr", null, h("td", { class: "nome", text: p.nome }), h("td", { text: String(p.arrivo) }), h("td", { text: String(p.durata) }));
      for (var k = 0; k < cols; k++) (function (k) {
        var inp = h("input", { type: "text", inputmode: "numeric", maxlength: 3, "aria-label": "Residuo " + p.nome + " " + (k + 1), value: res[i][k] || "" });
        inp.addEventListener("input", function () { res[i][k] = inp.value; save(); });
        tr.appendChild(h("td", null, inp));
      })(k);
      t.appendChild(tr);
    });
    return h("div", { class: "gantt-wrap" }, t);
  }

  /* ---------- Il Gantt interattivo ---------- */
  function gantt(procs, N, bars, sol) {
    var box = h("div", { class: "gantt", style: "--n:" + N });
    var tracks = [], selected = null;
    var warn = h("p", { class: "err small", role: "status" });

    function draw() {
      tracks.forEach(function (tr, row) {
        tr.textContent = "";
        bars[row].forEach(function (b, bi) {
          var el = h("div", { class: "bar" + (selected && selected[0] === row && selected[1] === bi ? " sel" : ""), "data-p": row,
            style: "left:" + (b[0] / N * 100) + "%;width:" + ((b[1] - b[0]) / N * 100) + "%", title: procs[row].nome + ": da " + b[0] + " a " + b[1] },
            h("span", { class: "h l", "data-h": "l" }), procs[row].nome, h("span", { class: "h r", "data-h": "r" }),
            h("button", { class: "x", type: "button", "aria-label": "Togli la barra", text: "×", onpointerdown: function (e) { e.stopPropagation(); },
              onclick: function (e) { e.stopPropagation(); bars[row].splice(bi, 1); selected = null; save(); draw(); } }));
          el.dataset.bi = bi;
          tr.appendChild(el);
        });
        if (sol) for (var t = 0; t < N; t++) {
          var mine = bars[row].some(function (b) { return b[0] <= t && t < b[1]; }), right = sol[t] === row;
          if (mine !== right) tr.appendChild(h("div", { class: "wrong", style: "left:" + (t / N * 100) + "%;width:" + (100 / N) + "%" }));
        }
      });
      // due processi nello stesso istante: la CPU è una sola
      var clash = [];
      for (var t = 0; t < N; t++) {
        var c = 0; bars.forEach(function (rb) { if (rb.some(function (b) { return b[0] <= t && t < b[1]; })) c++; });
        if (c > 1) clash.push(t);
      }
      clash.forEach(function (t) { tracks.forEach(function (tr) { tr.insertBefore(h("div", { class: "clash", style: "left:" + (t / N * 100) + "%;width:" + (100 / N) + "%" }), tr.firstChild); }); });
      warn.textContent = clash.length ? "Attenzione: nelle caselle rosse lavorano due processi nello stesso istante, ma la CPU è una sola." : "";
    }
    function colAt(tr, x) { var r = tr.getBoundingClientRect(); return Math.max(0, Math.min(N - 1, Math.floor((x - r.left) / r.width * N))); }
    function tidy(row) {
      var list = bars[row].filter(function (b) { return b[1] > b[0]; }).sort(function (a, b) { return a[0] - b[0]; }), out = [];
      list.forEach(function (b) { var l = out[out.length - 1]; if (l && b[0] <= l[1]) l[1] = Math.max(l[1], b[1]); else out.push(b.slice()); });
      bars[row].length = 0; out.forEach(function (b) { bars[row].push(b); });
    }

    procs.forEach(function (p, row) {
      var tr = h("div", { class: "g-track" + (sol ? "" : ""), "aria-label": "Riga di " + p.nome });
      tracks.push(tr);
      box.appendChild(h("div", { class: "g-row" }, h("div", { class: "g-lab", text: p.nome }), tr));
      var drag = null;
      tr.addEventListener("pointerdown", function (e) {
        if (corr || stato.consegnata) return;
        e.preventDefault();
        var col = colAt(tr, e.clientX), barEl = e.target.closest(".bar"), handle = e.target.dataset && e.target.dataset.h;
        if (barEl) {
          var bi = +barEl.dataset.bi, b = bars[row][bi];
          drag = handle ? { mode: handle, b: b } : { mode: "move", b: b, off: col - b[0], len: b[1] - b[0], start: col, moved: false, bi: bi };
        } else {
          var nb = [col, col + 1]; bars[row].push(nb); selected = null;
          drag = { mode: "new", b: nb, anchor: col };
        }
        tr.setPointerCapture(e.pointerId);
        draw();
      });
      tr.addEventListener("pointermove", function (e) {
        if (!drag) return;
        var col = colAt(tr, e.clientX), b = drag.b;
        if (drag.mode === "new") { b[0] = Math.min(drag.anchor, col); b[1] = Math.max(drag.anchor, col) + 1; }
        else if (drag.mode === "r") b[1] = Math.max(b[0] + 1, col + 1);
        else if (drag.mode === "l") b[0] = Math.min(b[1] - 1, col);
        else { if (col !== drag.start) drag.moved = true; b[0] = Math.max(0, Math.min(N - drag.len, col - drag.off)); b[1] = b[0] + drag.len; }
        draw();
      });
      function end() {
        if (!drag) return;
        var d = drag; drag = null;
        if (d.mode === "move" && !d.moved) selected = selected && selected[0] === row && selected[1] === d.bi ? null : [row, d.bi];
        else selected = null;
        tidy(row); save(); draw();
      }
      tr.addEventListener("pointerup", end);
      tr.addEventListener("pointercancel", end);
    });
    var axis = h("div", { class: "g-axis" });
    for (var t = 0; t <= N; t++) axis.appendChild(h("span", { style: "left:" + (t / N * 100) + "%", text: String(t) }));
    box.appendChild(axis);
    if (sol) {
      var tr = h("div", { class: "g-track sol" });
      S.segmenti(sol).forEach(function (s) {
        if (s.p == null) return;
        tr.appendChild(h("div", { class: "bar", "data-p": s.p, style: "left:" + (s.inizio / N * 100) + "%;width:" + ((s.fine - s.inizio) / N * 100) + "%;cursor:default", text: procs[s.p].nome }));
      });
      box.appendChild(h("div", { class: "g-row" }, h("div", { class: "g-lab small", text: "Sol." }), tr));
    }
    draw();
    var tools = h("div", { class: "gantt-tools" },
      corr || stato.consegnata ? null : h("button", { class: "btn small", type: "button", text: "Svuota questo Gantt", onclick: function () {
        bars.forEach(function (rb) { rb.length = 0; }); selected = null; save(); draw();
      } }), warn);
    return h("div", null, h("div", { class: "gantt-wrap" }, box), tools);
  }

  /* ---------- Fine: correzione (simulazione) o consegna (verifica) ---------- */
  function fine() {
    var c = h("section", { class: "card" });
    if (PRATICA) {
      if (!corr) {
        c.appendChild(h("h2", { text: "Hai finito?" }));
        c.appendChild(h("p", { text: "Premi «Correggi» per vedere che cosa è giusto, la soluzione di ogni esercizio e i punti. Le domande aperte le correggi tu, con la traccia che compare sotto ognuna." }));
        c.appendChild(h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", text: "Correggi la simulazione", onclick: function () { corr = correggi(); render(); window.scrollTo(0, 0); } })));
      } else {
        c.appendChild(h("h2", { text: "Risultato della simulazione" }));
        c.appendChild(h("p", { class: "totale", text: fmt(corr.totale) + " su " + fmt(corr.max) + " punti" }));
        c.appendChild(h("p", { class: "muted", text: "Senza le domande aperte (" + V.punti.aperte + " punti), che correggi da solo con la traccia. Voto indicativo con le aperte tutte giuste: " + fmt((corr.totale + V.punti.aperte) / (corr.max + V.punti.aperte) * 10) + "." }));
        c.appendChild(h("ul", null, corr.righe.map(function (x) { return h("li", { text: x }); })));
        var altra = Object.keys(V.varianti).filter(function (k) { return k !== stato.variante; })[0];
        c.appendChild(h("div", { class: "row" },
          h("button", { class: "btn", type: "button", text: "Riprova la stessa versione", onclick: function () { corr = null; stato.risposte = {}; stato.aiuti = {}; save(); render(); window.scrollTo(0, 0); } }),
          altra ? h("button", { class: "btn primary", type: "button", text: "Prova la versione " + altra, onclick: function () { corr = null; stato.variante = altra; stato.seme = Math.floor(Math.random() * 1e9); stato.risposte = {}; stato.aiuti = {}; save(); render(); window.scrollTo(0, 0); } }) : null));
      }
    } else if (stato.consegnata) {
      c.appendChild(h("h2", { text: "Consegnata ✓" }));
      c.appendChild(h("p", { text: "La verifica del codice " + stato.codice + " è arrivata al professore. Puoi chiudere la pagina." }));
      c.appendChild(h("div", { class: "row" }, h("button", { class: "btn", type: "button", text: "Un altro studente su questo computer", onclick: function () { clear(); stato = null; start(); } })));
    } else {
      var msg = h("p", { class: "err", role: "alert" });
      var conferma = h("div", { class: "row", hidden: true },
        h("span", { text: "Sicuro? Dopo la consegna non puoi più cambiare le risposte." }),
        h("button", { class: "btn primary", type: "button", text: "Sì, consegna", onclick: async function (e) {
          e.target.disabled = true; msg.textContent = "Invio in corso…";
          try {
            await consegna();
            stato.consegnata = true; stato.risposte = {}; save(); render(); window.scrollTo(0, 0);
          } catch (err) { msg.textContent = (err && err.message) || "Invio non riuscito: riprova tra poco, le risposte restano salvate."; e.target.disabled = false; }
        } }));
      c.appendChild(h("h2", { text: "Consegna" }));
      c.appendChild(h("p", { text: "Controlla di aver risposto a tutto. Le risposte si salvano da sole su questo dispositivo finché non consegni." }));
      c.appendChild(h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", text: "Consegna la verifica", onclick: function () { conferma.hidden = false; } })));
      c.appendChild(conferma);
      c.appendChild(msg);
    }
    return c;
  }

  // Consegna: una sola chiamata alla funzione verifica_consegna di Supabase (solo codice, versione, risposte, orari).
  async function consegna() {
    var cfg = window.PIATTAFORMA_CONFIG || {};
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) throw new Error("Consegna online non attiva: chiedi al professore.");
    var res;
    try {
      res = await fetch(cfg.SUPABASE_URL + "/rest/v1/rpc/verifica_consegna", {
        method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY },
        body: JSON.stringify({ p_verifica: V.id, p_codice: stato.codice, p_variante: stato.variante, p_risposte: stato.risposte, p_iniziata: stato.inizio })
      });
    } catch (e) { throw new Error("Nessuna connessione: riprova tra poco, le risposte restano salvate."); }
    if (!res.ok) {
      var m = ""; try { m = (await res.json()).message || ""; } catch (e) {}
      throw new Error(m || "Invio non riuscito: riprova tra poco, le risposte restano salvate.");
    }
  }

  function correggi() {
    if (V.varianti[stato.variante].tipo === "progetto") return window.NovaulaProgettoUI.correggi(ctx(null));
    if (V.varianti[stato.variante].tipo === "sezioni") return window.NovaulaSezioniUI.correggi(ctx(null));
    var d = V.varianti[stato.variante], g = C.grade(d, V.punti, stato.risposte, Object.keys(stato.aiuti || {}));
    var out = { conv: g.conv, web: g.web, proc: [], righe: [] };
    d.soluzioni_gantt.forEach(function (s, gi) {
      var G = g.gantt[gi];
      out.proc[gi] = { timeline: s.timeline, giuste: G.giuste, totale: G.totale, punti: G.punti, lordi: G.lordi, media: g.media[gi], mediaGiusta: s.media, attese: s.attese };
    });
    out.totale = g.chiuse;
    out.max = V.punti.conversioni + V.punti.so + V.punti.web + V.punti.processi;
    out.righe = ["Conversioni: " + fmt(g.parti.conversioni) + " su " + V.punti.conversioni, "Sistema operativo: " + fmt(g.parti.so) + " su " + V.punti.so,
      "HTML e CSS: " + fmt(g.parti.web) + " su " + V.punti.web, "Processi: " + fmt(g.parti.processi) + " su " + V.punti.processi, "Domande aperte: da correggere con la traccia, " + V.punti.aperte + " punti"];
    if (g.aiuti) out.righe.push("Aiuti usati: " + g.aiuti + " (già tolti dai punti)");
    return out;
  }

  if (stato && stato.codice && V.varianti[stato.variante]) render(); else start();
})();
