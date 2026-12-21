/* Dentro un token (JWT) (Laboratorio Novaula). Nessuna rete, nessun salvataggio:
   quello che si scrive resta nella pagina e non viene mai scritto come HTML. */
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

  /* ---------- HMAC-SHA256 ---------- */
  function hmacJs(keyBytes, msgBytes) {
    if (keyBytes.length > 64) keyBytes = sha256js(keyBytes);
    var k = new Uint8Array(64); k.set(keyBytes);
    var ip = new Uint8Array(64 + msgBytes.length), op = new Uint8Array(64 + 32);
    for (var i = 0; i < 64; i++) { ip[i] = k[i] ^ 0x36; op[i] = k[i] ^ 0x5c; }
    ip.set(msgBytes, 64);
    op.set(sha256js(ip), 64);
    return sha256js(op);
  }
  var enc = new TextEncoder();
  // Firma HS256: HMAC con SHA-256 del testo «intestazione.dati», usando il segreto come chiave.
  function hmac(segreto, testo) {
    var kb = enc.encode(segreto), mb = enc.encode(testo);
    if (window.crypto && crypto.subtle && window.isSecureContext && kb.length) {
      return crypto.subtle.importKey("raw", kb, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
        .then(function (key) { return crypto.subtle.sign("HMAC", key, mb); })
        .then(function (b) { return new Uint8Array(b); })
        .catch(function () { return hmacJs(kb, mb); });
    }
    return Promise.resolve(hmacJs(kb, mb));
  }
  window.__hmacjs = function (s, t) { return b64u(hmacJs(enc.encode(s), enc.encode(t))); }; // per le prove automatiche

  /* ---------- base64url ---------- */
  function b64u(bytes) {
    var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64uTesto(t) { return b64u(enc.encode(t)); }
  // Restituisce i byte, oppure una stringa con il motivo per cui non si decodifica.
  function deB64u(s) {
    if (!/^[A-Za-z0-9_-]*$/.test(s)) {
      var bad = s.replace(/[A-Za-z0-9_-]/g, "").charAt(0);
      return "contiene «" + bad + "», che il base64url non usa (solo lettere, cifre, - e _)";
    }
    if (s.length % 4 === 1) return "ha una lunghezza impossibile per il base64url (manca o avanza un carattere)";
    var b = s.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    var bin = atob(b), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  var dec = new TextDecoder("utf-8");
  // Decodifica un pezzo e lo legge come oggetto JSON. {obj, testo} oppure {err}.
  function leggiParte(s, nome) {
    var b = deB64u(s);
    if (typeof b === "string") return { err: "L'" + nome + " " + b + "." };
    var t = dec.decode(b), o;
    try { o = JSON.parse(t); } catch (e) { return { err: "L'" + nome + " decodificata non è JSON valido: «" + t.slice(0, 60) + "»." , testo: t }; }
    if (!o || typeof o !== "object" || Array.isArray(o)) return { err: "L'" + nome + " deve essere un oggetto tra graffe { }.", testo: t };
    return { obj: o, testo: t };
  }
  function hex(b) { return Array.prototype.map.call(b, function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
  // Confronto a tempo costante: guarda sempre tutti i caratteri, così il tempo non rivela dove sta la prima differenza.
  function uguali(a, b) {
    var d = a.length ^ b.length, n = Math.max(a.length, b.length);
    for (var i = 0; i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return d === 0;
  }

  /* ---------- Parole e date ---------- */
  function data(sec) {
    return new Date(sec * 1000).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }
  function durata(s) {
    s = Math.abs(Math.round(s));
    if (s < 60) return s === 1 ? "1 secondo" : s + " secondi";
    if (s < 3600) { var m = Math.floor(s / 60), r = s % 60; return (m === 1 ? "1 minuto" : m + " minuti") + (r ? " e " + r + " s" : ""); }
    if (s < 86400 * 2) { var h = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60); return (h === 1 ? "1 ora" : h + " ore") + (mm ? " e " + mm + " min" : ""); }
    if (s < 86400 * 730) return Math.round(s / 86400).toLocaleString("it-IT") + " giorni";
    return Math.round(s / (86400 * 365.25)).toLocaleString("it-IT") + " anni";
  }
  var CLAIM = {
    sub: "di chi parla il token (subject)", iss: "chi l'ha emesso (issuer)", aud: "per chi è (audience)",
    iat: "emesso il (issued at)", exp: "scade il (expiration)", nbf: "non valido prima del (not before)",
    jti: "numero unico del token, per poterlo revocare", ruolo: "il ruolo dell'utente (claim inventato dall'app)",
    role: "il ruolo dell'utente (claim inventato dall'app)", scope: "i permessi concessi (in OAuth)", name: "nome mostrato",
    alg: "algoritmo della firma", typ: "tipo del token", kid: "quale chiave usare (key id)"
  };
  var SENSIBILI = /pass|pwd|segret|secret|voto|voti|codice.?fiscale|cf$|telefono|iban|carta/i;

  // Spiega in parole semplici perché un testo non è JSON valido.
  function consiglio(t) {
    if (!t.trim()) return "La casella è vuota: serve almeno {}.";
    if (/[“”«»]/.test(t)) return "Ci sono virgolette tipografiche (“ ” o « »), come quelle del telefono o di Word: JSON vuole le virgolette dritte \".";
    if (/'/.test(t)) return "In JSON i testi stanno tra virgolette doppie \" e mai tra apostrofi '.";
    if (/,\s*[}\]]/.test(t)) return "C'è una virgola prima della graffa di chiusura: dopo l'ultima coppia la virgola non va.";
    if (/[{,]\s*[A-Za-z_$][\w$]*\s*:/.test(t)) return "I nomi vanno tra virgolette doppie: \"ruolo\", non ruolo.";
    if (/"\s*\n\s*"/.test(t) || /(\d|")\s+"/.test(t)) return "Sembra mancare una virgola tra una coppia e la successiva.";
    if ((t.match(/{/g) || []).length !== (t.match(/}/g) || []).length) return "Le graffe aperte { e chiuse } non sono lo stesso numero.";
    return "Controlla graffe, virgolette doppie e virgole tra una coppia e l'altra.";
  }
  function parseJson(id) {
    var t = $(id).value, o;
    try { o = JSON.parse(t); } catch (e) { return { err: consiglio(t) + " (Il browser dice: " + e.message + ")" }; }
    if (!o || typeof o !== "object" || Array.isArray(o)) return { err: "Qui serve un oggetto tra graffe { … }, non " + (Array.isArray(o) ? "una lista [ … ]" : "un valore da solo") + "." };
    return { obj: o };
  }
  function stato(id, testo, cls) { var s = $(id); s.textContent = testo; s.className = "st" + (cls ? " " + cls : ""); }

  /* ---------- Stato ---------- */
  var BASE = 1796310000; // 3 dicembre 2026, 16:00 in Italia: lo stesso esempio della lezione
  var S = { legato: true, modo: "attento", token: "", ver: 0, verS: 0 };

  /* ---------- 1 · Creazione ---------- */
  function disegnaToken(box, parti) {
    box.textContent = "";
    var cls = ["p-h", "p-p", "p-s"];
    parti.forEach(function (p, i) {
      if (i) box.appendChild(el("span", { class: "dot", text: "." }));
      if (i === 2 && !p) box.appendChild(el("span", { class: "p-s" }, [el("span", { class: "vuota", text: "(nessuna firma)" })]));
      else box.appendChild(el("span", { class: cls[i], text: p }));
    });
  }
  function righeClaim(o) {
    var r = [];
    Object.keys(o).forEach(function (k) {
      var v = o[k], t = k + " = " + JSON.stringify(v);
      if (Object.prototype.hasOwnProperty.call(CLAIM, k)) t += " · " + CLAIM[k];
      if ((k === "iat" || k === "exp" || k === "nbf") && typeof v === "number") t += ": " + data(v) + " (ora italiana)";
      r.push(t);
    });
    if (typeof o.iat === "number" && typeof o.exp === "number") r.push("Vita del token: " + (o.exp > o.iat ? durata(o.exp - o.iat) : "nessuna, scade prima di nascere"));
    return r;
  }
  function crea() {
    var v = ++S.ver;
    var H = parseJson("testa"), P = parseJson("dati"), seg = $("segreto").value;
    $("testa").classList.toggle("bad", !!H.err); $("dati").classList.toggle("bad", !!P.err);
    if (H.err) stato("testa-st", H.err, "no");
    if (P.err) stato("dati-st", P.err, "no");
    var nb = enc.encode(seg).length;
    stato("segreto-st", nb >= 32 ? nb + " byte: abbastanza lungo, se è casuale." : nb === 0 ? "Segreto vuoto: chiunque potrebbe rifare la firma." : "Solo " + nb + " byte: per HS256 servono almeno 32 byte casuali, o si indovina provando parole a raffica.", nb >= 32 ? "si" : "no");
    if (H.err || P.err) {
      var box = $("token"); box.textContent = "";
      box.appendChild(el("span", { class: "vuota", text: "Il token non si può costruire finché il JSON qui sopra non è corretto." }));
      $("parti").textContent = "";
      return;
    }
    var alg = H.obj.alg;
    if (alg === "HS256") stato("testa-st", "JSON corretto. Firma HS256 con il segreto qui sotto.", "si");
    else if (alg === "none") stato("testa-st", "JSON corretto, ma alg «none» vuol dire «nessuna firma»: il terzo pezzo resta vuoto.", "no");
    else stato("testa-st", "JSON corretto. Questo creatore sa firmare solo con HS256: firma lo stesso così, ma l'intestazione dice «" + String(alg) + "» e un server attento lo rifiuterà.", "no");
    var sens = Object.keys(P.obj).filter(function (k) { return SENSIBILI.test(k); });
    if (sens.length) stato("dati-st", "Attenzione: «" + sens[0] + "» nei dati. Chiunque abbia il token lo legge in chiaro (vedi la scheda 3).", "no");
    else stato("dati-st", "JSON corretto. Scritto compatto, senza spazi, prima di codificarlo.", "si");
    var ht = JSON.stringify(H.obj), pt = JSON.stringify(P.obj), h = b64uTesto(ht), p = b64uTesto(pt);
    var firma = alg === "none" ? Promise.resolve(null) : hmac(seg, h + "." + p);
    firma.then(function (sb) {
      if (v !== S.ver) return;
      var s = sb ? b64u(sb) : "";
      S.token = h + "." + p + "." + s;
      disegnaToken($("token"), [h, p, s]);
      var box = $("parti"); box.textContent = "";
      box.appendChild(el("div", { class: "parte p-h" }, [el("div", { class: "k", text: "Intestazione · " + h.length + " caratteri" }), el("div", { class: "b64", text: h }), el("div", { class: "dec", text: "→ " + ht }),
        el("div", { class: "w", text: h.indexOf("eyJ") === 0 ? "Comincia con «eyJ»: è la codifica di {\" , l'inizio di ogni oggetto JSON. Per questo quasi tutti i JWT cominciano così." : "Ogni 3 byte di testo diventano 4 caratteri base64url." })]));
      var dp = el("div", { class: "parte p-p" }, [el("div", { class: "k", text: "Dati · " + p.length + " caratteri" }), el("div", { class: "b64", text: p }), el("div", { class: "dec", text: "→ " + pt })]);
      righeClaim(P.obj).forEach(function (r) { dp.appendChild(el("div", { class: "w", text: r })); });
      box.appendChild(dp);
      box.appendChild(el("div", { class: "parte p-s" }, sb ? [el("div", { class: "k", text: "Firma · " + s.length + " caratteri = 32 byte" }), el("div", { class: "b64", text: s }),
        el("div", { class: "dec", text: "in esadecimale: " + hex(sb) }),
        el("div", { class: "w", text: "HMAC-SHA256(segreto, \"" + (h.length > 14 ? h.slice(0, 12) + "…" : h) + "." + (p.length > 14 ? p.slice(0, 12) + "…" : p) + "\"): l'impronta delle prime due parti calcolata insieme al segreto. Non si decodifica: è un'impronta, non un testo." })]
        : [el("div", { class: "k", text: "Firma · vuota" }), el("div", { class: "w", text: "Con alg «none» il token finisce con un punto e niente dopo. Chiunque può scriverne uno così." })]));
      if (S.legato) { $("ricevuto").value = S.token; verifica(); }
    });
  }

  /* ---------- 2 · Verifica ---------- */
  function passo(cls, ic, titolo, testo) {
    return el("li", { class: cls }, [el("span", { class: "ic", "aria-hidden": "true", text: ic }), el("div", {}, [el("div", { class: "tt", text: titolo }), el("div", { class: "dd", text: testo })])]);
  }
  var NOMI = ["Formato: tre pezzi leggibili", "Algoritmo", "Firma", "Scadenza (exp)", "Solo ora si legge chi sei"];
  function pulisci(t) { return t.replace(/^\s*Bearer\s+/i, "").replace(/\s+/g, ""); }
  function verifica() {
    var v = ++S.verS, tok = pulisci($("ricevuto").value), seg = $("segreto").value, out = [];
    var pp = tok.split("."), H = null, P = null, motivo = null;
    // passo 1
    if (pp.length !== 3) motivo = "Servono tre pezzi separati da due punti; qui " + (pp.length === 1 ? "non c'è nessun punto." : "ce ne sono " + pp.length + ".");
    else {
      H = leggiParte(pp[0], "intestazione"); P = leggiParte(pp[1], "insieme dei dati");
      if (H.err) motivo = H.err; else if (P.err) motivo = P.err;
    }
    var ora = oraServer(P && P.obj);
    if (motivo) return chiudi(v, [passo("ko", "✗", NOMI[0], motivo)], 1, "no");
    out.push(passo("ok", "✓", NOMI[0], "Intestazione e dati si decodificano e sono JSON. Attenzione: finora il server ha solo letto, non si fida ancora di niente."));
    // passo 2
    var alg = H.obj.alg, salta = false;
    if (S.modo === "attento") {
      if (alg === "HS256") out.push(passo("ok", "✓", NOMI[1], "Il server accetta solo HS256, deciso da lui in anticipo. Il campo alg del token coincide."));
      else return chiudi(v, out.concat(passo("ko", "✗", NOMI[1], "Il token dice alg «" + String(alg) + "». Il server accetta solo HS256 e non lascia che sia il token a scegliere: rifiutato.")), 2, "no");
    } else {
      if (alg === "HS256") out.push(passo("ok", "✓", NOMI[1], "Il server ingenuo legge alg dal token: HS256, quindi verifica con HS256."));
      else if (typeof alg === "string" && alg.toLowerCase() === "none") { salta = true; out.push(passo("warn", "!", NOMI[1], "Il token dice «" + alg + "» e il server ingenuo obbedisce: niente firma da controllare. È proprio l'errore che l'attaccante cercava.")); }
      else return chiudi(v, out.concat(passo("ko", "✗", NOMI[1], "Il token chiede l'algoritmo «" + String(alg) + "», che questo server non sa usare: rifiutato.")), 2, "no");
    }
    // passo 3
    var f = salta ? Promise.resolve(null) : hmac(seg, pp[0] + "." + pp[1]);
    f.then(function (sb) {
      if (v !== S.verS) return;
      if (salta) out.push(passo("warn", "!", NOMI[2], "Non controllata. Chiunque può aver scritto questi dati: il server li prende per buoni."));
      else {
        var atteso = b64u(sb);
        if (!uguali(atteso, pp[2])) {
          var t = pp[2] ? "Il server ricalcola la firma con il suo segreto: " + atteso.slice(0, 12) + "…; nel token c'è " + pp[2].slice(0, 12) + "…. Non coincidono: qualcuno ha cambiato intestazione o dati, oppure ha firmato con un segreto diverso."
            : "Il token non ha firma, ma questo server la vuole sempre.";
          return chiudi(v, out.concat(passo("ko", "✗", NOMI[2], t)), 3, "no");
        }
        out.push(passo("ok", "✓", NOMI[2], "Ricalcolata con il segreto: " + atteso.slice(0, 12) + "… coincide con quella del token (confronto a tempo costante). Quindi intestazione e dati sono proprio quelli scritti da chi conosce il segreto."));
      }
      // passo 4
      var d = P.obj, nbf = d.nbf, exp = d.exp;
      if (exp === undefined) return chiudi(v, out.concat(passo("ko", "✗", NOMI[3], "Manca exp: un token senza scadenza varrebbe per sempre, anche se rubato. Questo server lo rifiuta.")), 4, "no");
      if (typeof exp !== "number") return chiudi(v, out.concat(passo("ko", "✗", NOMI[3], "exp deve essere un numero di secondi, non " + JSON.stringify(exp) + ".")), 4, "no");
      if (typeof nbf === "number" && ora < nbf) return chiudi(v, out.concat(passo("ko", "✗", NOMI[3], "nbf dice che il token vale solo dal " + data(nbf) + ": troppo presto.")), 4, "no");
      if (ora >= exp) return chiudi(v, out.concat(passo("ko", "✗", NOMI[3], "Scaduto da " + durata(ora - exp) + " (exp: " + data(exp) + "). La firma è giusta, ma il biglietto non vale più: bisogna rifare il login o chiedere un token nuovo.")), 4, "no");
      out.push(passo("ok", "✓", NOMI[3], "Scade il " + data(exp) + ": vale ancora per " + durata(exp - ora) + "."));
      // passo 5
      var chi = d.sub !== undefined ? String(typeof d.sub === "string" ? d.sub : JSON.stringify(d.sub)) : "(nessun sub)";
      var ruolo = d.ruolo !== undefined ? d.ruolo : d.role;
      out.push(passo(salta ? "warn" : "ok", salta ? "!" : "✓", NOMI[4], "sub: " + chi + (ruolo !== undefined ? " · ruolo: " + (typeof ruolo === "string" ? ruolo : JSON.stringify(ruolo)) : "")));
      chiudi(v, out, 5, salta ? "att" : "si", chi, ruolo);
    });
  }
  function chiudi(v, out, fatti, esito, chi, ruolo) {
    if (v !== S.verS) return;
    for (var i = fatti; i < NOMI.length; i++) out.push(passo("skip", "–", NOMI[i], "Non controllato: il server si è già fermato."));
    var ol = $("passi"); ol.textContent = "";
    out.forEach(function (li) { ol.appendChild(li); });
    var vd = $("verdetto"), r = ruolo === undefined ? "" : ", ruolo «" + (typeof ruolo === "string" ? ruolo : JSON.stringify(ruolo)) + "»";
    if (esito === "si") { vd.className = "verdetto"; vd.textContent = "✅ Accesso concesso: il server ti tratta come «" + chi + "»" + r + "."; }
    else if (esito === "att") { vd.className = "verdetto att"; vd.textContent = "⚠️ Accesso concesso a un token SENZA firma, come «" + chi + "»" + r + ". È l'attacco alg «none»: il server ha lasciato decidere al token come controllarlo."; }
    else { vd.className = "verdetto no"; vd.textContent = "⛔ Token rifiutato: risposta 401 (non autorizzato). Il server non legge nemmeno chi dici di essere."; }
  }
  function oraServer(P) {
    var base = P && typeof P.iat === "number" ? P.iat : BASE, min = Number($("tempo").value), t = base + min * 60;
    $("ora").textContent = "Ora del server: " + data(t) + " (" + (min === 0 ? "proprio all'emissione" : durata(min * 60) + (min > 0 ? " dopo" : " prima di") + " iat") + ") = " + t + " s dal 1970";
    return t;
  }

  /* ---------- Mosse dell'attaccante ---------- */
  function amsg(t, no) { var m = $("a-msg"); m.textContent = t; m.className = "msg" + (no ? " no" : ""); }
  function pezzi() {
    var pp = pulisci($("ricevuto").value).split(".");
    if (pp.length !== 3) { amsg("Il token ricevuto non ha tre pezzi: riprendi quello del creatore.", true); return null; }
    var H = leggiParte(pp[0], "intestazione"), P = leggiParte(pp[1], "insieme dei dati");
    if (H.err || P.err) { amsg(H.err || P.err, true); return null; }
    return { pp: pp, H: H.obj, P: P.obj };
  }
  function metti(t) { S.legato = false; $("ricevuto").value = t; stato("ricevuto-st", "Token modificato: non è più quello consegnato dal server.", "no"); verifica(); }
  $("a-admin").onclick = function () {
    var x = pezzi(); if (!x) return;
    x.P.ruolo = "admin";
    metti(x.pp[0] + "." + b64uTesto(JSON.stringify(x.P)) + "." + x.pp[2]);
    amsg("Hai decodificato i dati, scritto ruolo «admin» e ricodificato. La firma è rimasta quella vecchia: senza il segreto non sai rifarla.");
  };
  $("a-none").onclick = function () {
    var x = pezzi(); if (!x) return;
    x.P.ruolo = "admin";
    metti(b64uTesto('{"alg":"none","typ":"JWT"}') + "." + b64uTesto(JSON.stringify(x.P)) + ".");
    amsg("Intestazione con alg «none», ruolo «admin» e nessuna firma. Prova a cambiare tipo di server qui sopra.");
  };
  $("a-firma").onclick = function () {
    var x = pezzi(); if (!x) return;
    var s = $("a-seg").value, hh = x.pp[0];
    if (x.H.alg !== "HS256") { x.H.alg = "HS256"; hh = b64uTesto(JSON.stringify(x.H)); }
    hmac(s, hh + "." + x.pp[1]).then(function (sb) {
      metti(hh + "." + x.pp[1] + "." + b64u(sb));
      amsg("Firmato con il segreto «" + s + "». Il server accetta solo se è identico al suo, carattere per carattere.");
    });
  };
  $("riprendi").onclick = function () { S.legato = true; $("ricevuto").value = S.token; stato("ricevuto-st", "È il token appena creato dal server.", "si"); amsg(""); verifica(); };
  $("ricevuto").addEventListener("input", function () { S.legato = false; stato("ricevuto-st", "Modificato a mano.", "no"); verifica(); });

  /* ---------- 3 · Solo lettura ---------- */
  function leggi() {
    var box = $("letto"), t = pulisci($("incolla").value); box.textContent = "";
    if (!t) { box.appendChild(el("p", { class: "small muted", text: "Incolla un token qui sopra (tre pezzi separati da punti)." })); return; }
    var pp = t.split(".");
    if (pp.length !== 3) { box.appendChild(el("p", { class: "no", text: "Un JWT firmato ha tre pezzi separati da due punti; qui " + (pp.length === 1 ? "non c'è nessun punto." : "ce ne sono " + pp.length + ".") })); return; }
    [["intestazione", "p-h"], ["insieme dei dati", "p-p"]].forEach(function (n, i) {
      var r = leggiParte(pp[i], n[0]), d = el("div", { class: "parte " + n[1], style: "margin-top:10px" }, [el("div", { class: "k", text: i ? "Dati" : "Intestazione" })]);
      if (r.err) d.appendChild(el("div", { class: "w no", text: r.err }));
      else {
        d.appendChild(el("pre", { class: "json", text: JSON.stringify(r.obj, null, 2) }));
        righeClaim(r.obj).forEach(function (x) { d.appendChild(el("div", { class: "w", text: x })); });
      }
      box.appendChild(d);
    });
    var fb = deB64u(pp[2]);
    box.appendChild(el("div", { class: "parte p-s", style: "margin-top:10px" }, [el("div", { class: "k", text: "Firma" }),
      el("div", { class: "w", text: !pp[2] ? "Nessuna firma: un server serio rifiuta questo token." : typeof fb === "string" ? "La firma " + fb + "." : fb.length + " byte. Senza il segreto non puoi sapere se è vera: leggere è facile, fidarsi no." })]));
  }
  $("incolla").addEventListener("input", leggi);

  /* ---------- Avvio ---------- */
  function chipsModo() {
    var box = $("modo"); box.textContent = "";
    [["attento", "Attento: solo HS256"], ["ingenuo", "Ingenuo: si fida di alg"]].forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(S.modo === o[0]), text: o[1] });
      b.onclick = function () { S.modo = o[0]; chipsModo(); verifica(); };
      box.appendChild(b);
    });
  }
  $("testa").value = JSON.stringify({ alg: "HS256", typ: "JWT" }, null, 2);
  $("dati").value = JSON.stringify({ sub: "anna", ruolo: "studente", iat: BASE, exp: BASE + 600 }, null, 2);
  $("segreto").value = "cambia-questo-segreto-lungo-e-casuale-0123456789";
  $("a-seg").value = "segreto123";
  $("incolla").value = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhbm5hIiwicnVvbG8iOiJzdHVkZW50ZSIsImlhdCI6MTc5NjMxMDAwMCwiZXhwIjoxNzk2MzEwNjAwfQ.sI5DvP0bnjcFFzeLgwCQGuAAdRyH9uFYx63I2qpgGus";
  ["testa", "dati", "segreto"].forEach(function (id) { $(id).addEventListener("input", crea); });
  $("segreto").addEventListener("input", function () { if (!S.legato) verifica(); });
  $("tempo").addEventListener("input", verifica);
  chipsModo();
  stato("ricevuto-st", "È il token appena creato dal server.", "si");

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Premi «Cambia ruolo in admin». Il server ti fa entrare come amministratore?",
      "No: la firma era stata calcolata sui dati vecchi. Il server la ricalcola sui dati nuovi con il suo segreto, ottiene un'impronta diversa e rifiuta il token. Leggere e cambiare i dati è facile; rifare la firma senza il segreto è impossibile in pratica."],
    ["Nella scheda 1 cambia «studente» in «admin» direttamente nei dati. Perché questa volta il server accetta?",
      "Perché ora è il server stesso a scrivere e firmare il token: conosce il segreto, quindi la firma torna. La sicurezza di un JWT dipende tutta da chi ha il segreto. Per questo il segreto non esce mai dal server."],
    ["Premi «Togli la firma: alg none», poi passa da server «Attento» a «Ingenuo». Che cosa cambia?",
      "Il server attento rifiuta subito: ha deciso lui di accettare solo HS256. Quello ingenuo legge alg dal token, trova «none» (nessuna firma) e salta il controllo: chiunque diventa admin. È un errore storico di alcune librerie. La regola: l'algoritmo lo fissa il server, non il token."],
    ["Sposta l'orologio del server oltre i 10 minuti. Che cosa succede al token, che pure ha la firma giusta?",
      "Viene rifiutato perché è scaduto: exp è 10 minuti dopo iat. Un token rubato vale solo fino alla scadenza, per questo si fa durare poco. Il rovescio: non si può «revocare» un JWT prima di exp, a differenza di una sessione che si cancella dalla tabella."],
    ["Nei dati togli la riga di exp (attento alla virgola!). Il server lo accetta?",
      "No: senza exp il token varrebbe per sempre, e questo server lo considera un errore. Se ti sei dimenticato di togliere la virgola prima della graffa finale, il JSON non è valido e la pagina ti spiega perché."],
    ["Scrivi «segreto123» come segreto del server. Poi premi «Cambia ruolo in admin» e infine «Rifirma» con il segreto indovinato, che è proprio «segreto123». Che cosa dimostra?",
      "L'attaccante entra: ha indovinato il segreto, quindi può firmare quello che vuole. Con un solo token in mano un attaccante prova miliardi di segreti sul suo PC, come con le password. Per HS256 il segreto deve essere lungo e casuale: almeno 32 byte."],
    ["Aggiungi nei dati \"password\": \"Estate2024\" e guarda la scheda 3 incollando il token.",
      "La password si legge in chiaro: basta decodificare il base64url, senza nessuna chiave. Il JWT è firmato, non cifrato. Nei dati si mettono solo informazioni che non fa niente se altri le vedono: chi sei, il ruolo, la scadenza."],
    ["Cambia una sola lettera nel segreto del server, per esempio l'ultima cifra. Che cosa succede alla firma?",
      "Cambia completamente: quasi tutti i 43 caratteri sono diversi. È l'effetto valanga di SHA-256. Un token firmato con il segreto vecchio, invece, non passerebbe più il controllo: cambiare il segreto è il modo per invalidare in un colpo tutti i token già emessi."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  crea();
  leggi();
})();
