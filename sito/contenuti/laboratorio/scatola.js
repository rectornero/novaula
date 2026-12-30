/* La scatola del CSS (Laboratorio Novaula). Nessuna rete, nessun salvataggio.
   Gli stili della demo vengono solo da valori scelti con cursori e pulsanti: niente CSS scritto a mano. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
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
  function nf(x) {
    if (Math.abs(x - Math.round(x)) < 0.05) return String(Math.round(x)).replace("-", "−");
    return x.toFixed(1).replace(".", ",").replace("-", "−");
  }
  function px(v) { return v === 0 ? "0" : v + "px"; }

  /* Cursore + casella per un numero intero. */
  function leva(box, id, lab, hint, min, max, get, set) {
    var r = el("input", { type: "range", id: "r-" + id, min: min, max: max, step: 1, "aria-label": lab + " (cursore)" });
    var n = el("input", { id: "n-" + id, inputmode: "numeric", autocomplete: "off", spellcheck: "false" });
    var val = el("div", { class: "val" }, [n, el("i", { text: "px" })]);
    box.appendChild(el("div", { class: "leva" }, [el("label", { for: "n-" + id }, [lab, hint ? el("span", { text: hint }) : null]), el("div", { class: "ctl" }, [r, val])]));
    r.addEventListener("input", function () { set(parseInt(r.value, 10)); n.value = r.value; val.classList.remove("bad"); });
    n.addEventListener("input", function () {
      var t = n.value.trim();
      if (!/^\d+$/.test(t) || +t < min || +t > max) { val.classList.toggle("bad", t !== ""); return; }
      val.classList.remove("bad"); r.value = t; set(parseInt(t, 10));
    });
    n.addEventListener("blur", function () { n.value = String(get()); val.classList.remove("bad"); });
    return function () { r.value = String(get()); if (document.activeElement !== n) n.value = String(get()); };
  }

  function copia(pre, out) {
    var testo = pre.textContent;
    var fatto = function () { out.textContent = "Copiata: incollala nel tuo foglio di stile."; };
    var aMano = function () {
      var rg = document.createRange(); rg.selectNodeContents(pre);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
      out.textContent = "Il testo è selezionato: copialo con Ctrl+C (o tieni premuto e scegli Copia).";
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(testo).then(fatto, aMano);
    else aMano();
  }

  /* ================= 1. Box model ================= */
  var B = { w: 300, h: 120, p: 20, b: 5, m: 20, bs: "content-box" };
  var B_ES = [
    ["lez", "L'esempio della lezione", { w: 300, h: 120, p: 20, b: 5, m: 20, bs: "content-box" }],
    ["bottone", "Un pulsante", { w: 120, h: 24, p: 10, b: 2, m: 8, bs: "content-box" }],
    ["stretta", "Border-box troppo stretta", { w: 40, h: 40, p: 30, b: 5, m: 10, bs: "border-box" }]
  ];
  var bEs = "lez";
  var bSync = [];
  [["w", "width", "larghezza", 0, 400], ["h", "height", "altezza", 0, 250], ["p", "padding", "su tutti i lati", 0, 60],
    ["b", "border", "spessore della cornice", 0, 30], ["m", "margin", "su tutti i lati", 0, 60]].forEach(function (d) {
    bSync.push(leva($("b-leve"), "b" + d[0], d[1], d[2], d[3], d[4], function () { return B[d[0]]; }, function (v) { B[d[0]] = v; bEs = ""; drawBox(); }));
  });

  function misure() {
    var pb = 2 * B.p + 2 * B.b, cb = B.bs === "content-box";
    return {
      pb: pb,
      cw: cb ? B.w : Math.max(0, B.w - pb), ch: cb ? B.h : Math.max(0, B.h - pb),
      vw: cb ? B.w + pb : Math.max(B.w, pb), vh: cb ? B.h + pb : Math.max(B.h, pb),
      // le due modalità, per la tabella
      cbW: B.w + pb, cbH: B.h + pb, bbW: Math.max(B.w, pb), bbH: Math.max(B.h, pb),
      bbCW: Math.max(0, B.w - pb), bbCH: Math.max(0, B.h - pb)
    };
  }

  function strato(cls, nome, v, inner) {
    var z = v === 0 ? " zero" : "";
    return el("div", { class: "ly " + cls + z }, [
      el("span", { class: "nome", text: nome }),
      el("span", { class: "n t", text: String(v) }), el("span", { class: "n l", text: String(v) }),
      inner, el("span", { class: "n r", text: String(v) }), el("span", { class: "n b", text: String(v) })
    ]);
  }
  function drawSchema(M) {
    var box = $("schema"); box.textContent = "";
    var c = el("div", { class: "c in" }, [nf(M.cw) + " × " + nf(M.ch)]);
    var p = strato("p", "padding", B.p, c); p.classList.add("in");
    var bo = strato("bo", "border", B.b, p); bo.classList.add("in");
    box.appendChild(strato("m", "margin", B.m, bo));
    box.setAttribute("aria-label", "Schema: contenuto " + nf(M.cw) + " per " + nf(M.ch) + ", padding " + B.p + ", bordo " + B.b + ", margine " + B.m + ".");
    box.setAttribute("role", "img");
  }

  function drawConti(M) {
    var t = $("conti"); t.textContent = "";
    var cb = B.bs === "content-box";
    t.appendChild(el("tr", null, [el("th", { scope: "col", text: "Misura (px)" }), el("th", { scope: "col", class: cb ? "on" : "", text: "content-box" }), el("th", { scope: "col", class: cb ? "" : "on", text: "border-box" })]));
    var P = B.p, Bo = B.b, Mg = B.m;
    var riga = function (nome, a, fa, b, fb) {
      t.appendChild(el("tr", null, [el("td", { text: nome }),
        el("td", { class: cb ? "on" : "" }, [el("b", { text: nf(a) }), el("span", { class: "f", text: fa })]),
        el("td", { class: cb ? "" : "on" }, [el("b", { text: nf(b) }), el("span", { class: "f", text: fb })])]));
    };
    var bbC = function (v) { return v - 2 * P - 2 * Bo >= 0 ? v + " − 2·" + P + " − 2·" + Bo : "non può essere negativo: 0"; };
    var bbV = function (v) { return v >= M.pb ? "= width (" + v + ")" : "solo padding e bordo: 2·" + P + " + 2·" + Bo; };
    riga("contenuto, larghezza", B.w, "= width", M.bbCW, bbC(B.w));
    riga("scatola visibile, larghezza", M.cbW, B.w + " + 2·" + P + " + 2·" + Bo, M.bbW, bbV(B.w));
    riga("spazio occupato in riga", M.cbW + 2 * Mg, M.cbW + " + 2·" + Mg, M.bbW + 2 * Mg, M.bbW + " + 2·" + Mg);
    riga("contenuto, altezza", B.h, "= height", M.bbCH, bbC(B.h));
    riga("scatola visibile, altezza", M.cbH, B.h + " + 2·" + P + " + 2·" + Bo, M.bbH, bbV(B.h));
  }

  function scala(palco, sc, nota) {
    sc.style.transform = "";
    var avail = palco.clientWidth - 20, nat = sc.offsetWidth, h = sc.offsetHeight;
    var s = Math.min(1, avail / Math.max(1, nat));
    sc.style.transform = s < 1 ? "scale(" + s + ")" : "";
    palco.style.height = Math.ceil(h * s + 20 + (s < 1 ? 16 : 0)) + "px";
    nota.textContent = s < 1 ? "in scala: " + Math.round(s * 100) + "%" : "";
    return s;
  }

  function drawBox() {
    bSync.forEach(function (f) { f(); });
    chips($("b-esempi"), B_ES.map(function (e) { return [e[0], e[1]]; }), function () { return bEs; }, function (id) {
      var e = B_ES.filter(function (q) { return q[0] === id; })[0]; for (var k in e[2]) B[k] = e[2][k]; bEs = id; drawBox();
    });
    chips($("b-sizing"), [["content-box", "content-box (predefinito)"], ["border-box", "border-box"]], function () { return B.bs; }, function (v) { B.bs = v; drawBox(); });
    var M = misure();
    drawSchema(M); drawConti(M);
    // la scatola vera
    var d = $("demo");
    d.style.boxSizing = B.bs; d.style.width = B.w + "px"; d.style.height = B.h + "px";
    d.style.padding = B.p + "px"; d.style.borderWidth = B.b + "px"; d.style.margin = B.m + "px";
    scala($("b-palco"), $("b-scala"), $("b-nscala"));
    var ow = d.offsetWidth, oh = d.offsetHeight, torna = ow === M.vw && oh === M.vh;
    $("b-misura").textContent = "";
    $("b-misura").appendChild(document.createTextNode("Il browser misura la scatola visibile (offsetWidth × offsetHeight): "));
    $("b-misura").appendChild(el("b", { text: ow + " × " + oh + " px" }));
    $("b-misura").appendChild(document.createTextNode(torna ? ". È lo stesso numero del conto." : ". Il conto dice " + M.vw + " × " + M.vh + "."));
    // messaggio
    var msg = "", warn = false;
    if (B.bs === "content-box" && M.pb > 0) msg = "Hai scritto width: " + B.w + "px, ma la scatola visibile è larga " + M.vw + ": padding e bordo si aggiungono fuori dal contenuto.";
    if (B.bs === "border-box") msg = "Con border-box la scatola visibile è larga proprio " + M.vw + " px: padding e bordo si prendono spazio dal contenuto, che resta " + nf(M.cw) + " px.";
    if (B.bs === "border-box" && (B.w < M.pb || B.h < M.pb)) { msg = "Padding e bordo insieme (" + M.pb + " px) non ci stanno nella misura scelta: il contenuto scende a 0 e la scatola diventa grande " + M.vw + " × " + M.vh + ", più di quanto hai scritto."; warn = true; }
    $("b-msg").textContent = msg; $("b-msg").className = "msg" + (warn ? " warn" : "");
    $("b-css").textContent = ".scatola {\n  box-sizing: " + B.bs + ";\n  width: " + px(B.w) + ";\n  height: " + px(B.h) + ";\n  padding: " + px(B.p) + ";\n  border: " + px(B.b) + " solid #13213a;\n  margin: " + px(B.m) + ";\n}";
    $("b-copiato").textContent = "";
  }
  $("b-copia").onclick = function () { copia($("b-css"), $("b-copiato")); };

  /* ================= 2. Flexbox ================= */
  var F = { n: 3, dir: "row", jc: "flex-start", ai: "stretch", wrap: "nowrap", gap: 10, basis: 90, cw: 600, grow: [0, 0, 0, 0, 0] };
  var ALTO = 220;
  var TESTI = ["1", "2\ndue", "3", "4\ntre\nrighe", "5"];
  var F_ES = [
    ["base", "Tre scatole in fila", { n: 3, dir: "row", jc: "flex-start", ai: "stretch", wrap: "nowrap", gap: 10, basis: 90, cw: 600, grow: [0, 0, 0, 0, 0] }],
    ["lez", "Il conto della lezione", { n: 3, dir: "row", jc: "flex-start", ai: "stretch", wrap: "nowrap", gap: 0, basis: 200, cw: 900, grow: [1, 2, 0, 0, 0] }],
    ["centro", "Centrare tutto", { n: 3, dir: "row", jc: "center", ai: "center", wrap: "nowrap", gap: 10, basis: 80, cw: 600, grow: [0, 0, 0, 0, 0] }],
    ["menu", "Logo a sinistra, menu a destra", { n: 4, dir: "row", jc: "space-between", ai: "center", wrap: "nowrap", gap: 10, basis: 80, cw: 700, grow: [0, 0, 0, 0, 0] }],
    ["card", "Card che vanno a capo", { n: 5, dir: "row", jc: "flex-start", ai: "stretch", wrap: "wrap", gap: 16, basis: 150, cw: 520, grow: [1, 1, 1, 1, 1] }],
    ["col", "In colonna", { n: 3, dir: "column", jc: "center", ai: "flex-start", wrap: "nowrap", gap: 0, basis: 70, cw: 400, grow: [0, 0, 0, 0, 0] }]
  ];
  var fEs = "base";
  var fSync = [
    leva($("f-leve"), "fcw", "width del contenitore", "", 150, 1000, function () { return F.cw; }, function (v) { F.cw = v; fEs = ""; drawFlex(); }),
    leva($("f-leve"), "fbasis", "flex-basis", "misura di partenza", 70, 300, function () { return F.basis; }, function (v) { F.basis = v; fEs = ""; drawFlex(); }),
    leva($("f-leve"), "fgap", "gap", "spazio tra le scatole", 0, 60, function () { return F.gap; }, function (v) { F.gap = v; fEs = ""; drawFlex(); })
  ];
  var COLORI = ["#F2B544", "#E8765A", "#8cb6c0", "#c3d08b", "#e3b7e8"];

  function drawGrow() {
    var box = $("f-grow"); box.textContent = "";
    for (var i = 0; i < F.n; i++) {
      (function (i) {
        var sw = el("i", { "aria-hidden": "true" }); sw.style.background = COLORI[i];
        var out = el("output", { id: "g-" + i, text: String(F.grow[i]) });
        var meno = el("button", { type: "button", "aria-label": "flex-grow della scatola " + (i + 1) + ": uno in meno", text: "−" });
        var piu = el("button", { type: "button", "aria-label": "flex-grow della scatola " + (i + 1) + ": uno in più", text: "+" });
        meno.onclick = function () { if (F.grow[i] > 0) { F.grow[i]--; fEs = ""; drawFlex(); $("f-grow").querySelectorAll("button")[i * 2].focus(); } };
        piu.onclick = function () { if (F.grow[i] < 5) { F.grow[i]++; fEs = ""; drawFlex(); $("f-grow").querySelectorAll("button")[i * 2 + 1].focus(); } };
        box.appendChild(el("div", { class: "g" }, [sw, el("b", { text: String(i + 1) }), el("span", { class: "small muted", text: "flex-grow" }), meno, out, piu]));
      })(i);
    }
  }

  /* Il conto di Flexbox: righe (con wrap), spazio libero, parti. Vale quando ogni scatola parte da flex-basis. */
  function previsione(main) {
    var righe = [], cur = [], usato = 0;
    for (var i = 0; i < F.n; i++) {
      var serve = F.basis + (cur.length ? F.gap : 0);
      if (F.wrap === "wrap" && cur.length && usato + serve > main + 1e-9) { righe.push(cur); cur = []; usato = 0; serve = F.basis; }
      cur.push(i); usato += serve;
    }
    righe.push(cur);
    return righe.map(function (r) {
      var libero = main - r.length * F.basis - (r.length - 1) * F.gap;
      var parti = r.reduce(function (s, i) { return s + F.grow[i]; }, 0);
      var mis = {};
      r.forEach(function (i) { mis[i] = libero >= 0 ? F.basis + (parti ? F.grow[i] * libero / parti : 0) : null; });
      return { el: r, libero: libero, parti: parti, mis: mis };
    });
  }

  function drawFlex() {
    fSync.forEach(function (f) { f(); });
    chips($("f-esempi"), F_ES.map(function (e) { return [e[0], e[1]]; }), function () { return fEs; }, function (id) {
      var e = F_ES.filter(function (q) { return q[0] === id; })[0];
      for (var k in e[2]) F[k] = k === "grow" ? e[2][k].slice() : e[2][k];
      fEs = id; drawFlex();
    });
    var set = function (k) { return function (v) { F[k] = v; fEs = ""; drawFlex(); }; }, get = function (k) { return function () { return F[k]; }; };
    chips($("f-n"), [[3, "3"], [4, "4"], [5, "5"]], get("n"), set("n"));
    chips($("f-dir"), ["row", "row-reverse", "column", "column-reverse"].map(function (v) { return [v, v]; }), get("dir"), set("dir"));
    chips($("f-jc"), ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"].map(function (v) { return [v, v]; }), get("jc"), set("jc"));
    chips($("f-ai"), ["stretch", "flex-start", "center", "flex-end"].map(function (v) { return [v, v]; }), get("ai"), set("ai"));
    chips($("f-wrap"), [["nowrap", "nowrap"], ["wrap", "wrap"]], get("wrap"), set("wrap"));
    drawGrow();

    // il contenitore vero
    var c = $("cont"), col = F.dir.indexOf("column") === 0;
    c.style.flexDirection = F.dir; c.style.justifyContent = F.jc; c.style.alignItems = F.ai; c.style.flexWrap = F.wrap;
    c.style.gap = F.gap + "px"; c.style.width = F.cw + "px"; c.style.height = ALTO + "px";
    c.textContent = "";
    var items = [];
    for (var i = 0; i < F.n; i++) {
      var it = el("div", { class: "it", text: TESTI[i] });
      it.style.flexBasis = F.basis + "px"; it.style.flexGrow = String(F.grow[i]);
      c.appendChild(it); items.push(it);
    }
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", "Contenitore flex con " + F.n + " scatole: flex-direction " + F.dir + ", justify-content " + F.jc + ", align-items " + F.ai + ", flex-wrap " + F.wrap + ".");
    scala($("f-palco"), $("f-scala"), $("f-nscala"));

    // il conto
    var main = col ? ALTO : F.cw, righe = previsione(main), dove = col ? "altezza" : "larghezza";
    var conto = $("f-conto"); conto.textContent = "";
    conto.appendChild(el("p", { class: "small muted", style: "margin:0" }, ["Asse principale: " + (col ? "verticale" : "orizzontale") + ". flex-basis e flex-grow lavorano " + (col ? "sull'altezza" : "sulla larghezza") + "; il contenitore è " + (col ? "alto " : "largo ") + main + " px."]));
    var avvisi = [];
    righe.forEach(function (r, k) {
      var nomi = r.el.map(function (i) { return i + 1; }).join(", ");
      var testa = righe.length > 1 ? "Riga " + (k + 1) + " (scatole " + nomi + "): " : "";
      var t = testa + "spazio libero = " + main + " − " + r.el.length + " × " + F.basis + (r.el.length > 1 ? " − " + (r.el.length - 1) + " × " + F.gap : "") + " = " + nf(r.libero) + " px";
      if (r.libero < 0) t += ": manca spazio, le scatole si stringono (flex-shrink: 1, il predefinito), ma mai sotto la misura del loro contenuto.";
      else if (r.parti === 0) t += "; nessuno ha flex-grow, quindi lo spazio resta libero e justify-content decide dove metterlo.";
      else t += "; parti = " + r.el.map(function (i) { return F.grow[i]; }).join(" + ") + " = " + r.parti + "; una parte = " + nf(r.libero) + " ÷ " + r.parti + " = " + nf(r.libero / r.parti) + " px.";
      conto.appendChild(el("p", { class: "passi", text: t }));
      if (r.libero > 0 && r.parti > 0 && F.jc !== "flex-start") avvisi.push("Lo spazio libero se lo prendono le scatole con flex-grow: per justify-content non resta niente da distribuire" + (righe.length > 1 ? " in quella riga." : "."));
    });

    // la tabella: previsto e misurato dal browser
    var tb = $("f-tab"); tb.textContent = "";
    tb.appendChild(el("caption", { class: "small muted", style: "text-align:left;caption-side:bottom;padding-top:6px;font-family:var(--body);font-weight:400", text: "In px, lungo l'asse principale (" + dove + "). quota = parte di spazio libero presa con flex-grow; prevista = flex-basis + quota; vera = la misura che dà il browser." }));
    tb.appendChild(el("tr", null, ["n.", "basis", "grow", "quota", "prevista", "vera"].map(function (h) { return el("th", { scope: "col", text: h }); })));
    var diversi = false;
    righe.forEach(function (r) {
      r.el.forEach(function (i) {
        var cs = getComputedStyle(items[i]), vera = parseFloat(col ? cs.height : cs.width), prev = r.mis[i];
        if (prev !== null && Math.abs(prev - vera) > 0.5) diversi = true;
        var quota = r.libero < 0 ? "—" : r.parti ? nf(F.grow[i] * r.libero / r.parti) : "0";
        tb.appendChild(el("tr", null, [el("td", { text: String(i + 1) }), el("td", { text: String(F.basis) }), el("td", { text: String(F.grow[i]) }),
          el("td", { text: quota }), el("td", { text: prev === null ? "—" : nf(prev) }), el("td", { class: "real", text: nf(vera) })]));
      });
    });
    if (diversi) avvisi.push("In qualche riga il browser non segue il conto semplice: una scatola non si stringe sotto il suo contenuto.");
    var msg = [];
    if (col) msg.push("Con " + F.dir + " gli assi si scambiano: justify-content ora lavora in verticale, align-items in orizzontale.");
    if (F.dir.indexOf("reverse") > 0) msg.push("Con -reverse l'ordine si capovolge e flex-start diventa l'altra estremità: " + (col ? "in basso." : "a destra."));
    if (F.ai === "stretch") msg.push("Con stretch le scatole senza una misura propria si allungano su tutto l'asse trasversale.");
    $("f-msg").textContent = msg.concat(avvisi).join(" ");

    // il CSS
    var css = ".contenitore {\n  display: flex;\n  flex-direction: " + F.dir + ";\n  flex-wrap: " + F.wrap + ";\n  justify-content: " + F.jc + ";\n  align-items: " + F.ai +
      ";\n  gap: " + px(F.gap) + ";\n  width: " + F.cw + "px;\n  height: " + ALTO + "px;\n}\n.elemento {\n  box-sizing: border-box;\n  flex-basis: " + F.basis + "px;\n}";
    for (i = 0; i < F.n; i++) if (F.grow[i]) css += "\n.elemento:nth-child(" + (i + 1) + ") {\n  flex-grow: " + F.grow[i] + ";\n}";
    $("f-css").textContent = css;
    $("f-copiato").textContent = "";
  }
  $("f-copia").onclick = function () { copia($("f-css"), $("f-copiato")); };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con «L'esempio della lezione» (width 300, padding 20, border 5, margin 20) guarda la riga «scatola visibile». Perché non è 300?",
      "Con content-box, width misura solo il contenuto. Padding e bordo si aggiungono su tutti e due i lati: 300 + 2·20 + 2·5 = 350. Con i margini la scatola occupa 350 + 2·20 = 390 px nella riga. È la sorpresa classica: non è un errore del browser, è la regola predefinita."],
    ["Lascia gli stessi numeri e passa a border-box.",
      "Ora la scatola visibile è larga proprio 300: padding e bordo stanno dentro, e il contenuto si stringe a 300 − 40 − 10 = 250. Per questo molti fogli di stile cominciano con * { box-sizing: border-box; }: le misure che scrivi sono quelle che vedi."],
    ["Prova «Border-box troppo stretta»: width 40, padding 30, border 5.",
      "Padding e bordo insieme fanno 2·30 + 2·5 = 70 px, più dei 40 scritti. Il contenuto non può essere negativo: scende a 0 e la scatola diventa larga 70. Anche con border-box, width non vince sempre."],
    ["Alza molto il margine e guarda le strisce intorno alla scatola vera.",
      "Il margine non ha mai lo sfondo della scatola: è trasparente, qui l'abbiamo rigato solo per vederlo. Serve ad allontanare le altre scatole. Lo sfondo invece arriva sotto il padding fino al bordo. In verticale, due margini che si toccano possono anche fondersi in uno (il collasso dei margini)."],
    ["In Flexbox scegli «Tre scatole in fila» e prova uno dopo l'altro space-between, space-around e space-evenly.",
      "Con space-between lo spazio libero va solo tra le scatole, niente ai bordi. Con space-around ogni scatola ha intorno la stessa quantità di spazio, quindi ai bordi c'è metà dello spazio che c'è in mezzo. Con space-evenly tutti gli spazi, bordi compresi, sono uguali."],
    ["Scegli «Il conto della lezione» e leggi la tabella. Poi metti gap a 30.",
      "Contenitore 900, tre scatole da 200: avanzano 300 px. Le parti sono 1 + 2 + 0 = 3, una parte vale 100: le scatole diventano 300, 400 e 200. Nota che 400 non è il doppio di 300: flex-grow 2 vuol dire «il doppio dello spazio libero», non «largo il doppio». Con gap 30 lo spazio libero scende a 900 − 600 − 2·30 = 240: 280, 360 e 200."],
    ["Metti 3 scatole, justify-content center e align-items center. Poi passa flex-direction a column.",
      "Con le prime due righe il gruppo sta al centro in orizzontale e in verticale: è il modo moderno di centrare. Con column gli assi si scambiano: justify-content ora sposta le scatole in verticale e align-items in orizzontale. Si ragiona per assi, non per «destra-sinistra»."],
    ["Scegli «Card che vanno a capo», poi passa da wrap a nowrap e stringi il contenitore.",
      "Con wrap una card che non ci sta va alla riga dopo, e lo spazio libero si divide riga per riga: le ultime due card si dividono una riga intera e diventano più larghe, perché hanno flex-grow 1. Con nowrap restano tutte in una fila e si stringono, finché arrivano alla misura del loro contenuto."],
    ["Con align-items stretch confronta l'altezza della scatola 4 (tre righe di testo) con le altre. Poi prova flex-start.",
      "Con stretch tutte le scatole sono alte quanto il contenitore: per questo in una fila flex le card risultano alte uguali. Con flex-start ognuna è alta quanto il suo testo, e la 4 è più alta delle altre."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { drawBox(); drawFlex(); }, 120); });
  drawBox(); drawFlex();
})();
