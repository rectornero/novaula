/* RSA in miniatura (Laboratorio Novaula). Nessuna rete, nessun salvataggio. Conti con BigInt. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var MAXP = 1000000;

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function stato(id, testo, cls) { var s = $(id); s.textContent = testo || ""; s.className = "st" + (cls ? " " + cls : ""); }
  function fmt(x) { return typeof x === "bigint" ? x.toLocaleString("it-IT") : Number(x).toLocaleString("it-IT"); }
  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  function sup(n) { return String(n).split("").map(function (c) { return SUP[c] || c; }).join(""); }
  function it(x, dec) { return x.toLocaleString("it-IT", { maximumFractionDigits: dec === undefined ? (x < 10 ? 1 : 0) : dec }); }

  /* ---------- Aritmetica ---------- */
  function minFattore(n) { // n intero ≥ 2 (Number, < 2^53)
    if (n % 2 === 0) return 2;
    for (var i = 3; i * i <= n; i += 2) if (n % i === 0) return i;
    return n;
  }
  var primo = function (n) { return n >= 2 && minFattore(n) === n; };
  function mcd(a, b) { while (b) { var r = a % b; a = b; b = r; } return a; }
  function modpow(b, e, n, passi) {
    b = BigInt(b) % BigInt(n); e = BigInt(e); n = BigInt(n);
    var r = 1n, bin = e.toString(2), esp = 0n;
    for (var i = 0; i < bin.length; i++) {
      r = r * r % n; esp *= 2n;
      var op = i === 0 ? "" : "al quadrato";
      if (bin[i] === "1") { r = r * b % n; esp += 1n; op = i === 0 ? "si parte dalla base" : "al quadrato, poi × base"; }
      if (passi) passi.push([bin[i], esp, op, r]);
    }
    if (bin === "0") r = 1n % n;
    return r;
  }
  function esteso(phi, e) { // righe dell'algoritmo di Euclide esteso, fino al resto 1
    var righe = [{ r: phi, q: null, t: 0n }, { r: e, q: null, t: 1n }];
    while (righe[righe.length - 1].r > 1n) {
      var a = righe[righe.length - 2], b = righe[righe.length - 1], q = a.r / b.r;
      righe.push({ r: a.r - q * b.r, q: q, t: a.t - q * b.t, da: [a, b] });
    }
    return righe;
  }

  /* ---------- Lettura delle caselle ---------- */
  function leggi(id, max) {
    var t = $(id).value.trim().replace(/[\s.']/g, "");
    if (t === "") return { err: "Scrivi un numero intero." };
    if (!/^\d+$/.test(t)) return { err: "Solo cifre, senza segni né virgole." };
    if (t.length > 16) return { err: "Numero troppo lungo per questo laboratorio." };
    var v = Number(t);
    if (max !== undefined && v > max) return { err: "Al massimo " + fmt(max) + "." };
    return { v: v };
  }

  var S = { sMan: false, h2Man: false, eAuto: null };

  function calcola() {
    var K = { ok: false };
    var P = leggi("p", MAXP), Q = leggi("q", MAXP);
    [["p", P], ["q", Q]].forEach(function (x) {
      var id = x[0], r = x[1];
      $(id).classList.toggle("bad", !!r.err || (r.v !== undefined && !primo(r.v)));
      if (r.err) return stato(id + "-st", r.err + (/Al massimo/.test(r.err) ? " Con primi più grandi il browser non riuscirebbe più a fare i conti dell'attaccante." : ""), "no");
      if (r.v < 2) return stato(id + "-st", r.v + " non è primo: i primi partono da 2.", "no");
      var f = minFattore(r.v);
      if (f !== r.v) return stato(id + "-st", "Non è primo: " + fmt(r.v) + " = " + fmt(f) + " × " + fmt(r.v / f), "no");
      stato(id + "-st", "È primo ✓ (nessun divisore tra 2 e √" + fmt(r.v) + ")", "si");
    });
    $("primi-msg").textContent = "";
    if (P.err || Q.err || !primo(P.v) || !primo(Q.v)) return K;
    if (P.v === Q.v) { $("primi-msg").textContent = "p e q devono essere diversi: se fossero uguali, n sarebbe un quadrato e basterebbe calcolarne la radice quadrata per trovare p."; $("primi-msg").className = "small no"; return K; }
    K.p = BigInt(P.v); K.q = BigInt(Q.v); K.n = K.p * K.q; K.phi = (K.p - 1n) * (K.q - 1n);
    if (K.phi <= 2n) { $("primi-msg").textContent = "φ vale " + K.phi + ": non c'è nessun e possibile tra 1 e φ. Scegli primi più grandi."; $("primi-msg").className = "small no"; K.solo = true; return K; }
    $("primi-msg").className = "small muted";
    $("primi-msg").textContent = "Il prodotto n ha " + K.n.toString().length + " cifre. Le chiavi RSA vere usano un n di 617 cifre (2048 bit).";
    // e
    var E = leggi("e");
    $("e").classList.toggle("bad", !!E.err);
    if (E.err) { stato("e-st", E.err, "no"); K.solo = true; return K; }
    K.e = BigInt(E.v);
    if (K.e <= 1n || K.e >= K.phi) { stato("e-st", "e deve stare tra 2 e φ − 1 = " + fmt(K.phi - 1n) + ".", "no"); $("e").classList.add("bad"); K.solo = true; K.eFuori = true; return K; }
    K.g = mcd(K.phi, K.e);
    if (K.g !== 1n) { stato("e-st", "MCD(φ, e) = " + fmt(K.g) + ", non 1: questo e non ha un d.", "no"); $("e").classList.add("bad"); K.solo = true; return K; }
    stato("e-st", "MCD(φ, e) = 1 ✓", "si");
    K.righe = esteso(K.phi, K.e);
    var t = K.righe[K.righe.length - 1].t;
    K.t = t; K.d = ((t % K.phi) + K.phi) % K.phi;
    K.ok = true;
    return K;
  }

  /* ---------- Disegno ---------- */
  function vuoto(box, testo) { box.textContent = ""; box.appendChild(el("p", { class: "small muted", text: testo })); }

  function disegnaPrimi(K) {
    $("n").textContent = K.n !== undefined ? fmt(K.p) + " × " + fmt(K.q) + " = " + fmt(K.n) : "—";
    $("phi").textContent = K.n !== undefined ? fmt(K.p - 1n) + " × " + fmt(K.q - 1n) + " = " + fmt(K.phi) : "—";
  }

  function disegnaE(K) {
    var box = $("eok"); box.textContent = "";
    var eu = $("euclide"); eu.textContent = "";
    if (K.phi === undefined || K.phi <= 2n) { vuoto(eu, "Prima servono due primi diversi."); return; }
    var lista = [], c = 3n;
    while (lista.length < 6 && c < K.phi) { if (mcd(K.phi, c) === 1n) lista.push(c); c += 1n; }
    if (65537n < K.phi && mcd(K.phi, 65537n) === 1n) lista.push(65537n);
    lista.forEach(function (v) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(K.e === v), text: fmt(v) });
      b.onclick = function () { $("e").value = String(v); aggiorna(); };
      box.appendChild(b);
    });
    if (K.e === undefined || K.eFuori) return;
    var a = K.phi, b2 = K.e;
    while (b2 > 0n) {
      var q = a / b2, r = a % b2;
      eu.appendChild(el("div", { text: fmt(a) + " = " + fmt(q) + " × " + fmt(b2) + " + " + fmt(r) }));
      a = b2; b2 = r;
    }
    eu.appendChild(el("div", { class: a === 1n ? "si" : "no", text: "Ultimo resto diverso da 0: MCD(" + fmt(K.phi) + ", " + fmt(K.e) + ") = " + fmt(a) + (a === 1n ? " → e va bene" : " → e non va bene: e e φ hanno in comune il divisore " + fmt(a) + ", e allora nessun d funziona") }));
    if (K.e === 65537n) eu.appendChild(el("div", { class: "small muted", text: "65537 = 2¹⁶ + 1 è l'e usato quasi sempre nelle chiavi vere: è primo e rende veloce la cifratura." }));
  }

  function disegnaD(K) {
    var tb = $("esteso"); tb.textContent = "";
    if (!K.ok) {
      $("d-msg").textContent = "Completa i passi 1 e 2: servono due primi diversi e un e valido.";
      $("kpub").textContent = $("kpri").textContent = "—";
      return;
    }
    tb.appendChild(el("tr", null, [el("th", { text: "resto r" }), el("th", { text: "quoziente q" }), el("th", { text: "t" }), el("th", { class: "l", text: "come si ottiene" })]));
    K.righe.forEach(function (x, i) {
      var come = i === 0 ? "si parte da φ, con t = 0" : i === 1 ? "poi e, con t = 1"
        : "r = " + fmt(x.da[0].r) + " − " + fmt(x.q) + " × " + fmt(x.da[1].r) + " · t = " + fmt(x.da[0].t) + " − " + fmt(x.q) + " × " + fmt(x.da[1].t);
      tb.appendChild(el("tr", { class: i === K.righe.length - 1 ? "hi" : "" }, [el("td", { text: fmt(x.r) }), el("td", { text: x.q === null ? "" : fmt(x.q) }), el("td", { text: fmt(x.t) }), el("td", { class: "txt", text: come })]));
    });
    var prod = K.e * K.d, k = prod / K.phi;
    var box = $("d-msg"); box.textContent = "";
    box.appendChild(document.createTextNode("Il resto è arrivato a 1 con t = " + fmt(K.t) + ". "));
    if (K.t < 0n) box.appendChild(document.createTextNode("t è negativo: si aggiunge φ e si ottiene " + fmt(K.t) + " + " + fmt(K.phi) + " = " + fmt(K.d) + ". "));
    box.appendChild(document.createTextNode("Quindi "));
    box.appendChild(el("b", { text: "d = " + fmt(K.d) }));
    box.appendChild(document.createTextNode(". Controllo: e × d = " + fmt(K.e) + " × " + fmt(K.d) + " = " + fmt(prod) + " = " + fmt(k) + " × " + fmt(K.phi) + " + 1 ✓"));
    $("kpub").textContent = "(" + fmt(K.e) + ", " + fmt(K.n) + ")";
    $("kpri").textContent = "(" + fmt(K.d) + ", " + fmt(K.n) + ")";
  }

  function tabPotenze(titolo, base, esp, n, nome) {
    var passi = [], r = modpow(base, esp, n, passi);
    var wrap = el("div", null, [el("h3", { text: titolo })]);
    var cifre = base > 1n ? Math.floor(Number(esp) * Math.log10(Number(base))) + 1 : 1;
    wrap.appendChild(el("p", { class: "small", text: "Calcolato per intero, " + fmt(base) + sup(esp.toString()) + " avrebbe " + (cifre > 1e6 ? "più di un milione di" : fmt(cifre)) + " cifre. Il computer invece scrive l'esponente " + fmt(esp) + " in binario (" + esp.toString(2) + ") e legge un bit alla volta: per ogni bit eleva al quadrato, e se il bit è 1 moltiplica anche per la base. Dopo ogni passo tiene solo il resto della divisione per " + fmt(n) + ", così i numeri restano piccoli." }));
    var tb = el("table", { class: "t" });
    tb.appendChild(el("tr", null, [el("th", { text: "bit" }), el("th", { text: "esponente finora" }), el("th", { class: "l", text: "operazione" }), el("th", { text: "risultato (" + nome + "^esp mod n)" })]));
    passi.forEach(function (p) { tb.appendChild(el("tr", null, [el("td", { text: p[0] }), el("td", { text: fmt(p[1]) }), el("td", { class: "l", text: p[2] }), el("td", { text: fmt(p[3]) })])); });
    wrap.appendChild(el("div", { class: "scroll" }, [tb]));
    return { box: wrap, r: r };
  }

  function disegnaCifra(K) {
    var fl = $("flusso"), pot = $("potenze"); fl.textContent = ""; pot.textContent = "";
    if (!K.ok) { stato("m-st", ""); vuoto(fl, "Prima servono le chiavi (passi 1-3)."); disegnaTesto(K); return; }
    var M = leggi("m");
    if (M.err || BigInt(M.v) >= K.n) { stato("m-st", M.err || "m deve essere minore di n = " + fmt(K.n) + ": i resti della divisione per n vanno da 0 a n − 1.", "no"); $("m").classList.add("bad"); disegnaTesto(K); return; }
    $("m").classList.remove("bad"); stato("m-st", "");
    var m = BigInt(M.v), c = modpow(m, K.e, K.n), m2 = modpow(c, K.d, K.n);
    fl.appendChild(el("span", { class: "box", text: "m = " + fmt(m) }));
    fl.appendChild(el("span", { class: "ar", text: "→ ^" + fmt(K.e) + " mod " + fmt(K.n) + " →" }));
    fl.appendChild(el("span", { class: "box c", text: "c = " + fmt(c) }));
    fl.appendChild(el("span", { class: "ar", text: "→ ^" + fmt(K.d) + " mod " + fmt(K.n) + " →" }));
    fl.appendChild(el("span", { class: "box", text: fmt(m2) + (m2 === m ? " ✓" : "") }));
    pot.appendChild(tabPotenze("Cifratura: " + fmt(m) + "^" + fmt(K.e) + " mod " + fmt(K.n), m, K.e, K.n, "m").box);
    pot.appendChild(tabPotenze("Decifratura: " + fmt(c) + "^" + fmt(K.d) + " mod " + fmt(K.n), c, K.d, K.n, "c").box);
    disegnaTesto(K);
  }

  function disegnaTesto(K) {
    var tb = $("tabtesto"), out = $("testo-out"); tb.textContent = ""; out.textContent = "";
    if (!K.ok) return;
    var ch = Array.from($("testo").value);
    if (!ch.length) { out.textContent = "Scrivi qualcosa nella casella."; return; }
    tb.appendChild(el("tr", null, [el("th", { class: "l", text: "carattere" }), el("th", { text: "codice m" }), el("th", { text: "cifrato c" }), el("th", { text: "decifrato" }), el("th", { class: "l", text: "carattere" })]));
    var cif = [], dec = "", troppo = 0;
    ch.forEach(function (x) {
      var m = BigInt(x.codePointAt(0)), vis = x === " " ? "␣ (spazio)" : x;
      if (m >= K.n) {
        troppo++; cif.push("?");
        tb.appendChild(el("tr", null, [el("td", { class: "l", text: vis }), el("td", { text: fmt(m) }), el("td", { class: "txt", colspan: "3", text: "non si cifra: il codice non è minore di n" })]));
        return;
      }
      var c = modpow(m, K.e, K.n), b = modpow(c, K.d, K.n), y = String.fromCodePoint(Number(b));
      cif.push(fmt(c)); dec += y;
      tb.appendChild(el("tr", null, [el("td", { class: "l", text: vis }), el("td", { text: fmt(m) }), el("td", { text: fmt(c) }), el("td", { text: fmt(b) }), el("td", { class: "l", text: y === " " ? "␣" : y })]));
    });
    out.appendChild(el("div", { text: "Viaggia in rete: " + cif.join(" · ") }));
    out.appendChild(el("div", { text: "Chi ha la chiave privata legge: " + dec }));
    if (troppo) out.appendChild(el("div", { class: "small no", text: troppo + (troppo === 1 ? " carattere ha" : " caratteri hanno") + " un codice più grande di n = " + fmt(K.n) + ": il resto della divisione per n non può ridare un numero più grande di n. Scegli primi più grandi." }));
  }

  function disegnaFirma(K) {
    var fl = $("firma-flusso"), v = $("verdetto"); fl.textContent = ""; v.textContent = ""; v.className = "verdetto";
    ["h", "s", "h2"].forEach(function (id) { stato(id + "-st", ""); $(id).classList.remove("bad"); });
    if (!K.ok) { v.textContent = "Prima servono le chiavi (passi 1-3)."; return; }
    var H = leggi("h");
    if (H.err || BigInt(H.v) >= K.n) { stato("h-st", H.err || "Deve essere minore di n = " + fmt(K.n) + ".", "no"); $("h").classList.add("bad"); v.textContent = "Scrivi un'impronta valida."; return; }
    var h = BigInt(H.v), sGiusta = modpow(h, K.d, K.n);
    if (!S.sMan) $("s").value = String(sGiusta);
    if (!S.h2Man) $("h2").value = String(h);
    var Sx = leggi("s"), H2 = leggi("h2");
    if (Sx.err || BigInt(Sx.v) >= K.n) { stato("s-st", Sx.err || "Deve essere minore di n.", "no"); $("s").classList.add("bad"); return; }
    if (H2.err || BigInt(H2.v) >= K.n) { stato("h2-st", H2.err || "Deve essere minore di n.", "no"); $("h2").classList.add("bad"); return; }
    var s = BigInt(Sx.v), h2 = BigInt(H2.v), ver = modpow(s, K.e, K.n);
    stato("s-st", s === sGiusta ? "è la firma fatta con d" : "firma cambiata durante il viaggio");
    stato("h2-st", h2 === h ? "documento intatto" : "documento cambiato durante il viaggio");
    fl.appendChild(el("span", { class: "ar", text: "Chi firma (usa d):" }));
    fl.appendChild(el("span", { class: "box c", text: fmt(h) + "^" + fmt(K.d) + " mod " + fmt(K.n) + " = " + fmt(sGiusta) }));
    fl.appendChild(el("span", { class: "ar", text: "Chi verifica (usa e):" }));
    fl.appendChild(el("span", { class: "box", text: fmt(s) + "^" + fmt(K.e) + " mod " + fmt(K.n) + " = " + fmt(ver) }));
    if (ver === h2) v.textContent = "Il risultato " + fmt(ver) + " è uguale all'impronta del documento ricevuto: la firma è valida. Solo chi possiede d poteva produrla, e il documento non è stato toccato.";
    else { v.className = "verdetto no"; v.textContent = "Il risultato " + fmt(ver) + " è diverso dall'impronta del documento ricevuto (" + fmt(h2) + "): la firma non è valida. O il documento o la firma sono stati modificati, oppure non li ha firmati chi dice di averlo fatto."; }
  }

  function durata(lg) { // logaritmo dei secondi → testo
    var s = Math.pow(10, lg), A = 365.25 * 86400;
    if (s < 1e-3) return "meno di un millesimo di secondo";
    if (s < 1) return "meno di un secondo";
    if (s < 60) return it(s) + " secondi";
    if (s < 3600) return it(s / 60) + " minuti";
    if (s < 86400) return it(s / 3600) + " ore";
    if (s < A) return it(s / 86400) + " giorni";
    var ly = lg - Math.log10(A), y = Math.pow(10, ly);
    if (y < 1000) return it(y) + " anni";
    if (y < 1e6) return it(y / 1e3) + " mila anni";
    if (y < 1e9) return it(y / 1e6) + " milioni di anni";
    if (y < 1e12) return it(y / 1e9) + " miliardi di anni";
    return "circa 10" + sup(Math.floor(ly)) + " anni (l'universo ne ha 1,4 × 10¹⁰)";
  }

  function disegnaGrandi(K) {
    var tb = $("grandi"); tb.textContent = "";
    tb.appendChild(el("tr", null, [el("th", { class: "l", text: "n" }), el("th", { text: "cifre" }), el("th", { text: "bit" }), el("th", { text: "divisioni" }), el("th", { class: "l", text: "tempo" })]));
    var righe = [];
    if (K.n !== undefined) { var cn = K.n.toString().length; righe.push(["la tua chiave", cn, K.n.toString(2).length, 0.5 * Math.log10(Number(K.n)), true]); }
    [[12, "massimo di questa pagina"], [20, ""], [40, ""], [100, ""], [250, "record di scomposizione del 2020", 829], [309, "RSA-1024", 1024], [617, "RSA-2048, quella di oggi", 2048]].forEach(function (r) {
      righe.push([r[1], r[0], r[2] || Math.round(r[0] * Math.log2(10)), r[0] / 2, false]);
    });
    righe.forEach(function (r) {
      var lg = r[3];
      tb.appendChild(el("tr", { class: r[4] ? "hi" : "" }, [el("td", { class: "txt", text: r[0] || "—" }), el("td", { text: fmt(r[1]) }), el("td", { text: fmt(r[2]) }),
        el("td", { text: lg < 6 ? fmt(Math.max(1, Math.round(Math.pow(10, lg)))) : "≈ 10" + sup(Math.round(lg)) }), el("td", { class: "txt", text: durata(lg - 9) })]));
    });
  }

  function attacca(K) {
    var box = $("attacco"); box.textContent = "";
    if (K.n === undefined) { vuoto(box, "Prima servono due primi diversi."); return; }
    var n = Number(K.n), t0 = performance.now(), prove = 0, f = 0;
    for (var i = 2; i * i <= n; i++) { prove++; if (n % i === 0) { f = i; break; } }
    var ms = performance.now() - t0;
    if (!f) { vuoto(box, "Non ho trovato divisori: n sarebbe primo, ma è un prodotto di due primi. Strano!"); return; }
    var p = BigInt(f), q = K.n / p, phi = (p - 1n) * (q - 1n);
    box.appendChild(el("p", null, ["Trovato dopo ", el("b", { text: fmt(prove) + (prove === 1 ? " divisione" : " divisioni") }), " (" + (ms < 1 ? "meno di un millesimo di secondo" : it(ms, 1) + " millesimi di secondo") + "): " + fmt(K.n) + " = " + fmt(p) + " × " + fmt(q) + "."]));
    if (K.ok) {
      var r = esteso(phi, K.e), t = r[r.length - 1].t, d = ((t % phi) + phi) % phi;
      box.appendChild(el("p", { class: "verdetto no", text: "Ora l'attaccante calcola φ = " + fmt(p - 1n) + " × " + fmt(q - 1n) + " = " + fmt(phi) + " e, con Euclide esteso, d = " + fmt(d) + ". È proprio la tua chiave privata" + (d === K.d ? "" : " (?)") + ": può leggere i tuoi messaggi e firmare al posto tuo." }));
    } else box.appendChild(el("p", { class: "small muted", text: "Con p e q, e un e valido, l'attaccante ricalcolerebbe φ e poi d, esattamente come hai fatto tu." }));
  }

  function aggiorna(dalleChiavi) {
    var K = calcola();
    if (dalleChiavi) { S.sMan = false; S.h2Man = false; $("attacco").textContent = ""; }
    disegnaPrimi(K); disegnaE(K); disegnaD(K); disegnaCifra(K); disegnaFirma(K); disegnaGrandi(K);
    S.K = K;
    return K;
  }

  // Se cambiano p o q e il vecchio e non va più bene, sceglie il più piccolo che va.
  function cambiaPrimi() {
    var K = calcola();
    if (K.phi !== undefined && K.phi > 3n) {
      var E = leggi("e"), e = E.err ? 0n : BigInt(E.v);
      if (e <= 1n || e >= K.phi || mcd(K.phi, e) !== 1n) {
        var c = 3n; while (c < K.phi && mcd(K.phi, c) !== 1n) c += 1n;
        if (c < K.phi) $("e").value = String(c);
      }
    }
    aggiorna(true);
  }

  ["p", "q"].forEach(function (id) { $(id).addEventListener("input", cambiaPrimi); });
  $("e").addEventListener("input", function () { aggiorna(true); });
  ["m", "h", "testo"].forEach(function (id) { $(id).addEventListener("input", function () { aggiorna(); }); });
  $("s").addEventListener("input", function () { S.sMan = true; aggiorna(); });
  $("h2").addEventListener("input", function () { S.h2Man = true; aggiorna(); });
  $("rifirma").onclick = function () { S.sMan = false; S.h2Man = false; aggiorna(); };
  $("attacca").onclick = function () { attacca(S.K); };

  var CASO = { "2 cifre": [11, 97], "3 cifre": [101, 997], "4 cifre": [1009, 9973], "6 cifre": [100003, 999983] };
  function primoACaso(a, b) {
    var x = a + Math.floor(Math.random() * (b - a + 1));
    while (!primo(x)) { x++; if (x > b) x = a; }
    return x;
  }
  Object.keys(CASO).forEach(function (k) {
    var b = el("button", { class: "chip", type: "button", text: k });
    b.onclick = function () {
      var r = CASO[k], p = primoACaso(r[0], r[1]), q;
      do { q = primoACaso(r[0], r[1]); } while (q === p);
      $("p").value = String(p); $("q").value = String(q);
      if (k !== "2 cifre") { $("testo").value = $("testo").value || "CIAO"; }
      cambiaPrimi();
    };
    $("caso").appendChild(b);
  });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con p = 5, q = 11 ed e = 3, cifra m = 9. Poi guarda il calcolo della decifratura.",
      "Viene c = 14, perché 9³ = 729 e 729 = 13 × 55 + 14. Decifrando, 14²⁷ mod 55 torna 9. È l'esempio della lezione: n = 55, φ = 40, d = 27, perché 3 × 27 = 81 = 2 × 40 + 1."],
    ["Sempre con p = 5 e q = 11, scrivi e = 5. Perché non va?",
      "φ = 40 e 5 divide 40: il loro MCD è 5, non 1. Allora non esiste nessun d con e × d che dia resto 1 diviso 40 (e × d sarebbe sempre un multiplo di 5, e i multipli di 5 divisi per 40 danno resto 0, 5, 10…, mai 1). Senza d non si può decifrare."],
    ["Con p = 5 e q = 11 prova a cifrare il testo «CIAO». Poi scegli «3 cifre».",
      "Con n = 55 nessuna lettera si cifra: «C» ha codice 67, più grande di 55, e il resto della divisione per 55 non può mai ridare 67. Con primi di 3 cifre n supera 10 000 e ogni carattere passa."],
    ["Con primi di 3 cifre cifra il testo «ANNA». Che cosa noti nella colonna del cifrato?",
      "Le due N danno lo stesso numero, e anche le due A. Cifrando una lettera alla volta, chi intercetta vede le ripetizioni e può indovinare il testo contando quale numero compare più spesso (in italiano la lettera più frequente è la E). Per questo RSA vero non cifra mai lettere singole: aggiunge al messaggio dei byte casuali (il «padding») e di solito cifra solo una chiave segreta, che poi serve a un algoritmo simmetrico come AES."],
    ["Cifra m = 0, poi m = 1, poi m = n − 1 (con n = 55 è 54).",
      "0 resta 0 e 1 resta 1 per qualunque e: le loro potenze non cambiano. E n − 1 resta n − 1 quando e è dispari, perché si comporta come −1. Sono messaggi che RSA «nudo» non nasconde: un altro motivo per il padding."],
    ["Nella firma digitale cambia l'impronta del documento ricevuto, come se qualcuno avesse modificato il documento per strada.",
      "La verifica non torna più: sᵉ mod n ridà l'impronta originale, che ora è diversa da quella del documento arrivato. Prova anche a cambiare la firma: di nuovo non torna. Per creare una firma che torni servirebbe d, cioè la chiave privata."],
    ["Scegli primi di 6 cifre e premi «Scomponi n». Quante divisioni servono? Poi guarda la tabella sotto.",
      "Servono fino a qualche centinaio di migliaia di divisioni, cioè circa √n, e il browser le fa in pochi millesimi di secondo. Ma ogni 2 cifre in più di n moltiplicano per 10 le divisioni: con 617 cifre sono circa 10³⁰⁸, un numero di anni che non ha senso nemmeno scrivere. La sicurezza di RSA sta tutta in questa differenza tra moltiplicare (facile) e scomporre (difficile)."],
    ["Prova a scrivere lo stesso numero primo in p e in q.",
      "Il laboratorio non lo accetta: se p = q, allora n = p², e la radice quadrata di n dà subito p. Nelle chiavi vere p e q sono diversi e scelti a caso, ognuno lungo circa la metà di n."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  aggiorna(true);
})();
