/* Novaula · verifiche online «a sezioni» (5G, 1D, 1E e le prossime): una verifica è un elenco di sezioni di tipi diversi.
   Calcoli, correzione e aiuti, uguali per la simulazione (verifica.js + sezioni-ui.js), per il docente (consegne.js)
   e per chi costruisce le pagine (strumenti/verifiche-online/build-sezioni.js).
   Una versione (v) ha: tipo "sezioni", sezioni [{ tipo, titolo, punti, testo?, … }]. Tipi:
   - scelta:      domande [{ q, opzioni, ok }]                       una risposta per domanda
   - conversioni: numeri [{ x, da, a }]                              con lo schema dei passaggi (divisioni o pesi)
   - somme:       conti [{ a, b, op: "+" | "-" }] in base 2          con la riga dei riporti o dei prestiti
   - spazi:       blocchi [{ intro, testo, codice?, aiuti: [descrizione per spazio], accetta: [[risposte]], suggerimenti?: [aiuto] }], ⟦n⟧ = spazio n
   - categorie:   gruppi [nomi], carte [{ t, ok: indice o [indici] }] carte da trascinare nel gruppo giusto
   - ordina:      passi [testo], ok [indici dei passi dal primo all'ultimo] (senza ok: passi già in ordine; la pagina li mescola)
   - verita:      variabili ["A","B","C"], espressioni [{ e, f: "A && !B", variabili? }]  colonna dei risultati da riempire (0/1);
                  ogni espressione usa solo le variabili che compaiono nella sua formula
   - numeri:      domande [{ q, ok, unita?, tolleranza? }]           risposta numerica
   - aperte:      domande [{ q, spunto, guida: [punti] }]           le corregge il docente
   Ogni sezione ha una lettera: b, c, d… (la prima sezione è «b»). L'id di una domanda è lettera + numero (b0, b1…);
   le aperte sono sempre a0, a1… (una sola sezione di aperte, l'ultima; la build copia le sue domande in v.aperte). Un aiuto costa metà dei punti della sua domanda; mai sotto zero.
   Gli aiuti scritti a mano stanno in item.aiuto; se mancano, si costruiscono dalle soluzioni. */
