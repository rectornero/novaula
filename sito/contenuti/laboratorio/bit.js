/* Il banco dei bit (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var S = { n: 8, v: 0, grp: 4, segno: false, divb: 2 };
  var max = function () { return Math.pow(2, S.n) - 1; };
  var val = function (v) { v = v === undefined ? S.v : v; return S.segno && v >= Math.pow(2, S.n - 1) ? v - Math.pow(2, S.n) : v; };
  var HEX = "0123456789ABCDEF";

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else if (k === "html") e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); draw(); };
      box.appendChild(b);
    });
  }
  function say(t, warn) { var m = $("msg"); m.textContent = t || ""; m.className = "msg" + (warn ? " warn" : ""); }
  function pad(s, n) { while (s.length < n) s = "0" + s; return s; }

  /* ---------- Banco ---------- */
  function drawBits(changed) {
    var box = $("bits"); box.textContent = ""; box.className = "bits" + (S.n === 16 ? " s16" : "");
    var bits = pad(S.v.toString(2), S.n);
    var g = S.grp, first = S.n % g || g, i = 0;
    while (i < S.n) {
      var len = i === 0 ? first : g, inner = el("div", { class: "in" });
      for (var j = i; j < i + len; j++) {
        var pos = S.n - 1 - j, on = bits[j] === "1";
        var peso = Math.pow(2, pos), neg = S.segno && pos === S.n - 1;
        var b = el("button", { class: "bit", type: "button", "aria-pressed": String(on), "aria-label": "Bit di peso " + (neg ? "meno " : "") + peso + (on ? ", acceso" : ", spento"), "data-pos": pos },
          [el("span", { class: "lamp", text: on ? "1" : "0" }), el("span", { class: "w", text: (neg ? "−" : "") + peso }), el("span", { class: "p", html: "2<sup>" + pos + "</sup>" })]);
        b.onclick = (function (p) { return function () { S.v ^= Math.pow(2, p); say(""); draw([p]); }; })(pos);
        inner.appendChild(b);
      }
      var cifra = parseInt(bits.substr(i, len), 2);
      box.appendChild(el("div", { class: "grp" }, [inner, el("div", { class: "lbl", title: g === 4 ? "Cifra esadecimale del gruppo" : "Cifra ottale del gruppo", text: HEX[cifra] })]));
      i += len;
    }
    (changed || []).forEach(function (p, k) {
      var b = box.querySelector('[data-pos="' + p + '"]'); if (!b) return;
      setTimeout(function () { b.classList.add("flash"); setTimeout(function () { b.classList.remove("flash"); }, 200); }, k * 110);
    });
  }

  function drawSum() {
    var parts = [];
    for (var p = S.n - 1; p >= 0; p--) if (S.v & Math.pow(2, p)) parts.push(S.segno && p === S.n - 1 ? "−" + Math.pow(2, p) : String(Math.pow(2, p)));
    var t = parts.length ? parts.join(" + ").replace(/\+ −/g, "− ") : "nessuna lampadina accesa";
    $("somma").innerHTML = "";
    $("somma").appendChild(document.createTextNode(t + " = "));
    $("somma").appendChild(el("b", { text: String(val()) }));
  }

  function drawBases(skip) {
    var v = S.v, f = {
      b10: String(val()),
      b2: pad(v.toString(2), S.n),
      b8: v.toString(8),
      b16: v.toString(16).toUpperCase()
    };
    for (var id in f) if (id !== skip) { $(id).value = f[id]; $(id).classList.remove("bad"); }
  }

  /* ---------- Divisioni successive ---------- */
  function drawDiv() {
    var box = $("divisioni"); box.textContent = "";
    var n = S.v, b = S.divb;
    if (S.segno && val() < 0) box.appendChild(el("p", { class: "small muted", text: "Con i numeri negativi in complemento a due il metodo si usa sul numero senza segno che i bit formano (" + S.v + ")." }));
    if (n === 0) { box.appendChild(el("p", { class: "small", text: "Il numero è 0: in ogni base si scrive 0." })); return; }
    var tb = el("table", { class: "div" }), resti = [];
    tb.appendChild(el("tr", null, [el("td", { class: "muted", text: "numero" }), el("td", { class: "muted", text: ": " + b + " =" }), el("td", { class: "muted", text: "resto" })]));
    while (n > 0) {
      var q = Math.floor(n / b), r = n % b; resti.push(HEX[r]);
      tb.appendChild(el("tr", null, [el("td", { text: String(n) }), el("td", { text: String(q) }), el("td", { class: "r", text: HEX[r] + (b === 16 && r > 9 ? " (" + r + ")" : "") })]));
      n = q;
    }
    box.appendChild(tb);
    box.appendChild(el("p", null, ["Resti letti dal basso: ", el("span", { class: "leggi", text: resti.reverse().join("") }), el("sub", { text: String(b) })]));
  }

  /* ---------- Significati di un byte ---------- */
  var CONTROLLO = { 0: "NUL, «niente»", 7: "BEL, il vecchio campanello", 8: "BS, cancella indietro", 9: "TAB, tabulazione", 10: "LF, «a capo»", 13: "CR, ritorno del carrello", 27: "ESC", 32: "spazio", 127: "DEL, cancella" };
  function drawMean() {
    var b = S.v & 255, box = $("significati"); box.textContent = "";
    var car;
    if (b > 32 && b < 127) car = el("span", { class: "char", text: String.fromCharCode(b) });
    else car = el("span", { class: "char muted", text: b === 32 ? "␣" : "·" });
    var spiega = b < 32 || b === 127 ? "un carattere di controllo: non si vede, dà un ordine" + (CONTROLLO[b] ? " (" + CONTROLLO[b] + ")" : "")
      : b === 32 ? "lo spazio"
      : b < 127 ? "il carattere numero " + b + " della tabella ASCII"
      : "oltre l'ASCII (che arriva a 127): cosa sia dipende dalla codifica scelta";
    box.appendChild(car);
    box.appendChild(el("div", null, [el("b", { text: "Come carattere: " }), spiega + "."]));
    box.appendChild(el("span", { class: "swatch", style: "background:rgb(" + b + "," + b + "," + b + ")" }));
    box.appendChild(el("div", null, [el("b", { text: "Come pixel grigio: " }), "livello " + b + " su 255 (0 è nero, 255 è bianco)."]));
    box.appendChild(el("span", { class: "char", text: Math.round(b / 255 * 100) + "%" }));
    box.appendChild(el("div", null, [el("b", { text: "Come volume o luminosità: " }), Math.round(b / 255 * 100) + "% del massimo."]));
  }

  function draw(changed, skip) {
    chips($("quanti"), [[4, "4"], [8, "8"], [16, "16"]], function () { return S.n; }, function (n) { S.n = n; S.v &= max(); say(""); });
    chips($("gruppi"), [[4, "4 · esadecimale"], [3, "3 · ottale"]], function () { return S.grp; }, function (g) { S.grp = g; });
    chips($("segno"), [[false, "senza segno"], [true, "con segno"]], function () { return S.segno; }, function (s) {
      S.segno = s;
      say(s ? "Con segno (complemento a due): il bit più a sinistra pesa in negativo. Con " + S.n + " bit vai da " + (-Math.pow(2, S.n - 1)) + " a " + (Math.pow(2, S.n - 1) - 1) + "." : "");
    });
    chips($("divbase"), [[2, "2"], [8, "8"], [16, "16"]], function () { return S.divb; }, function (b) { S.divb = b; });
    drawBits(changed); drawSum(); drawBases(skip); drawDiv(); drawMean();
  }

  function set(nv, msg, warn) {
    var old = S.v; S.v = nv & max();
    var ch = [], diff = old ^ S.v;
    for (var p = 0; p < S.n; p++) if (diff & Math.pow(2, p)) ch.push(p);
    say(msg, warn); draw(ch);
  }

  $("piu").onclick = function () {
    var a = val();
    if (S.v === max() && !S.segno) return set(0, "Traboccamento (overflow): " + max() + " + 1 non ci sta in " + S.n + " bit, e si riparte da 0. Come il contachilometri di una vecchia auto che dopo 99999 torna a 00000.", true);
    if (S.segno && a === Math.pow(2, S.n - 1) - 1) return set(S.v + 1, "Traboccamento: dopo " + a + " con " + S.n + " bit con segno arrivi a " + (-Math.pow(2, S.n - 1)) + ". Il bit di sinistra si è acceso, e lui pesa in negativo.", true);
    set(S.v + 1, "Guarda da destra: ogni 1 che incontra diventa 0 e passa il riporto al vicino, finché trova uno 0.");
  };
  $("meno").onclick = function () {
    if (S.v === 0 && !S.segno) return set(max(), "Sotto lo 0 non si va: si riparte dal più grande, " + max() + ". Anche questo è un traboccamento.", true);
    set(S.v - 1 + (S.v === 0 ? max() + 1 : 0), "");
  };
  $("sx").onclick = function () {
    var perso = S.v & Math.pow(2, S.n - 1);
    set(S.v * 2, perso ? "Il bit di sinistra è caduto fuori dal banco: il risultato non è più il doppio." : "Spostare tutto a sinistra di un posto raddoppia il numero (era " + val() + "): ogni bit ora pesa il doppio.", !!perso);
    if (perso) $("msg").appendChild(el("span", { class: "lost", text: " 1↓" }));
  };
  $("dx").onclick = function () {
    var perso = S.v & 1;
    set(Math.floor(S.v / 2), perso ? "Il bit di destra (un 1) è caduto fuori: è il resto della divisione per 2, che si perde." : "Spostare a destra divide per 2: ogni bit ora pesa la metà.");
    if (perso) $("msg").appendChild(el("span", { class: "lost", text: " 1↓" }));
  };
  $("not").onclick = function () {
    set(~S.v, S.segno ? "Ogni bit si è capovolto. Ora prova ＋1: inverti e aggiungi 1 è il modo in cui il computer cambia segno a un numero." : "Ogni bit si è capovolto. Somma il numero di prima e quello di adesso: cosa ottieni?");
  };
  $("zero").onclick = function () { set(0, ""); };

  /* ---------- Caselle di testo ---------- */
  function leggi(id, txt) {
    txt = txt.trim().replace(/\s+/g, "");
    if (txt === "" || txt === "-") return null;
    var re = { b10: S.segno ? /^-?\d+$/ : /^\d+$/, b2: /^[01]+$/, b8: /^[0-7]+$/, b16: /^[0-9a-f]+$/i }[id];
    if (!re.test(txt)) return { err: id === "b2" ? "In binario si usano solo 0 e 1." : id === "b8" ? "In ottale si usano solo le cifre da 0 a 7." : id === "b16" ? "In esadecimale si usano le cifre da 0 a 9 e le lettere da A (10) a F (15)." : "Qui solo cifre decimali" + (S.segno ? " (e il meno davanti)." : ".") };
    var n = parseInt(txt, { b10: 10, b2: 2, b8: 8, b16: 16 }[id]);
    if (id === "b10" && S.segno) {
      var lo = -Math.pow(2, S.n - 1), hi = Math.pow(2, S.n - 1) - 1;
      if (n < lo || n > hi) return { err: "Con " + S.n + " bit con segno si va da " + lo + " a " + hi + ". Prova ad aggiungere bit." };
      return { v: n < 0 ? n + Math.pow(2, S.n) : n };
    }
    if (n > max()) return { err: "Con " + S.n + " bit arrivi al massimo a " + max() + ". Scegli più bit qui sopra." };
    return { v: n };
  }
  ["b10", "b2", "b8", "b16"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      var r = leggi(id, $(id).value);
      if (!r) return;
      if (r.err) { $(id).classList.add("bad"); say(r.err, true); return; }
      $(id).classList.remove("bad");
      var old = S.v; S.v = r.v; say("");
      var ch = []; for (var p = 0; p < S.n; p++) if ((old ^ S.v) & Math.pow(2, p)) ch.push(p);
      draw(ch, id);
    });
    $(id).addEventListener("blur", function () { drawBases(); });
  });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Accendi solo la lampadina più a sinistra, poi solo quella accanto. Che rapporto c'è tra i due numeri?",
      "Il primo è il doppio del secondo. Ogni posto vale il doppio di quello alla sua destra, perché in base 2 ogni posto ha 2 valori possibili (in base 10 ogni posto vale 10 volte il vicino)."],
    ["Qual è il numero più grande che scrivi con 4 bit? E con 8? Prova a indovinare quello con 16 prima di accendere tutto.",
      "Con tutti gli 1 ottieni il peso del bit successivo meno 1: con 4 bit 16 − 1 = 15, con 8 bit 256 − 1 = 255, con 16 bit 65536 − 1 = 65535. In generale 2ⁿ − 1. Succede anche in decimale: con 3 cifre il massimo è 999 = 1000 − 1."],
    ["Con 4 bit, scrivi 7 (0111) e premi ＋1. Guarda bene in che ordine cambiano le lampadine.",
      "Tre 1 diventano 0 uno dopo l'altro e il riporto accende il quarto: 0111 + 1 = 1000. È lo stesso di 0999 + 1 = 1000 in decimale, solo che in binario «9» si chiama 1."],
    ["Scrivi un numero e premi «⟵ sposta». Poi prova «sposta ⟶» su un numero dispari.",
      "A sinistra il numero raddoppia (come aggiungere uno 0 in fondo in decimale moltiplica per 10). A destra si dimezza, ma se il numero è dispari il bit di destra cade fuori: è il resto della divisione per 2, e si perde. I processori usano questi spostamenti perché sono velocissimi."],
    ["Guarda la cifra sotto ogni gruppo da 4. Perché 4 bit diventano esattamente una cifra esadecimale?",
      "Con 4 bit ci sono 16 combinazioni (da 0000 a 1111), e l'esadecimale ha proprio 16 cifre (0–9 e A–F). Così ogni gruppo si traduce da solo, senza calcoli. Con i gruppi da 3 succede lo stesso con l'ottale: 3 bit = 8 combinazioni = cifre da 0 a 7. Per questo i programmatori scrivono i byte in esadecimale: 8 bit diventano solo 2 cifre."],
    ["Accendi tutte le lampadine e premi ＋1.",
      "Non c'è posto per il riporto, e il numero torna a 0: si chiama traboccamento (overflow). Nei programmi veri è un errore classico: un contatore che supera il suo massimo ricomincia da capo senza avvisare."],
    ["Scegli «con segno», scrivi 5, premi «inverti» e poi ＋1. Che numero ottieni?",
      "Ottieni −5. In «complemento a due» il bit di sinistra pesa in negativo (con 8 bit vale −128), e per cambiare segno a un numero basta invertire tutti i bit e aggiungere 1. Così il computer fa le sottrazioni usando solo le addizioni: 7 − 5 diventa 7 + (−5)."],
    ["Scrivi 65 e guarda «Come carattere». Poi scrivi 97. Quale bit cambia tra le due lettere?",
      "65 è «A», 97 è «a»: la differenza è 32, cioè un solo bit (quello di peso 32). Nella tabella ASCII maiuscole e minuscole sono state messe a 32 posti di distanza apposta, così si passa dall'una all'altra accendendo o spegnendo un bit."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  draw();
})();
