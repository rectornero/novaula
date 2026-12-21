/* La mappa dei rischi (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var SVGNS = "http://www.w3.org/2000/svg";
  var MAXR = 10;

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function sv(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); };
      box.appendChild(b);
    });
  }
  function say(t, warn) { var m = $("msg"); m.textContent = t || ""; m.className = "msg" + (warn ? " warn" : ""); }

  /* ---------- Le due scale delle lezioni ---------- */
  var SCALE = {
    sic: {
      nome: "Sicurezza sul lavoro · P × D da 1 a 4", n: 4, D: "D", Dparola: "danno",
      // nella lezione sulla sicurezza: D in orizzontale, P in verticale
      x: "d", y: "p",
      xTitolo: "D · danno: da lieve (1) a gravissimo (4)", yTitolo: "P · probabilità",
      Plab: ["improbabile: servono più guasti insieme", "poco probabile: pochi casi noti nel settore", "probabile: è già successo qualche volta", "molto probabile: è già successo più volte"],
      Dlab: ["lieve: si guarisce in pochi giorni", "medio: infortunio che guarisce in settimane", "grave: effetti in parte permanenti", "gravissimo: invalidità totale o morte"],
      Pbreve: ["improbabile", "poco probabile", "probabile", "molto probabile"],
      Dbreve: ["lieve", "medio", "grave", "gravissimo"],
      classi: [[2, 1, "basso", "tenere sotto controllo"], [4, 2, "medio", "con un programma"], [8, 3, "alto", "a breve"], [16, 4, "molto alto", "subito"]],
      risposte: [["", "nessuna misura ancora"], ["eliminare", "eliminare il pericolo"], ["ridurre", "ridurre (prevenzione o protezione)"]]
    },
    prog: {
      nome: "Progetto · P × I da 1 a 5", n: 5, D: "I", Dparola: "impatto",
      // nella lezione sui rischi di progetto: P in orizzontale, I in verticale
      x: "p", y: "d",
      xTitolo: "P · probabilità: da 1 (sotto il 10%) a 5 (oltre il 70%)", yTitolo: "I · impatto",
      Plab: ["sotto il 10%", "tra il 10 e il 30%", "tra il 30 e il 50%", "tra il 50 e il 70%", "oltre il 70%"],
      Dlab: ["molto basso: quasi trascurabile", "basso", "medio: qualche giorno o qualche centinaio di euro", "alto", "molto alto: obiettivo mancato (sito non online, dati dei clienti esposti)"],
      Pbreve: ["< 10%", "10-30%", "30-50%", "50-70%", "> 70%"],
      Dbreve: ["molto basso", "basso", "medio", "alto", "molto alto"],
      classi: [[4, 1, "basso", ""], [9, 2, "medio", ""], [25, 4, "alto", ""]],
      risposte: [["", "nessuna risposta ancora"], ["evitare", "evitare"], ["ridurre", "ridurre"], ["trasferire", "trasferire"], ["accettare", "accettare"]]
    }
  };
  function classeDi(r, sc) {
    var c = SCALE[sc || S.scala].classi;
    for (var i = 0; i < c.length; i++) if (r <= c[i][0]) return { b: c[i][1], nome: c[i][2], azione: c[i][3] };
    return { b: 4, nome: c[c.length - 1][2], azione: c[c.length - 1][3] };
  }

  /* ---------- Esempi (valori di esempio delle lezioni) ---------- */
  // [nome, P, D/I, risposta, misura, P', D'/I']
  var ESEMPI = {
    fablab: { nome: "FabLab della scuola", scala: "sic",
      storia: "Il FabLab di una scuola (lezione «Pericolo, rischio e valutazione»): sei rischi, una misura per ciascuno e il rischio residuo calcolato di nuovo. Chi è esposto: studenti, anche minorenni, e docenti.",
      r: [["taglio laser: fumi e incendio del materiale", 2, 4, "ridurre", "aspirazione con filtro, mai incustodito, estintore a CO₂", 1, 4],
        ["saldatore a stagno: ustioni", 3, 2, "ridurre", "supporto fisso, postazione dedicata, addestramento", 1, 2],
        ["fumi di stagno e flussante", 3, 2, "ridurre", "aspiratore da banco con filtro", 1, 2],
        ["ciabatte e cavi sul pavimento", 2, 3, "ridurre", "prese a parete, canaline, niente ciabatte in cascata", 1, 3],
        ["cutter per il cartone", 3, 2, "ridurre", "lama a scomparsa, tappetino, guanti antitaglio", 2, 2],
        ["stampanti 3D: ugello e piatto caldi", 2, 2, "ridurre", "stampanti chiuse, cartello, attesa prima di staccare il pezzo", 1, 2]] },
    saldatura: { nome: "Reparto saldatura", scala: "sic",
      storia: "Il reparto saldatura di MetalVento (caso guida della lezione): cinque rischi ancora senza misure. Decidi tu che cosa fare, partendo dal rischio più alto.",
      r: [["fumi delle saldature a mano", 3, 3, "", "", 3, 3],
        ["raggi UV dell'arco di saldatura", 2, 3, "", "", 2, 3],
        ["telai da 18 kg spostati a mano", 3, 2, "", "", 3, 2],
        ["braccio del robot in movimento", 1, 4, "", "", 1, 4],
        ["rumore della molatura", 2, 2, "", "", 2, 2]] },
    panificio: { nome: "Sito del Panificio", scala: "prog",
      storia: "Il sito con ordini online del Panificio Rossi (lezione «Rischi, monitoraggio e controllo»). Rischi e risposte sono quelli della lezione; i valori dopo la risposta sono stime nostre, inventate per il laboratorio.",
      r: [["foto e schede dei prodotti consegnate dopo il giorno 5", 3, 3, "ridurre", "scadenza delle foto nel contratto; foto provvisorie per partire", 2, 2],
        ["il cliente chiede revisioni grafiche oltre la seconda", 3, 3, "trasferire", "clausola: revisioni oltre la seconda a 30 €/h, pagate dal cliente", 3, 1],
        ["il servizio di pagamento attiva l'account in ritardo", 2, 4, "ridurre", "richiesta dell'account il giorno 1; pagamento alla consegna come ripiego", 1, 2],
        ["lo sviluppatore back-end è assente per una settimana", 2, 4, "accettare", "documentazione ogni giorno, un collega fa da riserva", 2, 4],
        ["le credenziali del back-office vengono rubate", 2, 5, "ridurre", "accesso con secondo fattore, password robuste, registro degli accessi", 1, 5]] },
    concerto: { nome: "Concerto di fine anno", scala: "prog",
      storia: "Il concerto di fine anno della scuola, organizzato dagli studenti (lezione «Rischi, monitoraggio e controllo»). I valori dopo la risposta sono stime nostre, inventate per il laboratorio.",
      r: [["pioggia la sera del concerto in cortile", 3, 5, "ridurre", "palestra prenotata come piano B, decisione 48 ore prima", 3, 2],
        ["più biglietti venduti dei posti disponibili", 2, 5, "evitare", "biglietti online numerati, con il limite dei posti", 2, 5],
        ["un gruppo si ritira all'ultimo", 3, 3, "accettare", "un gruppo di riserva pronto con due brani", 3, 3],
        ["guasto all'impianto audio", 2, 4, "trasferire", "noleggio con tecnico e sostituzione inclusi nel contratto", 2, 1]] }
  };

  var uid = 0;
  var S = { es: "fablab", scala: "sic", vista: "entrambi", rischi: [], sel: null };

  function carica(k) {
    var E = ESEMPI[k];
    S.es = k; S.scala = E.scala; S.sel = null;
    S.rischi = E.r.map(function (r) { return { id: ++uid, nome: r[0], p: r[1], d: r[2], resp: r[3], misura: r[4], p2: r[5], d2: r[6] }; });
  }
  function nuovo() { return { id: ++uid, nome: "", p: 2, d: 2, resp: "", misura: "", p2: 2, d2: 2 }; }

  /* che cosa resta dopo la risposta: null se il rischio non c'è più */
  function dopo(r) {
    if (r.resp === "eliminare" || r.resp === "evitare") return null;
    if (r.resp === "" || r.resp === "accettare") return { p: r.p, d: r.d };
    return { p: Math.min(r.p2, r.p), d: Math.min(r.d2, r.d) };
  }
  function nomeDi(r, i) { return r.nome.trim() || "rischio " + (i + 1) + " (senza nome)"; }

  /* ---------- Matrice ---------- */
  function drawMappa() {
    var sc = SCALE[S.scala], n = sc.n, L = 72, T = 12, G = 440, C = G / n, W = L + G + 12, H = T + G + 66;
    var svg = sv("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Matrice dei rischi " + n + " per " + n + " con i rischi del registro" });
    var defs = sv("defs");
    var mk = sv("marker", { id: "punta", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
    mk.appendChild(sv("path", { d: "M0,0 L10,5 L0,10 z", class: "punta" }));
    defs.appendChild(mk); svg.appendChild(defs);
    function cx(v) { return L + (v - 1) * C; }
    function cy(v) { return T + (n - v) * C; }
    for (var yv = 1; yv <= n; yv++) for (var xv = 1; xv <= n; xv++) {
      var r = xv * yv;
      svg.appendChild(sv("rect", { x: cx(xv), y: cy(yv), width: C, height: C, rx: 6, class: "cell b" + classeDi(r).b }));
      svg.appendChild(sv("text", { x: cx(xv) + 7, y: cy(yv) + 17, class: "cv" }, String(r)));
    }
    for (var v = 1; v <= n; v++) {
      svg.appendChild(sv("text", { x: cx(v) + C / 2, y: T + G + 22, "text-anchor": "middle", class: "tk" }, String(v)));
      svg.appendChild(sv("text", { x: L - 16, y: cy(v) + C / 2 + 5, "text-anchor": "middle", class: "tk" }, String(v)));
    }
    svg.appendChild(sv("text", { x: L + G / 2, y: T + G + 50, "text-anchor": "middle", class: "tl" }, sc.xTitolo));
    svg.appendChild(sv("text", { x: 24, y: T + G / 2, "text-anchor": "middle", class: "tl", transform: "rotate(-90 24 " + (T + G / 2) + ")" }, sc.yTitolo));

    // raccogli i pallini casella per casella
    var celle = {}, punti = [];
    S.rischi.forEach(function (r, i) {
      var a = { p: r.p, d: r.d }, b = dopo(r);
      var moved = b && (b.p !== a.p || b.d !== a.d);
      if (S.vista !== "dopo") punti.push({ i: i, lay: "prima", v: a });
      if (S.vista === "dopo" && b) punti.push({ i: i, lay: "dopo", v: b });
      if (S.vista === "entrambi" && moved) punti.push({ i: i, lay: "dopo", v: b });
    });
    punti.forEach(function (pt) {
      var k = pt.v[sc.x] + "," + pt.v[sc.y];
      (celle[k] = celle[k] || []).push(pt);
    });
    Object.keys(celle).forEach(function (k) {
      var list = celle[k], m = list.length, cols = Math.ceil(Math.sqrt(m)), rows = Math.ceil(m / cols);
      var xy = k.split(","), x0 = cx(+xy[0]), y0 = cy(+xy[1]) + 18, hh = C - 22;
      var rad = Math.max(7, Math.min(15, C / cols / 2 - 2, hh / rows / 2 - 2));
      list.forEach(function (pt, j) {
        pt.x = x0 + (j % cols + 0.5) * C / cols;
        pt.y = y0 + (Math.floor(j / cols) + 0.5) * hh / rows;
        pt.rad = rad;
      });
    });
    // frecce da prima a dopo
    if (S.vista === "entrambi") {
      S.rischi.forEach(function (r, i) {
        var a = null, b = null;
        punti.forEach(function (pt) { if (pt.i === i) { if (pt.lay === "prima") a = pt; else b = pt; } });
        if (!a || !b) return;
        var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy);
        if (len < a.rad + b.rad + 4) return;
        var ux = dx / len, uy = dy / len;
        svg.appendChild(sv("line", { x1: a.x + ux * (a.rad + 1), y1: a.y + uy * (a.rad + 1), x2: b.x - ux * (b.rad + 3), y2: b.y - uy * (b.rad + 3), class: "freccia", "marker-end": "url(#punta)" }));
      });
    }
    punti.forEach(function (pt) {
      var r = S.rischi[pt.i], g = sv("g", { tabindex: "0", role: "button", class: S.sel === r.id ? "sel" : "", style: "cursor:pointer" });
      var R = pt.v.p * pt.v.d;
      g.setAttribute("aria-label", "Rischio " + (pt.i + 1) + ", " + nomeDi(r, pt.i) + (pt.lay === "dopo" ? ", dopo la risposta" : "") + ": P " + pt.v.p + ", " + sc.D + " " + pt.v.d + ", R " + R);
      g.appendChild(sv("title", {}, (pt.i + 1) + ". " + nomeDi(r, pt.i) + (pt.lay === "dopo" ? " (dopo)" : "") + " · R = " + pt.v.p + " × " + pt.v.d + " = " + R));
      g.appendChild(sv("circle", { cx: pt.x, cy: pt.y, r: pt.rad, class: pt.lay === "prima" ? "dot" : "dot2" }));
      g.appendChild(sv("text", { x: pt.x, y: pt.y + 4.5, "text-anchor": "middle", class: pt.lay === "prima" ? "dott" : "dot2t", style: pt.rad < 11 ? "font-size:10px" : "" }, String(pt.i + 1)));
      var pick = function () { seleziona(r.id); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      svg.appendChild(g);
    });
    var box = $("mappa"); box.textContent = ""; box.appendChild(svg);

    var lg = $("legenda"); lg.textContent = "";
    sc.classi.forEach(function (c, i) {
      var da = i === 0 ? 1 : sc.classi[i - 1][0] + 1;
      lg.appendChild(el("span", {}, [el("i", { class: "b" + c[1], "aria-hidden": "true" }), c[2] + " (R " + da + "–" + c[0] + ")" + (c[3] ? ": " + c[3] : "")]));
    });
    lg.appendChild(el("span", { class: "muted" }, ["● prima · ◌ dopo la risposta"]));
  }

  function seleziona(id) {
    S.sel = S.sel === id ? null : id;
    drawMappa(); marcaReg();
    if (S.sel !== null) {
      var i = S.rischi.findIndex(function (r) { return r.id === id; }), r = S.rischi[i], b = dopo(r);
      say("Rischio " + (i + 1) + ", «" + nomeDi(r, i) + "»: R = " + r.p + " × " + r.d + " = " + (r.p * r.d) +
        (b === null ? "; dopo la risposta non c'è più." : (b.p !== r.p || b.d !== r.d) ? "; dopo: " + b.p + " × " + b.d + " = " + (b.p * b.d) + "." : "."));
      var box = $("rk-" + id); if (box && box.scrollIntoView && window.innerWidth <= 900) box.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } else say("");
  }
  function marcaReg() {
    S.rischi.forEach(function (r) { var b = $("rk-" + r.id); if (b) b.classList.toggle("sel", S.sel === r.id); });
  }

  /* ---------- Registro ---------- */
  function opzioni(sel, max, lab, val) {
    sel.textContent = "";
    for (var v = 1; v <= max; v++) sel.appendChild(el("option", { value: String(v), text: v + " · " + lab[v - 1] }));
    sel.value = String(val);
  }
  function drawReg(focusId) {
    var sc = SCALE[S.scala], box = $("registro"); box.textContent = "";
    $("reg-intro").textContent = S.scala === "sic"
      ? "Ogni riga è un rischio: dai un nome, scegli P e D. Poi scegli la misura e dì quanto valgono P′ e D′ dopo (il segno ′ si legge «primo» e vuol dire «dopo la misura»)."
      : "Ogni riga è un rischio, scritto come evento che potrebbe accadere. Scegli P e I, poi la risposta e quanto valgono P′ e I′ dopo (il segno ′ si legge «primo» e vuol dire «dopo la risposta»).";
    if (!S.rischi.length) box.appendChild(el("p", { class: "small muted", text: "La lista è vuota: aggiungi un rischio o scegli un esempio." }));
    S.rischi.forEach(function (r, i) {
      var id = r.id, R = r.p * r.d, c = classeDi(R), b = dopo(r);
      var nome = el("input", { type: "text", class: "nome", id: "n-" + id, maxlength: "60", autocomplete: "off", "aria-label": "Nome del rischio " + (i + 1), placeholder: S.scala === "sic" ? "per esempio: cavo spellato vicino al lavandino" : "per esempio: il fornitore consegna in ritardo" });
      nome.value = r.nome;
      nome.addEventListener("input", function () { r.nome = nome.value; drawMappa(); drawOrdine(); });
      var via = el("button", { class: "via", type: "button", "aria-label": "Togli il rischio " + (i + 1), title: "Togli questo rischio", text: "✕" });
      via.onclick = function () { S.rischi.splice(i, 1); if (S.sel === id) S.sel = null; say(""); drawAll(); var a = $("aggiungi"); if (a) a.focus(); };

      var sp = el("select", { id: "p-" + id }); opzioni(sp, sc.n, sc.Pbreve, r.p);
      var sd = el("select", { id: "d-" + id }); opzioni(sd, sc.n, sc.Dbreve, r.d);
      sp.addEventListener("change", function () { r.p = +sp.value; if (r.p2 > r.p || r.resp === "") r.p2 = r.p; drawAll("p-" + id); });
      sd.addEventListener("change", function () { r.d = +sd.value; if (r.d2 > r.d || r.resp === "") r.d2 = r.d; drawAll("d-" + id); });

      var srisp = el("select", { id: "r-" + id });
      sc.risposte.forEach(function (o) { srisp.appendChild(el("option", { value: o[0], text: o[1] })); });
      srisp.value = r.resp;
      srisp.addEventListener("change", function () {
        r.resp = srisp.value;
        if (r.resp === "" || r.resp === "accettare") { r.p2 = r.p; r.d2 = r.d; }
        drawAll("r-" + id);
      });
      var mis = el("input", { type: "text", id: "m-" + id, maxlength: "90", autocomplete: "off", placeholder: S.scala === "sic" ? "che cosa si fa, in concreto" : "che cosa si fa, chi, con quale segnale d'allarme" });
      mis.value = r.misura;
      mis.addEventListener("input", function () { r.misura = mis.value; });

      var libero = r.resp === "ridurre" || r.resp === "trasferire";
      var sp2 = el("select", { id: "p2-" + id }), sd2 = el("select", { id: "d2-" + id });
      opzioni(sp2, r.p, sc.Pbreve, Math.min(r.p2, r.p));
      opzioni(sd2, r.d, sc.Dbreve, Math.min(r.d2, r.d));
      if (!libero) { sp2.disabled = true; sd2.disabled = true; }
      sp2.addEventListener("change", function () { r.p2 = +sp2.value; drawAll("p2-" + id); });
      sd2.addEventListener("change", function () { r.d2 = +sd2.value; drawAll("d2-" + id); });

      var R2 = b ? b.p * b.d : 0, c2 = b ? classeDi(R2) : null;
      var rr = el("div", { class: "rr" }, ["R = " + R + " ", el("span", { class: "pill b" + c.b, text: c.nome })]);
      var rr2 = el("div", { class: "rr" }, [b ? "R′ = " + R2 + " " : "R′ = 0 ", el("span", { class: "pill b" + (b ? c2.b : 0), text: b ? c2.nome : "non c'è più" })]);

      box.appendChild(el("div", { class: "rk" + (S.sel === id ? " sel" : ""), id: "rk-" + id }, [
        el("div", { class: "top" }, [el("span", { class: "num", text: String(i + 1), "aria-hidden": "true" }), nome, via]),
        el("div", { class: "campi" }, [
          el("div", { class: "campo" }, [el("label", { for: "p-" + id, text: "P · probabilità" }), sp]),
          el("div", { class: "campo" }, [el("label", { for: "d-" + id, text: sc.D + " · " + sc.Dparola }), sd]),
          rr
        ]),
        el("div", { class: "sep" }),
        el("div", { class: "campi dopo" }, [
          el("div", { class: "campo risp" }, [el("label", { for: "r-" + id, text: S.scala === "sic" ? "Misura" : "Risposta" }), srisp]),
          el("div", { class: "campo" }, [el("label", { for: "p2-" + id, text: "P′ dopo" }), sp2]),
          el("div", { class: "campo" }, [el("label", { for: "d2-" + id, text: sc.D + "′ dopo" }), sd2]),
          rr2,
          el("div", { class: "campo misura" }, [el("label", { for: "m-" + id, text: S.scala === "sic" ? "In concreto" : "Che cosa si fa" }), mis])
        ]),
        el("p", { class: "nota-r", text: notaRisposta(r) })
      ]));
    });
    $("aggiungi").disabled = S.rischi.length >= MAXR;
    if (focusId && $(focusId)) $(focusId).focus();
  }

  function notaRisposta(r) {
    var b = dopo(r), sic = S.scala === "sic";
    var giuP = sic ? "scende (verso il basso)" : "va a sinistra", giuD = sic ? "va a sinistra" : "scende (verso il basso)";
    switch (r.resp) {
      case "": return sic ? "Nessuna misura ancora: il rischio resta com'è." : "Nessuna risposta ancora: il rischio resta com'è.";
      case "eliminare": return "Il pericolo non c'è più, quindi non c'è più nemmeno il rischio: nella matrice «dopo» il pallino sparisce. Non sempre si può: se il pezzo va saldato, il saldatore resta.";
      case "evitare": return "Hai cambiato il piano in modo che l'evento non possa più accadere: nella matrice «dopo» il pallino sparisce.";
      case "accettare": return "Il punto resta dov'è: non fai niente adesso, ma tieni pronto un piano di riserva e decidi quale segnale d'allarme ti fa partire.";
      case "trasferire":
        return b.d < r.d ? "L'evento può succedere lo stesso, ma l'impatto lo paga un altro (contratto, assicurazione): per il tuo progetto I scende da " + r.d + " a " + b.d + ", e il punto " + giuD + "."
          : "Con il trasferimento l'evento resta, ma l'impatto passa a un altro: di solito per il tuo progetto I si abbassa. Prova a scegliere un I′ più basso.";
      case "ridurre":
        if (b.p < r.p && b.d < r.d) return sic ? "Hai abbassato P e D: prevenzione e protezione insieme. Il punto scende e va a sinistra." : "Hai abbassato P e I: il punto va a sinistra e scende.";
        if (b.p < r.p) return sic ? "Hai abbassato P: è prevenzione (progetto, manutenzione, procedure, formazione). Il punto " + giuP + "." : "Hai abbassato la probabilità: il punto " + giuP + ".";
        if (b.d < r.d) return sic ? "Hai abbassato D: è protezione (schermi, aspirazione, salvavita, e per ultimi i DPI). Il punto " + giuD + "." : "Hai abbassato l'impatto (per esempio con un piano B): il punto " + giuD + ".";
        return "Scegli un P′ o un " + (sic ? "D′" : "I′") + " più basso per vedere il punto muoversi.";
    }
    return "";
  }

  /* ---------- Ordine di priorità ---------- */
  function ordinati() {
    return S.rischi.map(function (r, i) { return { r: r, i: i, R: r.p * r.d }; })
      .sort(function (a, b) { return b.R - a.R || b.r.d - a.r.d || a.i - b.i; });
  }
  function drawOrdine() {
    var sc = SCALE[S.scala], sic = S.scala === "sic", t = $("ordine"); t.textContent = "";
    $("ord-intro").textContent = sic
      ? "Si parte dal rischio più alto. A parità di R, qui viene prima chi ha il danno più grave: un evento raro ma mortale merita attenzione anche se il numero è basso (molte aziende fanno così)."
      : "Si parte dai rischi alti, in rosso. A parità di R, qui viene prima chi ha l'impatto più alto: un rischio raro ma gravissimo si guarda anche se il numero è basso.";
    var head = ["#", "Rischio", "P", sc.D, "R", "Classe"];
    if (sic) head.push("Che cosa si fa");
    head.push("Dopo");
    var tr = el("tr");
    head.forEach(function (h, k) { tr.appendChild(el("th", { class: (k === 2 || k === 3 || h === "Che cosa si fa") ? "hide-s" : "", text: h })); });
    t.appendChild(el("thead", {}, [tr]));
    var tb = el("tbody");
    ordinati().forEach(function (o) {
      var c = classeDi(o.R), b = dopo(o.r);
      var row = el("tr", {}, [
        el("td", { class: "n", text: String(o.i + 1) }),
        el("td", { class: "chi", text: nomeDi(o.r, o.i) }),
        el("td", { class: "n hide-s", text: String(o.r.p) }),
        el("td", { class: "n hide-s", text: String(o.r.d) }),
        el("td", { class: "n", text: String(o.R) }),
        el("td", {}, [el("span", { class: "pill b" + c.b, text: c.nome }), sic ? el("span", { class: "small muted az-s", text: c.azione }) : null])
      ]);
      if (sic) row.appendChild(el("td", { class: "small hide-s", text: c.azione }));
      row.appendChild(el("td", { class: "n" }, b ? [String(b.p * b.d) + " ", el("span", { class: "pill b" + classeDi(b.p * b.d).b, text: classeDi(b.p * b.d).nome })] : [el("span", { class: "pill b0", text: "non c'è più" })]));
      tb.appendChild(row);
    });
    t.appendChild(tb);
  }

  /* ---------- Cifre ---------- */
  function drawCifre() {
    var box = $("cifre"); box.textContent = "";
    var tot = 0, tot2 = 0, top = 0, top2 = 0, maxB = SCALE[S.scala].classi[SCALE[S.scala].classi.length - 1][1];
    S.rischi.forEach(function (r) {
      var R = r.p * r.d, b = dopo(r), R2 = b ? b.p * b.d : 0;
      tot += R; tot2 += R2;
      if (classeDi(R).b === maxB) top++;
      if (b && classeDi(R2).b === maxB) top2++;
    });
    var nomeTop = SCALE[S.scala].classi[SCALE[S.scala].classi.length - 1][2];
    [[String(S.rischi.length), "rischi nel registro"], [String(tot), "somma dei rischi, prima"], [String(tot2), "somma dei rischi, dopo"], [top + " → " + top2, "rischi «" + nomeTop + "», prima → dopo"]]
      .forEach(function (c) { box.appendChild(el("div", {}, [el("b", { text: c[0] }), el("span", { text: c[1] })])); });
    $("spiega-somma").textContent = "La somma serve solo a vedere l'effetto di tutte le misure insieme: le decisioni si prendono riga per riga, guardando ogni rischio.";
  }

  function drawScale() {
    var sc = SCALE[S.scala], box = $("scale"); box.textContent = "";
    [["P · probabilità", sc.Plab], [sc.D + " · " + sc.Dparola, sc.Dlab]].forEach(function (s) {
      var ol = el("ol"); s[1].forEach(function (t) { ol.appendChild(el("li", { text: t })); });
      box.appendChild(el("div", {}, [el("b", { text: s[0] }), ol]));
    });
  }

  function drawRisposte() {
    var box = $("risposte"); box.textContent = "";
    var L = S.scala === "sic" ? [
      ["Eliminare il pericolo", "è la prima scelta: se il pericolo non c'è più, il rischio sparisce. Esempio: unire due pezzi con i rivetti invece di saldarli, così niente fumi."],
      ["Prevenzione", "abbassa P, la probabilità: progetto, manutenzione, procedure, formazione. Esempio: un sensore sulla porta che ferma il robot se qualcuno entra. Sulla matrice il punto scende."],
      ["Protezione", "abbassa D, il danno se succede lo stesso: prima quella per tutti (schermi, aspirazione, il salvavita), per ultimi i DPI, i dispositivi di protezione individuale come guanti e maschere, che proteggono solo chi li indossa. Sulla matrice il punto va a sinistra."],
      ["E «trasferire» o «accettare»?", "nei progetti si usano, nella sicurezza sul lavoro no: la legge (D.Lgs. 81/2008, art. 15) chiede di eliminare i rischi o ridurli al minimo. Un danno alle persone non si compensa con un risparmio o un'assicurazione."]
    ] : [
      ["Evitare", "cambiare il piano perché il rischio non esista più. Esempio: biglietti online numerati, così non si vendono più biglietti dei posti. Il pallino sparisce."],
      ["Ridurre", "abbassare la probabilità o l'impatto. Esempio: la palestra prenotata come piano B se piove. Il punto si sposta."],
      ["Trasferire", "spostare l'impatto su qualcun altro, con un contratto o un'assicurazione. L'evento può accadere lo stesso, ma lo paga un altro."],
      ["Accettare", "non fare niente adesso, ma con un piano di riserva pronto e un segnale d'allarme che dice quando usarlo. Il punto resta dov'è."]
    ];
    L.forEach(function (x) { box.appendChild(el("p", { class: "small", style: "margin:0 0 8px" }, [el("b", { text: x[0] + ": " }), x[1]])); });
    box.appendChild(el("p", { class: "small muted", style: "margin:0", text: "Ogni risposta ha bisogno di un responsabile: senza chi la fa e entro quando, una misura resta un'intenzione." }));
  }

  function drawStoria() { $("storia").textContent = S.es ? ESEMPI[S.es].storia : "Lista tua: nessun esempio caricato."; }

  function drawChips() {
    chips($("esempi"), Object.keys(ESEMPI).map(function (k) { return [k, ESEMPI[k].nome]; }), function () { return S.es; }, function (k) { carica(k); say(""); drawAll(); });
    chips($("scala"), [["sic", "Sicurezza · P × D, 1-4"], ["prog", "Progetto · P × I, 1-5"]], function () { return S.scala; }, cambiaScala);
    chips($("vista"), [["prima", "prima"], ["dopo", "dopo"], ["entrambi", "prima e dopo"]], function () { return S.vista; }, function (v) { S.vista = v; drawChips(); drawMappa(); });
  }

  function cambiaScala(k) {
    if (k === S.scala) return;
    var n = SCALE[k].n, persi = 0;
    S.rischi.forEach(function (r) {
      r.p = Math.min(r.p, n); r.d = Math.min(r.d, n); r.p2 = Math.min(r.p2, r.p); r.d2 = Math.min(r.d2, r.d);
      if (k === "sic") {
        if (r.resp === "evitare") r.resp = "eliminare";
        else if (r.resp === "trasferire" || r.resp === "accettare") { r.resp = ""; r.p2 = r.p; r.d2 = r.d; persi++; }
      } else if (r.resp === "eliminare") r.resp = "evitare";
    });
    S.scala = k; S.es = null;
    drawAll();
    say(k === "sic"
      ? "Scala della sicurezza: valori sopra 4 portati a 4." + (persi ? " " + persi + (persi === 1 ? " risposta «trasferire» o «accettare» è stata tolta" : " risposte «trasferire» o «accettare» sono state tolte") + ": nella sicurezza sul lavoro non si usano." : "")
      : "Scala dei progetti: ora puoi usare anche il 5, e le quattro risposte evitare, ridurre, trasferire, accettare.");
  }

  function drawAll(focusId) {
    drawChips(); drawStoria(); drawMappa(); drawReg(focusId); drawOrdine(); drawCifre(); drawScale(); drawRisposte();
  }

  $("aggiungi").onclick = function () {
    if (S.rischi.length >= MAXR) { say("Al massimo " + MAXR + " rischi: togline uno per aggiungerne un altro.", true); return; }
    var r = nuovo(); S.rischi.push(r); say("");
    drawAll("n-" + r.id);
  };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Carica «Reparto saldatura» e guarda l'ordine di priorità. Il braccio del robot fa solo 4: perché non è in fondo alla lista?",
      "I fumi (3 × 3 = 9) vengono per primi, poi raggi UV e telai (6), poi robot e rumore (4). Robot e rumore hanno lo stesso R, ma il robot ha D = 4, gravissimo: a parità di numero viene prima chi può uccidere. Il robot ha P = 1 solo perché lavora in una cella chiusa."],
    ["Sempre nel reparto saldatura, immagina che qualcuno escluda il sensore della porta della cella: porta la P del robot a 4.",
      "R diventa 4 × 4 = 16, il massimo: il rischio passa da medio a molto alto e sale in cima alla lista. Il pericolo (il braccio che si muove) è lo stesso di prima: è cambiato il modo di lavorare, e con lui la probabilità. È la differenza tra pericolo e rischio."],
    ["Carica «FabLab della scuola», scegli «prima e dopo» e guarda dove vanno le frecce. Poi guarda le somme.",
      "Quasi tutte le frecce scendono: le misure del FabLab sono soprattutto di prevenzione, abbassano P. La somma passa da 36 a 17. Il laser resta il primo della lista anche dopo (1 × 4 = 4): aspirazione ed estintore rendono l'incendio meno probabile, ma se succede resta gravissimo."],
    ["Nel FabLab, al cutter prova a cambiare la misura: riporta P′ a 3 e abbassa invece D′ a 1 (per esempio con guanti più resistenti).",
      "Ora la freccia va a sinistra invece che verso il basso: è protezione, non prevenzione. I guanti sono un DPI e nella gerarchia delle misure vengono per ultimi, perché proteggono solo chi li indossa, e solo se li indossa bene. Prima si cerca di rendere l'incidente meno probabile."],
    ["Carica «Concerto di fine anno» (la scala passa da sola a «Progetto») e guarda la riga dei biglietti. Poi cambia la risposta da «evitare» a «ridurre».",
      "Con «evitare» il pallino sparisce: vendendo biglietti numerati con il limite dei posti, l'evento non può più accadere. Con «ridurre» resta da qualche parte nella matrice. Evitare è la risposta più forte, ma non sempre è possibile: la pioggia non si evita, a meno di cambiare data o luogo."],
    ["Nel concerto, guarda la pioggia: R = 15, alto. Togli la risposta (scegli «nessuna risposta ancora»).",
      "Il rischio torna rosso, il più alto della lista. È proprio il caso della lezione: se il preside dice che la palestra non è disponibile, il piano B non c'è più e bisogna trovarne un altro, come una data di riserva o un tendone a noleggio (che costa, e va messo nel budget)."],
    ["Carica «Sito del Panificio» e confronta il furto delle credenziali (2 × 5 = 10) con le revisioni grafiche (3 × 3 = 9). Poi prova a mettere un rischio con P = 5 e I = 1 e uno con P = 1 e I = 5.",
      "Il furto è «alto» per un solo punto, ma è soprattutto il suo impatto a preoccupare: dati dei clienti esposti. P = 5, I = 1 e P = 1, I = 5 danno lo stesso R = 5, ma non sono la stessa cosa: un fastidio quasi sicuro e un disastro raro. È il limite della matrice: aiuta a decidere l'ordine, ma va letta con giudizio."],
    ["Passa dalla scala «Progetto» alla scala «Sicurezza» e guarda la matrice: dove sono finite P e I?",
      "Le due lezioni disegnano la matrice in modo diverso. Nei progetti la probabilità è in orizzontale e l'impatto in verticale; nella sicurezza il danno è in orizzontale e la probabilità in verticale. L'idea è la stessa, R = P × D o P × I: guarda sempre i titoli degli assi prima di leggere una matrice. Nota anche che con le scale da 1 a 4 R può valere solo 1, 2, 3, 4, 6, 8, 9, 12 o 16: per questo le classi della sicurezza «saltano» il 5 e il 7."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  carica("fablab");
  drawAll();
})();
