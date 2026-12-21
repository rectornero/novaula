/* Il suono in numeri (Laboratorio Novaula). Nessuna rete, nessun salvataggio.
   L'audio si genera nella pagina (Web Audio) e parte solo su un clic. */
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
  /* numeri all'italiana: 44 100 e 1411,2 */
  function nf(x, dec) {
    if (!isFinite(x)) return "–";
    var neg = x < 0; x = Math.abs(x);
    var s = x.toFixed(dec || 0), p = s.split(".");
    if (p[0].length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
    return (neg && Number(s) !== 0 ? "−" : "") + p.join(",");
  }
  /* come nf, ma senza zeri inutili in fondo (1,50 → 1,5; 2,00 → 2) */
  function nfc(x, dec) { var s = nf(x, dec); return s.indexOf(",") >= 0 ? s.replace(/0+$/, "").replace(/,$/, "") : s; }
  function pad(s, n) { while (s.length < n) s = "0" + s; return s; }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); };
      box.appendChild(b);
    });
  }

  /* ---------- Stato ---------- */
  var S = { f1: 500, a1: 1, due: false, f2: 1500, a2: 0.3, fs: 8000, bits: 3, win: 0 };
  var ESEMPI = [
    ["lez", "La lezione: 500 Hz, 8000 Hz, 3 bit", { f1: 500, a1: 1, due: false, fs: 8000, bits: 3, win: 0 },
      "Lo stesso disegno della lezione: 16 misure per ogni oscillazione, arrotondate a 8 livelli (3 bit)."],
    ["la", "Il La del diapason in qualità CD", { f1: 440, a1: 0.8, due: false, fs: 44100, bits: 16, win: 0 },
      "440 Hz è la nota La che si usa per accordare. Qualità CD: 44 100 misure al secondo, 16 bit. Gli scalini sono così fitti che non si vedono più."],
    ["fischio", "Il fischio al telefono", { f1: 5000, a1: 0.9, due: false, fs: 8000, bits: 8, win: 1 },
      "Un arbitro fischia a 5000 Hz durante una telefonata tradizionale, che fa 8000 misure al secondo (8 bit)."],
    ["ruota", "La ruota che sembra ferma", { f1: 1000, a1: 0.9, due: false, fs: 1000, bits: 8, win: 5 },
      "Una misura sola per ogni oscillazione: si trova sempre lo stesso punto dell'onda."],
    ["armonica", "Una nota con un'armonica", { f1: 440, a1: 0.6, due: true, f2: 1320, a2: 0.3, fs: 44100, bits: 16, win: 0 },
      "Una nota vera non è una sola onda: qui al La (440 Hz) si somma un'onda tre volte più veloce (1320 Hz), più debole. Insieme danno una forma diversa: il timbro."],
    ["forte", "Troppo forte: il clipping", { f1: 440, a1: 1.4, due: false, fs: 44100, bits: 8, win: 0 },
      "Il suono è più forte del massimo che i numeri sanno scrivere (ampiezza 140%)."]
  ];
  var esempio = "lez";

  /* ---------- I conti del convertitore ---------- */
  function onde() {
    var o = [{ f: S.f1, a: S.a1 }];
    if (S.due) o.push({ f: S.f2, a: S.a2 });
    return o;
  }
  function x(t) { var o = onde(), y = 0; for (var i = 0; i < o.length; i++) y += o[i].a * Math.sin(2 * Math.PI * o[i].f * t); return y; }
  function livelli() { return Math.pow(2, S.bits); }
  /* Come nella lezione (esercizio 17): codice = ARROTONDA((x + 1) / 2 × (livelli − 1)). Oltre il massimo si satura. */
  function codice(v) { var L = livelli(), c = Math.max(-1, Math.min(1, v)); return Math.round((c + 1) / 2 * (L - 1)); }
  function valoreDi(cod) { return cod / (livelli() - 1) * 2 - 1; }
  /* Frequenza che il lettore ricostruisce da campioni di un'onda a f, presi fs volte al secondo.
     segno −1: l'onda fantasma parte al contrario. a 0: i campioni sono tutti zero. */
  function alias(f, fs) {
    var r = f % fs;
    if (r === 0) return { f: 0, segno: 1, zero: true };
    if (2 * r === fs) return { f: fs / 2, segno: 1, zero: true };
    if (2 * r < fs) return { f: r, segno: 1, zero: false };
    return { f: fs - r, segno: -1, zero: false };
  }
  function ricostruita(t) {
    var o = onde(), y = 0;
    for (var i = 0; i < o.length; i++) { var a = alias(o[i].f, S.fs); if (!a.zero) y += a.segno * o[i].a * Math.sin(2 * Math.PI * a.f * t); }
    return y;
  }

  /* ---------- Leve (cursore + casella) ---------- */
  var LOGF = { lo: 20, hi: 20000 }, LOGS = { lo: 500, hi: 96000 };
  function logTo(r, v) { return Math.round(Math.log(v / r.lo) / Math.log(r.hi / r.lo) * 1000); }
  function logFrom(r, s) { return Math.round(r.lo * Math.pow(r.hi / r.lo, s / 1000)); }
  var LEVE = {
    f1: { box: "leve-onda", lab: "Frequenza dell'onda", hint: "quanto è acuta", unit: "Hz", min: 20, max: 20000, range: [0, 1000, 1],
      toS: function (v) { return logTo(LOGF, v); }, fromS: function (s) { return logFrom(LOGF, s); }, get: function () { return S.f1; }, set: function (v) { S.f1 = v; } },
    a1: { box: "leve-onda", lab: "Ampiezza", hint: "quanto è forte: 100% è il massimo che i numeri sanno scrivere", unit: "%", min: 0, max: 150, range: [0, 150, 1],
      toS: function (v) { return Math.round(v * 100); }, fromS: function (s) { return s / 100; }, get: function () { return Math.round(S.a1 * 100); }, set: function (v) { S.a1 = v / 100; }, pct: true },
    f2: { box: "leve-onda2", lab: "Frequenza della seconda onda", hint: "", unit: "Hz", min: 20, max: 20000, range: [0, 1000, 1],
      toS: function (v) { return logTo(LOGF, v); }, fromS: function (s) { return logFrom(LOGF, s); }, get: function () { return S.f2; }, set: function (v) { S.f2 = v; } },
    a2: { box: "leve-onda2", lab: "Ampiezza della seconda onda", hint: "", unit: "%", min: 0, max: 150, range: [0, 150, 1],
      toS: function (v) { return Math.round(v * 100); }, fromS: function (s) { return s / 100; }, get: function () { return Math.round(S.a2 * 100); }, set: function (v) { S.a2 = v / 100; }, pct: true },
    fs: { box: "leve-adc", lab: "Frequenza di campionamento", hint: "misure al secondo", unit: "Hz", min: 500, max: 96000, range: [0, 1000, 1],
      toS: function (v) { return logTo(LOGS, v); }, fromS: function (s) { return logFrom(LOGS, s); }, get: function () { return S.fs; }, set: function (v) { S.fs = v; } },
    bits: { box: "leve-adc", lab: "Bit per campione", hint: "con n bit, 2ⁿ livelli", unit: "bit", min: 1, max: 24, range: [1, 24, 1],
      toS: function (v) { return v; }, fromS: function (s) { return s; }, get: function () { return S.bits; }, set: function (v) { S.bits = v; } }
  };
  Object.keys(LEVE).forEach(function (k) {
    var L = LEVE[k], idR = "r-" + k, idN = "n-" + k;
    var r = el("input", { type: "range", id: idR, min: L.range[0], max: L.range[1], step: L.range[2], "aria-label": L.lab + " (cursore)" });
    var n = el("input", { id: idN, inputmode: "numeric", autocomplete: "off", spellcheck: "false" });
    var val = el("div", { class: "val" }, [n, el("i", { text: L.unit })]);
    $(L.box).appendChild(el("div", { class: "leva" }, [
      el("label", { for: idN }, [L.lab, L.hint ? el("span", { text: L.hint }) : null]),
      el("div", { class: "ctl" }, [r, val])
    ]));
    L.r = r; L.n = n; L.val = val;
    r.addEventListener("input", function () {
      var v = L.fromS(parseInt(r.value, 10));
      if (!L.pct) v = Math.max(L.min, Math.min(L.max, v));
      L.set(L.pct ? v * 100 : v);
      n.value = String(L.get()); val.classList.remove("bad"); esempio = ""; draw(k);
    });
    n.addEventListener("input", function () {
      var t = n.value.trim().replace(/\s|\./g, "");
      if (!/^\d+$/.test(t)) { val.classList.toggle("bad", t !== ""); return; }
      var v = parseInt(t, 10);
      if (v < L.min || v > L.max) { val.classList.add("bad"); say("Qui va un numero intero da " + nf(L.min) + " a " + nf(L.max) + ".", "warn"); return; }
      val.classList.remove("bad"); L.set(v); r.value = String(L.toS(L.pct ? v / 100 : v)); esempio = ""; draw(k, true);
    });
    n.addEventListener("blur", function () { n.value = String(L.get()); val.classList.remove("bad"); });
  });
  function syncLeve() {
    Object.keys(LEVE).forEach(function (k) {
      var L = LEVE[k], v = L.get();
      L.r.value = String(L.toS(L.pct ? v / 100 : v));
      if (document.activeElement !== L.n) L.n.value = String(v);
    });
  }

  function prefix(t) { var m = $("msg"); m.textContent = t + " " + m.textContent; }
  function say(t, cls) { var m = $("msg"); m.textContent = t || ""; m.className = "msg" + (cls ? " " + cls : ""); }

  /* ---------- Il verdetto di Nyquist ---------- */
  function verdetto() {
    var o = onde(), nyq = S.fs / 2, parti = [], cls = "ok";
    o.forEach(function (w, i) {
      var a = alias(w.f, S.fs), chi = o.length > 1 ? (i ? "La seconda onda" : "La prima onda") : "L'onda";
      if (w.a === 0) return;
      if (2 * w.f < S.fs) parti.push(chi + " (" + nf(w.f) + " Hz) sta sotto la frequenza di Nyquist (" + nfc(nyq, 1) + " Hz): " + nf(S.fs) + " misure al secondo sono più del doppio di " + nf(w.f) + ", e l'onda si ricostruisce giusta.");
      else if (2 * w.f === S.fs) { cls = "warn"; parti.push(chi + " ha frequenza esattamente uguale a quella di Nyquist: due misure per oscillazione, e qui cadono tutte sullo zero. Il teorema chiede PIÙ del doppio, non il doppio."); }
      else if (a.f === 0) { cls = "warn"; parti.push(chi + " (" + nf(w.f) + " Hz) viene misurata una volta ogni oscillazione" + (w.f > S.fs ? " (o meno)" : "") + ": si trova sempre lo stesso punto, e i campioni disegnano una linea piatta. Il suono sparisce."); }
      else if (a.zero) { cls = "warn"; parti.push(chi + " (" + nf(w.f) + " Hz) dà campioni tutti a zero: sparisce."); }
      else { cls = "warn"; parti.push("Aliasing! " + chi + " (" + nf(w.f) + " Hz) supera la frequenza di Nyquist (" + nfc(nyq, 1) + " Hz). I campioni sono gli stessi di un'onda a " + nf(a.f) + " Hz: si sentirà un suono fantasma a " + nf(a.f) + " Hz, che non c'era."); }
    });
    if (!parti.length) parti.push("Con ampiezza 0 non c'è nessun suono: tutti i campioni sono a metà, sul livello dello zero.");
    var picco = o.reduce(function (s, w) { return s + w.a; }, 0);
    if (clipping()) { parti.push("Attenzione: l'onda supera il massimo e le cime vengono tagliate (clipping). I campioni troppo alti restano bloccati all'ultimo livello."); cls = "warn"; }
    else if (picco > 1) parti.push("Le due onde sommate potrebbero superare il massimo, ma nei punti misurati non succede.");
    say(parti.join(" "), cls);
  }
  function clipping() {
    var T = Math.max(finestra(), 1 / Math.min.apply(null, onde().map(function (w) { return w.f; })));
    var N = Math.min(20000, Math.ceil(Math.max(T, 0.1) * S.fs));
    for (var n = 0; n <= N; n++) { var v = x(n / S.fs); if (v > 1 || v < -1) return true; }
    return false;
  }

  /* ---------- Finestra di tempo del grafico ---------- */
  function finestra() {
    if (S.win) return Math.min(S.win / 1000, 1000 / S.fs);
    var fr = [];
    onde().forEach(function (w) { fr.push(w.f); var a = alias(w.f, S.fs); if (!a.zero) fr.push(a.f); });
    var fmin = Math.min.apply(null, fr);
    var T = Math.max(3 / fmin, 12 / S.fs);
    return Math.min(T, 1000 / S.fs, 0.05);
  }

  /* ---------- Grafico ---------- */
  function drawChart() {
    var box = $("chart"); box.textContent = "";
    var W = Math.max(300, box.clientWidth || 640), H = Math.round(Math.min(380, Math.max(240, W * 0.5)));
    var L = S.bits <= 4 ? 50 : 40, Rm = 10, T = 12, B = 34;
    var Tw = finestra(), N = Math.floor(Tw * S.fs + 1e-9);
    var picco = Math.max(1, onde().reduce(function (s, w) { return s + w.a; }, 0));
    var Y1 = picco * 1.08;
    var sx = function (t) { return L + t / Tw * (W - L - Rm); }, sy = function (y) { return T + (1 - (y + Y1) / (2 * Y1)) * (H - T - B); };
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Grafico dell'onda in " + nfc(Tw * 1000, 2) + " millisecondi: " + (N + 1) + " campioni a " + S.bits + " bit." });
    // livelli
    var Lv = livelli();
    if (Lv <= 16) {
      for (var c = 0; c < Lv; c++) {
        var yv = valoreDi(c);
        svg.appendChild(sv("line", { class: "lv", x1: L, y1: sy(yv), x2: W - Rm, y2: sy(yv) }));
        if (S.bits <= 4 && (H - T - B) / Lv >= 11) svg.appendChild(sv("text", { class: "tk", x: L - 5, y: sy(yv) + 4, "text-anchor": "end" }, pad(c.toString(2), S.bits)));
      }
    }
    if (!(S.bits <= 4 && (H - T - B) / Lv >= 11)) {
      [[1, "max"], [0, "0"], [-1, "min"]].forEach(function (p) { svg.appendChild(sv("text", { class: "tk", x: L - 5, y: sy(p[0]) + 4, "text-anchor": "end" }, p[1])); });
    }
    if (picco > 1) [1, -1].forEach(function (v) { svg.appendChild(sv("line", { class: "fs-l", x1: L, y1: sy(v), x2: W - Rm, y2: sy(v) })); });
    svg.appendChild(sv("line", { class: "gr", x1: L, y1: sy(0), x2: W - Rm, y2: sy(0) }));
    svg.appendChild(sv("line", { class: "ax", x1: L, y1: T, x2: L, y2: H - B }));
    svg.appendChild(sv("line", { class: "ax", x1: L, y1: H - B, x2: W - Rm, y2: H - B }));
    // tacche del tempo
    var ms = Tw * 1000, passi = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000], NT = W < 460 ? 4 : 6, st = passi[passi.length - 1];
    for (var i = 0; i < passi.length; i++) if (ms / passi[i] <= NT) { st = passi[i]; break; }
    for (var j = 0; j * st <= ms + 1e-9; j++) {
      var m = j * st;
      svg.appendChild(sv("line", { class: "gr", x1: sx(m / 1000), y1: H - B, x2: sx(m / 1000), y2: H - B + 5 }));
      svg.appendChild(sv("text", { class: "tk", x: sx(m / 1000), y: H - B + 17, "text-anchor": m === 0 ? "start" : "middle" }, nfc(m, 2)));
    }
    svg.appendChild(sv("text", { class: "tl", x: W - Rm, y: H - 3, "text-anchor": "end" }, "tempo (millisecondi)"));
    // onda vera
    var fmax = Math.max.apply(null, onde().map(function (w) { return w.f; }));
    var P = Math.min(8000, Math.max(400, Math.ceil(fmax * Tw * 24))), d = [];
    for (var k = 0; k <= P; k++) { var t = Tw * k / P; d.push((k ? "L" : "M") + sx(t).toFixed(1) + " " + sy(x(t)).toFixed(1)); }
    svg.appendChild(sv("path", { class: "w-an", d: d.join("") }));
    // ricostruita
    var fr = 0; onde().forEach(function (w) { var a = alias(w.f, S.fs); if (!a.zero) fr = Math.max(fr, a.f); });
    var Pr = Math.min(4000, Math.max(300, Math.ceil(fr * Tw * 30))), dr = [];
    for (k = 0; k <= Pr; k++) { t = Tw * k / Pr; dr.push((k ? "L" : "M") + sx(t).toFixed(1) + " " + sy(ricostruita(t)).toFixed(1)); }
    svg.appendChild(sv("path", { class: "w-rc", d: dr.join("") }));
    // scalini
    var ds = [];
    for (var n = 0; n <= N; n++) {
      var q = valoreDi(codice(x(n / S.fs))), x0 = sx(n / S.fs), x1 = n === N ? W - Rm : sx((n + 1) / S.fs);
      ds.push((n ? "L" : "M") + x0.toFixed(1) + " " + sy(q).toFixed(1) + "L" + x1.toFixed(1) + " " + sy(q).toFixed(1));
    }
    svg.appendChild(sv("path", { class: "w-st", d: ds.join("") }));
    // campioni
    var passo = (W - L - Rm) / Math.max(1, N);
    if (passo >= 3) {
      var r = Math.max(2, Math.min(5, passo / 3));
      for (n = 0; n <= N; n++) {
        var v = x(n / S.fs);
        svg.appendChild(sv("circle", { class: "pt" + (v > 1 || v < -1 ? " cl" : ""), cx: sx(n / S.fs).toFixed(1), cy: sy(Math.max(-1, Math.min(1, v))).toFixed(1), r: r }));
      }
    }
    box.appendChild(svg);
    var nota = "Nella finestra: " + nfc(Tw * 1000, 2) + " ms, " + nf(N + 1) + " campioni.";
    if (passo < 3) nota += " I punti dei campioni sono troppo fitti per disegnarli: restano gli scalini.";
    if (fmax * Tw > 120) nota += " L'onda vera oscilla così in fretta che in questa finestra diventa una fascia colorata.";
    if (Lv > 16) nota += " Con " + S.bits + " bit i livelli sono troppi per disegnarli tutti.";
    $("nota-graf").textContent = nota;
  }

  /* ---------- Cifre ---------- */
  function drawCifre() {
    var box = $("cifre"); box.textContent = "";
    var Lv = livelli(), a1 = alias(S.f1, S.fs), ok1 = 2 * S.f1 < S.fs;
    var item = function (v, lab, hl) { box.appendChild(el("div", { class: hl ? "hl" : "" }, [el("b", { text: v }), el("span", { text: lab })])); };
    item(nf(Lv), "livelli: 2 alla " + S.bits + " (" + S.bits + " bit)");
    item(nfc(S.fs / S.f1, 2), "campioni per ogni oscillazione" + (S.due ? " (prima onda)" : ""), S.fs / S.f1 <= 2);
    item(nfc(S.fs / 2, 1) + " Hz", "frequenza di Nyquist (metà del campionamento)");
    item(ok1 ? nf(S.f1) + " Hz" : (a1.zero ? "silenzio" : nf(a1.f) + " Hz"), "frequenza che si sentirà" + (S.due ? " (prima onda)" : ""), !ok1);
    item("±" + nfc(100 / (Lv - 1), Lv > 1000 ? 5 : 2) + "%", "errore massimo: mezzo scalino, rispetto al massimo");
    item(nfc(S.fs * S.bits / 1000, 1) + " kbit/s", "bit al secondo, per un canale (mono)");
  }

  /* ---------- Tabella dei campioni ---------- */
  function drawTab() {
    var tb = $("tabella"); tb.textContent = "";
    tb.appendChild(el("tr", null, ["n", "istante (ms)", "misura", "livello", "in binario"].map(function (h) { return el("th", { scope: "col", text: h }); })));
    var Nmax = Math.min(16, Math.floor(finestra() * S.fs + 1e-9) + 1), cl = false;
    for (var n = 0; n < Nmax; n++) {
      var v = x(n / S.fs), c = codice(v), out = v > 1 || v < -1; if (out) cl = true;
      tb.appendChild(el("tr", { class: out ? "cl" : "" }, [
        el("td", { text: String(n) }), el("td", { text: nfc(n / S.fs * 1000, 4) }),
        el("td", { text: (v >= 0 ? "+" : "") + nf(v, 3) }), el("td", { text: nf(c) }),
        el("td", { class: "bin", text: pad(c.toString(2), S.bits) })
      ]));
    }
    var Lv = livelli();
    $("nota-tab").textContent = "Livello = arrotonda((misura + 1) ÷ 2 × " + nf(Lv - 1) + "): così −1 diventa il livello 0 e +1 il livello " + nf(Lv - 1) + ". Ogni riga occupa " + S.bits + " bit nel file." +
      (cl ? " Le righe colorate sono campioni oltre il massimo: restano bloccati al livello estremo (saturazione)." : "") +
      (S.bits >= 8 ? " Nei file WAV a 16 bit gli stessi livelli si scrivono spostati in giù di metà, da −32 768 a 32 767 (complemento a due)." : "");
  }

  /* ---------- Disegno generale ---------- */
  function draw() {
    $("leve-onda2").hidden = !S.due; $("due").checked = S.due;
    syncLeve();
    chips($("esempi"), ESEMPI.map(function (e) { return [e[0], e[1]]; }), function () { return esempio; }, function (id) {
      var e = ESEMPI.filter(function (q) { return q[0] === id; })[0];
      for (var k in e[2]) S[k] = e[2][k];
      esempio = id; draw(); prefix(e[3]);
    });
    chips($("fs-tipici"), [[8000, "8000 telefono"], [16000, "16 000 voce"], [44100, "44 100 CD"], [48000, "48 000 video"], [96000, "96 000 studio"]],
      function () { return S.fs; }, function (v) { S.fs = v; esempio = ""; draw(); });
    chips($("finestra"), [[0, "automatica"], [0.5, "0,5 ms"], [1, "1 ms"], [2, "2 ms"], [5, "5 ms"], [10, "10 ms"], [20, "20 ms"]],
      function () { return S.win; }, function (v) { S.win = v; draw(); });
    verdetto(); drawCifre(); drawChart(); drawTab(); drawPeso();
  }
  $("due").addEventListener("change", function () { S.due = $("due").checked; esempio = ""; draw(); });

  /* ---------- Ascolto ---------- */
  var ctx = null, sorgente = null, DUR = 1.5, VOL = 0.1;
  function ferma() { if (sorgente) { try { sorgente.stop(); } catch (e) { /* già ferma */ } sorgente = null; } }
  function suona(digitale) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { $("audio-msg").textContent = "Questo browser non sa generare suoni."; return; }
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume();
    ferma();
    var rate = ctx.sampleRate, buf, nota = "";
    if (!digitale) {
      buf = ctx.createBuffer(1, Math.round(DUR * rate), rate);
      var d = buf.getChannelData(0), sc = 1 / Math.max(1, onde().reduce(function (s, w) { return s + w.a; }, 0));
      for (var i = 0; i < d.length; i++) d[i] = x(i / rate) * sc;
      nota = "Sta suonando l'onda vera" + (S.due ? " (le due onde sommate)." : " a " + nf(S.f1) + " Hz.");
    } else {
      try {
        // Il browser legge i campioni al ritmo scelto e li leviga come il filtro di un DAC.
        buf = ctx.createBuffer(1, Math.round(DUR * S.fs), S.fs);
        var dd = buf.getChannelData(0);
        for (var j = 0; j < dd.length; j++) dd[j] = valoreDi(codice(x(j / S.fs)));
      } catch (e) {
        // Campionamento troppo basso per il browser: ogni campione si tiene fermo fino al prossimo (gli scalini).
        buf = ctx.createBuffer(1, Math.round(DUR * rate), rate);
        var dz = buf.getChannelData(0);
        for (var h = 0; h < dz.length; h++) dz[h] = valoreDi(codice(x(Math.floor(h * S.fs / rate) / S.fs)));
        nota = " (Con così pochi campioni il browser suona gli scalini così come sono: senti anche il loro ronzio.)";
      }
      var al = onde().map(function (w) { return alias(w.f, S.fs); });
      nota = "Sta suonando la versione digitale: " + nf(S.fs) + " campioni al secondo, " + S.bits + " bit" +
        (al.some(function (a, k) { return a.f !== onde()[k].f; }) ? ". Con l'aliasing la nota cambia." : ".") + nota;
    }
    var src = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime + 0.02;
    src.buffer = buf; src.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(VOL, t0 + 0.03);
    g.gain.setValueAtTime(VOL, t0 + DUR - 0.06); g.gain.linearRampToValueAtTime(0, t0 + DUR);
    src.start(t0); src.stop(t0 + DUR + 0.02);
    src.onended = function () { if (sorgente === src) { sorgente = null; $("audio-msg").textContent = "Fine. Premi di nuovo per riascoltare, anche dopo aver cambiato qualcosa."; } };
    sorgente = src;
    $("audio-msg").textContent = nota;
  }
  $("play-or").onclick = function () { suona(false); };
  $("play-dg").onclick = function () { suona(true); };
  $("stop").onclick = function () { ferma(); $("audio-msg").textContent = "Fermato."; };

  /* ---------- Quanto pesa ---------- */
  var P = { bit: 16, can: 2, mp3: 128 };
  function leggiInt(id, max) {
    var t = $(id).value.trim().replace(/\s|\./g, "");
    if (t === "") t = "0";
    if (!/^\d+$/.test(t) || parseInt(t, 10) > max) { $(id).classList.add("bad"); return null; }
    $(id).classList.remove("bad"); return parseInt(t, 10);
  }
  function drawPeso() {
    chips($("p-fs-chips"), [[8000, "8000"], [16000, "16 000"], [44100, "44 100"], [48000, "48 000"], [96000, "96 000"]],
      function () { return leggiInt("p-fs", 1e7); }, function (v) { $("p-fs").value = String(v); drawPeso(); });
    chips($("p-bit"), [[8, "8"], [16, "16"], [24, "24"]].concat([8, 16, 24].indexOf(P.bit) < 0 ? [[P.bit, String(P.bit)]] : []), function () { return P.bit; }, function (v) { P.bit = v; drawPeso(); });
    chips($("p-can"), [[1, "1 · mono"], [2, "2 · stereo"], [6, "6 · cinema 5.1"]], function () { return P.can; }, function (v) { P.can = v; drawPeso(); });
    chips($("p-mp3"), [[64, "64 kbit/s"], [96, "96"], [128, "128"], [192, "192"], [320, "320"]], function () { return P.mp3; }, function (v) { P.mp3 = v; drawPeso(); });
    var out = $("p-out"); out.textContent = "";
    var fs = leggiInt("p-fs", 1000000), mi = leggiInt("p-min", 6000), se = leggiInt("p-sec", 59);
    if (fs === null || mi === null || se === null) { $("p-msg").textContent = "Controlla le caselle colorate: servono numeri interi (campionamento fino a 1 000 000, secondi da 0 a 59)."; return; }
    $("p-msg").textContent = "";
    var sec = mi * 60 + se, br = fs * P.bit * P.can, byte = br * sec / 8, mp3 = P.mp3 * 1000 * sec / 8;
    var mb = function (b) { return b >= 1e9 ? nfc(b / 1e9, 2) + " GB" : b >= 1e6 ? nfc(b / 1e6, 2) + " MB" : b >= 1e3 ? nfc(b / 1e3, 1) + " kB" : nf(b) + " byte"; };
    out.appendChild(el("p", { class: "conto" }, ["Bitrate: " + nf(fs) + " × " + P.bit + " × " + P.can + " = ", el("b", { text: nf(br) + " bit/s" }), " (" + nfc(br / 1000, 1) + " kbit/s)"]));
    out.appendChild(el("p", { class: "conto" }, ["Peso: " + nf(fs) + " × " + P.bit + " × " + P.can + " × " + nf(sec) + " ÷ 8 = ", el("b", { text: nf(byte, byte % 1 ? 1 : 0) + " byte" }), " ≈ " + mb(byte)]));
    out.appendChild(el("p", { class: "conto" }, ["MP3 a " + P.mp3 + " kbit/s: " + nf(P.mp3 * 1000) + " × " + nf(sec) + " ÷ 8 = ", el("b", { text: nf(mp3) + " byte" }), " ≈ " + mb(mp3)]));
    var barre = el("div", { class: "barre" }), mx = Math.max(byte, mp3, 1);
    [["Non compresso (WAV)", byte, ""], ["MP3 a " + P.mp3 + " kbit/s", mp3, " mp3"]].forEach(function (b) {
      var fill = el("div"); fill.style.width = (b[1] / mx * 100).toFixed(2) + "%";
      barre.appendChild(el("div", { class: "barra" + b[2] }, [el("div", { class: "t" }, [el("span", { text: b[0] }), el("b", { text: mb(b[1]) })]), el("div", { class: "b", "aria-hidden": "true" }, [fill])]));
    });
    out.appendChild(barre);
    var rapp = br / (P.mp3 * 1000);
    out.appendChild(el("p", { class: "small", style: "margin:10px 0 0" }, [sec === 0 ? "Con durata 0 non c'è niente da salvare. " : "",
      rapp >= 1 ? "L'MP3 è circa " + nfc(rapp, 1) + " volte più leggero: getta via i suoni che l'orecchio non sente bene (compressione con perdita)." :
        "Qui l'MP3 sarebbe più pesante dell'audio non compresso: comprimere un audio già così leggero non ha senso.",
      " 1 MB = 1 000 000 byte, come nelle lezioni sulle immagini."]));
  }
  ["p-fs", "p-min", "p-sec"].forEach(function (id) { $(id).addEventListener("input", drawPeso); });
  $("p-prendi").onclick = function () { $("p-fs").value = String(S.fs); P.bit = S.bits; drawPeso(); };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con l'esempio «La lezione», leggi la colonna «livello» della tabella. Riconosci la fila di numeri?",
      "Sono 4, 5, 6, 7, 7, 7, 6, 5, 4, 2, 1, 0, 0, 0, 1, 2: gli stessi codici del disegno della lezione e dell'esercizio in Calc. Ogni livello in binario occupa 3 bit, e quei bit uno dopo l'altro sono il file audio."],
    ["Lascia tutto com'è e aumenta i bit: 3, 4, 5, poi 8. Guarda gli scalini e la casella «errore massimo».",
      "Ogni bit in più raddoppia i livelli, quindi gli scalini diventano alti la metà e anche l'errore si dimezza. Con 8 bit (256 livelli) quasi non si distinguono dall'onda. Ma la forma dell'onda e la sua frequenza non cambiano: più bit danno meno fruscio, non suoni più acuti."],
    ["Con l'onda a 500 Hz, abbassa piano la frequenza di campionamento: 4000, 2000, 1200, 900, 700… Quando l'onda tratteggiata smette di coincidere con quella vera?",
      "Finché fai più di 1000 misure al secondo (più del doppio di 500) la tratteggiata coincide con l'onda vera. Sotto 1000 compare un'onda più lenta: a 700 misure al secondo i campioni sono quelli di un'onda a 700 − 500 = 200 Hz. È l'aliasing: un suono fantasma più grave."],
    ["Metti campionamento 1000 Hz e onda a 500 Hz: esattamente il doppio. Perché il teorema chiede «più del doppio» e non «il doppio»?",
      "Con due misure per oscillazione le misure possono cadere sempre nello stesso punto: qui cadono tutte sullo zero, e l'onda sparisce. Con un'onda spostata cadrebbero altrove, e si otterrebbe un'onda di ampiezza sbagliata. Serve almeno un pizzico in più del doppio per prendere sempre un punto in salita e uno in discesa."],
    ["Prova l'esempio «La ruota che sembra ferma», poi sposta di poco la frequenza dell'onda: 1010 Hz, 990 Hz.",
      "Con una misura per oscillazione si fotografa sempre lo stesso punto: linea piatta. A 1010 Hz l'onda è un po' più veloce delle misure, e ogni misura la trova un pochino più avanti: i campioni disegnano un'onda lentissima, a 10 Hz. È lo stesso motivo per cui nei video le ruote sembrano ferme o girano piano."],
    ["Prova «Il fischio al telefono» e premi i due pulsanti di ascolto.",
      "Il fischio è a 5000 Hz, ma il telefono misura 8000 volte al secondo e arriva solo fino a 4000 Hz. I campioni sono quelli di un'onda a 8000 − 5000 = 3000 Hz: senti un fischio più grave che nessuno ha fatto. Per questo prima dell'ADC si mette un filtro anti-aliasing, che toglie i suoni sopra la metà del campionamento."],
    ["Scegli «Troppo forte: il clipping», poi alza i bit fino a 16. Le cime tagliate tornano?",
      "No. Con l'ampiezza oltre il 100% le misure superano l'ultimo livello e restano bloccate lì: le cime diventano piatte e si sente un gracchiare. Più bit non aiutano, perché il massimo resta il massimo: bisogna registrare più piano. Abbassando il volume dopo, si abbassa anche l'onda già tagliata."],
    ["Nel calcolatore «Quanto pesa?» lascia 44 100 Hz, 16 bit, stereo, 1 minuto. Poi metti 3 min 30 s e confronta con l'MP3 a 128 kbit/s.",
      "Un minuto di CD sono 44 100 × 16 × 2 × 60 ÷ 8 = 10 584 000 byte, circa 10,6 MB. Una canzone di 3 min 30 s ne pesa circa 37 MB, in MP3 a 128 kbit/s solo 3,36 MB: circa 11 volte meno, perché l'MP3 butta via quello che l'orecchio non sente bene."],
    ["Nel calcolatore prova un podcast di 25 minuti: prima 48 000 Hz, 24 bit, stereo; poi 44 100 Hz, 16 bit, mono.",
      "48 000 × 24 × 2 × 1500 ÷ 8 = 432 000 000 byte (432 MB); in mono a 44 100 Hz e 16 bit 132,3 MB. Per una voce sola il secondo canale ripete quasi lo stesso segnale: con mono il peso si dimezza senza perdere niente di importante."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(drawChart, 120); });
  draw();
  prefix(ESEMPI[0][3]);
})();
