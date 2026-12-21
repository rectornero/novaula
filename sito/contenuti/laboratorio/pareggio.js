/* Il punto di pareggio (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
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
  /* numeri all'italiana: 18 000 e 2,50 */
  function nf(x, dec) {
    if (!isFinite(x)) return "–";
    var neg = x < 0; x = Math.abs(x);
    var s = x.toFixed(dec || 0), p = s.split(".");
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
    return (neg && Number(s) !== 0 ? "−" : "") + p.join(",");
  }
  function q1(x) { return Math.abs(x - Math.round(x)) < 0.05 ? nf(x) : nf(x, 1); }
  function eur(x) { return (Math.abs(x - Math.round(x)) < 0.005 ? nf(x) : nf(x, 2)) + " €"; }
  function eurS(x) { return (x > 0 ? "+" : "") + eur(x); }
  function num(t) {
    t = String(t).trim().replace(/[\s\u00a0\u202f]/g, "");
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); // 18.000 scritto con il punto delle migliaia
    t = t.replace(",", ".");
    if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return NaN;
    return parseFloat(t);
  }
  function r2(x) { return Math.round(x * 100) / 100; }

  /* ---------- Esempi ---------- */
  var ESEMPI = {
    fixpoint: { nome: "FixPoint (riparazioni)", u: "riparazioni", u1: "riparazione",
      storia: "FixPoint ripara smartphone in un angolo di un negozio. Costi fissi all'anno: tecnico part-time, quota d'affitto, attrezzi, pubblicità. Per ogni riparazione: ricambio e materiale di consumo.",
      v: { cf: 18000, cv: 24, p: 60, q: 600 }, r: { cf: [0, 40000, 500], cv: [0, 120, 1], p: [0, 150, 1], q: [0, 1500, 10] } },
    merende: { nome: "Bancarella delle merende", u: "merende", u1: "merenda",
      storia: "Una classe vende merende all'open day. Costi fissi: noleggio del gazebo e permesso, 300 €. Per ogni merenda: pane, ripieno e tovagliolo.",
      v: { cf: 300, cv: 1.2, p: 2.5, q: 400 }, r: { cf: [0, 1000, 10], cv: [0, 5, 0.05], p: [0, 6, 0.1], q: [0, 1000, 10] } },
    ripetiqui: { nome: "RipetiQui (app di ripetizioni)", u: "lezioni", u1: "lezione",
      storia: "Un'app mette in contatto studenti e tutor e trattiene una commissione su ogni lezione prenotata. Costi fissi all'anno: server e dominio, più un compenso per i quattro soci. Il costo variabile per lezione è quasi zero.",
      v: { cf: 9500, cv: 0, p: 2.5, q: 2000 }, r: { cf: [0, 20000, 100], cv: [0, 5, 0.05], p: [0, 10, 0.1], q: [0, 10000, 50] } },
    appai: { nome: "App con assistente AI", u: "abbonamenti", u1: "abbonamento", m: true,
      storia: "Un'app in abbonamento a 5 € al mese usa un modello di intelligenza artificiale a consumo: ogni domanda degli utenti si paga. In media ogni abbonato costa 6 € al mese di richieste. Costi fissi: sviluppo e stipendi.",
      v: { cf: 12000, cv: 6, p: 5, q: 3000 }, r: { cf: [0, 40000, 500], cv: [0, 20, 0.5], p: [0, 20, 0.5], q: [0, 10000, 100] } }
  };
  var LEVE = [
    ["cf", "Costi fissi (CF)", "si pagano comunque", "€"],
    ["cv", "Costo variabile unitario (cv)", "per ogni unità", "€"],
    ["p", "Prezzo di vendita (p)", "per ogni unità", "€"],
    ["q", "Vendite previste (Q)", "quante unità pensi di vendere", ""]
  ];
  var S = { es: "fixpoint", v: {}, foto: null };

  function E() { return ESEMPI[S.es]; }
  function drawLeve() {
    var box = $("leve"); box.textContent = "";
    LEVE.forEach(function (l) {
      var k = l[0], R = E().r[k];
      var rng = el("input", { type: "range", id: "r-" + k, min: R[0], max: R[1], step: R[2], value: S.v[k], "aria-label": l[1] + " (cursore)" });
      var txt = el("input", { id: "n-" + k, inputmode: "decimal", autocomplete: "off", spellcheck: "false", value: k === "q" ? nf(S.v[k]) : vfmt(S.v[k]) });
      var wrap = el("div", { class: "val" }, [txt, el("i", { text: l[3] })]);
      rng.addEventListener("input", function () { S.v[k] = Number(rng.value); txt.value = k === "q" ? nf(S.v[k]) : vfmt(S.v[k]); wrap.classList.remove("bad"); say(""); draw(); });
      txt.addEventListener("input", function () {
        var n = num(txt.value);
        if (isNaN(n)) { wrap.classList.add("bad"); say(txt.value.trim() === "" ? "" : "Qui va un numero, zero o più (per esempio 18000 oppure 2,50).", true); return; }
        wrap.classList.remove("bad"); say("");
        S.v[k] = k === "q" ? Math.round(n) : n; rng.value = S.v[k]; draw();
      });
      txt.addEventListener("blur", function () { if (!wrap.classList.contains("bad")) txt.value = k === "q" ? nf(S.v[k]) : vfmt(S.v[k]); });
      box.appendChild(el("div", { class: "leva" }, [
        el("label", { for: "n-" + k }, [l[1], el("span", { text: k === "q" ? "quante " + E().u + " pensi di vendere" : l[2] })]),
        el("div", { class: "ctl" }, [rng, wrap])
      ]));
    });
  }
  function vfmt(x) { return Math.abs(x - Math.round(x)) < 0.005 ? nf(x) : nf(x, 2); }
  function syncLeve() {
    LEVE.forEach(function (l) { var k = l[0]; $("r-" + k).value = S.v[k]; $("n-" + k).value = k === "q" ? nf(S.v[k]) : vfmt(S.v[k]); $("n-" + k).parentNode.classList.remove("bad"); });
  }
  function say(t, warn) { var m = $("msg"); m.textContent = t || ""; m.className = "msg" + (warn ? " warn" : ""); }

  /* ---------- Conti ---------- */
  function conti(v) {
    var mc = v.p - v.cv, c = { mc: mc };
    if (mc > EPS) { c.q = v.cf / mc; c.qi = Math.ceil(c.q - 1e-9); c.fat = v.p * c.q; }
    else { c.q = Infinity; c.qi = Infinity; c.fat = Infinity; }
    c.rt = function (q) { return v.p * q; };
    c.ct = function (q) { return v.cf + v.cv * q; };
    c.ut = function (q) { return mc * q - v.cf; };
    return c;
  }
  function bello(x) { // arrotonda verso l'alto a 1, 2, 2,5, 5 × 10^n
    if (x <= 0) return 1;
    var e = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), m = x / e;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e;
  }

  /* ---------- Disegno ---------- */
  function draw() {
    var v = S.v, c = conti(v), u = E().u;
    drawCifre(v, c, u);
    drawChart(v, c, u);
    drawBarra(v, c, u);
    drawConto(v, c, u);
  }

  function cifra(box, val, lab, hl, prima) {
    var d = el("div", { class: hl ? "hl" : "" }, [el("b", { text: val }), el("span", { text: lab })]);
    if (prima !== undefined && prima !== val) d.appendChild(el("span", { class: "prima", text: "prima: " + prima }));
    box.appendChild(d);
  }
  function testoQ(c) { return !isFinite(c.q) ? "mai" : Math.abs(c.q - c.qi) < 1e-9 ? nf(c.qi) : nf(c.q, 1) + " → " + nf(c.qi); }
  function drawCifre(v, c, u) {
    var box = $("cifre"); box.textContent = "";
    var g = S.foto ? conti(S.foto) : null;
    cifra(box, eur(c.mc), "margine di contribuzione per " + E().u1 + " (p − cv)", false, g ? eur(g.mc) : undefined);
    cifra(box, testoQ(c), u + " per il pareggio (Q*)", true, g ? testoQ(g) : undefined);
    cifra(box, isFinite(c.fat) ? eur(Math.round(c.fat)) : "mai", "fatturato di pareggio (p × Q*)", false, g ? (isFinite(g.fat) ? eur(Math.round(g.fat)) : "mai") : undefined);
    var ut = c.ut(v.q);
    cifra(box, eurS(Math.round(ut * 100) / 100), (ut < -EPS ? "perdita" : "utile") + " con " + nf(v.q) + " " + u, false, g ? eurS(r2(g.ut(v.q))) : undefined);
    var ms = !isFinite(c.q) || v.q <= 0 ? "nessuno" : c.q > v.q + EPS ? "nessuno" : nf((v.q - c.q) / v.q * 100, 1) + "%";
    cifra(box, ms, "margine di sicurezza: (Q − Q*) ÷ Q", false);
    cifra(box, v.q > 0 ? eur(r2(c.ct(v.q) / v.q)) : "–", "costo medio per " + E().u1 + " con " + nf(v.q) + " " + u + " (CT ÷ Q)", false);
    // spiegazioni dei casi speciali
    var spec = "";
    if (c.mc < -EPS) spec = "Il prezzo (" + eur(v.p) + ") è più basso del costo variabile (" + eur(v.cv) + "): ogni " + E().u1 + (E().m ? " venduto" : " venduta") + " fa perdere " + eur(r2(-c.mc)) + ". Più vendi, più perdi: il pareggio non arriva mai. Si esce solo alzando il prezzo sopra il costo variabile o abbassando il costo variabile.";
    else if (c.mc <= EPS) spec = "Il prezzo è uguale al costo variabile: ogni vendita non lascia niente per pagare i costi fissi. La perdita resta sempre " + eur(v.cf) + ", qualunque cosa vendi: il pareggio non arriva mai.";
    else if (v.cf <= EPS) spec = "Senza costi fissi ogni vendita è subito utile: il pareggio è a 0 " + u + ".";
    if ($("msg").dataset.whatif === "1") { if (spec) say($("msg").textContent + " " + spec, c.mc <= EPS); }
    else say(spec, c.mc <= EPS);
    $("msg").dataset.whatif = "";
  }

  var G = null; // geometria del grafico, per leggere il dito
  function drawChart(v, c, u) {
    var box = $("chart");
    var W = Math.max(300, box.clientWidth || 600), H = Math.round(Math.min(420, Math.max(250, W * 0.6)));
    var L = 66, Rm = 14, T = 16, B = 44;
    var g = S.foto ? conti(S.foto) : null;
    var xm = [10, v.q * 1.25];
    if (isFinite(c.q)) xm.push(c.q * 2); else xm.push(v.q * 1.5, 100);
    if (g && isFinite(g.q)) xm.push(g.q * 1.3);
    var X1 = bello(Math.max.apply(null, xm));
    var ym = [v.cf, c.rt(X1), c.ct(X1), 10];
    if (g) ym.push(S.foto.cf, g.rt(X1), g.ct(X1));
    var Y1 = bello(Math.max.apply(null, ym) * 1.04);
    var sx = function (q) { return L + q / X1 * (W - L - Rm); }, sy = function (y) { return T + (1 - y / Y1) * (H - T - B); };
    G = { L: L, W: W, Rm: Rm, X1: X1, scala: (W - L - Rm) / X1, box: box };
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Diagramma di redditività: ricavi totali e costi totali al variare delle " + u + ". " + (isFinite(c.q) ? "Le rette si incrociano a " + nf(c.qi) + " " + u + "." : "Le rette non si incrociano mai.") });
    // griglia e assi
    var NT = W < 460 ? 4 : 5;
    for (var i = 0; i <= NT; i++) {
      var yv = Y1 * i / NT, xv = X1 * i / NT;
      svg.appendChild(sv("line", { class: "gr", x1: L, y1: sy(yv), x2: W - Rm, y2: sy(yv) }));
      svg.appendChild(sv("text", { class: "tk", x: L - 6, y: sy(yv) + 4, "text-anchor": "end" }, nf(yv, yv % 1 ? 1 : 0)));
      svg.appendChild(sv("text", { class: "tk", x: sx(xv), y: H - B + 16, "text-anchor": i === 0 ? "start" : i === NT ? "end" : "middle" }, nf(xv, xv % 1 ? 1 : 0)));
    }
    svg.appendChild(sv("text", { class: "tl", x: (L + W - Rm) / 2, y: H - 6, "text-anchor": "middle" }, u + (E().m ? " venduti" : " vendute")));
    svg.appendChild(sv("text", { class: "tl", x: 12, y: T + 2, transform: "rotate(-90 12 " + (T + 2) + ")", "text-anchor": "end" }, "euro"));
    // aree di perdita e utile
    var clipY = function (y) { return Math.max(T, Math.min(H - B, y)); };
    if (isFinite(c.q)) {
      var xq = Math.min(c.q, X1);
      svg.appendChild(sv("polygon", { class: "ar-loss", points: [[sx(0), sy(0)], [sx(0), clipY(sy(v.cf))], [sx(xq), clipY(sy(c.ct(xq)))], [sx(xq), clipY(sy(c.rt(xq)))]].join(" ") }));
      if (c.q < X1) svg.appendChild(sv("polygon", { class: "ar-prof", points: [[sx(c.q), sy(c.rt(c.q))], [sx(X1), clipY(sy(c.rt(X1)))], [sx(X1), clipY(sy(c.ct(X1)))]].join(" ") }));
      var xa = c.q * 0.35, ya = (c.ct(xa) + c.rt(xa)) / 2;
      if (sx(c.q) - sx(0) > 70 && sy(c.rt(xa)) - sy(c.ct(xa)) > 30) svg.appendChild(sv("text", { class: "area-t", x: sx(xa), y: sy(ya) + 4, "text-anchor": "middle", fill: "var(--coral)" }, "perdita"));
      var xb = c.q + (X1 - c.q) * 0.75, yb = (c.ct(xb) + c.rt(xb)) / 2;
      if (c.q < X1 * 0.7 && sy(c.ct(xb)) - sy(c.rt(xb)) > 30) svg.appendChild(sv("text", { class: "area-t", x: sx(xb), y: sy(yb) + 4, "text-anchor": "middle", fill: "var(--ok)" }, "utile"));
    } else {
      svg.appendChild(sv("polygon", { class: "ar-loss", points: [[sx(0), sy(0)], [sx(0), clipY(sy(v.cf))], [sx(X1), clipY(sy(c.ct(X1)))], [sx(X1), clipY(sy(c.rt(X1)))]].join(" ") }));
      svg.appendChild(sv("text", { class: "area-t", x: sx(X1 * 0.3), y: sy((c.ct(X1 * 0.3) + c.rt(X1 * 0.3)) / 2) + 4, "text-anchor": "middle", fill: "var(--coral)" }, "sempre perdita"));
    }
    // rette ricordate
    function retta(cls, f, extra) {
      var a = { class: cls, x1: sx(0), y1: sy(f(0)), x2: sx(X1), y2: sy(f(X1)) };
      for (var k in extra || {}) a[k] = extra[k];
      svg.appendChild(sv("line", a));
    }
    var clip = sv("clipPath", { id: "cp" }); clip.appendChild(sv("rect", { x: L, y: T, width: W - L - Rm, height: H - T - B }));
    var defs = sv("defs"); defs.appendChild(clip); svg.appendChild(defs);
    var lines = sv("g", { "clip-path": "url(#cp)" }); var appendTo = svg; svg = lines;
    if (g) {
      retta("gh", g.rt, { stroke: "var(--ok)" });
      retta("gh", g.ct, { stroke: "var(--coral)" });
    }
    retta("lf", function () { return v.cf; });
    retta("lc", c.ct);
    retta("lr", c.rt);
    svg = appendTo; svg.appendChild(lines);
    svg.appendChild(sv("line", { class: "ax", x1: L, y1: H - B, x2: W - Rm, y2: H - B }));
    svg.appendChild(sv("line", { class: "ax", x1: L, y1: T, x2: L, y2: H - B }));
    if (g && isFinite(g.q) && g.q <= X1) svg.appendChild(sv("circle", { cx: sx(g.q), cy: sy(g.rt(g.q)), r: 5, fill: "none", stroke: "var(--muted)", "stroke-width": 2, "stroke-dasharray": "2 2" }));
    // vendite previste
    var xq2 = Math.min(v.q, X1), yr = c.rt(xq2), yc = c.ct(xq2), ut = yr - yc;
    svg.appendChild(sv("line", { class: "ql", x1: sx(xq2), y1: T, x2: sx(xq2), y2: H - B }));
    svg.appendChild(sv("line", { class: "qseg", x1: sx(xq2), y1: clipY(sy(yr)), x2: sx(xq2), y2: clipY(sy(yc)), stroke: ut >= 0 ? "var(--ok)" : "var(--coral)" }));
    svg.appendChild(sv("circle", { class: "qp", cx: sx(xq2), cy: clipY(sy(yr)), r: 5, fill: "var(--ok)" }));
    svg.appendChild(sv("circle", { class: "qp", cx: sx(xq2), cy: clipY(sy(yc)), r: 5, fill: "var(--coral)" }));
    var lt = $("lettura"); lt.textContent = "";
    lt.appendChild(el("b", { text: "Con " + nf(v.q) + " " + u + ": " }));
    lt.appendChild(document.createTextNode("ricavi " + eur(r2(c.rt(v.q))) + ", costi " + eur(r2(c.ct(v.q))) + ", "));
    lt.appendChild(el("b", { class: ut >= 0 ? "pos" : "neg", text: (ut >= 0 ? "utile " : "perdita ") + eur(Math.abs(r2(c.ut(v.q)))) }));
    lt.appendChild(document.createTextNode(v.q > X1 ? " (oltre il bordo del diagramma)." : "."));
    // punto di pareggio
    if (isFinite(c.q) && c.q <= X1) {
      svg.appendChild(sv("line", { class: "bepl", x1: sx(c.q), y1: sy(c.rt(c.q)), x2: sx(c.q), y2: H - B }));
      svg.appendChild(sv("circle", { class: "bep", cx: sx(c.q), cy: sy(c.rt(c.q)), r: 7 }));
      var lab = "Q* = " + nf(c.qi), lx = sx(c.q) - 10, anc = "end";
      if (lx - lab.length * 7.5 < L + 4) { lx = sx(c.q) + 12; anc = "start"; }
      svg.appendChild(sv("text", { class: "bept", x: lx, y: Math.max(T + 12, sy(c.rt(c.q)) - 12), "text-anchor": anc }, lab));
    }
    box.textContent = ""; box.appendChild(svg);
    $("leg-gh").hidden = !S.foto;
  }

  function drawBarra(v, c, u) {
    var b = $("barra"); b.textContent = "";
    var t = $("mc-testo"); t.textContent = "";
    if (v.p <= EPS && v.cv <= EPS) { t.textContent = "Prezzo e costo variabile sono zero: non c'è niente da dividere."; return; }
    if (c.mc > EPS) {
      b.appendChild(el("div", { class: "cv", style: "flex:0 0 " + (v.cv / v.p * 100) + "%", text: v.cv > 0 ? "cv " + eur(v.cv) : "" }));
      b.appendChild(el("div", { class: "mc", style: "flex:1 1 0", text: "mc " + eur(r2(c.mc)) }));
      t.textContent = "Su " + eur(v.p) + " di prezzo, " + eur(v.cv) + " servono a pagare " + (E().m ? "quel " : "quella ") + E().u1 + " (il costo variabile). Restano " + eur(r2(c.mc)) + ": il margine di contribuzione. " +
        (isFinite(c.q) && v.cf > 0 ? "Per pagare " + eur(v.cf) + " di costi fissi servono " + eur(v.cf) + " ÷ " + eur(r2(c.mc)) + " = " + nf(c.q, Math.abs(c.q - Math.round(c.q)) < 1e-9 ? 0 : 1) + " " + u + (Math.abs(c.q - c.qi) > 1e-9 ? ", cioè " + nf(c.qi) + ": si arrotonda per eccesso, perché con " + nf(c.qi - 1) + " c'è ancora una piccola perdita" : "") + ". " : "") +
        "Dopo il pareggio, ogni " + E().u1 + " in più fa salire l'utile di " + eur(r2(c.mc)) + ".";
    } else {
      b.appendChild(el("div", { class: "cv", style: "flex:0 0 " + (v.cv > 0 ? (v.p / v.cv * 100) : 100) + "%", text: "prezzo " + eur(v.p) }));
      if (c.mc < -EPS) b.appendChild(el("div", { class: "neg", style: "flex:1 1 0", text: "mancano " + eur(r2(-c.mc)) }));
      t.textContent = "Il costo variabile (" + eur(v.cv) + ") " + (c.mc < -EPS ? "supera" : "è uguale a") + " il prezzo (" + eur(v.p) + "): il margine di contribuzione è " + eur(r2(c.mc)) + ". Nessuna quantità di vendite potrà pagare i costi fissi.";
    }
  }

  function drawConto(v, c, u) {
    var tb = $("conto"); tb.textContent = "";
    var qs = [0, v.q];
    if (isFinite(c.q)) { qs.push(Math.round(c.q / 2), c.qi, c.qi * 2); if (c.qi > 0) qs.push(c.qi - 1); }
    else qs.push(Math.round(v.q / 2), v.q * 2);
    qs = qs.filter(function (q, i) { return q >= 0 && qs.indexOf(q) === i; }).sort(function (a, b) { return a - b; });
    tb.appendChild(el("thead", null, [el("tr", null, ["Q (" + u + ")", "RT", "CT", "Utile", "Costo medio"].map(function (h) { return el("th", { scope: "col", text: h }); }))]));
    var body = el("tbody");
    qs.forEach(function (q) {
      var ut = r2(c.ut(q));
      var nota = q === v.q ? " ← previste" : isFinite(c.q) && q === c.qi ? " ← pareggio" : "";
      body.appendChild(el("tr", { class: q === v.q ? "cur" : "" }, [
        el("td", { text: nf(q) + nota }), el("td", { text: eur(r2(c.rt(q))) }), el("td", { text: eur(r2(c.ct(q))) }),
        el("td", { class: ut > EPS ? "pos" : ut < -EPS ? "neg" : "", text: eurS(ut) }),
        el("td", { text: q > 0 ? eur(r2(c.ct(q) / q)) : "–" })
      ]));
    });
    tb.appendChild(body);
  }

  /* ---------- Il dito sul grafico ---------- */
  var tocco = false;
  function leggiDito(ev) {
    if (!G) return;
    var r = G.box.getBoundingClientRect(), x = (ev.clientX - r.left) * (G.W / r.width);
    var q = (x - G.L) / G.scala;
    var passo = E().r.q[2];
    q = Math.max(0, Math.min(G.X1, Math.round(q / passo) * passo));
    if (q !== S.v.q) { S.v.q = q; $("r-q").value = q; $("n-q").value = nf(q); draw(); }
  }
  $("chart").addEventListener("pointerdown", function (ev) { tocco = true; try { $("chart").setPointerCapture(ev.pointerId); } catch (e) {} leggiDito(ev); });
  $("chart").addEventListener("pointermove", function (ev) { if (tocco) leggiDito(ev); });
  ["pointerup", "pointercancel"].forEach(function (t) { $("chart").addEventListener(t, function () { tocco = false; }); });

  /* ---------- E se… ---------- */
  function cambia(k, f, nome) {
    var prima = { cf: S.v.cf, cv: S.v.cv, p: S.v.p, q: S.v.q }, c0 = conti(prima);
    S.foto = prima;
    S.v[k] = r2(f(S.v[k]));
    syncLeve();
    var c1 = conti(S.v);
    var t = nome + " da " + eur(prima[k]) + " a " + eur(S.v[k]) + ". ";
    if (k !== "cf") t += "Il margine di contribuzione passa da " + eur(r2(c0.mc)) + " a " + eur(r2(c1.mc)) + ". ";
    t += "Pareggio: da " + testoQ(c0) + " a " + testoQ(c1) + " " + E().u + ". Le rette puntinate sono quelle di prima.";
    $("msg").dataset.whatif = "1";
    say(t, c1.mc <= EPS);
    draw();
  }
  $("w-p-su").onclick = function () { cambia("p", function (x) { return x * 1.1; }, "Prezzo"); };
  $("w-p-giu").onclick = function () { cambia("p", function (x) { return x * 0.9; }, "Prezzo"); };
  $("w-cf").onclick = function () { cambia("cf", function (x) { return x * 0.9; }, "Costi fissi"); };
  $("w-cv").onclick = function () { cambia("cv", function (x) { return x * 1.1; }, "Costo variabile"); };
  $("w-foto").onclick = function () { S.foto = { cf: S.v.cf, cv: S.v.cv, p: S.v.p, q: S.v.q }; $("msg").dataset.whatif = "1"; say("Ho ricordato le rette di adesso: ora muovi i cursori e confronta."); draw(); };
  $("w-via").onclick = function () { S.foto = null; say(""); draw(); };
  $("w-reset").onclick = function () { carica(S.es); };

  function carica(k) {
    S.es = k; S.foto = null;
    var v = ESEMPI[k].v; S.v = { cf: v.cf, cv: v.cv, p: v.p, q: v.q };
    $("storia").textContent = ESEMPI[k].storia;
    chipsEsempi(); drawLeve(); say(""); draw();
  }
  function chipsEsempi() {
    var box = $("esempi"); box.textContent = "";
    Object.keys(ESEMPI).forEach(function (k) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(S.es === k), text: ESEMPI[k].nome });
      b.onclick = function () { carica(k); };
      box.appendChild(b);
    });
  }
  var rt = null;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { drawChart(S.v, conti(S.v), E().u); }, 120); });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con FixPoint, leggi sul diagramma dove si incrociano le due rette. Perché la retta dei costi non parte da zero?",
      "Si incrociano a 500 riparazioni e 30 000 €. La retta dei costi parte da 18 000 € perché i costi fissi si pagano anche con zero riparazioni; quella dei ricavi parte da zero, perché senza vendite non si incassa niente. La pendenza dei ricavi è il prezzo (60 €), quella dei costi è il costo variabile (24 €): più le due pendenze sono distanti, prima si incrociano."],
    ["Sempre con FixPoint, metti le vendite previste a 200 e poi a 800. Che cosa noti sull'utile?",
      "A 200 la perdita è 10 800 €, a 800 l'utile è 10 800 €: stessi numeri, segno opposto, perché 200 e 800 sono alla stessa distanza (300) dal pareggio. Ogni riparazione oltre il pareggio porta 36 € di utile, ogni riparazione che manca costa 36 € di perdita."],
    ["Premi «prezzo −10%» con FixPoint. Uno sconto del 10% sembra piccolo: che cosa succede al pareggio?",
      "Il prezzo scende da 60 a 54 €, ma il margine scende da 36 a 30 €: un sesto in meno. Il pareggio sale da 500 a 600 riparazioni, proprio le vendite previste, e l'utile si azzera. Lo sconto toglie euro al margine, non al prezzo: per questo pesa molto più di quanto sembra."],
    ["Confronta «costi fissi −10%» e «costo variabile +10%» con FixPoint. Quale sposta di più il pareggio?",
      "I costi fissi a 16 200 € portano il pareggio a 450. Il costo variabile a 26,40 € abbassa il margine a 33,60 € e porta il pareggio a 535,7, cioè 536. Dipende sempre da quanto è grande il margine rispetto al costo variabile: qui un ritocco ai ricambi pesa quasi quanto un taglio ai costi fissi."],
    ["Apri «App con assistente AI». Le rette si incrociano? Prova ad aumentare le vendite previste.",
      "No: il prezzo (5 €) è più basso del costo variabile (6 €), quindi ogni abbonato fa perdere 1 € al mese. Più abbonati, più perdita: le rette si allontanano invece di incrociarsi. Un'app che paga ogni richiesta a un servizio esterno deve far pagare all'utente più di quanto costano le sue richieste, altrimenti il pareggio non arriva mai."],
    ["Con RipetiQui il costo variabile è zero. Che forma ha la parte «Dove va il prezzo»? E dove sta il pareggio?",
      "Tutto il prezzo (la commissione di 2,50 €) è margine di contribuzione: Q* = 9 500 ÷ 2,50 = 3 800 lezioni. Nel software spesso è così: costi fissi alti (sviluppo, stipendi) e costo per ogni copia o vendita quasi zero. Dopo il pareggio quasi ogni euro incassato è utile, ma prima ce ne vogliono tanti."],
    ["Con la bancarella delle merende, guarda il pareggio: 230,8 merende. Perché lo strumento dice 231?",
      "Non si vendono pezzi di merenda: con 230 merende i margini sommati (230 × 1,30 = 299 €) non coprono ancora i 300 € di costi fissi, resta 1 € di perdita. Il pareggio si arrotonda sempre per eccesso, al numero intero successivo."],
    ["Premi «📌 Ricorda queste rette», poi muovi a piacere prezzo e costi. Riesci a ritrovare lo stesso pareggio con numeri diversi?",
      "Sì: il pareggio dipende solo da costi fissi e margine. Se raddoppi i costi fissi e anche il margine, Q* resta uguale. Le rette però cambiano: con un margine più grande, dopo il pareggio l'utile cresce più in fretta, e prima la perdita scende più in fretta. Stesso pareggio non vuol dire stesso rischio."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  carica("fixpoint");
})();
