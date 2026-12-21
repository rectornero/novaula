/* Quanti fili in una squadra (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var SVGNS = "http://www.w3.org/2000/svg";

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
  function say(t) { $("msg").textContent = t || ""; }
  /* numeri all'italiana, al massimo una cifra decimale */
  function f1(x) {
    if (!isFinite(x)) return "mai";
    var r = Math.round(x * 10) / 10;
    return (Math.abs(r - Math.round(r)) < 1e-9 ? String(Math.round(r)) : r.toFixed(1).replace(".", ",")).replace("-", "−");
  }
  function bello(x) { // arrotonda verso l'alto a 1, 2, 2,5, 5 × 10^n
    if (x <= 0) return 1;
    var e = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), m = x / e;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e;
  }

  /* ---------- La squadra ---------- */
  var S = { n: 5, tipo: "tutti", s: 4, sel: null };

  function gruppi(n, s) { // sottosquadre il più possibile uguali, nessuna più grande di s
    var g = Math.ceil(n / s), base = Math.floor(n / g), extra = n % g, out = [];
    for (var i = 0; i < g; i++) out.push(base + (i < extra ? 1 : 0));
    return out;
  }
  function coppie(m) { return m * (m - 1) / 2; }
  function fili(n, tipo, s) {
    if (tipo === "tutti") return coppie(n);
    if (tipo === "capo") return Math.max(0, n - 1);
    var gr = gruppi(n, s), t = 0;
    gr.forEach(function (m) { t += coppie(m); });
    return t + coppie(gr.length);
  }

  /* costruisce persone e fili: serve per disegnare e per contare in modo indipendente dalla formula */
  function costruisci(n, tipo, s) {
    var P = [], E = [], i, j;
    if (tipo === "tutti") {
      for (i = 0; i < n; i++) P.push({ g: 0 });
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) E.push([i, j, ""]);
    } else if (tipo === "capo") {
      for (i = 0; i < n; i++) P.push({ g: i === 0 ? 0 : 1, capo: i === 0 });
      for (i = 1; i < n; i++) E.push([0, i, ""]);
    } else {
      var gr = gruppi(n, s), ref = [], k = 0;
      gr.forEach(function (m, gi) {
        var start = k;
        for (var a = 0; a < m; a++) P.push({ g: gi, capo: a === 0 && gr.length > 1 });
        for (var a2 = start; a2 < start + m; a2++) for (var b = a2 + 1; b < start + m; b++) E.push([a2, b, ""]);
        ref.push(start); k += m;
      });
      if (gr.length > 1) for (i = 0; i < ref.length; i++) for (j = i + 1; j < ref.length; j++) E.push([ref[i], ref[j], "ref"]);
    }
    return { P: P, E: E };
  }
  function analizza(R) {
    var n = R.P.length, adj = R.P.map(function () { return []; });
    R.E.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    var gmax = 0, diam = 0;
    adj.forEach(function (a) { gmax = Math.max(gmax, a.length); });
    for (var s0 = 0; s0 < n; s0++) { // la strada più lunga tra due persone, con una visita in ampiezza
      var d = R.P.map(function () { return -1; }), q = [s0]; d[s0] = 0;
      while (q.length) { var u = q.shift(); adj[u].forEach(function (v) { if (d[v] < 0) { d[v] = d[u] + 1; q.push(v); } }); }
      d.forEach(function (x) { if (x > diam) diam = x; });
    }
    return { adj: adj, gmax: gmax, diam: diam };
  }

  function drawRete() {
    var n = S.n, R = costruisci(n, S.tipo, S.s), A = analizza(R);
    var W = 400, c = W / 2, rag = 160, pos = [];
    var giro = S.tipo === "capo" ? n - 1 : n;
    var rn = Math.max(9, Math.min(20, 2 * Math.PI * rag / Math.max(giro, 1) / 2.6));
    R.P.forEach(function (p, i) {
      if (n === 1 || (S.tipo === "capo" && i === 0)) { pos.push([c, c]); return; }
      var k = S.tipo === "capo" ? i - 1 : i, a = -Math.PI / 2 + 2 * Math.PI * k / giro;
      pos.push([c + rag * Math.cos(a), c + rag * Math.sin(a)]);
    });
    var svg = sv("svg", { viewBox: "0 0 " + W + " " + W, role: "img", "aria-label": n + " persone e " + R.E.length + " fili di comunicazione" });
    R.E.forEach(function (e) {
      var cls = "filo" + (e[2] ? " " + e[2] : "");
      if (S.sel !== null && S.sel < n) cls += (e[0] === S.sel || e[1] === S.sel) ? " on" : " off";
      svg.appendChild(sv("line", { x1: pos[e[0]][0], y1: pos[e[0]][1], x2: pos[e[1]][0], y2: pos[e[1]][1], class: cls }));
    });
    R.P.forEach(function (p, i) {
      var g = sv("g", { class: "pers" + (p.capo ? " capo" : "") + (S.sel === i ? " sel" : ""), tabindex: "0", role: "button",
        "aria-label": "Persona " + (i + 1) + (p.capo ? (S.tipo === "capo" ? ", capo squadra" : ", referente") : "") + ": " + A.adj[i].length + " fili" });
      g.appendChild(sv("title", {}, "Persona " + (i + 1) + " · " + A.adj[i].length + " fili"));
      g.appendChild(sv("circle", { cx: pos[i][0], cy: pos[i][1], r: rn, class: "g" + (p.g % 7) }));
      g.appendChild(sv("text", { x: pos[i][0], y: pos[i][1] + 4.5, "text-anchor": "middle", style: rn < 12 ? "font-size:10px" : "" }, String(i + 1)));
      var pick = function () { scegli(i, A, p); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      svg.appendChild(g);
    });
    var box = $("rete"); box.textContent = ""; box.appendChild(svg);

    var lg = $("legenda-rete"); lg.textContent = "";
    if (S.tipo === "capo") lg.appendChild(el("span", {}, [el("i", { class: "rete-capo", "aria-hidden": "true" }), "capo squadra"]));
    if (S.tipo === "sotto" && gruppi(n, S.s).length > 1) {
      lg.appendChild(el("span", {}, [el("i", { class: "rete-capo", "aria-hidden": "true" }), "referente della sottosquadra"]));
      lg.appendChild(el("span", {}, [el("i", { class: "rete-ref", style: "width:22px;height:0;border-top:3px solid var(--coral);border-radius:0;background:none", "aria-hidden": "true" }), "fili tra referenti"]));
    }
    lg.appendChild(el("span", { class: "muted", text: "Tocca una persona per vedere i suoi fili." }));
    return { R: R, A: A };
  }

  function scegli(i, A, p) {
    S.sel = S.sel === i ? null : i;
    drawSquadra();
    if (S.sel === null) { say(""); return; }
    var k = A.adj[i].length;
    var ruolo = p.capo ? (S.tipo === "capo" ? " (il capo squadra)" : " (referente)") : "";
    say("La persona " + (i + 1) + ruolo + " ha " + k + (k === 1 ? " filo" : " fili") + ": deve tenersi aggiornata con " + k + (k === 1 ? " persona." : " persone."));
    var g = $("rete").querySelectorAll(".pers")[i]; if (g) g.focus();
  }

  function drawSquadra() {
    var n = S.n, info = drawRete(), tot = info.R.E.length, conto = $("conto");
    $("n-out").value = String(n); $("n-out").textContent = String(n);
    chips($("struttura"), [["tutti", "tutti con tutti"], ["capo", "con un capo squadra"], ["sotto", "a sottosquadre"]], function () { return S.tipo; }, function (t) { S.tipo = t; S.sel = null; say(""); drawSquadra(); drawCrescita(); });
    chips($("dim"), [[3, "3"], [4, "4"], [5, "5"], [6, "6"]], function () { return S.s; }, function (s) { S.s = s; S.sel = null; say(""); drawSquadra(); drawCrescita(); });
    $("riga-sotto").style.display = S.tipo === "sotto" ? "" : "none";

    conto.textContent = "";
    var gr = gruppi(n, S.s);
    if (S.tipo === "tutti") {
      conto.appendChild(document.createTextNode("canali = n × (n − 1) ÷ 2 = " + n + " × " + (n - 1) + " ÷ 2 = "));
      $("spiega-struttura").textContent = "Tutti parlano direttamente con tutti: nessun passaggio intermedio, ma ognuno deve seguire tutte le altre persone.";
    } else if (S.tipo === "capo") {
      conto.appendChild(document.createTextNode("canali = n − 1 = " + n + " − 1 = "));
      $("spiega-struttura").textContent = "Tutte le notizie passano dal capo squadra, al centro: ogni persona ha un solo filo, il capo ne ha uno con ciascuno.";
    } else {
      var parti = gr.map(function (m) { return String(coppie(m)); });
      conto.appendChild(document.createTextNode(gr.length === 1
        ? "una sola sottosquadra di " + n + ": " + n + " × " + (n - 1) + " ÷ 2 = "
        : "dentro le sottosquadre " + parti.join(" + ") + ", tra i " + gr.length + " referenti " + gr.length + " × " + (gr.length - 1) + " ÷ 2 = " + coppie(gr.length) + "; totale "));
      $("spiega-struttura").textContent = gr.length === 1
        ? "Con così poche persone basta una sottosquadra sola, e dentro tutti parlano con tutti."
        : "Le " + n + " persone sono divise in " + gr.length + " sottosquadre (" + gr.join(", ") + " persone). Dentro ogni sottosquadra tutti parlano con tutti; la prima persona di ognuna, il referente, parla anche con gli altri referenti.";
    }
    conto.appendChild(el("b", { text: String(tot) }));
    if (tot !== fili(n, S.tipo, S.s)) conto.appendChild(document.createTextNode(" (?)")); // controllo interno: disegno e formula devono coincidere

    var box = $("cifre"); box.textContent = "";
    var diam = n < 2 ? 0 : info.A.diam;
    [[String(n), "persone"], [String(tot), tot === 1 ? "filo in tutto" : "fili in tutto", true],
      [String(info.A.gmax), "fili della persona più carica"],
      [n < 2 ? "–" : String(diam), "passaggi al massimo perché una notizia arrivi da uno qualunque a un altro"]]
      .forEach(function (c) { box.appendChild(el("div", { class: c[2] ? "hl" : "" }, [el("b", { text: c[0] }), el("span", { text: c[1] })])); });
  }

  /* ---------- Grafici ---------- */
  function grafico(box, o) {
    // o: { xmin, xmax, ymax, xlab, ylab, serie: [{cls, pts:[[x,y]]}], vline, hline:{y,cls}, punti:[{x,y,cls}], xstep }
    var W = 640, H = 300, L = 56, Rm = 14, T = 14, B = 46, gw = W - L - Rm, gh = H - T - B;
    var X = function (x) { return L + (x - o.xmin) / (o.xmax - o.xmin) * gw; };
    var Y = function (y) { return T + gh - Math.min(y, o.ymax) / o.ymax * gh; };
    var svg = sv("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.aria });
    var ys = bello(o.ymax / 5);
    for (var y = 0; y <= o.ymax + 1e-9; y += ys) {
      svg.appendChild(sv("line", { x1: L, x2: L + gw, y1: Y(y), y2: Y(y), class: "gr" }));
      svg.appendChild(sv("text", { x: L - 8, y: Y(y) + 4, "text-anchor": "end", class: "tk" }, f1(y)));
    }
    var xs = o.xstep || bello((o.xmax - o.xmin) / 8);
    for (var x = o.xmin; x <= o.xmax + 1e-9; x += xs) svg.appendChild(sv("text", { x: X(x), y: T + gh + 18, "text-anchor": "middle", class: "tk" }, f1(x)));
    svg.appendChild(sv("line", { x1: L, x2: L + gw, y1: T + gh, y2: T + gh, class: "ax" }));
    svg.appendChild(sv("line", { x1: L, x2: L, y1: T, y2: T + gh, class: "ax" }));
    svg.appendChild(sv("text", { x: L + gw / 2, y: H - 6, "text-anchor": "middle", class: "tl" }, o.xlab));
    svg.appendChild(sv("text", { x: 14, y: T + gh / 2, "text-anchor": "middle", class: "tl", transform: "rotate(-90 14 " + (T + gh / 2) + ")" }, o.ylab));
    if (o.hline) svg.appendChild(sv("line", { x1: L, x2: L + gw, y1: Y(o.hline.y), y2: Y(o.hline.y), class: o.hline.cls }));
    if (o.vline !== undefined) svg.appendChild(sv("line", { x1: X(o.vline), x2: X(o.vline), y1: T, y2: T + gh, class: "mk" }));
    o.serie.forEach(function (s) {
      var d = "", su = false;
      s.pts.forEach(function (p) {
        if (!isFinite(p[1])) { su = false; return; }
        d += (su ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); su = true;
      });
      if (d) svg.appendChild(sv("path", { d: d, class: s.cls }));
    });
    (o.punti || []).forEach(function (p) { if (isFinite(p.y)) svg.appendChild(sv("circle", { cx: X(p.x), cy: Y(p.y), r: 6, class: "pt " + p.cls })); });
    box.textContent = ""; box.appendChild(svg);
  }
  function legenda(box, list) {
    box.textContent = "";
    list.forEach(function (l) { box.appendChild(el("span", {}, [el("i", { class: l[0], "aria-hidden": "true" }), l[1]])); });
  }

  function drawCrescita() {
    var serie = [["tutti", "l-tutti"], ["capo", "l-capo"], ["sotto", "l-sotto"]].map(function (t) {
      var pts = []; for (var n = 1; n <= 20; n++) pts.push([n, fili(n, t[0], S.s)]);
      return { cls: t[1], pts: pts };
    });
    grafico($("crescita"), {
      xmin: 1, xmax: 20, ymax: 200, xstep: 1, xlab: "persone nella squadra", ylab: "fili", serie: serie, vline: S.n,
      aria: "Grafico dei fili al crescere delle persone: tutti con tutti cresce molto più in fretta delle altre due strutture",
      punti: [{ x: S.n, y: fili(S.n, "tutti"), cls: "tutti" }, { x: S.n, y: fili(S.n, "capo"), cls: "capo" }, { x: S.n, y: fili(S.n, "sotto", S.s), cls: "sotto" }]
    });
    legenda($("legenda-crescita"), [["tutti", "tutti con tutti"], ["capo", "con un capo squadra"], ["sotto", "a sottosquadre (al massimo " + S.s + ")"]]);
    var n = S.n;
    $("salto").textContent = "Con " + n + " persone, tutti con tutti: " + fili(n, "tutti") + " fili. Se arriva la persona numero " + (n + 1) + ", deve parlare con le " + n + " che ci sono già: i fili diventano " + fili(n + 1, "tutti") + ", cioè " + n + " in più. Ogni nuova persona aggiunge più fili della precedente.";
  }

  /* ---------- Brooks ---------- */
  var B = { W: 120, n0: 4, ta: 15, k: 3, R: 10, f: 50, q: 20 };
  var LEVE = [
    ["W", "Lavoro totale", "giorni-persona", 20, 400, 10],
    ["n0", "Squadra all'inizio", "persone", 1, 10, 1],
    ["ta", "Giorno in cui arrivano i rinforzi", "0 = dall'inizio", 0, 60, 1],
    ["k", "Persone aggiunte", "i rinforzi", 0, 16, 1],
    ["R", "Giorni per imparare", "il nuovo non produce", 0, 30, 1],
    ["f", "Tempo per formare un nuovo", "% della giornata di un collega", 0, 100, 10],
    ["q", "Costo di ogni filo", "minuti al giorno a testa", 0, 60, 5]
  ];
  var GIORNATA = 480; // 8 ore di lavoro, in minuti

  function resa(n, q) { return Math.max(0, 1 - (n - 1) * q / GIORNATA); } // parte della giornata che resta per lavorare
  function fasi(p, k) {
    var n = p.n0 + k, r1 = p.n0 * resa(p.n0, p.q);
    if (k === 0) return [{ t0: 0, t1: Infinity, v: r1 }];
    var r2 = Math.max(0, p.n0 * resa(n, p.q) - k * p.f / 100), r3 = n * resa(n, p.q), F = [];
    if (p.ta > 0) F.push({ t0: 0, t1: p.ta, v: r1 });
    if (p.R > 0) F.push({ t0: p.ta, t1: p.ta + p.R, v: r2 });
    F.push({ t0: p.ta + p.R, t1: Infinity, v: r3 });
    return F;
  }
  function fine(p, k) {
    var F = fasi(p, k), fatto = 0;
    for (var i = 0; i < F.length; i++) {
      var dur = F[i].t1 - F[i].t0, cap = F[i].v * dur;
      if (fatto + cap >= p.W - 1e-9) return F[i].v > 0 ? F[i].t0 + (p.W - fatto) / F[i].v : Infinity;
      fatto += cap;
    }
    return Infinity;
  }
  function fattoAl(p, k, t) {
    var F = fasi(p, k), fatto = 0;
    for (var i = 0; i < F.length && F[i].t0 < t; i++) fatto += F[i].v * (Math.min(t, F[i].t1) - F[i].t0);
    return Math.min(fatto, p.W);
  }
  function carta(p, k) { // il conto «pulito»: niente fili, niente formazione
    if (p.W <= p.n0 * p.ta) return p.W / p.n0;
    return p.ta + (p.W - p.n0 * p.ta) / (p.n0 + k);
  }

  function drawLeve() {
    var box = $("leve"); box.textContent = "";
    LEVE.forEach(function (l) {
      var k = l[0];
      var rng = el("input", { type: "range", id: "b-" + k, min: l[3], max: l[4], step: l[5], value: B[k] });
      var out = el("output", { for: "b-" + k, id: "o-" + k, text: k === "f" ? B[k] + "%" : String(B[k]) });
      rng.addEventListener("input", function () { B[k] = Number(rng.value); out.textContent = k === "f" ? B[k] + "%" : String(B[k]); drawBrooks(); });
      box.appendChild(el("div", { class: "leva" }, [el("label", { for: "b-" + k }, [l[1], el("span", { text: l[2] })]), el("div", { class: "ctl" }, [rng, out])]));
    });
  }

  function drawBrooks() {
    var p = B, K = 16, base = fine(p, 0), cur = fine(p, p.k), best = 0, bestT = base;
    var mod = [], cart = [];
    for (var k = 0; k <= K; k++) {
      var t = fine(p, k); mod.push([k, t]); cart.push([k, carta(p, k)]);
      if (t < bestT - 1e-9) { bestT = t; best = k; }
    }
    var finiti = mod.concat(cart).map(function (x) { return x[1]; }).filter(isFinite);
    var ymax = bello(Math.min(Math.max.apply(null, finiti.concat([1])), isFinite(base) ? base * 3 : 1e9) * 1.08);

    var box = $("cifre-b"); box.textContent = "";
    var diff = cur - base;
    [[f1(base), "giorni per finire senza rinforzi"], [f1(cur), "giorni per finire con " + p.k + " in più", true],
      [isFinite(diff) ? (diff > 0.05 ? "+" : "") + f1(diff) : "–", diff > 0.05 ? "giorni di ritardo in più" : diff < -0.05 ? "giorni guadagnati" : "giorni di differenza"],
      [String(best), best === 0 ? "persone da aggiungere: nessun rinforzo fa finire prima" : "persone da aggiungere per finire prima (" + f1(bestT) + " giorni)"]]
      .forEach(function (c) { box.appendChild(el("div", { class: c[2] ? "hl" : "" }, [el("b", { text: c[0] }), el("span", { text: c[1] })])); });

    grafico($("curva"), {
      xmin: 0, xmax: K, ymax: ymax, xstep: 2, xlab: "persone aggiunte", ylab: "giorni per finire", vline: p.k,
      aria: "Giorni per finire il progetto al variare delle persone aggiunte",
      serie: [{ cls: "l-carta", pts: cart }, { cls: "l-mod", pts: mod }],
      hline: isFinite(base) ? { y: base, cls: "l-zero" } : null,
      punti: [{ x: p.k, y: cur, cls: "mod" }]
    });
    legenda($("legenda-curva"), [["mod", "il modello (fili e formazione)"], ["carta", "il conto sulla carta"], ["base", "senza aggiungere nessuno"]]);
    $("legenda-curva").lastChild.firstChild.style.borderTopStyle = "dotted";

    var tmax = Math.max(isFinite(base) ? base : 0, isFinite(cur) ? cur : 0, p.ta + p.R, 10) * 1.08;
    var a = [], b = [], STEP = 120;
    for (var i = 0; i <= STEP; i++) { var t = tmax * i / STEP; a.push([t, fattoAl(p, 0, t)]); b.push([t, fattoAl(p, p.k, t)]); }
    grafico($("cumulo"), {
      xmin: 0, xmax: tmax, ymax: bello(p.W * 1.05), xlab: "giorni dall'inizio", ylab: "giorni-persona fatti", vline: p.k > 0 ? p.ta : undefined,
      aria: "Lavoro fatto giorno per giorno, senza rinforzi e con i rinforzi",
      serie: [{ cls: "l-base", pts: a }, { cls: "l-mod", pts: b }], hline: { y: p.W, cls: "l-carta" }
    });
    legenda($("legenda-cumulo"), [["base", "senza rinforzi"], ["mod", "con " + p.k + " in più"], ["carta", "lavoro totale"]]);

    $("lettura").textContent = lettura(p, base, cur, best, bestT);
  }

  function lettura(p, base, cur, best, bestT) {
    var n = p.n0 + p.k, r1 = p.n0 * resa(p.n0, p.q);
    if (!isFinite(base)) return "Con questo costo dei fili la squadra passa tutta la giornata a parlarsi e non produce niente: il progetto non finisce mai. Abbassa il costo di ogni filo.";
    if (p.k === 0) return "Nessun rinforzo: la squadra di " + p.n0 + " produce " + f1(r1) + " giorni-persona al giorno (non " + p.n0 + ", per il tempo speso sui fili) e finisce dopo " + f1(base) + " giorni. Sposta «Persone aggiunte» per vedere che cosa cambia.";
    if (p.W <= r1 * p.ta) return "Il progetto finisce prima del giorno " + p.ta + ", quando i rinforzi non sono ancora arrivati: aggiungerli non cambia niente.";
    var F = fasi(p, p.k), r2 = p.R > 0 ? F[F.length - 2].v : null, r3 = F[F.length - 1].v;
    var t = (p.ta === 0 ? "Fin dall'inizio" : "Dal giorno " + p.ta) + " la squadra è di " + n + " persone e i fili diventano " + coppie(n) + " (prima erano " + coppie(p.n0) + "). ";
    if (r2 !== null) t += "Per " + p.R + " giorni i nuovi imparano: la squadra produce " + f1(r2) + " giorni-persona al giorno invece di " + f1(r1) + ". ";
    t += "Dopo ne produce " + f1(r3) + " al giorno. ";
    if (!isFinite(cur)) t += "Con tante persone e fili così costosi nessuno lavora più: il progetto non finisce. ";
    else if (cur > base + 0.05) t += "Risultato: si finisce " + f1(cur - base) + " giorni più tardi che senza rinforzi. È la legge di Brooks: il tempo perso a formare e a coordinare non si recupera prima della fine.";
    else if (cur < base - 0.05) t += "Risultato: si finisce " + f1(base - cur) + " giorni prima. Qui i rinforzi aiutano, perché resta abbastanza lavoro per recuperare il tempo speso a formarli.";
    else t += "Risultato: si finisce più o meno nello stesso giorno: tutto il lavoro in più se ne va in formazione e coordinamento.";
    if (best > 0 && isFinite(bestT) && best !== p.k) t += " Con questi numeri il giorno di fine più vicino si ottiene aggiungendo " + best + (best === 1 ? " persona." : " persone.");
    if (best === 0 && p.k > 0) t += " Con questi numeri nessun rinforzo fa finire prima.";
    return t;
  }

  /* ---------- Avvio e cose da provare ---------- */
  $("n").addEventListener("input", function () { S.n = Number($("n").value); S.sel = null; say(""); drawSquadra(); drawCrescita(); });

  var PROVE = [
    ["Con «tutti con tutti», porta la squadra da 5 a 7 persone.",
      "I fili passano da 10 a 21: due persone in più, undici fili in più. La sesta persona porta 5 fili nuovi, la settima 6. È l'esempio della lezione: il team del Panificio (5 persone) con i due titolari diventa un gruppo di 7, e per questo serve un piano di comunicazione."],
    ["Raddoppia la squadra: da 5 a 10 persone. I fili raddoppiano anche loro?",
      "No: da 10 a 45, più del quadruplo. Con n persone i fili sono circa n × n ÷ 2: crescono come il quadrato delle persone. Il doppio delle persone dà circa quattro volte i fili."],
    ["Scegli «con un capo squadra» e porta la squadra a 12. Poi tocca il capo, al centro, e una persona qualunque sul cerchio.",
      "I fili sono solo 11 (n − 1): il risparmio è enorme rispetto ai 66 di tutti con tutti. Ma il capo ne ha 11 tutti per sé, e ogni notizia tra due persone fa 2 passaggi: se il capo è assente o sommerso, tutto si ferma. Si dice che diventa un collo di bottiglia."],
    ["Scegli «a sottosquadre», 12 persone, al massimo 4 per sottosquadra. Confronta con 6 per sottosquadra.",
      "Con 4: tre sottosquadre da 4, cioè 6 + 6 + 6 fili dentro e 3 tra i referenti, 21 in tutto. Con 6: due sottosquadre da 6, 15 + 15 + 1 = 31. Sottosquadre più piccole vogliono dire meno fili, ma più referenti da mettere d'accordo, e una notizia può fare fino a 3 passaggi (persona, suo referente, altro referente, altra persona)."],
    ["Nella simulazione lascia i valori iniziali (120 giorni-persona, 4 persone, rinforzi al giorno 15) e prova ad aggiungere 1, 3, 8 persone.",
      "Ogni rinforzo fa finire più tardi: la curva rossa sta sempre sopra la riga «senza aggiungere nessuno». I nuovi per 10 giorni non producono, i colleghi perdono tempo a formarli e i fili aumentano. Il conto sulla carta (grigio) invece promette di finire prima: è l'errore che Brooks descrive."],
    ["Ora porta il giorno dei rinforzi a 0: le persone ci sono fin dall'inizio.",
      "La curva rossa scende, tocca un minimo e poi risale: qualche persona in più aiuta, troppe no. Con i valori iniziali il punto migliore è intorno a 8 persone aggiunte. Formare qualcuno all'inizio conviene perché c'è tutto il progetto per recuperare quel tempo; i fili però continuano a crescere, e oltre un certo numero costano più di quanto producono."],
    ["Torna al giorno 15 e porta il lavoro totale a 400 giorni-persona.",
      "Adesso i rinforzi fanno finire prima: il giorno 15 è ancora l'inizio di un progetto lungo, e il tempo speso a formare i nuovi si recupera. La legge di Brooks parla di progetti già in ritardo, vicini alla fine: lì il tempo per recuperare non c'è."],
    ["Metti a zero il costo di ogni filo, i giorni per imparare e il tempo per formare.",
      "La curva rossa si sovrappone a quella grigia del conto sulla carta: persone e giorni diventano intercambiabili. Succede solo se il lavoro si divide senza parlarsi e senza imparare niente, cosa che nei progetti veri quasi mai è vera. Brooks lo spiegava così: una gravidanza dura nove mesi, qualunque sia il numero delle persone incaricate."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  drawSquadra(); drawCrescita(); drawLeve(); drawBrooks();
})();
