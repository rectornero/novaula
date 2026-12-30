/* La tavolozza dei pixel (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var HEX = "0123456789ABCDEF";
  var N = 16;
  var S = { r: 242, g: 181, b: 68, modo: "dip", zoom: 2, prof: 24, base: 10, sel: 0, hover: -1, bpp: 24 };

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]) }, o[2] ? [o[2], o[1]] : [o[1]]);
      b.onclick = function () { set(o[0]); };
      box.appendChild(b);
    });
  }
  function fmt(n, dec) { return Number(n).toLocaleString("it-IT", { maximumFractionDigits: dec === undefined ? 0 : dec }); }
  function h2(n) { return HEX[n >> 4] + HEX[n & 15]; }
  function b8(n) { var s = n.toString(2); while (s.length < 8) s = "0" + s; return s; }
  function pad(s, n) { s = String(s); while (s.length < n) s = " " + s; return s; }
  function rgbOf(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function code(r, g, b) { return (r << 16) | (g << 8) | b; }
  function hexOf(c) { var v = rgbOf(c); return "#" + h2(v[0]) + h2(v[1]) + h2(v[2]); }
  /* Grigio: il verde pesa di più perché l'occhio lo sente più luminoso (pesi della TV, BT.601). */
  function grigio(c) { var v = rgbOf(c); return Math.round(0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]); }
  function corrente() { return code(S.r, S.g, S.b); }

  /* ---------- Mescola la luce ---------- */
  var CAN = [["r", "rosso"], ["g", "verde"], ["b", "blu"]];
  function say(t, warn) { var m = $("msg"); m.textContent = t || ""; m.className = "msg" + (warn ? " warn" : ""); }

  function disegnaColore(skip) {
    CAN.forEach(function (c) {
      var k = c[0], v = S[k], bin = b8(v);
      if (skip !== k) $(k).value = v;
      if (skip !== k + "n") $(k + "n").value = v;
      var box = $(k + "b"); box.textContent = "";
      box.appendChild(document.createTextNode("binario "));
      box.appendChild(el("b", { text: bin.slice(0, 4) + " " + bin.slice(4) }));
      box.appendChild(document.createTextNode(" · esadecimale "));
      box.appendChild(el("b", { text: h2(v) }));
      box.appendChild(document.createTextNode(" (" + bin.slice(0, 4) + " = " + HEX[v >> 4] + ", " + bin.slice(4) + " = " + HEX[v & 15] + ")"));
    });
    var hx = hexOf(corrente());
    if (skip !== "hex") { $("hex").value = hx; $("hex").classList.remove("bad"); }
    $("css").textContent = "rgb(" + S.r + ", " + S.g + ", " + S.b + ")";
    $("campione").style.background = hx;
    $("campione").setAttribute("aria-label", "Il colore scelto: " + hx);
    $("lr").style.background = "rgb(" + S.r + ",0,0)";
    $("lg").style.background = "rgb(0," + S.g + ",0)";
    $("lb").style.background = "rgb(0,0," + S.b + ")";
    disegnaInk();
    disegnaPreset();
  }
  function impostaColore(c, skip) { var v = rgbOf(c); S.r = v[0]; S.g = v[1]; S.b = v[2]; disegnaColore(skip); }

  CAN.forEach(function (c) {
    var k = c[0];
    $(k).addEventListener("input", function () { S[k] = Number($(k).value); say(""); disegnaColore(k); });
    $(k + "n").addEventListener("input", function () {
      var t = $(k + "n").value;
      if (t === "") return;
      var v = Math.round(Number(t));
      if (!isFinite(v)) return;
      if (v < 0 || v > 255) { say("Ogni luce va da 0 a 255: è un byte, 8 bit, e 2⁸ = 256 valori. " + t + " non ci sta.", true); v = Math.max(0, Math.min(255, v)); }
      else say("");
      S[k] = v; disegnaColore(k + "n");
    });
    $(k + "n").addEventListener("blur", function () { $(k + "n").value = S[k]; });
  });
  $("hex").addEventListener("input", function () {
    var t = $("hex").value.trim(), m = t.match(/^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
    if (!m) {
      $("hex").classList.add("bad");
      if (/[^#0-9a-fA-F]/.test(t)) say("In esadecimale si usano solo le cifre 0-9 e le lettere A-F.", true);
      else say("Servono 6 cifre esadecimali dopo il #: due per il rosso, due per il verde, due per il blu.");
      return;
    }
    var s = m[1];
    if (s.length === 3) { s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; say("Con 3 cifre ognuna vale doppia: #" + m[1].toUpperCase() + " è #" + s.toUpperCase() + "."); }
    else say("");
    $("hex").classList.remove("bad");
    impostaColore(parseInt(s, 16), "hex");
  });
  $("hex").addEventListener("blur", function () { $("hex").value = hexOf(corrente()); $("hex").classList.remove("bad"); });

  var PRESET = [
    [0x000000, "nero"], [0xFFFFFF, "bianco"], [0xFF0000, "rosso"], [0x00FF00, "verde"], [0x0000FF, "blu"],
    [0xFFFF00, "giallo"], [0x00FFFF, "ciano"], [0xFF00FF, "magenta"], [0x808080, "grigio medio"],
    [0xFF8000, "arancione"], [0x11845F, "verde del CSS"], [0xF2B544, "oro Novaula"]
  ];
  function disegnaPreset() {
    chips($("preset"), PRESET.map(function (p) { return [p[0], p[1], el("span", { class: "pall", style: "background:" + hexOf(p[0]) })]; }),
      corrente, function (c) { say(""); impostaColore(c); });
  }

  function disegnaInk() {
    var r = S.r / 255, g = S.g / 255, b = S.b / 255, k = 1 - Math.max(r, g, b), c = 0, m = 0, y = 0;
    if (k < 1) { c = (1 - r - k) / (1 - k); m = (1 - g - k) / (1 - k); y = (1 - b - k) / (1 - k); }
    var box = $("ink"); box.textContent = "";
    [["C", c, "#00AEEF", "ciano"], ["M", m, "#EC008C", "magenta"], ["Y", y, "#FFE600", "giallo"], ["K", k, "#222", "nero"]].forEach(function (x) {
      var p = Math.round(x[1] * 100);
      box.appendChild(el("b", { text: x[0], title: x[3] }));
      box.appendChild(el("div", { class: "bar", role: "img", "aria-label": x[3] + " " + p + "%" }, [el("i", { style: "width:" + p + "%;background:" + x[2] })]));
      box.appendChild(el("span", { class: "v", text: p + "%" }));
    });
  }

  /* ---------- La griglia ---------- */
  var DISEGNO = [
    "................",
    ".yy.............",
    "yyyy............",
    "yyyy............",
    ".yy.............",
    ".........rr.....",
    "........rrrr....",
    ".......rrrrrr...",
    "......rrrrrrrr..",
    ".......wwwwww...",
    ".......wkwwkw...",
    ".......wwwwww...",
    ".......wwddww...",
    "gggggggwwddwwggg",
    "gggggggggggggggg",
    "GGGGGGGGGGGGGGGG"
  ];
  var TINTE = { ".": 0x8FD3FF, y: 0xFFD23F, r: 0xC8102E, w: 0xF4E1C1, k: 0x1E3A5F, d: 0x7A4A1E, g: 0x3FAE49, G: 0x2E7D32 };
  var pix = [];
  function esempio() { pix = []; DISEGNO.forEach(function (riga) { for (var i = 0; i < N; i++) pix.push(TINTE[riga[i]]); }); }
  esempio();

  function vista(c) {
    if (S.prof === 24) return c;
    var gr = grigio(c);
    if (S.prof === 8) return code(gr, gr, gr);
    return gr < 128 ? 0x000000 : 0xFFFFFF;
  }
  function numeriDi(c, multi) {
    var v = rgbOf(c), gr = grigio(c);
    if (S.prof === 1) return gr < 128 ? "1" : "0";
    if (S.prof === 8) return S.base === 16 ? h2(gr) : String(gr);
    if (S.base === 16) return multi ? h2(v[0]) + "\n" + h2(v[1]) + "\n" + h2(v[2]) : h2(v[0]) + h2(v[1]) + h2(v[2]);
    return multi ? v.join("\n") : "(" + v.join(",") + ")";
  }
  function chiaro(c) { return grigio(c) >= 140; }

  var celle = [];
  function costruisciTela() {
    var t = $("tela"); t.textContent = ""; celle = [];
    for (var i = 0; i < N * N; i++) {
      var b = el("button", { class: "px", type: "button", tabindex: i === S.sel ? "0" : "-1", "data-i": i });
      celle.push(b); t.appendChild(b);
    }
  }
  function disegnaCella(i) {
    var c = pix[i], v = vista(c), b = celle[i], rv = rgbOf(c);
    b.style.background = hexOf(v);
    b.style.color = chiaro(v) ? "#111" : "#fff";
    b.textContent = S.zoom === 3 ? numeriDi(c, true) : "";
    b.setAttribute("aria-label", "Riga " + (Math.floor(i / N) + 1) + ", colonna " + (i % N + 1) + ": " +
      (S.prof === 24 ? "rosso " + rv[0] + ", verde " + rv[1] + ", blu " + rv[2] : S.prof === 8 ? "grigio " + grigio(c) : "bit " + numeriDi(c)));
    b.classList.toggle("sel", i === S.sel && S.modo !== "dip");
  }
  function disegnaTela() {
    var t = $("tela");
    t.className = "tela z" + S.zoom + (S.modo === "dip" ? " dip" : "");
    for (var i = 0; i < N * N; i++) disegnaCella(i);
    disegnaInfo(); disegnaNumeri();
  }

  function disegnaInfo() {
    var i = S.hover >= 0 ? S.hover : S.sel, c = pix[i], v = rgbOf(c), gr = grigio(c);
    var box = $("info"); box.textContent = "";
    box.appendChild(el("div", { class: "sw", style: "background:" + hexOf(vista(c)) }));
    box.appendChild(el("p", {}, [el("b", { text: "Riga " + (Math.floor(i / N) + 1) + ", colonna " + (i % N + 1) })]));
    if (S.prof === 24) {
      box.appendChild(el("p", { class: "mono", text: "R " + v[0] + " · G " + v[1] + " · B " + v[2] }));
      box.appendChild(el("p", { class: "mono", text: hexOf(c) }));
      box.appendChild(el("p", { class: "mono small", style: "clear:both;word-break:break-word", text: b8(v[0]) + " " + b8(v[1]) + " " + b8(v[2]) }));
      box.appendChild(el("p", { class: "small muted", text: "Tre byte, 24 bit: tutto quello che il computer sa di questo pixel." }));
    } else if (S.prof === 8) {
      box.appendChild(el("p", { class: "mono", text: "grigio " + gr + " = " + h2(gr) + " = " + b8(gr) }));
      box.appendChild(el("p", { class: "small muted", style: "clear:both", text: "Il grigio si calcola dal colore: 0,299 × " + v[0] + " + 0,587 × " + v[1] + " + 0,114 × " + v[2] + " ≈ " + gr + ". Il verde conta di più perché all'occhio sembra più luminoso. Un solo byte per pixel." }));
    } else {
      box.appendChild(el("p", { class: "mono", text: "bit " + (gr < 128 ? "1 (scuro)" : "0 (chiaro)") }));
      box.appendChild(el("p", { class: "small muted", style: "clear:both", text: "Il suo grigio è " + gr + (gr < 128 ? ", sotto la metà (128): diventa nero, 1." : ", dalla metà (128) in su: diventa bianco, 0.") + " Con 1 bit restano solo due colori." }));
    }
    var aiuto = S.modo === "dip" ? "Tocca o trascina sulla griglia per dipingere con il colore scelto sopra." :
      S.modo === "prendi" ? "Tocca un pixel: il suo colore va nei cursori in alto." : "Tocca un pixel per leggerne i numeri.";
    box.appendChild(el("p", { class: "small muted", text: aiuto }));
  }

  function disegnaNumeri() {
    var righe = [], bit = S.prof;
    for (var r = 0; r < N; r++) {
      var parti = [];
      if (bit === 1) {
        var s = "";
        for (var c = 0; c < N; c++) s += numeriDi(pix[r * N + c]);
        var by1 = parseInt(s.slice(0, 8), 2), by2 = parseInt(s.slice(8), 2);
        righe.push(s.slice(0, 8) + " " + s.slice(8) + "   → " + (S.base === 16 ? h2(by1) + " " + h2(by2) : pad(by1, 3) + " " + pad(by2, 3)));
        continue;
      }
      for (var c2 = 0; c2 < N; c2++) {
        var x = numeriDi(pix[r * N + c2]);
        parti.push(bit === 8 ? pad(x, S.base === 16 ? 2 : 3) : (S.base === 16 ? x : pad(x, 13)));
      }
      righe.push(parti.join(" "));
    }
    $("numeri").textContent = righe.join("\n");
    var byte = N * N * bit / 8;
    $("conto").textContent = "256 pixel × " + bit + (bit === 1 ? " bit" : " bit") + " = " + fmt(256 * bit) + " bit = " + fmt(byte) + " byte. " +
      (bit === 24 ? "Ogni pixel sono tre numeri: rosso, verde e blu." :
       bit === 8 ? "Ogni pixel è un solo numero, quanto è chiaro: 0 è nero, 255 è bianco." :
       "Ogni pixel è un bit (1 = scuro, 0 = chiaro): otto pixel stanno in un byte, scritto a destra della freccia.");
  }

  var pending = false;
  function ridisegnaPresto() { if (pending) return; pending = true; requestAnimationFrame(function () { pending = false; disegnaNumeri(); disegnaInfo(); }); }

  function usa(i) {
    if (S.modo === "dip") { if (pix[i] !== corrente()) { pix[i] = corrente(); disegnaCella(i); ridisegnaPresto(); } return; }
    var old = S.sel; S.sel = i;
    if (S.modo === "prendi") { impostaColore(pix[i]); say("Preso il colore del pixel: " + hexOf(pix[i]) + "."); }
    disegnaCella(old); disegnaCella(i); disegnaInfo();
  }
  function cellaDa(e) {
    var t = document.elementFromPoint(e.clientX, e.clientY);
    return t && t.classList && t.classList.contains("px") && t.parentNode === $("tela") ? Number(t.getAttribute("data-i")) : -1;
  }
  var dipingo = false;
  $("tela").addEventListener("pointerdown", function (e) {
    if (S.modo !== "dip") return;
    var i = cellaDa(e); if (i < 0) return;
    dipingo = true; e.preventDefault(); usa(i);
  });
  $("tela").addEventListener("pointermove", function (e) {
    var i = cellaDa(e);
    if (dipingo) { if (i >= 0) usa(i); }
    if (e.pointerType === "mouse" && i >= 0 && i !== S.hover) { S.hover = i; ridisegnaPresto(); }
  });
  $("tela").addEventListener("pointerleave", function () { if (S.hover >= 0) { S.hover = -1; disegnaInfo(); } });
  window.addEventListener("pointerup", function () { dipingo = false; });
  window.addEventListener("pointercancel", function () { dipingo = false; });
  $("tela").addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest(".px") : null; if (!t) return;
    var i = Number(t.getAttribute("data-i"));
    sposta(i, false);
    if (S.modo === "dip" && e.detail !== 0) return; /* già dipinto da pointerdown */
    usa(i);
  });
  function sposta(i, fuoco) {
    celle[S.sel].setAttribute("tabindex", "-1");
    var old = S.sel; S.sel = i;
    celle[i].setAttribute("tabindex", "0");
    if (fuoco) celle[i].focus();
    disegnaCella(old); disegnaCella(i); disegnaInfo();
  }
  $("tela").addEventListener("keydown", function (e) {
    var i = S.sel, r = Math.floor(i / N), c = i % N;
    if (e.key === "ArrowRight") c = Math.min(N - 1, c + 1);
    else if (e.key === "ArrowLeft") c = Math.max(0, c - 1);
    else if (e.key === "ArrowDown") r = Math.min(N - 1, r + 1);
    else if (e.key === "ArrowUp") r = Math.max(0, r - 1);
    else if (e.key === "Home") c = 0;
    else if (e.key === "End") c = N - 1;
    else return;
    e.preventDefault(); S.hover = -1; sposta(r * N + c, true);
  });
  $("tela").addEventListener("focusin", function () { S.hover = -1; disegnaInfo(); });

  $("riempi").onclick = function () { for (var i = 0; i < N * N; i++) pix[i] = corrente(); disegnaTela(); };
  $("bianca").onclick = function () { for (var i = 0; i < N * N; i++) pix[i] = 0xFFFFFF; disegnaTela(); };
  $("esempio").onclick = function () { esempio(); disegnaTela(); };

  function disegnaScelte() {
    chips($("modo"), [["dip", "🖌 Dipingi"], ["prendi", "💧 Prendi il colore"], ["guarda", "🔍 Leggi i numeri"]], function () { return S.modo; }, function (v) { S.modo = v; disegnaScelte(); disegnaTela(); });
    chips($("zoom"), [[1, "piccola"], [2, "media"], [3, "grande, con i numeri"]], function () { return S.zoom; }, function (v) { S.zoom = v; disegnaScelte(); disegnaTela(); });
    chips($("prof"), [[24, "24 bit, colori"], [8, "8 bit, grigi"], [1, "1 bit, bianco e nero"]], function () { return S.prof; }, function (v) { S.prof = v; disegnaScelte(); disegnaTela(); });
    chips($("base"), [[10, "decimale"], [16, "esadecimale"]], function () { return S.base; }, function (v) { S.base = v; disegnaScelte(); disegnaTela(); });
  }

  /* ---------- Quanto pesa ---------- */
  var FORMATI = [
    [[16, 16], "la tua griglia 16 × 16"], [[32, 32], "icona 32 × 32"], [[1920, 1080], "Full HD 1920 × 1080"],
    [[1080, 2400], "schermo del telefono 1080 × 2400"], [[3840, 2160], "4K 3840 × 2160"], [[4000, 3000], "foto del telefono 4000 × 3000"]
  ];
  var BPP = [[1, "1 bit · bianco e nero"], [8, "8 bit · 256 grigi"], [24, "24 bit · RGB"], [32, "32 bit · RGB + trasparenza"]];
  function colori(b) { return b === 32 ? "16.777.216 + trasparenza" : fmt(Math.pow(2, b)); }
  function bel(x) { return x >= 1 ? fmt(x, 2) : Number(x).toLocaleString("it-IT", { maximumSignificantDigits: 3 }); }
  function wh() {
    var w = Number($("lw").value), h = Number($("lh").value);
    if (!(w >= 1 && w <= 100000 && h >= 1 && h <= 100000 && Math.floor(w) === w && Math.floor(h) === h)) return null;
    return [w, h];
  }
  function pesi(w, h, b) { var bit = w * h * b; return { bit: bit, byte: Math.ceil(bit / 8), giusto: bit % 8 === 0 }; }
  function disegnaPeso() {
    var d = wh(), passi = $("passi"); passi.textContent = "";
    chips($("formati"), FORMATI.map(function (f) { return [f[0].join("x"), f[1]]; }), function () { var x = wh(); return x ? x.join("x") : ""; },
      function (v) { var p = v.split("x"); $("lw").value = p[0]; $("lh").value = p[1]; disegnaPeso(); });
    chips($("bpp"), BPP, function () { return S.bpp; }, function (v) { S.bpp = v; disegnaPeso(); });
    if (!d) { $("peso").textContent = "Scrivi larghezza e altezza in pixel: numeri interi da 1 a 100.000."; $("confronto").textContent = ""; $("nota-peso").textContent = ""; return; }
    var w = d[0], h = d[1], b = S.bpp, p = pesi(w, h, b), px = w * h;
    function passo(t, v) { passi.appendChild(el("li", {}, [t, el("b", { text: v })])); }
    passo("Pixel: " + fmt(w) + " × " + fmt(h) + " = ", fmt(px) + " pixel" + (px >= 1e6 ? " (" + bel(px / 1e6) + " megapixel)" : ""));
    passo("Bit: " + fmt(px) + " × " + b + " = ", fmt(p.bit) + " bit");
    passo("Byte: " + fmt(p.bit) + " ÷ 8 = ", fmt(p.byte) + " byte" + (p.giusto ? "" : " (arrotondato in su: un byte non si spezza)") +
      (b === 1 ? " · 8 pixel in ogni byte" : " · " + (b / 8) + (b === 8 ? " byte" : " byte") + " per pixel"));
    passo("In kB: ÷ 1.000 = ", bel(p.byte / 1000) + " kB");
    passo("In MB: ÷ 1.000.000 = ", bel(p.byte / 1e6) + " MB");
    passo("In MiB: ÷ 1.048.576 ≈ ", bel(p.byte / 1048576) + " MiB");
    $("peso").textContent = p.byte >= 1e6 ? "≈ " + bel(p.byte / 1e6) + " MB senza compressione" : p.byte >= 1000 ? "≈ " + bel(p.byte / 1000) + " kB senza compressione" : fmt(p.byte) + " byte senza compressione";
    var t = $("confronto"); t.textContent = "";
    t.appendChild(el("tr", {}, ["Profondità", "Colori", "Byte", "MB", "MiB"].map(function (x) { return el("th", { text: x, scope: "col" }); })));
    BPP.forEach(function (o) {
      var q = pesi(w, h, o[0]);
      t.appendChild(el("tr", { class: o[0] === b ? "qui" : "" }, [
        el("td", { text: o[1] }), el("td", { class: "m", text: colori(o[0]) }), el("td", { class: "m", text: fmt(q.byte) }),
        el("td", { class: "m", text: bel(q.byte / 1e6) }), el("td", { class: "m", text: bel(q.byte / 1048576) })
      ]));
    });
    $("nota-peso").textContent = "kB e MB contano per mille, come il chilo (1 kg = 1000 g); KiB e MiB contano per 1024, che per i computer è comodo perché 1024 = 2¹⁰. " +
      "Questi sono i pesi senza compressione: un file JPEG o PNG di solito pesa molto meno, perché il programma che lo salva trova modi più corti per scrivere gli stessi pixel. Per esempio la foto 4000 × 3000 del telefono, 36 MB «crudi», in JPEG pesa di solito 3-5 MB.";
  }
  ["lw", "lh"].forEach(function (id) { $(id).addEventListener("input", disegnaPeso); });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Porta i tre cursori a 255, poi tutti a 0. Poi tutti e tre a 128.",
      "Tutte le luci al massimo danno il bianco, tutte spente il nero: lo schermo somma la luce. Quando i tre numeri sono uguali esce sempre un grigio: 128, 128, 128 (#808080) è il grigio medio. Più alto il numero, più chiaro il grigio."],
    ["Accendi solo il rosso e il verde al massimo. Che colore esce? E con verde e blu? E con rosso e blu?",
      "Rosso + verde = giallo (#FFFF00), verde + blu = ciano (#00FFFF), rosso + blu = magenta (#FF00FF). Sembra strano se pensi alle tempere, dove giallo e blu fanno il verde: lì si mescolano inchiostri che tolgono luce, qui luci che si sommano. Guarda le tre luci nel riquadro nero: dove due si sovrappongono compare proprio quel colore."],
    ["Scrivi nella casella esadecimale #F00, poi #FF0000, poi #800000.",
      "#F00 è la forma corta di #FF0000: ogni cifra vale doppia. #800000 ha il rosso a 80 esadecimale, cioè 8 × 16 = 128: un rosso spento, il bordeaux. Le due cifre di ogni luce sono un byte: la prima cifra vale 16 volte la seconda, come nel decimale le decine valgono 10 volte le unità."],
    ["Muovi il cursore del blu di un passo alla volta e guarda il binario e l'esadecimale.",
      "Ogni passo aggiunge 1. Quando le quattro cifre binarie di destra passano da 1111 a 0000, la cifra esadecimale di destra torna a 0 e quella di sinistra cresce di uno: ogni cifra esadecimale corrisponde esattamente a 4 bit. Per questo per i colori si usa l'esadecimale: è un modo corto di scrivere i bit."],
    ["Nella griglia scegli «grande, con i numeri» e poi guarda a «8 bit, grigi» e «1 bit, bianco e nero».",
      "Il disegno è sempre lo stesso, ma con meno bit per pixel si perde informazione: con 8 bit resta solo quanto è chiaro ogni pixel (256 grigi), con 1 bit solo «scuro» o «chiaro». Il peso scende da 768 byte a 256 e poi a 32: ogni byte tiene 8 pixel. Il cielo azzurro e l'erba verde, che hanno grigi diversi, a 1 bit possono finire uguali."],
    ["Dipingi due pixel con due colori che a te sembrano molto diversi, per esempio un rosso vivo (#FF0000) e un verde scuro (#008000), poi guardali a 8 bit.",
      "Il rosso diventa grigio 76, il verde scuro grigio 75: quasi uguali! Il calcolo del grigio dà pesi diversi alle tre luci (0,299 al rosso, 0,587 al verde, 0,114 al blu) perché l'occhio sente il verde molto più luminoso del blu. Per questo in una foto in bianco e nero due colori diversi possono confondersi."],
    ["Nel calcolatore scegli la foto del telefono, 4000 × 3000, e cambia la profondità di colore.",
      "A 24 bit sono 12.000.000 × 3 = 36.000.000 byte, 36 MB (circa 34,3 MiB). A 32 bit, con la trasparenza, 48 MB; a 8 bit 12 MB; a 1 bit 1,5 MB. Il peso cresce in proporzione ai bit per pixel. Il JPEG che trovi nella galleria pesa 3-5 MB perché è compresso: alcuni dettagli che l'occhio non nota vengono buttati via."],
    ["Raddoppia la larghezza e l'altezza di un'immagine. Il peso raddoppia?",
      "No: diventa quattro volte tanto, perché raddoppiano sia le colonne sia le righe (2 × 2 = 4). Prova con 1920 × 1080 (Full HD) e 3840 × 2160 (4K): a 24 bit si passa da circa 6,2 MB a circa 24,9 MB. Per lo stesso motivo un video 4K consuma molti più dati di uno Full HD."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  costruisciTela(); disegnaScelte(); disegnaColore(); disegnaTela(); disegnaPeso();
})();
