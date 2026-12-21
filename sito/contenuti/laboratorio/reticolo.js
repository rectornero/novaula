/* Il cantiere del progetto (Laboratorio Novaula): reticolo CPM/PERT e Gantt. Nessuna rete, nessun salvataggio. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var SVGNS = "http://www.w3.org/2000/svg";
  var EPS = 1e-9;

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function sv(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function fmt(x) {
    if (x === null || x === undefined || isNaN(x)) return "–";
    var r = Math.round(x * 100) / 100;
    if (Math.abs(r) < EPS) r = 0;
    return String(r).replace(".", ",");
  }
  function num(t) {
    t = String(t).trim().replace(",", ".");
    if (t === "" || !/^\d*\.?\d+$|^\d+\.$/.test(t)) return NaN;
    return parseFloat(t);
  }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); drawChips(); };
      box.appendChild(b);
    });
  }

  /* ---------- Esempi ---------- */
  // [codice, descrizione, durata, predecessori, [o, m, p] facoltativo]
  var ESEMPI = {
    panificio: { nome: "E-commerce del panificio", unita: "giorni", righe: [
      ["A", "Analizzare i requisiti", 3, "", [2, 3, 4]],
      ["B", "Progettare la grafica", 4, "A", [2, 4, 6]],
      ["C", "Progettare il database", 2, "A", [1, 2, 3]],
      ["D", "Sviluppare il front-end", 6, "B", [4, 5, 12]],
      ["E", "Sviluppare il back-end", 5, "C", [4, 5, 6]],
      ["F", "Caricare il catalogo", 2, "C", [1, 2, 3]],
      ["G", "Eseguire i test", 3, "D, E", [2, 2, 8]],
      ["H", "Formare i commessi", 1, "F", [1, 1, 1]],
      ["I", "Mettere online il sito", 1, "G, H", [1, 1, 1]]] },
    gita: { nome: "Organizzare la gita", unita: "giorni", righe: [
      ["A", "Scegliere la meta", 2, ""],
      ["B", "Chiedere i preventivi ai pullman", 4, "A"],
      ["C", "Raccogliere le autorizzazioni", 5, "A"],
      ["D", "Prenotare il museo", 3, "A"],
      ["E", "Scegliere il pullman", 1, "B"],
      ["F", "Raccogliere le quote", 4, "C, E"],
      ["G", "Preparare il programma", 2, "D"],
      ["H", "Pagare e confermare", 1, "F, G"]] },
    app: { nome: "Sviluppare un'app", unita: "settimane", righe: [
      ["A", "Raccogliere i requisiti", 2, "", [1, 2, 3]],
      ["B", "Disegnare le schermate", 3, "A", [2, 3, 4]],
      ["C", "Progettare il database", 2, "A", [1, 2, 3]],
      ["D", "Programmare l'app", 5, "B, C", [3, 4, 11]],
      ["E", "Programmare il server", 4, "C", [3, 4, 5]],
      ["F", "Scrivere testi e guida", 2, "B", [1, 2, 3]],
      ["G", "Collaudare", 2, "D, E", [1, 2, 3]],
      ["H", "Pubblicare nello store", 1, "F, G", [1, 1, 1]]] },
    calcetto: { nome: "Torneo di calcetto", unita: "giorni", righe: [
      ["A", "Scrivere il regolamento", 2, ""],
      ["B", "Raccogliere le iscrizioni", 5, "A"],
      ["C", "Prenotare la palestra", 3, "A"],
      ["D", "Fare il calendario", 2, "B, C"],
      ["E", "Ordinare le magliette", 6, "B"],
      ["F", "Arbitri e referti", 3, "D"],
      ["G", "Prima giornata", 1, "E, F"]] }
  };

  var S = { righe: [], pert: false, unita: "giorni", esempio: "panificio", prima: null, promessa: "" };
  var uid = 0;
  function riga(c, d, dur, pred, omp) {
    var t = omp || (dur >= 2 ? [dur - 1, dur, dur + 1] : [dur, dur, dur]);
    return { id: ++uid, cod: c, desc: d, dur: String(dur), pred: pred, o: String(t[0]), m: String(t[1]), p: String(t[2]) };
  }
  function carica(k) {
    var e = ESEMPI[k];
    S.esempio = k; S.unita = e.unita; S.prima = null; S.promessa = "";
    S.righe = e.righe.map(function (r) { return riga(r[0], r[1], r[2], r[3], r[4]); });
    $("novita").textContent = "";
  }

  /* ---------- Tabella ---------- */
  function cella(cls, lab, input) { return el("div", { class: cls }, [el("span", { class: "lm", text: lab }), input]); }
  function inp(r, key, cls, lab, extra) {
    var a = { class: cls, value: r[key], autocomplete: "off", spellcheck: "false", "aria-label": lab + " dell'attività " + (r.cod || "senza codice") };
    for (var k in extra || {}) a[k] = extra[k];
    var i = el("input", a);
    i.setAttribute("data-k", key); i.setAttribute("data-id", r.id);
    i.addEventListener("input", function () {
      r[key] = key === "cod" ? i.value.toUpperCase() : i.value;
      if (key === "cod" && i.value !== i.value.toUpperCase()) { var pos = i.selectionStart; i.value = r.cod; try { i.setSelectionRange(pos, pos); } catch (e) {} }
      calcola();
    });
    return i;
  }
  function drawTabella() {
    var box = $("tabella"); box.textContent = "";
    document.body.classList.toggle("pert", S.pert);
    var head = el("div", { class: "att-head", "aria-hidden": "true" }, S.pert
      ? [el("span", { text: "Codice" }), el("span", { text: "Che cosa si fa" }), el("span", { text: "o" }), el("span", { text: "m" }), el("span", { text: "p" }), el("span", { text: "attesa" }), el("span", { text: "Predecessori" }), el("span")]
      : [el("span", { text: "Codice" }), el("span", { text: "Che cosa si fa" }), el("span", { text: "Durata" }), el("span", { text: "Predecessori" }), el("span")]);
    box.appendChild(head);
    S.righe.forEach(function (r) {
      var nums = el("div", { class: "nums" });
      if (S.pert) {
        nums.appendChild(cella("", "o", inp(r, "o", "num", "Stima ottimistica", { inputmode: "decimal" })));
        nums.appendChild(cella("", "m", inp(r, "m", "num", "Stima più probabile", { inputmode: "decimal" })));
        nums.appendChild(cella("", "p", inp(r, "p", "num", "Stima pessimistica", { inputmode: "decimal" })));
        nums.appendChild(cella("", "attesa", el("div", { class: "te", "data-te": r.id, text: "–" })));
      } else {
        nums.appendChild(cella("", "Durata", inp(r, "dur", "num", "Durata", { inputmode: "decimal" })));
      }
      nums.appendChild(cella("", "Predecessori", inp(r, "pred", "pred", "Predecessori", { placeholder: "nessuno" })));
      var del = el("button", { class: "del", type: "button", title: "Togli questa attività", "aria-label": "Togli l'attività " + (r.cod || "senza codice"), text: "✕" });
      del.onclick = function () { S.righe = S.righe.filter(function (x) { return x !== r; }); drawTabella(); calcola(); };
      box.appendChild(el("div", { class: "att-row" }, [
        cella("c-cod", "Codice", inp(r, "cod", "cod", "Codice", { maxlength: "4" })),
        cella("c-desc", "Che cosa si fa", inp(r, "desc", "desc", "Descrizione", { maxlength: "60" })),
        nums,
        el("div", { class: "c-del" }, [del])
      ]));
    });
  }

  function say(t, warn) { var m = $("msg"); m.textContent = t || ""; m.className = "msg" + (warn ? " warn" : ""); }
  function segna(id, key, bad) {
    var i = document.querySelector('input[data-id="' + id + '"][data-k="' + key + '"]');
    if (i) i.classList.toggle("bad", !!bad);
  }

  /* ---------- Lettura e controlli ---------- */
  function leggi() {
    document.querySelectorAll(".att-row input.bad").forEach(function (i) { i.classList.remove("bad"); });
    var att = [], perCod = {}, err = null;
    function errore(t, id, key) { if (!err) { err = t; } if (id) segna(id, key, true); }
    S.righe.forEach(function (r) {
      var c = r.cod.trim();
      if (!c) return errore("Ogni attività ha bisogno di un codice (una lettera, per esempio A): serve per scriverla tra i predecessori delle altre.", r.id, "cod");
      if (!/^[A-Z0-9]{1,4}$/.test(c)) return errore("Il codice «" + c + "» non va bene: usa da 1 a 4 lettere o cifre, senza spazi.", r.id, "cod");
      if (perCod[c]) return errore("Il codice " + c + " è usato due volte: ogni attività deve avere un codice tutto suo, altrimenti le frecce non sanno dove andare.", r.id, "cod");
      var a = { r: r, cod: c, desc: r.desc.trim(), pred: [] };
      if (S.pert) {
        var o = num(r.o), m = num(r.m), p = num(r.p);
        ["o", "m", "p"].forEach(function (k) { if (isNaN(num(r[k]))) errore("Nell'attività " + c + " manca una stima o non è un numero (usa le cifre, per esempio 2 o 1,5).", r.id, k); });
        if (!isNaN(o) && !isNaN(m) && !isNaN(p) && !(o <= m && m <= p)) errore("Nell'attività " + c + " le stime vanno in ordine: l'ottimistica (o) non può superare la più probabile (m), e la più probabile non può superare la pessimistica (p).", r.id, "m");
        a.o = o; a.m = m; a.p = p; a.dur = (o + 4 * m + p) / 6; a.sigma = (p - o) / 6;
        var te = document.querySelector('[data-te="' + r.id + '"]'); if (te) te.textContent = isNaN(a.dur) ? "–" : fmt(a.dur);
      } else {
        a.dur = num(r.dur);
        if (isNaN(a.dur)) errore("La durata dell'attività " + c + " deve essere un numero, zero o più (per esempio 3 o 2,5).", r.id, "dur");
      }
      perCod[c] = a; att.push(a);
    });
    if (!err && !att.length) err = "La tabella è vuota: aggiungi almeno un'attività.";
    if (!err) att.forEach(function (a) {
      a.r.pred.split(/[\s,;]+/).forEach(function (t) {
        t = t.trim().toUpperCase(); if (!t) return;
        if (t === a.cod) return errore("L'attività " + a.cod + " ha sé stessa tra i predecessori: non può aspettare di finire prima di cominciare.", a.r.id, "pred");
        if (!perCod[t]) return errore("L'attività " + a.cod + " aspetta «" + t + "», ma nella tabella non c'è nessuna attività con quel codice. Controlla di averlo scritto giusto o aggiungila.", a.r.id, "pred");
        if (a.pred.indexOf(t) < 0) a.pred.push(t);
      });
    });
    if (err) return { err: err };
    return { att: att, perCod: perCod };
  }

  /* Ordine topologico (Kahn); se resta qualcosa c'è un ciclo, e lo cerchiamo per mostrarlo */
  function ordina(att, perCod) {
    var deg = {}, succ = {}, coda = [], ord = [];
    att.forEach(function (a) { deg[a.cod] = a.pred.length; succ[a.cod] = []; });
    att.forEach(function (a) { a.pred.forEach(function (p) { succ[p].push(a.cod); }); });
    att.forEach(function (a) { if (!deg[a.cod]) coda.push(a.cod); });
    while (coda.length) {
      var c = coda.shift(); ord.push(perCod[c]);
      succ[c].forEach(function (s) { if (--deg[s] === 0) coda.push(s); });
    }
    if (ord.length === att.length) { att.forEach(function (a) { a.succ = succ[a.cod]; }); return { ord: ord }; }
    // cerca un ciclo tra le attività rimaste, seguendo all'indietro i predecessori
    var resto = {}; att.forEach(function (a) { if (deg[a.cod] > 0) resto[a.cod] = true; });
    var start = Object.keys(resto)[0], visti = [], cur = start;
    while (visti.indexOf(cur) < 0) {
      visti.push(cur);
      cur = perCod[cur].pred.filter(function (p) { return resto[p]; })[0];
    }
    var ciclo = visti.slice(visti.indexOf(cur)).reverse();
    ciclo.push(ciclo[0]);
    return { ciclo: ciclo };
  }

  function cpm(ord) {
    var fine = 0;
    ord.forEach(function (a) {
      a.es = 0; a.pred.forEach(function (p) { var q = cercaIn(ord, p); if (q.ef > a.es) a.es = q.ef; });
      a.ef = a.es + a.dur; if (a.ef > fine) fine = a.ef;
    });
    for (var i = ord.length - 1; i >= 0; i--) {
      var a = ord[i];
      a.lf = fine; a.succ.forEach(function (s) { var q = cercaIn(ord, s); if (q.ls < a.lf) a.lf = q.ls; });
      a.ls = a.lf - a.dur;
      a.slack = a.ls - a.es; if (Math.abs(a.slack) < EPS) a.slack = 0;
      var minEs = fine; a.succ.forEach(function (s) { var q = cercaIn(ord, s); if (q.es < minEs) minEs = q.es; });
      a.free = minEs - a.ef; if (Math.abs(a.free) < EPS) a.free = 0;
      a.crit = a.slack < EPS;
    }
    return fine;
  }
  var idx = {};
  function cercaIn(ord, c) { return idx[c]; }

  /* Tutti i percorsi critici (al massimo 12): catene di attività critiche dove una finisce quando l'altra comincia */
  function percorsiCritici(ord, fine) {
    var out = [];
    function vai(a, strada) {
      if (out.length >= 12) return;
      strada = strada.concat(a.cod);
      var next = a.succ.map(function (s) { return idx[s]; }).filter(function (q) { return q.crit && Math.abs(q.es - a.ef) < EPS; });
      if (Math.abs(a.ef - fine) < EPS && (!a.succ.length || !next.length)) out.push(strada);
      next.forEach(function (q) { vai(q, strada); });
    }
    ord.forEach(function (a) { if (a.crit && a.es < EPS && !a.pred.some(function (c) { return idx[c].crit && Math.abs(idx[c].ef - a.es) < EPS; })) vai(a, []); });
    return out;
  }

  /* ---------- Calcolo e disegno ---------- */
  var ultimo = null;
  function calcola() {
    var L = leggi();
    if (L.err) return guasto(L.err);
    var O = ordina(L.att, L.perCod);
    if (O.ciclo) return guasto("C'è un ciclo: " + O.ciclo.join(" → ") + ". Così ogni attività aspetta l'altra e nessuna può mai cominciare. Togli una di queste precedenze.");
    idx = L.perCod;
    var fine = cpm(O.ord);
    var perc = percorsiCritici(O.ord, fine);
    say("");
    $("risultati").style.opacity = "";
    var R = { ord: O.ord, fine: fine, perc: perc, crit: O.ord.filter(function (a) { return a.crit; }).map(function (a) { return a.cod; }) };
    novita(R);
    ultimo = R;
    $("durata").textContent = fmt(fine) + " " + S.unita;
    $("critico").textContent = perc.length ? perc.map(function (p) { return p.join("-"); }).join("  e  ") : "–";
    drawRete(R); drawConti(R); drawPert(R); drawGantt(R);
  }
  function guasto(t) {
    say(t, true);
    $("risultati").style.opacity = ".45";
  }
  function novita(R) {
    var box = $("novita"), P = S.prima;
    S.prima = { fine: R.fine, crit: R.crit.slice(), sig: R.ord.map(function (a) { return a.cod; }).join() };
    if (!P || P.sig !== S.prima.sig) { if (!P) box.textContent = ""; else box.textContent = ""; return; }
    var parti = [];
    if (Math.abs(P.fine - R.fine) > EPS) parti.push("La fine del progetto è passata da " + fmt(P.fine) + " a " + fmt(R.fine) + " " + S.unita + ".");
    var entrate = R.crit.filter(function (c) { return P.crit.indexOf(c) < 0; });
    var uscite = P.crit.filter(function (c) { return R.crit.indexOf(c) < 0; });
    if (entrate.length) parti.push("Ora " + (entrate.length > 1 ? "sono critiche anche " : "è critica anche ") + entrate.join(", ") + ".");
    if (uscite.length) parti.push((uscite.length > 1 ? uscite.join(", ") + " non sono più critiche" : uscite[0] + " non è più critica") + ": ha" + (uscite.length > 1 ? "nno" : "") + " di nuovo un margine.");
    if (parti.length) box.textContent = parti.join(" ");
    else if (P.fine !== undefined) box.textContent = "";
  }

  /* Reticolo: colonne per livello (livello = quanti passi dopo l'inizio) */
  var NW = 156, NH = 82, CG = 46, RG = 16, PAD = 14, EW = 64;
  function drawRete(R) {
    var ord = R.ord, liv = {}, maxL = 0;
    ord.forEach(function (a) {
      var l = 0; a.pred.forEach(function (p) { l = Math.max(l, liv[p] + 1); });
      liv[a.cod] = l; if (l > maxL) maxL = l;
    });
    var col = []; for (var i = 0; i <= maxL; i++) col.push([]);
    S.righe.forEach(function (r) { var a = idx[r.cod.trim()]; if (a) col[liv[a.cod]].push(a); });
    // ordina ogni colonna secondo la posizione media dei predecessori, per incrociare meno frecce
    var pos = {};
    col.forEach(function (c, ci) {
      if (ci > 0) c.sort(function (x, y) { return media(x) - media(y); });
      c.forEach(function (a, k) { pos[a.cod] = k; });
    });
    function media(a) { var s = 0; a.pred.forEach(function (p) { s += pos[p]; }); return a.pred.length ? s / a.pred.length : 0; }
    var righeMax = Math.max.apply(null, col.map(function (c) { return c.length; }));
    var H = PAD * 2 + righeMax * NH + (righeMax - 1) * RG;
    var W = PAD * 2 + EW * 2 + (maxL + 1) * NW + (maxL + 2) * CG;
    var xy = {};
    col.forEach(function (c, ci) {
      var tot = c.length * NH + (c.length - 1) * RG, y0 = (H - tot) / 2;
      c.forEach(function (a, k) { xy[a.cod] = { x: PAD + EW + CG + ci * (NW + CG), y: y0 + k * (NH + RG) }; });
    });
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Reticolo con " + ord.length + " attività; percorso critico " + R.crit.join(", ") });
    var defs = sv("defs");
    [["mk-n", ""], ["mk-c", ""]].forEach(function (m) {
      var mk = sv("marker", { id: m[0], viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
      mk.appendChild(sv("path", { d: "M0 0 L10 5 L0 10 z" })); defs.appendChild(mk);
    });
    svg.appendChild(defs);
    var gA = sv("g"), gN = sv("g");
    svg.appendChild(gA); svg.appendChild(gN);
    var ini = { x: PAD, y: H / 2 - 22 }, fin = { x: W - PAD - EW, y: H / 2 - 22 };
    function freccia(x1, y1, x2, y2, crit) {
      var dx = Math.max(20, (x2 - x1) / 2);
      gA.appendChild(sv("path", { class: "ar" + (crit ? " crit" : ""), d: "M" + x1 + " " + y1 + " C" + (x1 + dx) + " " + y1 + " " + (x2 - dx) + " " + y2 + " " + (x2 - 2) + " " + y2, "marker-end": "url(#" + (crit ? "mk-c" : "mk-n") + ")" }));
    }
    ord.forEach(function (a) {
      var p = xy[a.cod];
      if (!a.pred.length) freccia(ini.x + EW, ini.y + 22, p.x, p.y + NH / 2, a.crit && a.es < EPS);
      a.pred.forEach(function (c) { var q = xy[c], b = idx[c]; freccia(q.x + NW, q.y + NH / 2, p.x, p.y + NH / 2, a.crit && b.crit && Math.abs(b.ef - a.es) < EPS); });
      if (!a.succ.length) freccia(p.x + NW, p.y + NH / 2, fin.x, fin.y + 22, a.crit && Math.abs(a.ef - R.fine) < EPS);
    });
    function estremo(pt, t, sub) {
      var g = sv("g", { class: "nd ends" });
      g.appendChild(sv("rect", { class: "box", x: pt.x, y: pt.y, width: EW, height: 44, rx: 22 }));
      g.appendChild(sv("text", { class: "t", x: pt.x + EW / 2, y: pt.y + (sub ? 19 : 27), "text-anchor": "middle" }, t));
      if (sub) g.appendChild(sv("text", { class: "k", x: pt.x + EW / 2, y: pt.y + 33, "text-anchor": "middle" }, sub));
      gN.appendChild(g);
    }
    estremo(ini, "Inizio", "0");
    estremo(fin, "Fine", fmt(R.fine));
    ord.forEach(function (a) {
      var p = xy[a.cod], x = p.x, y = p.y, w3 = NW / 3;
      var g = sv("g", { class: "nd" + (a.crit ? " crit" : "") });
      g.appendChild(sv("title", {}, a.cod + (a.desc ? " · " + a.desc : "") + (a.crit ? " (critica)" : " (slittamento " + fmt(a.slack) + ")")));
      g.appendChild(sv("rect", { class: "box", x: x, y: y, width: NW, height: NH, rx: 9 }));
      g.appendChild(sv("line", { x1: x, y1: y + 26, x2: x + NW, y2: y + 26 }));
      g.appendChild(sv("line", { x1: x, y1: y + NH - 26, x2: x + NW, y2: y + NH - 26 }));
      [[a.es, "ES"], [a.dur, "Dur."], [a.ef, "EF"]].forEach(function (v, k) {
        g.appendChild(sv("text", { class: "k", x: x + w3 * k + w3 / 2, y: y + 9, "text-anchor": "middle" }, v[1]));
        g.appendChild(sv("text", { class: "n", x: x + w3 * k + w3 / 2, y: y + 21, "text-anchor": "middle" }, fmt(v[0])));
      });
      [[a.ls, "LS", "n"], [a.slack, "Slitt.", "s"], [a.lf, "LF", "n"]].forEach(function (v, k) {
        g.appendChild(sv("text", { class: v[2], x: x + w3 * k + w3 / 2, y: y + NH - 13, "text-anchor": "middle" }, fmt(v[0])));
        g.appendChild(sv("text", { class: "k", x: x + w3 * k + w3 / 2, y: y + NH - 3, "text-anchor": "middle" }, v[1]));
      });
      var d = a.desc.length > 17 ? a.desc.slice(0, 16) + "…" : a.desc;
      var t = sv("text", { class: "t", x: x + NW / 2, y: y + NH / 2 + 4, "text-anchor": "middle" });
      var b = sv("tspan", { "font-weight": "800" }, a.cod); t.appendChild(b);
      if (d) t.appendChild(sv("tspan", {}, " · " + d));
      g.appendChild(t);
      gN.appendChild(g);
    });
    var box = $("rete-box"); box.textContent = ""; box.appendChild(svg);
  }

  /* Gantt */
  function drawGantt(R) {
    var box = $("gantt-box"), ord = [];
    S.righe.forEach(function (r) { var a = idx[r.cod.trim()]; if (a) ord.push(a); });
    var Wc = Math.max(300, box.clientWidth - 2), LBL = 46, RH = 28, TOP = 26, n = ord.length;
    var D = R.fine;
    var prom = S.pert ? num(S.promessa) : NaN;
    var Dmax = Math.max(D, isNaN(prom) ? 0 : prom, 1);
    var unitPx = Math.max(12, (Wc - LBL - 16) / Dmax);
    var W = Math.max(Wc, LBL + 16 + Dmax * unitPx), H = TOP + n * RH + 10;
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Diagramma di Gantt: il progetto dura " + fmt(D) + " " + S.unita });
    var X = function (t) { return LBL + t * unitPx; };
    var passo = Dmax <= 20 ? 1 : Dmax <= 50 ? 5 : Dmax <= 120 ? 10 : 20;
    if (unitPx * passo < 22) passo *= 2;
    for (var t = 0; t <= Dmax + EPS; t += passo) {
      svg.appendChild(sv("line", { class: "gx", x1: X(t), y1: TOP - 6, x2: X(t), y2: H - 6 }));
      svg.appendChild(sv("text", { class: "gl", x: X(t), y: TOP - 10, "text-anchor": "middle" }, String(t)));
    }
    ord.forEach(function (a, k) {
      var y = TOP + k * RH + 5, h = RH - 10;
      var g = sv("g");
      g.appendChild(sv("title", {}, a.cod + (a.desc ? " · " + a.desc : "") + ": da " + fmt(a.es) + " a " + fmt(a.ef) + (a.crit ? ", critica" : ", slittamento " + fmt(a.slack))));
      g.appendChild(sv("text", { class: "gc", x: 6, y: y + h - 3 }, a.cod));
      if (a.slack > EPS) g.appendChild(sv("rect", { class: "gf", x: X(a.ef), y: y + 2, width: a.slack * unitPx, height: h - 4, rx: 3 }));
      if (a.dur > EPS) g.appendChild(sv("rect", { class: "gb" + (a.crit ? " crit" : ""), x: X(a.es), y: y, width: Math.max(2, a.dur * unitPx), height: h, rx: 4 }));
      else { var cx = X(a.es), cy = y + h / 2; g.appendChild(sv("path", { class: "gb" + (a.crit ? " crit" : ""), d: "M" + cx + " " + (cy - 8) + " L" + (cx + 8) + " " + cy + " L" + cx + " " + (cy + 8) + " L" + (cx - 8) + " " + cy + " z" })); }
      svg.appendChild(g);
    });
    if (!isNaN(prom)) {
      svg.appendChild(sv("line", { class: "gd", x1: X(prom), y1: TOP - 4, x2: X(prom), y2: H - 4 }));
    }
    box.textContent = ""; box.appendChild(svg);
  }

  function drawConti(R) {
    var tb = $("conti"); tb.textContent = "";
    var cols = ["Attività", "Durata", "ES", "EF", "LS", "LF", "Slitt. totale", "Slitt. libero"];
    if (S.pert) cols.splice(2, 0, "σ");
    tb.appendChild(el("thead", null, [el("tr", null, cols.map(function (c) { return el("th", { scope: "col", text: c }); }))]));
    var body = el("tbody");
    S.righe.forEach(function (r) {
      var a = idx[r.cod.trim()]; if (!a) return;
      var v = [a.cod, fmt(a.dur), fmt(a.es), fmt(a.ef), fmt(a.ls), fmt(a.lf), fmt(a.slack), fmt(a.free)];
      if (S.pert) v.splice(2, 0, fmt(a.sigma));
      body.appendChild(el("tr", { class: a.crit ? "crit" : "" }, v.map(function (x) { return el("td", { text: x }); })));
    });
    tb.appendChild(body);
  }

  /* PERT: durata attesa, varianza e probabilità sul percorso critico con più varianza */
  function phi(z) { // funzione di ripartizione della normale (Abramowitz-Stegun 7.1.26)
    var s = z < 0 ? -1 : 1, x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return 0.5 * (1 + s * y);
  }
  var pertStato = null;
  function drawPert(R) {
    var box = $("pert-box"); box.textContent = "";
    if (!S.pert || !R.perc.length) { $("prob-out").textContent = ""; pertStato = null; return; }
    var best = null;
    R.perc.forEach(function (p) {
      var v = 0; p.forEach(function (c) { v += idx[c].sigma * idx[c].sigma; });
      if (!best || v > best.v) best = { p: p, v: v };
    });
    var sig = Math.sqrt(best.v);
    pertStato = { te: R.fine, sig: sig };
    [[fmt(R.fine) + " " + S.unita, "durata attesa (somma delle durate attese del percorso critico)"],
     [fmt(best.v), "varianza del percorso " + best.p.join("-") + " (somma delle σ²)"],
     [fmt(sig) + " " + S.unita, "σ del progetto (radice della varianza)"]].forEach(function (x) {
      box.appendChild(el("div", null, [el("b", { text: x[0] }), el("span", { text: x[1] })]));
    });
    if (R.perc.length > 1) box.appendChild(el("div", null, [el("b", { text: R.perc.length + " percorsi critici" }), el("span", { text: "uso quello con più varianza, il più incerto" })]));
    $("promessa-u").textContent = S.unita;
    if (S.promessa === "") { S.promessa = fmt(Math.ceil(R.fine + sig)); $("promessa").value = S.promessa; }
    drawProb();
  }
  function drawProb() {
    var out = $("prob-out"); out.textContent = "";
    if (!pertStato) return;
    var g = num(S.promessa);
    if (isNaN(g)) { out.textContent = "Scrivi un numero di " + S.unita + "."; return; }
    if (pertStato.sig < EPS) {
      out.textContent = "Sul percorso critico tutte le stime sono sicure (o = m = p): non c'è incertezza, quindi " + (g + EPS >= pertStato.te ? "ce la fai di sicuro." : "non ce la fai: servono " + fmt(pertStato.te) + " " + S.unita + ".");
      return;
    }
    var z = (g - pertStato.te) / pertStato.sig, pr = phi(z) * 100;
    var pt = pr > 99.5 ? "più del 99%" : pr < 0.5 ? "meno dell'1%" : "circa il " + Math.round(pr) + "%";
    out.appendChild(el("span", { text: "Margine in σ: z = (" + fmt(g) + " − " + fmt(pertStato.te) + ") ÷ " + fmt(pertStato.sig) + " = " + fmt(z) + ". " }));
    out.appendChild(el("b", { text: "Probabilità di finire in tempo: " + pt + "." }));
    out.appendChild(el("span", { text: z < 0 ? " Prometti meno della durata attesa: è più facile mancare la data che rispettarla." : Math.abs(z) < 0.05 ? " Promettere proprio la durata attesa vuol dire una possibilità su due: come lanciare una moneta." : " Più margine lasci, più la probabilità sale, ma non arriva mai al 100%." }));
  }
  $("promessa").addEventListener("input", function () { S.promessa = $("promessa").value; drawProb(); if (ultimo) drawGantt(ultimo); });

  /* ---------- Pulsanti e scelte ---------- */
  function drawChips() {
    chips($("esempi"), Object.keys(ESEMPI).map(function (k) { return [k, ESEMPI[k].nome]; }), function () { return S.esempio; }, function (k) { carica(k); drawTabella(); calcola(); });
    chips($("modo"), [[false, "una stima (CPM)"], [true, "tre stime (PERT)"]], function () { return S.pert; }, function (p) {
      if (p === S.pert) return;
      if (!p) S.righe.forEach(function (r) { var o = num(r.o), m = num(r.m), q = num(r.p); if (!isNaN(o + m + q)) r.dur = fmt((o + 4 * m + q) / 6); });
      else S.righe.forEach(function (r) { var d = num(r.dur); if (!isNaN(d) && Math.abs(num(r.o) + 4 * num(r.m) + num(r.p) - 6 * d) > 1e-6) { r.o = r.m = r.p = fmt(d); } });
      S.pert = p; S.prima = null; S.promessa = ""; drawTabella(); calcola();
    });
    chips($("unita"), [["giorni", "giorni"], ["settimane", "settimane"]], function () { return S.unita; }, function (u) { S.unita = u; calcola(); });
    $("nota-modo").textContent = S.pert
      ? "Per ogni attività dai tre stime: o (ottimistica), m (più probabile), p (pessimistica). La colonna «attesa» è (o + 4m + p) ÷ 6, ed è quella che entra nel reticolo."
      : "Per ogni attività una sola durata, quella che pensi. Passa a «tre stime» quando non sei sicuro.";
  }
  $("aggiungi").onclick = function () {
    var usati = {}; S.righe.forEach(function (r) { usati[r.cod.trim()] = true; });
    var c = "", L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (var i = 0; i < L.length && !c; i++) if (!usati[L[i]]) c = L[i];
    if (!c) { var n = 1; while (usati["A" + n]) n++; c = "A" + n; }
    var ult = S.righe.length ? S.righe[S.righe.length - 1].cod.trim() : "";
    S.righe.push(riga(c, "", 1, ult, [1, 1, 1]));
    S.esempio = null; drawChips(); drawTabella(); calcola();
    var i2 = document.querySelectorAll(".att-row input.desc"); if (i2.length) i2[i2.length - 1].focus();
  };
  $("svuota").onclick = function () {
    S.righe = [riga("A", "", 1, "", [1, 1, 1])]; S.esempio = null; S.prima = null; $("novita").textContent = "";
    drawChips(); drawTabella(); calcola();
    var d = document.querySelector(".att-row input.desc"); if (d) d.focus();
  };
  var rt = null;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (ultimo) drawGantt(ultimo); }, 120); });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con l'esempio del panificio, porta la durata del back-end (E) da 5 a 7. La fine del progetto cambia? E con 9?",
      "Con 7 non cambia nulla: E aveva 3 giorni di slittamento e ne usa 2. Con 9 il ritardo è di 4 giorni, uno più del margine: il progetto passa da 17 a 18 giorni e il percorso critico diventa A-C-E-G-I. Un ritardo sposta la fine solo se supera lo slittamento."],
    ["Sempre nel panificio, accorcia il front-end (D) da 6 a 4, poi a 3, poi a 2. Ogni giorno tolto è un giorno guadagnato?",
      "Da 6 a 4 il progetto scende da 17 a 15; a 3 scende a 14, e ora i percorsi critici sono due (A-B-D-G-I e A-C-E-G-I). A 2 resta 14: comanda l'altro percorso. Accorciare un'attività critica (si chiama crashing, di solito aggiungendo persone) serve solo finché resta l'unica strada più lunga."],
    ["Accorcia un'attività che non è critica, per esempio il catalogo (F) del panificio. Cosa succede alla fine del progetto?",
      "Niente: la fine la decide il percorso più lungo, e F non ci sta. Cresce solo lo slittamento di F. Lavorare più in fretta su un'attività non critica non anticipa la consegna."],
    ["Apri «Organizzare la gita». Quanti percorsi critici ci sono? Perché proprio quelli?",
      "Due: A-B-E-F-H e A-C-F-H durano entrambi 12 giorni. I preventivi dei pullman più la scelta (4 + 1) durano quanto le autorizzazioni (5): le quote (F) aspettano tutti e due. Basta un giorno di ritardo su uno dei due rami per spostare la gita."],
    ["Nell'esempio «Torneo di calcetto» guarda la riga di C (palestra) nella tabella dei conti: slittamento totale 3, libero 2. Che differenza c'è?",
      "Lo slittamento libero (2) è quanto C può ritardare senza spostare nemmeno il calendario (D), che viene subito dopo. Lo slittamento totale (3) è quanto può ritardare senza spostare la fine del torneo, anche se intanto spinge in avanti D. Il margine di un ramo è condiviso: se lo usa C, D ne ha di meno."],
    ["Scrivi tra i predecessori di A una lettera che viene dopo, per esempio I nel panificio.",
      "Compare un messaggio: c'è un ciclo, A aspetta I che (passando per altre attività) aspetta A. Nessuna delle due potrebbe mai cominciare. Un reticolo vero non ha mai cicli: le frecce vanno solo in avanti nel tempo."],
    ["Passa a «tre stime (PERT)» con il panificio. Nel front-end (D) le stime sono 4, 5 e 12: perché la durata attesa è 6 e non 5?",
      "(4 + 4·5 + 12) ÷ 6 = 36 ÷ 6 = 6. La stima pessimistica è lontana, e tira la media verso l'alto. Pianificare con il solo valore più probabile porta a promettere date troppo ottimistiche. Guarda anche σ = (12 − 4) ÷ 6 ≈ 1,33: più o e p sono lontane, più la stima è incerta."],
    ["Sempre in PERT, prometti di finire entro 17 giorni, poi 19, poi 20. Come cambia la probabilità?",
      "17 è la durata attesa: circa 50%, una volta su due. Con 19 sei circa all'86%, con 20 circa al 95%. Il progetto ha σ ≈ 1,83 giorni: ogni σ di margine in più fa salire molto la probabilità, ma non si arriva mai al 100%. È per questo che chi pianifica bene promette con un po' di margine."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  carica("panificio");
  drawChips(); drawTabella(); calcola();
})();
