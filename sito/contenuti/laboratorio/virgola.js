/* Numeri con la virgola, IEEE 754 (Laboratorio Novaula). Nessuna rete, nessun salvataggio.
   La verità sui bit la dà DataView (setUint32 / getFloat32); i decimali esatti si calcolano con BigInt. */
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
  function pad(s, n) { while (s.length < n) s = "0" + s; return s; }

  /* ---------- Bit e float ---------- */
  var dv = new DataView(new ArrayBuffer(4));
  function f32(u) { dv.setUint32(0, u >>> 0); return dv.getFloat32(0); }
  function bitsOf(x) { dv.setFloat32(0, x); return dv.getUint32(0); }
  function parti(u) { return { s: u >>> 31, e: (u >>> 23) & 255, m: u & 0x7FFFFF }; }
  function nextUp(u) {
    var p = parti(u);
    if (p.e === 255 && p.m) return u;            // NaN
    if (u === 0 || u === 0x80000000) return 1;   // da ±0 al più piccolo positivo
    if (!p.s) return u === 0x7F800000 ? u : u + 1;
    return u - 1;
  }
  function flip(u) { return (u ^ 0x80000000) >>> 0; }
  function nextDown(u) { return flip(nextUp(flip(u))); }

  /* ---------- Aritmetica esatta con BigInt ---------- */
  var B0 = BigInt(0), B1 = BigInt(1), B2 = BigInt(2), B5 = BigInt(5), B10 = BigInt(10);
  function babs(x) { return x < B0 ? -x : x; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  // Il valore esatto di un float finito: n / d, con d potenza di 2.
  function ratBits(u) {
    var p = parti(u), M = BigInt(p.e ? p.m + 0x800000 : p.m), E = p.e ? p.e - 150 : -149, n, d;
    if (E >= 0) { n = M << BigInt(E); d = B1; } else { n = M; d = B1 << BigInt(-E); }
    return { n: p.s ? -n : n, d: d };
  }
  // Scrive n / d in decimale esatto (d deve dividere una potenza di 10).
  function toScaled(n, d) {
    var j = 0, k = 0, x = d;
    while (x % B2 === B0) { x /= B2; j++; }
    while (x % B5 === B0) { x /= B5; k++; }
    var K = Math.max(j, k);
    return { v: n * (B10 ** BigInt(K)) / d, K: K };
  }
  function mig(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function fmtScaled(v, K) {
    var neg = v < B0, s = pad(babs(v).toString(), K + 1);
    var i = s.slice(0, s.length - K), f = K ? s.slice(s.length - K).replace(/0+$/, "") : "";
    return (neg ? "−" : "") + mig(i) + (f ? "," + f : "");
  }
  function dec(n, d) { var t = toScaled(n, d); return fmtScaled(t.v, t.K); }
  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  function sup(x) { return String(x).split("").map(function (c) { return SUP[c] || c; }).join(""); }
  // Notazione scientifica breve (3 cifre dopo la virgola) di n / d.
  function sci(n, d) {
    var t = toScaled(n, d), s = babs(t.v).toString();
    if (s === "0") return "0";
    var ex = s.length - 1 - t.K;
    var m = Number(s.slice(0, 1) + "." + s.slice(1, 12));
    var mt = m.toFixed(3);
    if (mt === "10.000") { mt = "1.000"; ex++; }
    return (t.v < B0 ? "−" : "") + mt.replace(".", ",") + " × 10" + sup(ex);
  }

  /* ---------- Come lo scriverebbe un programma ---------- */
  function corto(f) {
    if (isNaN(f)) return "NaN";
    if (!isFinite(f)) return f > 0 ? "Infinity" : "-Infinity";
    if (f === 0) return 1 / f < 0 ? "-0.0" : "0.0";
    for (var p = 1; p <= 9; p++) { var s = f.toPrecision(p); if (Math.fround(+s) === f) return String(+s); }
    return String(f);
  }
  function ita(f) {
    if (isNaN(f)) return "NaN";
    if (!isFinite(f)) return f > 0 ? "+∞" : "−∞";
    if (f === 0) return 1 / f < 0 ? "−0" : "0";
    var s = corto(f), m = s.split("e");
    var a = m[0].replace("-", "−").replace(".", ",");
    if (m.length === 1 && !/,/.test(a)) a = a.replace(/\d+/, function (x) { return mig(x); });
    return m.length > 1 ? a + " × 10" + sup(+m[1]) : a;
  }

  /* ---------- Leggere quello che scrive lo studente ---------- */
  function leggi(txt) {
    var t = txt.trim().toLowerCase().replace(/[\s_']/g, "").replace(/−/g, "-");
    if (t === "" || t === "-" || t === "+") return null;
    var sp = /^([+-]?)(inf|infinity|infinito|∞)$/.exec(t);
    if (sp) return { spec: sp[1] === "-" ? -Infinity : Infinity };
    if (/^[+-]?nan$/.test(t)) return { spec: NaN };
    if (t.indexOf(",") >= 0 && t.indexOf(".") >= 0) return { err: "Usa la virgola oppure il punto, non tutti e due." };
    t = t.replace(",", ".");
    var r = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d{1,4}))?$/.exec(t);
    if (!r || (r[2] + (r[3] || "")) === "") return { err: "Non riesco a leggerlo come numero. Esempi: 12,75 · −0,1 · 3e8 · 1,5e-7." };
    var cifre = (r[2] || "") + (r[3] || ""), e10 = (r[4] ? parseInt(r[4], 10) : 0) - (r[3] || "").length;
    var n = BigInt(cifre.replace(/^0+(?=\d)/, "")), d = B1;
    if (e10 > 400 || e10 < -500) return { num: Number((r[1] || "") + cifre + "e" + e10), troppo: true, neg: r[1] === "-" };
    if (e10 >= 0) n = n * (B10 ** BigInt(e10)); else d = B10 ** BigInt(-e10);
    if (r[1] === "-") n = -n;
    return { n: n, d: d, num: Number(t), neg: r[1] === "-" };
  }
  // Il float più vicino a n / d (arrotondamento al più vicino, a parità quello con l'ultimo bit 0).
  function vicino(q) {
    var f = Math.fround(q.num);
    if (q.num === 0 || f === 0) return q.neg ? 0x80000000 : 0;
    if (!isFinite(f)) return bitsOf(f);
    var u = bitsOf(f), best = null;
    [u, nextUp(u), nextDown(u)].forEach(function (c) {
      var p = parti(c); if (p.e === 255) return;
      var r = ratBits(c), dist = babs(q.n * r.d - r.n * q.d), den = r.d; // |q - r| = dist / (q.d * r.d)
      if (!best) { best = { c: c, dist: dist, den: den }; return; }
      var a = dist * best.den, b = best.dist * den;
      if (a < b || (a === b && (c & 1) === 0)) best = { c: c, dist: dist, den: den };
    });
    return best.c;
  }

  /* ---------- Stato ---------- */
  var S = { u: 0x3F800000, scritto: null, preset: "1" };
  var PRESET = [
    ["1", "1", "1"], ["-6.5", "−6,5", "-6,5"], ["0.1", "0,1", "0,1"], ["25", "25 °C (41C80000)", null, 0x41C80000],
    ["12.75", "12,75", "12,75"], ["16777217", "16 777 217", "16777217"],
    ["max", "il più grande", null, 0x7F7FFFFF], ["minn", "il più piccolo normale", null, 0x00800000], ["mind", "il più piccolo di tutti", null, 0x00000001],
    ["z", "0", null, 0], ["mz", "−0", null, 0x80000000], ["inf", "∞", null, 0x7F800000], ["nan", "NaN", null, 0x7FC00000]
  ];

  function costruisciBit() {
    var box = $("fbits"); box.textContent = "";
    [["s", "segno", 31, 31], ["e", "esponente", 30, 23], ["m", "mantissa", 22, 0]].forEach(function (g) {
      var inn = el("div", { class: "in" });
      for (var i = g[2]; i >= g[3]; i--) {
        var lab = g[0] === "s" ? "Bit del segno" : g[0] === "e" ? "Bit dell'esponente di peso " + Math.pow(2, i - 23) : "Bit della mantissa di peso 2 alla meno " + (23 - i);
        var b = el("button", { class: "fb", type: "button", "data-i": String(i), "aria-label": lab, "aria-pressed": "false", text: "0" });
        b.onclick = (function (k) { return function () { S.u = (S.u ^ (k === 31 ? 0x80000000 : 1 << k)) >>> 0; S.scritto = null; S.preset = null; $("msg").textContent = ""; draw(); }; })(i);
        inn.appendChild(b);
      }
      box.appendChild(el("div", { class: "fg " + g[0] }, [inn, el("span", { class: "lab", id: "lab-" + g[0], text: g[1] })]));
    });
  }

  function drawChips() {
    var box = $("preset"); box.textContent = "";
    PRESET.forEach(function (p) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(S.preset === p[0]), text: p[1] });
      b.onclick = function () {
        S.preset = p[0]; $("msg").textContent = "";
        if (p[2] !== null) { $("dec").value = p[2]; scrivi(p[2]); S.preset = p[0]; draw(); return; }
        S.u = p[3] >>> 0; S.scritto = null; draw();
      };
      box.appendChild(b);
    });
  }

  function scrivi(txt) {
    var q = leggi(txt);
    if (!q) return false;
    if (q.err) { $("dec").classList.add("bad"); $("msg").textContent = q.err; return false; }
    $("dec").classList.remove("bad"); $("msg").textContent = "";
    if (q.spec !== undefined) { S.u = isNaN(q.spec) ? 0x7FC00000 : q.spec > 0 ? 0x7F800000 : 0xFF800000; S.scritto = { spec: true }; }
    else if (q.troppo) { S.u = bitsOf(Math.fround(q.num)); S.scritto = { troppo: true, num: q.num }; }
    else { S.u = vicino(q) >>> 0; S.scritto = q; }
    S.preset = null;
    return true;
  }

  /* ---------- Disegno ---------- */
  function draw(skip) {
    var u = S.u, p = parti(u), f = f32(u), bits = pad(u.toString(2), 32);
    drawChips();
    $("fbits").querySelectorAll(".fb").forEach(function (b) {
      var on = bits[31 - +b.getAttribute("data-i")] === "1";
      b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "1" : "0";
    });
    $("lab-e").textContent = "esponente: " + p.e;
    if (skip !== "hex") { $("hex").value = pad(u.toString(16).toUpperCase(), 8); $("hex").classList.remove("bad"); }
    if (skip !== "dec" && !S.scritto) { $("dec").value = corto(f).replace(".", ","); $("dec").classList.remove("bad"); }
    $("valore").textContent = ita(f);

    var tipo, spiega;
    var mb = bits.slice(9), mbt = mb.replace(/0+$/, "");
    if (p.e === 255 && p.m === 0) { tipo = "infinito"; spiega = "Esponente tutto a 1 e mantissa a 0 vogliono dire infinito (" + (p.s ? "−∞" : "+∞") + "). Esce quando un conto supera il float più grande (circa 3,4 × 10³⁸), cioè in un overflow, o dividendo per zero: 1.0f / 0 dà Infinity e il programma va avanti, mentre con gli int 1 / 0 lo ferma."; }
    else if (p.e === 255) { tipo = "NaN, non un numero"; spiega = "Esponente tutto a 1 e mantissa diversa da 0: NaN, «Not a Number». È il risultato di un conto che non ha senso, come 0.0 / 0 o la radice di −1. Attenzione: NaN non è uguale a niente, nemmeno a se stesso; in Java si controlla con Float.isNaN(x)."; }
    else if (p.e === 0 && p.m === 0) { tipo = p.s ? "zero negativo" : "zero"; spiega = "Lo zero non si può scrivere come «1,qualcosa × 2 alla qualcosa»: per questo esponente e mantissa tutti a 0 sono riservati allo zero." + (p.s ? " Con il bit di segno a 1 è −0: per i confronti vale come 0, esiste perché il segno ha un bit tutto suo (modulo e segno)." : ""); }
    else if (p.e === 0) { tipo = "denormalizzato (subnormale)"; spiega = "Esponente tutto a 0 ma mantissa diversa da 0: è un numero denormalizzato. Qui l'1 nascosto diventa 0 e l'esponente resta fermo a −126. Servono a scendere ancora più vicino allo zero, perdendo pian piano cifre, invece di saltare subito a 0. Il più piccolo di tutti è 2⁻¹⁴⁹, circa 1,4 × 10⁻⁴⁵."; }
    else { tipo = "normale"; spiega = "Un float normale: esponente tra 1 e 254. Davanti alla mantissa c'è sempre l'«1,» nascosto, che non occupa bit: così i 23 bit salvati valgono come 24."; }
    $("tipo").textContent = "float " + tipo;
    $("spiega").textContent = spiega;
    $("v-s").textContent = p.s + " → " + (p.s ? "negativo" : "positivo");
    $("v-e").textContent = bits.slice(1, 9) + " = " + p.e + (p.e === 0 ? " (riservato: zero e denormalizzati)" : p.e === 255 ? " (riservato: infinito e NaN)" : " → " + p.e + " − 127 = " + String(p.e - 127).replace("-", "−"));
    $("v-m").textContent = mb + (p.e === 0 || p.e === 255 ? "" : " → 1," + (mbt || "0") + "₂");

    var fo = $("formula");
    if (p.e === 255) fo.textContent = p.m ? "Nessuna formula: è NaN." : "Nessuna formula: è " + (p.s ? "−∞" : "+∞") + ".";
    else if (p.e === 0) fo.textContent = "(−1)" + sup(p.s) + " × 0," + (mbt || "0") + "₂ × 2⁻¹²⁶ = " + ita(f);
    else {
      var E = p.e - 127, mant = dec(BigInt(p.m + 0x800000), BigInt(0x800000));
      var pot = E >= -10 && E <= 30 ? " (" + dec(E >= 0 ? B1 << BigInt(E) : B1, E >= 0 ? B1 : B1 << BigInt(-E)) + ")" : "";
      fo.textContent = "(−1)" + sup(p.s) + " × 1," + (mbt || "0") + "₂ × 2" + "⁽" + sup(p.e) + "⁻¹²⁷⁾" + "\n= " + (p.s ? "−1" : "+1") + " × " + mant + " × 2" + sup(E) + pot + " = " + ita(f);
      fo.style.whiteSpace = "pre-line";
    }

    var kv = $("salvato"); kv.textContent = "";
    var riga = function (k, v, cls) { kv.appendChild(el("span", { class: "k", text: k })); kv.appendChild(el("span", { class: "v" + (cls ? " " + cls : ""), text: v })); };
    if (p.e === 255) {
      riga("Valore", p.m ? "NaN: non è un numero" : (p.s ? "meno" : "più") + " infinito");
      riga("Il decimale più corto che dà questo float", corto(f));
      riga("In esadecimale", "0x" + pad(u.toString(16).toUpperCase(), 8));
    } else {
      var r = ratBits(u);
      riga("Valore esatto salvato", dec(r.n, r.d));
      riga("Il decimale più corto che dà questo float", corto(f));
      riga("In esadecimale", "0x" + pad(u.toString(16).toUpperCase(), 8));
      var eu = (p.e === 0 ? 1 : p.e) - 150;
      riga("Distanza dal float successivo", eu < 0 ? "2" + sup(eu) + " ≈ " + sci(B1, B1 << BigInt(-eu)) : "2" + sup(eu) + " = " + mig(String(Math.pow(2, eu))));
      var su = nextUp(u), giu = nextDown(u);
      riga("Il float appena sotto", parti(giu).e === 255 ? "−∞" : dec(ratBits(giu).n, ratBits(giu).d));
      riga("Il float appena sopra", parti(su).e === 255 ? "+∞" : dec(ratBits(su).n, ratBits(su).d));
    }
    drawErrore(f);
  }

  function binario(n, d) {
    n = babs(n);
    var ip = n / d, rem = n % d, cifre = [], visti = new Map(), inizio = -1;
    while (rem !== B0 && cifre.length < 400) {
      var key = rem.toString();
      if (visti.has(key)) { inizio = visti.get(key); break; }
      visti.set(key, cifre.length);
      rem *= B2;
      if (rem >= d) { cifre.push("1"); rem -= d; } else cifre.push("0");
    }
    return { int: ip.toString(2), cifre: cifre, finisce: rem === B0, inizio: inizio };
  }

  function drawErrore(f) {
    var box = $("errore"); box.textContent = "";
    var q = S.scritto;
    if (!q) { box.appendChild(el("p", { class: "muted", style: "margin:0", text: "Scrivi un numero nella casella in alto (per esempio 0,1, oppure scegli l'esempio «0,1») per vedere quanto il float si allontana da quello che hai scritto." })); return; }
    if (q.spec) { box.appendChild(el("p", { style: "margin:0", text: "Hai scritto un valore speciale: si salva esatto, non c'è errore da calcolare." })); return; }
    if (q.troppo) { box.appendChild(el("p", { style: "margin:0", text: !isFinite(f) ? "Il numero è enormemente grande: diventa infinito (overflow)." : "Il numero è enormemente vicino a zero: diventa 0 (underflow)." })); return; }
    var kv = el("div", { class: "kv" });
    var riga = function (k, v, cls) { kv.appendChild(el("span", { class: "k", text: k })); kv.appendChild(typeof v === "string" ? el("span", { class: "v" + (cls ? " " + cls : ""), text: v }) : v); };
    riga("Hai scritto", dec(q.n, q.d));
    var bx = binario(q.n, q.d), MOSTRA = 48, vb = el("span", { class: "v binx" });
    var parteInt = bx.int.length > 40 ? bx.int.slice(0, 40) + "…" : bx.int;
    vb.appendChild(document.createTextNode((q.n < B0 ? "−" : "") + parteInt + (bx.cifre.length ? "," : "")));
    if (bx.inizio >= 0) {
      var pre = bx.cifre.slice(0, bx.inizio).join(""), per = bx.cifre.slice(bx.inizio).join("");
      vb.appendChild(document.createTextNode(pre.slice(0, MOSTRA)));
      if (pre.length < MOSTRA) {
        vb.appendChild(el("span", { class: "per", text: per.slice(0, MOSTRA - pre.length) }));
        var resto = "", left = MOSTRA - pre.length - per.length;
        while (left > 0) { resto += per; left -= per.length; }
        vb.appendChild(document.createTextNode(resto.slice(0, Math.max(0, MOSTRA - pre.length - per.length))));
      }
      vb.appendChild(document.createTextNode("…₂"));
    } else {
      vb.appendChild(document.createTextNode(bx.cifre.slice(0, MOSTRA).join("") + (bx.cifre.length > MOSTRA || !bx.finisce ? "…" : "") + "₂"));
    }
    riga("In binario", vb);
    var r = ratBits(S.u);
    if (!isFinite(f)) {
      riga("Il float salva", f > 0 ? "+∞" : "−∞", "err");
      kv.appendChild(el("p", { class: "nota", style: "grid-column:1/-1", text: "Troppo grande per un float: oltre circa 3,4 × 10³⁸ il float diventa infinito. È un overflow. Un double (64 bit) arriva fino a circa 1,8 × 10³⁰⁸." }));
      box.appendChild(kv); return;
    }
    riga("Il float salva", dec(r.n, r.d));
    // errore = salvato − scritto, esatto
    var en = r.n * q.d - q.n * r.d, ed = r.d * q.d, g = gcd(en, ed) || B1;
    en /= g; ed /= g;
    var esatto = en === B0;
    riga("Errore (salvato − scritto)", esatto ? "0: è esatto!" : dec(en, ed), esatto ? "" : "err");
    if (!esatto) {
      riga("… in breve", "circa " + sci(en, ed));
      if (q.n !== B0) riga("Errore relativo", "circa " + sci(babs(en) * babs(q.d), ed * babs(q.n)).replace(/^−/, "") + " del numero");
    }
    var spieg;
    if (f === 0 && q.n !== B0) spieg = "Il numero è più vicino a zero del più piccolo float (circa 1,4 × 10⁻⁴⁵): diventa 0. È un underflow.";
    else if (esatto) spieg = bx.finisce ? "In binario il tuo numero finisce dopo poche cifre e ci sta nei 24 bit significativi del float (23 della mantissa più l'1 nascosto): nessun arrotondamento. Succede con le somme di potenze di 2, come 0,5 + 0,25 = 0,75, e con gli interi fino a 16 777 216." : "";
    else if (!bx.finisce) spieg = "In binario il tuo numero non finisce mai: dopo la virgola le cifre vanno avanti all'infinito" + (bx.inizio >= 0 ? ", ripetendo il gruppo evidenziato" : "") + ". È come 1/3 = 0,333… in decimale. Il float tiene solo 24 cifre binarie significative (23 della mantissa più l'1 nascosto) e arrotonda al float più vicino: ecco l'errore.";
    else spieg = "In binario il tuo numero finisce, ma ha più di 24 cifre significative: non ci stanno nel float (23 bit di mantissa più l'1 nascosto), e le ultime si arrotondano. Per esempio 16 777 217 = 2²⁴ + 1 ha bisogno di 25 cifre binarie.";
    if (!esatto && f !== 0) {
      spieg += " Il tuo numero cade tra due float vicini; il float salva quello più vicino. Guarda «il float appena sotto» e «appena sopra» nel riquadro qui sopra.";
    }
    if (spieg) kv.appendChild(el("p", { class: "nota", style: "grid-column:1/-1;margin-bottom:0", text: spieg }));
    box.appendChild(kv);
  }

  /* ---------- Caselle e pulsanti ---------- */
  $("dec").addEventListener("input", function () { if (scrivi($("dec").value)) draw("dec"); });
  $("hex").addEventListener("input", function () {
    var t = $("hex").value.trim().replace(/^0x/i, "").replace(/\s+/g, "");
    if (t === "") return;
    if (!/^[0-9a-f]{1,8}$/i.test(t)) { $("hex").classList.add("bad"); $("msg").textContent = "Da 1 a 8 cifre esadecimali: 0-9 e A-F (32 bit = 8 cifre)."; return; }
    $("hex").classList.remove("bad"); $("msg").textContent = "";
    S.u = parseInt(t, 16) >>> 0; S.scritto = null; S.preset = null; draw("hex");
  });
  $("hex").addEventListener("blur", function () { draw(); });
  $("su").onclick = function () { S.u = nextUp(S.u) >>> 0; S.scritto = null; S.preset = null; draw(); };
  $("giu").onclick = function () { S.u = nextDown(S.u) >>> 0; S.scritto = null; S.preset = null; draw(); };
  $("segno").onclick = function () { S.u = flip(S.u); if (S.scritto && S.scritto.n !== undefined) S.scritto = { n: -S.scritto.n, d: S.scritto.d, num: -S.scritto.num, neg: !S.scritto.neg }; else S.scritto = null; S.preset = null; if (S.scritto) $("dec").value = dec(S.scritto.n, S.scritto.d).replace(/ /g, "").replace("−", "-"); draw(); };
  $("zero").onclick = function () { S.u = 0; S.scritto = null; S.preset = null; draw(); };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Scegli l'esempio «1» e accendi o spegni l'ultimo bit dell'esponente. Poi prova con il penultimo.",
      "1 si salva con esponente 127 (perché 0 + 127 = 127) e mantissa tutta a 0: 1,0 × 2⁰. Aggiungere 1 all'esponente sposta la virgola di un posto a destra, quindi raddoppia il numero (2); toglierlo lo dimezza (0,5). L'esponente dice dove sta la virgola, la mantissa quali cifre ci sono."],
    ["Scegli «0,1». Guarda il valore esatto salvato e l'errore.",
      "0,1 in binario è 0,0001100110011… con il gruppo 0011 che si ripete per sempre, come 1/3 = 0,333… in decimale. Il float deve tagliare e salva 0,100000001490116119384765625: l'errore è circa 1,49 × 10⁻⁹. Quando un programma lo stampa scrive 0.1, perché è il numero più corto che porta proprio a quel float: l'errore c'è, ma non si vede."],
    ["Scrivi 16777216 e premi «float successivo ▶». Poi scrivi 16777217.",
      "Dopo 16 777 216 = 2²⁴ il float successivo è 16 777 218: i float hanno 24 cifre binarie significative, e oltre 2²⁴ non riescono più a contare di uno in uno. 16 777 217 non esiste come float e viene arrotondato. Guarda la «Distanza dal float successivo»: più il numero è grande, più i float sono radi."],
    ["Scrivi 0,5, poi 0,75, poi 0,375. Poi 0,3.",
      "0,5 = 2⁻¹, 0,75 = 0,5 + 0,25 e 0,375 = 0,25 + 0,125 sono somme di potenze di 2: in binario finiscono (0,1 · 0,11 · 0,011) e si salvano esatti, errore 0. 0,3 invece in binario non finisce mai, e ha un errore. Non conta quante cifre ha il numero in decimale, ma se è una somma di potenze di 2."],
    ["Accendi tutti gli 8 bit dell'esponente. Poi accendi anche un bit qualsiasi della mantissa.",
      "Esponente 255 è riservato. Con la mantissa a 0 è infinito: un float ci arriva quando un conto supera il massimo (overflow) o dividendo per zero. Con la mantissa diversa da 0 è NaN, «non un numero», il risultato di conti senza senso come 0/0. Il programma non si ferma: va avanti con questi valori speciali."],
    ["Scegli «il più piccolo normale» e premi «◀ float precedente» un paio di volte.",
      "Il più piccolo float normale è 2⁻¹²⁶, circa 1,18 × 10⁻³⁸. Sotto di lui l'esponente diventa 0 e i numeri sono denormalizzati: l'1 nascosto diventa 0, così si scende ancora verso lo zero perdendo cifre, fino a 2⁻¹⁴⁹ (circa 1,4 × 10⁻⁴⁵). Sotto quello resta solo lo 0: è l'underflow."],
    ["Premi «cambia segno» su un numero qualsiasi. Quali bit cambiano?",
      "Cambia solo il primo bit. Nei float il segno è in «modulo e segno»: un bit per il segno, il resto uguale. Non è il complemento a 2 degli interi. Per questo esiste anche −0: tutti i bit a 0 tranne il segno."],
    ["Scrivi 3,4e38 e poi 3,5e38. Scrivi anche 1e-50.",
      "3,4 × 10³⁸ ci sta, di poco: il float più grande è circa 3,4028235 × 10³⁸. 3,5 × 10³⁸ è troppo e diventa infinito (overflow). 1 × 10⁻⁵⁰ è troppo vicino a zero e diventa 0 (underflow). Un double, con 64 bit, arriva molto più in là: fino a circa 1,8 × 10³⁰⁸."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  costruisciBit();
  $("dec").value = "1"; scrivi("1"); S.preset = "1";
  draw("dec");
})();
