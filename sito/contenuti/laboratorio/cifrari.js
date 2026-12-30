/* La stanza dei cifrari (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var ALFA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  /* Frequenze delle lettere nell'italiano scritto, in percentuale (A…Z).
     Fonte: tabella della voce «Frequenza delle lettere» di Wikipedia in italiano (testi italiani in prosa),
     arrotondata a due decimali; J, K, W, X, Y compaiono quasi solo in parole straniere e lì valgono circa 0.
     Controllo fatto in fase di sviluppo (21/12/2026): contando le lettere delle lezioni Novaula in contenuti/percorso
     (circa 2,4 milioni di lettere) le quattro più comuni sono le stesse (E, I, A, O) e ogni valore differisce da
     questa tabella di meno di 2 punti. È un profilo medio: un testo breve può scostarsi parecchio. */
  var ITA = [11.74, 0.92, 4.50, 3.73, 11.79, 0.95, 1.64, 1.54, 11.28, 0.00, 0.00, 6.51, 2.51, 6.88, 9.83, 3.05, 0.51, 6.37, 4.98, 5.62, 3.01, 2.10, 0.00, 0.00, 0.00, 0.49];

  // Testi scritti apposta per questa pagina.
  var SEGRETO = "Questo messaggio è stato nascosto con il cifrario di Cesare, ma la chiave non te la diciamo. Non serve: in italiano le vocali E, A, I e O sono così comuni che anche nel testo cifrato le loro sostitute restano le lettere più frequenti. Conta, ragiona, prova a spostare il cursore. Se adesso stai leggendo queste parole senza fatica, ce l'hai fatta: hai rotto un cifrario come facevano gli esperti mille anni fa.";
  var CHIAVE_SEGRETA = 11;
  var LUNGO = "Nella vita di tutti i giorni usiamo la crittografia senza accorgercene: quando mandiamo un messaggio in chat, quando paghiamo con la carta, quando apriamo un sito con il lucchetto. I cifrari antichi come quello di Cesare servono oggi per capire le idee di base: un algoritmo che tutti possono conoscere e una chiave che resta segreta.";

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
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); };
      box.appendChild(b);
    });
  }

  /* ---------- Gli algoritmi ---------- */
  // Maiuscolo e senza accenti: È → E, à → A. Spazi, cifre e segni restano.
  function norm(t) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase(); }
  function mod(n) { return ((n % 26) + 26) % 26; }
  function cesare(t, k) {
    var s = norm(t), out = "";
    for (var i = 0; i < s.length; i++) {
      var p = ALFA.indexOf(s[i]);
      out += p < 0 ? s[i] : ALFA[mod(p + k)];
    }
    return out;
  }
  // Vigenère: la chiave avanza solo sulle lettere (spazi e segni non consumano la chiave).
  function vigenere(t, chiave, verso) {
    var s = norm(t), k = norm(chiave).replace(/[^A-Z]/g, ""), out = "", j = 0, passi = [];
    for (var i = 0; i < s.length; i++) {
      var p = ALFA.indexOf(s[i]);
      if (p < 0 || !k.length) { out += s[i]; passi.push({ c: s[i], k: "", o: s[i] }); continue; }
      var sh = ALFA.indexOf(k[j % k.length]), o = ALFA[mod(p + verso * sh)];
      passi.push({ c: s[i], k: k[j % k.length], sh: sh, o: o });
      out += o; j++;
    }
    return { out: out, passi: passi, chiave: k };
  }
  function conta(t) {
    var s = norm(t), c = [], n = 0;
    for (var i = 0; i < 26; i++) c.push(0);
    for (i = 0; i < s.length; i++) { var p = ALFA.indexOf(s[i]); if (p >= 0) { c[p]++; n++; } }
    return { c: c, n: n };
  }

  /* ---------- Grafico delle frequenze ---------- */
  function grafico(chart, lett, testo) {
    var f = conta(testo), pct = f.c.map(function (x) { return f.n ? x * 100 / f.n : 0; });
    var max = Math.max.apply(null, pct.concat(ITA));
    chart.textContent = ""; lett.textContent = "";
    for (var i = 0; i < 26; i++) {
      chart.appendChild(el("div", { class: "col", title: ALFA[i] + ": " + pct[i].toFixed(1).replace(".", ",") + "% nel testo, " + ITA[i].toFixed(1).replace(".", ",") + "% in italiano" }, [
        el("i", { class: "t", style: "height:" + (pct[i] / max * 100).toFixed(1) + "%" }),
        el("i", { class: "r", style: "height:" + (ITA[i] / max * 100).toFixed(1) + "%" })
      ]));
      lett.appendChild(el("span", { text: ALFA[i] }));
    }
    var ord = ALFA.split("").map(function (l, i) { return [l, pct[i]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
    chart.setAttribute("aria-label", f.n ? "Grafico delle lettere. Nel testo le più frequenti sono " + ord.map(function (o) { return o[0] + " " + Math.round(o[1]) + "%"; }).join(", ") + ". In italiano le più frequenti sono E, A, I, O." : "Grafico vuoto: il testo non ha lettere.");
    return f;
  }

  /* ---------- Cesare ---------- */
  var C = { dir: 1, k: 3, kPrima: 3 };
  function drawStriscia(usate) {
    var a = $("s-chiaro"), b = $("s-cifra");
    if (!a.childNodes.length) {
      for (var i = 0; i < 26; i++) a.appendChild(el("span", { text: ALFA[i] }));
      for (i = 0; i < 52; i++) b.appendChild(el("span", { text: ALFA[i % 26] }));
    }
    var salto = Math.abs(C.k - C.kPrima) > 13;
    b.style.transition = salto ? "none" : "";
    b.style.transform = "translateX(calc(var(--cw) * " + (-C.k) + "))";
    C.kPrima = C.k;
    for (i = 0; i < 26; i++) a.childNodes[i].className = usate[i] ? "uso" : "";
    for (i = 0; i < 52; i++) b.childNodes[i].className = i >= C.k && i < C.k + 26 && usate[i - C.k] ? "uso" : "";
    $("striscia").setAttribute("aria-label", "Striscia dell'alfabeto con chiave " + C.k + ": A diventa " + ALFA[C.k] + ", B diventa " + ALFA[mod(1 + C.k)] + ", Z diventa " + ALFA[mod(25 + C.k)] + ".");
  }
  function drawCesare() {
    chips($("c-dir"), [[1, "Cifra"], [-1, "Decifra"]], function () { return C.dir; }, function (d) { C.dir = d; drawCesare(); });
    var t = $("c-in").value, out = cesare(t, C.dir * C.k);
    $("c-in-lab").textContent = C.dir === 1 ? "Testo in chiaro" : "Testo cifrato";
    $("c-out-lab").textContent = C.dir === 1 ? "Testo cifrato (si sposta in avanti di " + C.k + ")" : "Testo in chiaro (si torna indietro di " + C.k + ")";
    $("c-out").textContent = out;
    $("c-kv").textContent = String(C.k);
    $("c-k").value = String(C.k);
    $("c-k").setAttribute("aria-valuetext", "chiave " + C.k);
    $("s-verso").textContent = C.dir === 1 ? "sotto: cifrato · scendi dall'alto in basso" : "per decifrare: trova la lettera sotto, leggi quella sopra";
    var chiaro = C.dir === 1 ? norm(t) : out, usate = [];
    for (var i = 0; i < 26; i++) usate.push(chiaro.indexOf(ALFA[i]) >= 0);
    drawStriscia(usate);
    var note = [];
    if (C.k === 0) note.push("Con chiave 0 (o 26) ogni lettera resta al suo posto: il messaggio non è nascosto per niente.");
    if (C.k === 13) note.push("Chiave 13: metà alfabeto. Cifrare due volte riporta al testo di partenza.");
    if (norm(t) !== t.toUpperCase()) note.push("Le lettere accentate hanno perso l'accento.");
    $("c-nota").textContent = note.join(" ");
  }
  function setCK(k) { C.k = mod(k); drawCesare(); }
  $("c-in").value = "Ci vediamo alla sala giochi dopo la scuola";
  $("c-in").addEventListener("input", drawCesare);
  $("c-k").addEventListener("input", function () { setCK(+$("c-k").value); });
  $("c-meno").onclick = function () { setCK(C.k - 1); };
  $("c-piu").onclick = function () { setCK(C.k + 1); };
  $("c-usa").onclick = function () { $("c-in").value = $("c-out").textContent; drawCesare(); };
  $("c-rompi").onclick = function () {
    $("r-in").value = C.dir === 1 ? $("c-out").textContent : norm($("c-in").value);
    R.k = 0; drawRompi();
    $("t-rompi").scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* ---------- Rompere Cesare ---------- */
  var R = { k: 0 };
  function drawRompi() {
    var t = $("r-in").value, prova = cesare(t, -R.k);
    $("r-kv").textContent = String(R.k); $("r-kv2").textContent = String(R.k);
    $("r-k").value = String(R.k);
    $("r-k").setAttribute("aria-valuetext", "indietro di " + R.k);
    $("r-out").textContent = prova;
    grafico($("r-chart"), $("r-lett"), prova);
    var f = conta(t), top = $("r-top"); top.textContent = "";
    if (!f.n) { top.textContent = "Il messaggio non ha lettere da contare."; }
    else {
      var ord = ALFA.split("").map(function (l, i) { return [l, f.c[i], i]; }).filter(function (o) { return o[1] > 0; }).sort(function (a, b) { return b[1] - a[1] || a[2] - b[2]; }).slice(0, 3);
      top.appendChild(el("span", { class: "small muted", text: "Le lettere più frequenti nel messaggio cifrato (" + f.n + " lettere in tutto): " }));
      top.appendChild(document.createTextNode(ord.map(function (o) { return o[0] + " " + o[1] + (o[1] === 1 ? " volta" : " volte") + " (posto " + o[2] + ")"; }).join(" · ")));
      top.appendChild(el("span", { class: "small muted", text: f.n < 60 ? " · Con poche lettere il conteggio può ingannare: prova anche la seconda o la terza." : " · I posti contano da A = 0: la E è al posto 4." }));
    }
    var det = $("r-tutte");
    if (det.open) drawRot(t);
  }
  function drawRot(t) {
    var box = $("r-rot"); box.textContent = "";
    var corto = norm(t).slice(0, 70);
    for (var k = 0; k < 26; k++) {
      var b = el("button", { class: "go", type: "button", style: "border:0;background:none;padding:0;cursor:pointer;font:inherit;text-align:left;width:100%" , "aria-label": "Indietro di " + k + ": " + cesare(corto, -k) }, [el("b", { text: String(k) }), " " + cesare(corto, -k)]);
      b.onclick = (function (kk) { return function () { R.k = kk; drawRompi(); }; })(k);
      box.appendChild(el("div", null, [b]));
    }
  }
  function setRK(k) { R.k = mod(k); drawRompi(); }
  $("r-in").value = cesare(SEGRETO, CHIAVE_SEGRETA);
  $("r-in").addEventListener("input", drawRompi);
  $("r-k").addEventListener("input", function () { setRK(+$("r-k").value); });
  $("r-meno").onclick = function () { setRK(R.k - 1); };
  $("r-piu").onclick = function () { setRK(R.k + 1); };
  $("r-tutte").addEventListener("toggle", function () { if ($("r-tutte").open) drawRot($("r-in").value); });

  /* ---------- Vigenère ---------- */
  var V = { dir: 1 };
  var MOSTRA = 30;
  function drawVig() {
    chips($("v-dir"), [[1, "Cifra"], [-1, "Decifra"]], function () { return V.dir; }, function (d) { V.dir = d; drawVig(); });
    var t = $("v-in").value, r = vigenere(t, $("v-key").value, V.dir);
    $("v-in-lab").textContent = V.dir === 1 ? "Testo in chiaro" : "Testo cifrato";
    $("v-out-lab").textContent = V.dir === 1 ? "Testo cifrato" : "Testo in chiaro";
    $("v-out").textContent = r.out;
    var al = $("v-al"); al.textContent = "";
    al.appendChild(el("div", { class: "al legenda" }, [el("span", { text: "testo" }), el("span", { text: "chiave" }), el("span", { text: V.dir === 1 ? "avanti di" : "indietro di" }), el("span", { text: "risultato" })]));
    r.passi.slice(0, MOSTRA).forEach(function (p) {
      if (p.c === " ") { al.appendChild(el("div", { class: "al", style: "min-width:12px;border-style:dashed" }, [el("span", { text: " " }), el("span", { text: " " }), el("span", { text: " " }), el("span", { text: " " })])); return; }
      al.appendChild(el("div", { class: "al" }, [el("span", { text: p.c }), el("span", { text: p.k || "·" }), el("span", { text: p.k ? String(p.sh) : "–" }), el("span", { text: p.o })]));
    });
    $("v-alnota").textContent = (r.passi.length > MOSTRA ? "Qui sopra i primi " + MOSTRA + " caratteri. " : "") + (r.chiave.length ? "La chiave " + r.chiave + " si ripete; spazi e segni non la fanno avanzare." : "");
    var note = [];
    if (!r.chiave.length) note.push("Scrivi una parola chiave: senza, il testo resta uguale.");
    else if (r.chiave.length === 1) note.push("Una chiave di una lettera sola sposta tutto dello stesso numero (" + ALFA.indexOf(r.chiave) + "): è un cifrario di Cesare.");
    if (/[^A-Za-z\s]/.test($("v-key").value) && r.chiave.length) note.push("Nella chiave contano solo le lettere.");
    $("v-nota").textContent = note.join(" ");
    grafico($("v-chart"), $("v-lett"), r.out);
  }
  $("v-in").value = "Ci vediamo domani alle sette";
  $("v-key").value = "SOLE";
  $("v-in").addEventListener("input", drawVig);
  $("v-key").addEventListener("input", drawVig);
  $("v-lungo").onclick = function () { V.dir = 1; $("v-in").value = LUNGO; drawVig(); };
  $("v-usa").onclick = function () { $("v-in").value = $("v-out").textContent; drawVig(); };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Cifra CIAO con chiave 3. Poi passa a «Decifra», usa il risultato come nuovo testo e tieni la stessa chiave.",
      "CIAO diventa FLDR, e decifrando con 3 torna CIAO. Si usa la stessa chiave per chiudere e per aprire: per questo Cesare è un cifrario «simmetrico». Il problema è che la chiave va consegnata di nascosto a chi deve leggere."],
    ["Metti la chiave a 13, cifra un messaggio e poi cifra di nuovo il risultato (↺), sempre con 13.",
      "Torna il testo di partenza: 13 + 13 = 26, un giro completo dell'alfabeto. Questo Cesare speciale si chiama ROT13 e nei forum si usa per nascondere gli spoiler, non certo i segreti."],
    ["Nella seconda scheda, guarda la lettera più frequente del messaggio cifrato. Se fosse una E, di quanti posti è stato spostato?",
      "Conta i posti da A = 0: la E è al posto 4. Se la lettera più frequente fosse la L, al posto 11, lo spostamento sarebbe 11 − 4 = 7. Fai lo stesso conto con la tua lettera. Metti il cursore su quel numero: il testo si legge e le barre rosse si mettono sopra quelle azzurre. Se non funziona, prova a pensare che sia una A o una I."],
    ["Cifra in Cesare una frase corta, come SALA GIOCHI, e prova a romperla con il grafico.",
      "Con poche lettere il grafico inganna: in SALA GIOCHI le lettere più comuni sono A e I, e di E non ce n'è nemmeno una. L'analisi delle frequenze funziona bene su testi lunghi. Sui corti conviene la forza bruta: apri «tutte le 26 rotazioni» e cerca a occhio quella che ha senso."],
    ["In Vigenère scrivi AAAAAAAAAAAA come testo, con chiave SOLE.",
      "Esce SOLESOLESOLE: la A sposta di 0, quindi si vede la chiave stessa. È un difetto vero: se un attaccante indovina un pezzo del messaggio, ne ricava un pezzo di chiave. Nota anche che la stessa lettera A è diventata S, O, L, E: in Vigenère una lettera non diventa sempre la stessa."],
    ["Premi «Usa il testo lungo» e guarda il grafico del risultato. Poi scrivi come chiave una sola lettera, per esempio D.",
      "Con SOLE le barre rosse sono più basse e più piatte di quelle dell'italiano: la E diventa ora una lettera ora un'altra, e il conteggio non dice più molto. Con la sola D torna un grafico con picchi alti ma spostati: è un Cesare con chiave 3. Più la chiave è lunga, più il grafico si appiattisce."],
    ["Scegli una chiave di Vigenère lunga quanto tutto il messaggio, con lettere a caso. Si potrebbe ancora rompere?",
      "No: se la chiave è lunga come il messaggio, scelta davvero a caso e usata una volta sola, nessun calcolo può romperlo. Si chiama «blocco monouso». Il guaio è pratico: bisogna consegnare di nascosto una chiave lunga quanto tutti i messaggi. Per questo oggi si usano chiavi corte ma lunghissime da indovinare, come i 128 bit di AES."],
    ["Quante chiavi deve provare chi vuole rompere Cesare? E se la chiave di Vigenère ha 4 lettere?",
      "Cesare: 25 chiavi utili (la 0 non nasconde niente). Vigenère con 4 lettere: 26 × 26 × 26 × 26 = 456 976 chiavi, troppe a mano ma pochissime per un computer, che le prova in meno di un secondo. Una chiave AES da 128 bit ne ha circa 340 miliardi di miliardi di miliardi di miliardi."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  drawCesare(); drawRompi(); drawVig();
})();
