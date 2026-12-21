/* Quanto resiste una password (Laboratorio Novaula). Nessuna rete, nessun salvataggio:
   la password resta nella pagina e non viene mai scritta come HTML. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  /* ---------- Numeri leggibili ---------- */
  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  function sup(n) { return String(n).split("").map(function (c) { return SUP[c] || c; }).join(""); }
  function it(x, dec) { return x.toLocaleString("it-IT", { maximumFractionDigits: dec === undefined ? (x < 10 ? 1 : 0) : dec }); }
  // Un numero dato dal suo logaritmo in base 10, scritto come 3,7 × 10³¹
  function sci(lg) {
    var e = Math.floor(lg), m = Math.pow(10, lg - e);
    if (m >= 9.95) { m = 1; e += 1; }
    return (Math.abs(m - 1) < 0.05 ? "" : it(m, 1) + " × ") + "10" + sup(e);
  }
  function plur(n, uno, tanti) { return it(n) === "1" ? "1 " + uno : it(n) + " " + tanti; }
  var ANNO = 365.25 * 86400, UNIVERSO = 13.8e9; // anni
  // Durata a partire dal logaritmo dei secondi
  function durata(lg) {
    if (lg < -3) return "meno di un millesimo di secondo";
    var s = Math.pow(10, lg);
    if (s < 1) return "circa " + s.toLocaleString("it-IT", { maximumSignificantDigits: 1 }) + " secondi";
    if (s < 60) return plur(Math.round(s), "secondo", "secondi");
    if (s < 3600) return plur(s / 60, "minuto", "minuti");
    if (s < 86400) return plur(s / 3600, "ora", "ore");
    if (s < ANNO) return plur(s / 86400, "giorno", "giorni");
    var ly = lg - Math.log10(ANNO), y = Math.pow(10, ly), t;
    if (y < 1000) t = plur(y, "anno", "anni");
    else if (y < 1e6) t = it(y / 1e3) + " mila anni";
    else if (y < 1e9) t = it(y / 1e6) + " milioni di anni";
    else if (y < 1e12) t = it(y / 1e9) + " miliardi di anni";
    else t = "circa " + sci(ly) + " anni";
    if (y > UNIVERSO) {
      var lu = ly - Math.log10(UNIVERSO);
      t += " (" + (lu < 6 ? it(Math.pow(10, lu)) : sci(lu)) + " volte l'età dell'universo)";
    }
    return t;
  }

  /* ---------- Alfabeto ---------- */
  var ACCENTI = "àèéìíòóùúÀÈÉÌÍÒÓÙÚ";
  var INSIEMI = [
    { id: "min", nome: "minuscole a–z", n: 26, test: function (c) { return c >= "a" && c <= "z"; } },
    { id: "mai", nome: "MAIUSCOLE A–Z", n: 26, test: function (c) { return c >= "A" && c <= "Z"; } },
    { id: "cif", nome: "cifre 0–9", n: 10, test: function (c) { return c >= "0" && c <= "9"; } },
    { id: "sim", nome: "simboli !?#…", n: 32, test: function (c) { var k = c.charCodeAt(0); return c.length === 1 && k > 32 && k < 127 && !/[a-z0-9]/i.test(c); } },
    { id: "spa", nome: "spazio", n: 1, test: function (c) { return c === " "; } },
    { id: "acc", nome: "lettere accentate", n: ACCENTI.length, test: function (c) { return ACCENTI.indexOf(c) >= 0; } },
    { id: "alt", nome: "altri (emoji…), stima", n: 100, test: function (c) { var k = c.codePointAt(0); return k > 126 && ACCENTI.indexOf(c) < 0 || k < 32; } }
  ];
  function analizza(pw) {
    var ch = Array.from(pw), usati = {};
    ch.forEach(function (c) { INSIEMI.forEach(function (s) { if (s.test(c)) usati[s.id] = true; }); });
    var N = 0; INSIEMI.forEach(function (s) { if (usati[s.id]) N += s.n; });
    return { L: ch.length, N: N, usati: usati, lg: ch.length && N ? ch.length * Math.log10(N) : 0 };
  }

  /* ---------- Schemi ---------- */
  var PAROLE = ["password", "qwerty", "ciao", "amore", "tiamo", "tesoro", "iloveyou", "juventus", "inter", "milan", "napoli", "roma", "lazio",
    "forza", "calcio", "football", "admin", "welcome", "letmein", "dragon", "monkey", "sole", "luna", "stella", "estate", "inverno",
    "primavera", "autunno", "natale", "pizza", "gatto", "scuola", "segreto", "principessa"];
  var FILE = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "abcdefghijklmnopqrstuvwxyz", "qwertzuiop"];
  var LEET = { "4": "a", "@": "a", "3": "e", "1": "i", "!": "i", "0": "o", "5": "s", "$": "s", "7": "t" };
  function schemi(pw, A) {
    var out = [];
    if (!pw) return out;
    var low = pw.toLowerCase(), leet = low.replace(/[4@3!1057$]/g, function (c) { return LEET[c]; });
    if (A.L < 8) out.push("È corta: " + A.L + " caratteri. Ogni carattere in più moltiplica le combinazioni per " + A.N + ". Le regole attuali (NIST, l'ente americano degli standard) chiedono almeno 15 caratteri se la password è l'unica protezione.");
    if (/^\d+$/.test(pw)) out.push("Solo cifre: l'alfabeto è di 10 simboli. Un PIN di 6 cifre ha appena un milione di combinazioni.");
    else if (/^[a-z]+$/.test(pw)) out.push("Solo lettere minuscole: è il primo alfabeto che un attaccante prova.");
    var parola = null;
    PAROLE.forEach(function (w) { if (!parola && (low.indexOf(w) >= 0 || leet.indexOf(w) >= 0)) parola = w; });
    if (parola) out.push("Contiene la parola comune «" + parola + "»" + (low.indexOf(parola) < 0 ? ", scritta con numeri al posto delle lettere (4 per a, 0 per o…): i dizionari conoscono anche questi trucchi" : "") + ". Le parole e le password più usate si provano per prime, in pochi secondi.");
    var fila = null;
    FILE.forEach(function (f) {
      [f, f.split("").reverse().join("")].forEach(function (g) {
        for (var i = 0; i + 4 <= g.length && !fila; i++) if (low.indexOf(g.substr(i, 4)) >= 0) fila = g.substr(i, 4);
      });
    });
    if (fila) out.push("Contiene «" + fila + "»: tasti vicini sulla tastiera o una sequenza in ordine. Sono schemi classici, tra i primi provati.");
    var anno = pw.match(/(19|20)\d\d/);
    if (anno) out.push("Contiene un anno (" + anno[0] + "): anni di nascita e date sono tra le prime cose che un attaccante aggiunge alle parole.");
    if (/(.)\1\1/.test(pw)) out.push("Ha lo stesso carattere ripetuto tre o più volte di fila: le ripetizioni aggiungono lunghezza ma poca sorpresa.");
    else if (/^(.{1,6})\1+$/.test(pw)) out.push("È un pezzo ripetuto più volte: l'attaccante deve indovinare solo il pezzo.");
    var m = pw.match(/^[A-Za-zÀ-ÿ]{3,}(\d{1,4})([!-\/:-@\[-`{-~]?)$/);
    if (m) {
      var cifre = m[1].length, isAnno = /^(19|20)\d\d$/.test(m[1]);
      var lg = Math.log10(100000 * 2) + (isAnno ? 2 : cifre) + (m[2] ? 1 : 0);
      out.push({ schema: true, testo: "Segue lo schema parola + " + (isAnno ? "anno" : "numero") + (m[2] ? " + simbolo" : "") + ". Un dizionario con regole lo copre con circa " + sci(lg) +
        " prove (100 000 parole × 2 forme, minuscola e Maiuscola, × " + (isAnno ? "100 anni" : it(Math.pow(10, cifre)) + " numeri") + (m[2] ? " × 10 simboli finali" : "") +
        "): con l'hash veloce bastano " + durata(lg - 10) + ", con quello lento " + durata(lg - Math.log10(lentoVel())) + ". Altro che la forza bruta qui sopra!" });
    }
    return out;
  }

  /* ---------- SHA-256 ---------- */
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  // Versione scritta a mano, usata solo se il browser non offre crypto.subtle (pagina aperta senza https).
  function sha256js(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length, tot = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(tot);
    m.set(bytes); m[l] = 0x80;
    var bits = l * 8; for (var i = 0; i < 4; i++) m[tot - 1 - i] = (bits >>> (8 * i)) & 255;
    m[tot - 5] = Math.floor(l / 0x20000000) & 255;
    var w = new Array(64), r = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (var o = 0; o < tot; o += 64) {
      for (i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
      for (i = 16; i < 64; i++) {
        var s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 8; i++) for (var j = 0; j < 4; j++) out[4 * i + j] = (H[i] >>> (24 - 8 * j)) & 255;
    return out;
  }
  function hex(b) { return Array.prototype.map.call(b, function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
  function sha256(text) {
    var bytes = new TextEncoder().encode(text);
    if (window.crypto && crypto.subtle && window.isSecureContext)
      return crypto.subtle.digest("SHA-256", bytes).then(function (b) { return hex(new Uint8Array(b)); });
    return Promise.resolve(hex(sha256js(bytes)));
  }
  window.__sha256js = function (t) { return hex(sha256js(new TextEncoder().encode(t))); }; // per le prove automatiche

  /* ---------- Stato ---------- */
  var S = { manual2: false, sali: [nuovoSale(), nuovoSale()], ver: 0 };
  function nuovoSale() { var b = new Uint8Array(8); crypto.getRandomValues(b); return hex(b); }
  function lentoVel() { return 1e4 * Math.pow(2, 10 - Number($("costo").value)); }
  function cambiaUltimo(pw) {
    var ch = Array.from(pw); if (!ch.length) return "";
    var c = ch[ch.length - 1].codePointAt(0);
    ch[ch.length - 1] = String.fromCodePoint(c === 126 ? 33 : c === 122 ? 97 : c === 90 ? 65 : c === 57 ? 48 : c + 1);
    return ch.join("");
  }

  /* ---------- Disegno ---------- */
  var MIN = -3, MAX = 21;
  var pos = function (lg) { return Math.max(0, Math.min(100, (lg - MIN) / (MAX - MIN) * 100)); };
  var TACCHE = [[0, "1 secondo"], [Math.log10(3600), "1 ora"], [Math.log10(ANNO), "1 anno"], [Math.log10(ANNO * 1000), "1000 anni"], [Math.log10(ANNO * UNIVERSO), "età dell'universo"]];

  function disegnaAttacchi(A) {
    var box = $("attacchi"); box.textContent = "";
    var c = Number($("costo").value);
    var ATT = [
      ["Online, dal login del sito", "il sito rallenta i tentativi: 10 prove al secondo", 10],
      ["Offline, hash veloce (SHA-256)", "una scheda video da gioco: 10 miliardi (10¹⁰) di prove al secondo", 1e10],
      ["Offline, hash lento (bcrypt, costo " + c + ")", "la stessa scheda video: " + (lentoVel() >= 1 ? it(lentoVel()) : it(lentoVel(), 3)) + " prove al secondo", lentoVel()]
    ];
    ATT.forEach(function (a) {
      var lg = A.lg - Math.log10(a[2]);
      var fill = el("div", { class: "fill" }); fill.style.width = (A.L ? pos(lg) : 0) + "%";
      var track = el("div", { class: "track", role: "img", "aria-label": a[0] + ": " + (A.L ? durata(lg) : "nessuna password") }, [fill]);
      TACCHE.forEach(function (t) { var k = el("span", { class: "tick" }); k.style.left = pos(t[0]) + "%"; track.appendChild(k); });
      box.appendChild(el("div", { class: "atk" }, [
        el("div", { class: "lab" }, [el("b", { text: a[0] }), el("span", { class: "t", text: A.L ? durata(lg) : "—" })]),
        el("div", { class: "small muted", text: a[1] + (A.L ? " · in media: " + durata(lg - Math.log10(2)) : "") }),
        track
      ]));
    });
    var sc = el("div", { class: "scale", "aria-hidden": "true" });
    sc.appendChild(el("span", { class: "first lo", text: "istante" })).style.left = "0%";
    TACCHE.forEach(function (t, i) { var s = el("span", { class: i % 2 ? "lo" : "", text: t[1] }); s.style.left = pos(t[0]) + "%"; if (i === TACCHE.length - 1) s.className += " last"; sc.appendChild(s); });
    box.appendChild(sc);
    $("costo-v").textContent = c + " (2" + sup(c) + " = " + it(Math.pow(2, c)) + " giri)";
    $("costo-msg").textContent = "Il costo dice quante volte l'hash lento rimescola i dati. Ogni +1 raddoppia il lavoro: per chi fa login è un attimo in più (una frazione di secondo), per chi prova miliardi di password è il doppio degli anni. Qui il costo 10 vale circa 10 000 prove al secondo.";
  }

  function disegnaNumeri(pw, A) {
    var box = $("insiemi"); box.textContent = "";
    INSIEMI.forEach(function (s) { box.appendChild(el("span", { class: "set" + (A.usati[s.id] ? " on" : ""), text: s.nome + " · " + s.n })); });
    $("n-len").textContent = A.L + (A.L === 1 ? " carattere" : " caratteri");
    $("n-set").textContent = String(A.N);
    if (!A.L) { $("n-comb").textContent = "—"; $("n-bit").textContent = "—"; $("formula").textContent = "Scrivi qualcosa nella casella."; return; }
    var comb = A.lg <= 24 ? BigInt(A.N) ** BigInt(A.L) : null;
    $("n-comb").textContent = A.lg < 12 ? comb.toLocaleString("it-IT") : "≈ " + sci(A.lg);
    var bits = A.L * Math.log2(A.N);
    $("n-bit").textContent = it(bits, 1) + " bit";
    $("formula").textContent = A.N + sup(A.L) + " = " + (comb !== null ? comb.toLocaleString("it-IT") : "circa " + sci(A.lg)) + " combinazioni · entropia = " + A.L + " × log₂(" + A.N + ") ≈ " + it(bits, 1) + " bit, cioè come " + Math.round(bits) + " lanci di moneta da indovinare tutti.";
  }

  function disegnaSchemi(pw, A) {
    var box = $("schemi"); box.textContent = "";
    if (!pw) { box.appendChild(el("li", { class: "ok", text: "Scrivi una password per vedere quali schemi segue." })); return; }
    var w = schemi(pw, A);
    w.forEach(function (x) { box.appendChild(el("li", { text: typeof x === "string" ? x : x.testo })); });
    if (!w.length) box.appendChild(el("li", { class: "ok", text: "Non trovo schemi semplici. Ma io ne controllo pochi: gli attaccanti veri usano liste di milioni di password rubate e regole per combinarle, e una frase famosa o una citazione sta nei loro dizionari. Le password migliori sono lunghe e scelte a caso, per esempio da un password manager o da parole estratte con i dadi." }));
  }

  function colora(box, a, b) {
    box.textContent = "";
    var i = 0;
    while (i < a.length) {
      var d = !!b && a[i] !== b[i], j = i;
      while (j < a.length && (!!b && a[j] !== b[j]) === d) j++;
      box.appendChild(d ? el("span", { class: "d", text: a.slice(i, j) }) : document.createTextNode(a.slice(i, j)));
      i = j;
    }
  }
  function bitDiversi(a, b) {
    var n = 0;
    for (var i = 0; i < a.length; i++) { var x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } }
    return n;
  }

  function disegnaHash(pw) {
    var v = ++S.ver;
    if (!S.manual2) $("pw2").value = cambiaUltimo(pw);
    var pw2 = $("pw2").value;
    Promise.all([sha256(pw), sha256(pw2), sha256(S.sali[0] + pw), sha256(S.sali[1] + pw)]).then(function (h) {
      if (v !== S.ver) return;
      colora($("h1"), h[0], null);
      colora($("h2"), h[1], h[0]);
      var n = bitDiversi(h[0], h[1]);
      $("diff").textContent = String(n);
      $("diff-msg").textContent = pw === pw2 ? "Le due password sono uguali, e le impronte anche: lo stesso testo dà sempre la stessa impronta. È così che il sito controlla la password al login."
        : "Le password differiscono di poco, ma le impronte sono completamente diverse: circa metà dei 256 bit (attorno a 128) è cambiata. Si chiama effetto valanga: dall'impronta non si capisce nemmeno se due password si somigliano.";
      disegnaUtenti(pw, h[0], [h[2], h[3]]);
    });
  }

  function disegnaUtenti(pw, senza, con) {
    var box = $("utenti"); box.textContent = "";
    ["Utente 1", "Utente 2"].forEach(function (nome, i) {
      var b = el("button", { class: "btn", type: "button", text: "🎲 nuovo sale" });
      b.onclick = function () { S.sali[i] = nuovoSale(); disegnaHash($("pw").value); };
      var h1 = el("div", { class: "hash" }), h2 = el("div", { class: "hash" });
      colora(h1, senza, null); colora(h2, con[i], con[1 - i]);
      box.appendChild(el("div", { class: "user" }, [
        el("h3", { text: nome + " (stessa password)" }),
        el("div", { class: "k", text: "Impronta senza sale: SHA-256(password)" }), h1,
        el("div", { class: "k", text: "Sale (casuale, salvato in chiaro):" }), el("div", { class: "hash", text: S.sali[i] }),
        el("div", { class: "k", text: "Impronta con sale: SHA-256(sale + password)" }), h2,
        b
      ]));
    });
    $("same").textContent = (con[0] === con[1] ? "Con il sale le impronte coincidono: succede solo se i due sali sono uguali." : "Senza sale le due impronte sono identiche; con il sale sono diverse, anche se la password è la stessa. Chi ruba il database deve attaccare ogni utente da capo, e le tabelle di impronte già calcolate non servono più.") +
      (pw ? "" : " (La password ora è vuota: anche il testo vuoto ha un'impronta.)");
  }

  function aggiorna() {
    var pw = $("pw").value, A = analizza(pw);
    disegnaNumeri(pw, A); disegnaAttacchi(A); disegnaSchemi(pw, A); disegnaHash(pw);
  }

  $("pw").addEventListener("input", aggiorna);
  $("pw2").addEventListener("input", function () { S.manual2 = true; disegnaHash($("pw").value); });
  $("rifai").onclick = function () { S.manual2 = false; disegnaHash($("pw").value); };
  $("costo").addEventListener("input", aggiorna);
  $("mostra").onclick = function () {
    var on = $("mostra").getAttribute("aria-pressed") !== "true";
    $("mostra").setAttribute("aria-pressed", String(on));
    $("mostra").textContent = on ? "Nascondi" : "Mostra";
    $("pw").type = $("pw2").type = on ? "text" : "password";
  };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Scrivi «abcdefgh», poi aggiungi una lettera alla volta. Di quanto cresce il tempo dell'hash veloce a ogni lettera?",
      "Ogni lettera minuscola in più moltiplica le combinazioni per 26: il tempo diventa 26 volte più lungo. Allungare la password è l'arma più forte, perché la lunghezza sta all'esponente: simboli elevato alla lunghezza."],
    ["Confronta «Tr0p!c4l» (8 caratteri, tutti i tipi) con «gattosolecanemare» (17 minuscole). Quale resiste di più alla forza bruta?",
      "Vince la lunga: 26¹⁷ è circa 10²⁴, mentre 94⁸ è circa 6 × 10¹⁵. Aggiungere tipi di carattere fa crescere la base, aggiungere caratteri fa crescere l'esponente, e l'esponente pesa molto di più. Attenzione però: quattro parole scelte da te non sono a caso; servono parole estratte, per esempio con i dadi."],
    ["Scrivi «Estate2024!» e guarda la scheda «Gli schemi che la tradiscono». Perché il tempo è così diverso da quello della forza bruta?",
      "Per la forza bruta sono 11 caratteri di tutti i tipi, cioè migliaia di anni. Ma un attaccante non prova a caso: parte da parole, aggiunge un anno e un simbolo finale. Sono circa 2 × 10⁸ prove, che con l'hash veloce richiedono pochi centesimi di secondo. Il conto delle combinazioni vale solo per password scelte davvero a caso."],
    ["Lascia la password com'è e sposta il costo di bcrypt da 10 a 14. Che cosa succede ai tempi della terza barra?",
      "Ogni passo del costo raddoppia il lavoro: da 10 a 14 sono 2⁴ = 16 volte più lento per l'attaccante. Per chi fa il login, invece, si passa da un attimo a pochi attimi. È questo il senso dell'hash lento: costa poco a chi conosce la password e tantissimo a chi deve indovinarla."],
    ["Nella scheda dell'impronta, nella seconda casella cambia la password solo da una maiuscola a una minuscola. Quanti bit cambiano?",
      "Circa la metà, attorno a 128 su 256, anche se hai cambiato un solo bit della password (in ASCII una maiuscola e una minuscola differiscono di un bit). È l'effetto valanga: nessuna parte dell'impronta «assomiglia» alla password, quindi dall'impronta non si ricava niente."],
    ["Rendi la seconda casella identica alla prima. Che cosa succede alle impronte?",
      "Diventano identiche: 0 bit diversi. L'hash è deterministico, cioè lo stesso testo dà sempre la stessa impronta. Per questo il sito può controllare la password senza conservarla: rifà l'impronta di quello che scrivi e la confronta con quella salvata."],
    ["Nella scheda del sale premi «nuovo sale» sull'utente 2. Che cosa cambia e che cosa resta uguale?",
      "L'impronta senza sale resta uguale a quella dell'utente 1, perché la password è la stessa. Quella con il sale cambia del tutto. Così chi ruba il database non vede chi ha la stessa password e non può usare tabelle già pronte: deve provare le password utente per utente. Il sale però non ferma il dizionario: una password debole resta debole."],
    ["Svuota la casella della password. Ha ancora un'impronta?",
      "Sì: anche il testo vuoto ha la sua impronta SHA-256, che comincia per e3b0c442. Ogni ingresso, di qualsiasi lunghezza, produce sempre 256 bit. Per questo l'impronta non dice quanto è lunga la password."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  aggiorna();
})();