(function (root) {
  "use strict";
  var PREZZO = 0.5, LETTERE = "bcdefghijklmnopqrstuvwxyz";
  function norm(s) { return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim().replace(/;$/, "").replace(/\s*([<>\/="'();:,+*\-])\s*/g, "$1"); }
  function num(s) { var x = parseFloat(String(s == null ? "" : s).replace(/\s/g, "").replace(",", ".")); return isNaN(x) ? null : x; }
  function fmt(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }
  // la lettera delle domande della sezione k; le aperte sono sempre «a» (a0, a1…), come nella 3E e nella 5F
  function lettera(k, s) { return s && s.tipo === "aperte" ? "a" : LETTERE[k]; }

  /* ---------- Numeri ---------- */
  function giusta(c) { return parseInt(c.x, c.da).toString(c.a).toUpperCase(); }
  function convOk(c, ans) {
    var s = String(ans == null ? "" : ans).replace(/\s+/g, "").toUpperCase().replace(/^0+(?=.)/, "");
    if (!s) return false;
    if (c.a === 10) return num(s) === parseInt(c.x, c.da);
    return s === giusta(c);
  }
  function somma(c) { var a = parseInt(c.a, 2), b = parseInt(c.b, 2); return (c.op === "-" ? a - b : a + b).toString(2); }
  function sommaOk(c, ans) { var s = String(ans == null ? "" : ans).replace(/\s+/g, "").replace(/^0+(?=.)/, ""); return !!s && /^[01]+$/.test(s) && s === somma(c); }

  /* ---------- Logica: espressioni con && || ! e parentesi, senza eval ---------- */
  function valuta(f, val) {
    var t = f.replace(/\s+/g, ""), i = 0;
    function atomo() {
      if (t[i] === "!") { i++; return !atomo(); }
      if (t[i] === "(") { i++; var v = or(); i++; return v; }
      var m = /^[A-Z]/.exec(t.slice(i)); if (!m) throw new Error("espressione");
      i++; return !!val[m[0]];
    }
    function and() { var v = atomo(); while (t.substr(i, 2) === "&&") { i += 2; var w = atomo(); v = v && w; } return v; }
    function or() { var v = and(); while (t.substr(i, 2) === "||") { i += 2; var w = and(); v = v || w; } return v; }
    var v = or(); if (i !== t.length) throw new Error("espressione"); return v ? 1 : 0;
  }
  function righe(vars) { // tutte le combinazioni, dalla 0…0 alla 1…1
    var out = [], n = vars.length;
    for (var k = 0; k < 1 << n; k++) { var r = {}; vars.forEach(function (x, j) { r[x] = (k >> (n - 1 - j)) & 1; }); out.push(r); }
    return out;
  }
  // le variabili di un'espressione: le sue (e.variabili) o quelle della sezione che compaiono nella formula
  function vars(s, e) { return e.variabili || s.variabili.filter(function (v) { return e.f.indexOf(v) >= 0; }); }
  function tabella(s, e) { return righe(vars(s, e)).map(function (r) { return valuta(e.f, r); }); }

  /* ---------- Le domande e i loro punti ---------- */
  function items(s) {
    switch (s.tipo) {
      case "scelta": case "numeri": case "aperte": return s.domande;
      case "conversioni": return s.numeri;
      case "somme": return s.conti;
      case "spazi": return s.blocchi.reduce(function (a, b) { return a.concat(b.aiuti); }, []);
      case "categorie": return s.carte;
      case "ordina": return s.passi;
      case "verita": return s.espressioni;
    }
    return [];
  }
  function suggSpazio(s, i) { // aiuto scritto a mano per lo spazio i (blocchi[].suggerimenti, facoltativo)
    var k = i;
    for (var b = 0; b < s.blocchi.length; b++) { var n = s.blocchi[b].aiuti.length; if (k < n) return (s.blocchi[b].suggerimenti || [])[k] || null; k -= n; }
    return null;
  }
  function accetta(s) { return s.blocchi.reduce(function (a, b) { return a.concat(b.accetta || []); }, []); }
  function domande(v) {
    var out = [];
    v.sezioni.forEach(function (s, k) {
      var it = items(s), p = s.punti / it.length;
      it.forEach(function (_, i) { out.push({ id: lettera(k, s) + i, punti: p, sezione: k }); });
    });
    out.forEach(function (d) { d.costo = d.punti * PREZZO; });
    return out;
  }
  function costo(v, P, id) { var d = domande(v).filter(function (x) { return x.id === id; })[0]; return d ? d.costo : 0; }
  function giusto(s, pos) { return s.ok ? s.ok[pos] : pos; } // ordina: l'indice del passo che va al posto pos
  function catOk(c, k) { return k != null && [].concat(c.ok).indexOf(k) >= 0; }

  /* ---------- Correzione delle parti chiuse ---------- */
  function grade(v, P, r, usati) {
    r = r || {}; usati = usati || [];
    var g = { sezioni: [], parti: {}, aiuti: usati.length, chiuse: 0, maxChiuse: 0 };
    v.sezioni.forEach(function (s, k) {
      var L = lettera(k, s), it = items(s), p = s.punti / it.length, rs = (r.s || {})[L] || {}, esiti = [], tot = 0;
      function paga(i, lordi) { return usati.indexOf(L + i) >= 0 ? Math.max(0, lordi - p * PREZZO) : lordi; }
      if (s.tipo === "aperte") { g.sezioni.push({ aperte: true }); return; }
      it.forEach(function (x, i) {
        var o = 0; // frazione giusta, da 0 a 1
        if (s.tipo === "scelta") o = rs[i] === x.ok ? 1 : 0;
        else if (s.tipo === "conversioni") o = convOk(x, (rs.ris || [])[i]) ? 1 : 0;
        else if (s.tipo === "somme") o = sommaOk(x, (rs.ris || [])[i]) ? 1 : 0;
        else if (s.tipo === "numeri") { var n = num(rs[i]); o = n !== null && Math.abs(n - x.ok) <= (x.tolleranza || 0.001) ? 1 : 0; }
        else if (s.tipo === "categorie") o = catOk(x, rs[i]) ? 1 : 0;
        else if (s.tipo === "spazi") { var val = norm(rs[i]); o = accetta(s)[i].some(function (a) { return norm(a) === val; }) ? 1 : 0; }
        else if (s.tipo === "ordina") o = (rs.ordine || [])[i] === giusto(s, i) ? 1 : 0;
        else if (s.tipo === "verita") {
          var sol = tabella(s, x), mie = (rs[i] || []), ok = sol.filter(function (b, j) { return String(mie[j]) === String(b); }).length;
          o = ok / sol.length; esiti.push({ giuste: ok, totale: sol.length, sol: sol });
          tot += paga(i, Math.round(o * p * 4) / 4); return;
        }
        esiti.push(!!o);
        tot += paga(i, o * p);
      });
      g.sezioni.push({ esiti: esiti, punti: tot });
      g.parti[L] = tot; g.chiuse += tot; g.maxChiuse += s.punti;
    });
    return g;
  }
  function aperta(v, P, i, dati, usati) { return usati && usati.indexOf("a" + i) >= 0 ? Math.max(0, dati - costo(v, P, "a" + i)) : dati; }

  /* ---------- Aiuti ---------- */
  function sup(n) { return String(n).split("").map(function (d) { return "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]; }).join(""); }
  function suggerimenti(v) {
    var out = {};
    v.sezioni.forEach(function (s, k) {
      var L = lettera(k, s);
      items(s).forEach(function (x, i) {
        var id = L + i;
        if (x && typeof x === "object" && x.aiuto) { out[id] = x.aiuto; return; }
        if (s.tipo === "scelta") {
          var sb = x.opzioni.map(function (_, j) { return j; }).filter(function (j) { return j !== x.ok; }).slice(0, 2);
          out[id] = "Non è «" + x.opzioni[sb[0]] + "» e non è «" + x.opzioni[sb[1]] + "».";
        } else if (s.tipo === "conversioni") {
          if (x.da === 10) {
            var n = +x.x, passi = [];
            for (var q = 0; q < 2 && n > 0; q++) { passi.push(n + " ÷ " + x.a + " = " + Math.floor(n / x.a) + " resto " + (n % x.a)); n = Math.floor(n / x.a); }
            out[id] = "Le prime divisioni: " + passi.join("; ") + ". Il risultato ha " + giusta(x).length + " cifre.";
          } else {
            var pot = []; for (var e = x.x.length - 1; e >= 0; e--) pot.push(x.da + sup(e) + " = " + Math.pow(x.da, e));
            out[id] = "I valori delle potenze, da sinistra a destra: " + pot.join(", ") + ". Moltiplica ognuno per la sua cifra e somma.";
          }
        } else if (s.tipo === "somme") {
          var res = somma(x);
          out[id] = "Il risultato ha " + res.length + " cifre e l'ultima a destra è " + res[res.length - 1] + ". Ricorda: " + (x.op === "-" ? "0 − 1 = 1 con il prestito di 1 dalla colonna a sinistra." : "1 + 1 = 10, cioè scrivi 0 e riporti 1.");
        } else if (s.tipo === "categorie") {
          var no = s.gruppi.map(function (_, j) { return j; }).filter(function (j) { return !catOk(x, j); }).slice(0, 2);
          out[id] = "Non va in «" + s.gruppi[no[0]] + "»" + (no[1] != null ? " e non va in «" + s.gruppi[no[1]] + "»." : ".");
        } else if (s.tipo === "spazi") {
          var a = accetta(s)[i][0], m = Math.max(1, Math.ceil(a.length / 3)), sg = suggSpazio(s, i);
          if (sg) out[id] = sg;
          else if (/^[+\-*\/^<>=]+$/.test(a)) out[id] = "È un operatore: scegli tra + − * / ^ > < pensando al risultato che deve uscire.";
          else if (/^\d+$/.test(a)) out[id] = "È un numero intero: rileggi bene che cosa chiede la riga.";
          else if (a.length <= 2) out[id] = "La risposta è cortissima: " + (a.length === 1 ? "un solo carattere" : "due caratteri") + ". Rileggi che cosa deve fare lo spazio.";
          else out[id] = "La risposta ha " + a.length + " caratteri e comincia con «" + a.slice(0, m) + "».";
        } else if (s.tipo === "ordina") {
          out[id] = i ? "Al posto " + (i + 1) + " va il passo che viene subito dopo «" + s.passi[giusto(s, i - 1)] + "»." : "Il passo al posto 1 è «" + s.passi[giusto(s, 0)] + "».";
        } else if (s.tipo === "verita") {
          var vv0 = vars(s, x), t = tabella(s, x), r1 = righe(vv0), j = t.indexOf(1) >= 0 ? t.indexOf(1) : 0;
          out[id] = "Vale " + t[j] + " quando " + vv0.map(function (vv) { return vv + " = " + r1[j][vv]; }).join(", ") + ". In tutto, nella colonna ci sono " + t.filter(Boolean).length + " uni.";
        } else if (s.tipo === "numeri") out[id] = "Il risultato è tra " + fmt(Math.floor(x.ok / 10) * 10) + " e " + fmt(Math.floor(x.ok / 10) * 10 + 10) + ".";
        else if (s.tipo === "aperte") out[id] = x.spunto;
      });
    });
    return out;
  }

  var api = { PREZZO: PREZZO, lettera: lettera, norm: norm, num: num, fmt: fmt, giusta: giusta, convOk: convOk, somma: somma, sommaOk: sommaOk,
    valuta: valuta, righe: righe, vars: vars, tabella: tabella, items: items, accetta: accetta, catOk: catOk, giusto: giusto,
    domande: domande, costo: costo, grade: grade, aperta: aperta, suggerimenti: suggerimenti };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NovaulaSezioni = api;
})(this);
