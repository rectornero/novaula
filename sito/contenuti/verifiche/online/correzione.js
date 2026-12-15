/* Novaula · verifiche online: correzione e aiuti, uguali per la simulazione (verifica.js), per il docente
   (consegne.js) e per chi costruisce le pagine (strumenti/verifiche-online/build.js).
   Ogni domanda ha un id: c0… conversioni, s0… sistema operativo, w0… spazi di HTML e CSS, g0… Gantt, a0… aperte.
   Un aiuto costa la metà dei punti della sua domanda: i punti della domanda non scendono mai sotto zero. */
(function (root) {
  "use strict";
  var PREZZO = 0.5;
  // Le verifiche di progetto (5F: WBS, PERT, CPM, Gantt) hanno le loro regole in progetto.js
  var PRJ = typeof module !== "undefined" && module.exports ? require("./progetto.js") : root.NovaulaProgetto;
  var SEZ = typeof module !== "undefined" && module.exports ? require("./sezioni.js") : root.NovaulaSezioni;
  // per le verifiche «a sezioni» (5G, 1D, 1E…) le regole sono in sezioni.js
  function prj(v) { return v && (v.tipo === "progetto" || v.tipo === "sezioni"); }
  function mod(v) { return v.tipo === "sezioni" ? SEZ : PRJ; }

  function norm(s) { return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim().replace(/;$/, "").replace(/\s*([<>\/="])\s*/g, "$1"); }
  function num(s) { var x = parseFloat(String(s == null ? "" : s).replace(",", ".").trim()); return isNaN(x) ? null : x; }
  function fmt(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }

  // conversione: { x: "13", da: 10, a: 2 }
  function giusta(c) { return parseInt(c.x, c.da).toString(c.a).toUpperCase(); }
  function convOk(c, ans) {
    var s = String(ans == null ? "" : ans).replace(/\s+/g, "").toUpperCase().replace(/^0+(?=.)/, "");
    if (!s) return false;
    if (c.a === 10) return num(s) === parseInt(c.x, c.da);
    return s === giusta(c);
  }
  var CIFRE = "0123456789ABCDEF";
  function digitVal(ch) { return CIFRE.indexOf(String(ch).toUpperCase()); }

  function nBlanks(v) { return v.web.reduce(function (a, w) { return a + w.aiuti.length; }, 0); }
  function puntiGantt(P, v) { return P.processi / v.processi.gantt.length - 1; }

  /* Le domande della versione v, con i punti di ognuna e il costo del suo aiuto */
  function domande(v, P) {
    if (prj(v)) return mod(v).domande(v, P);
    var out = [];
    v.conversioni.forEach(function (_, i) { out.push({ id: "c" + i, punti: P.conversioni / v.conversioni.length }); });
    v.so.forEach(function (_, i) { out.push({ id: "s" + i, punti: P.so / v.so.length }); });
    for (var k = 0, n = nBlanks(v); k < n; k++) out.push({ id: "w" + k, punti: P.web / n });
    v.processi.gantt.forEach(function (_, i) { out.push({ id: "g" + i, punti: puntiGantt(P, v) }); });
    v.aperte.forEach(function (_, i) { out.push({ id: "a" + i, punti: P.aperte / v.aperte.length }); });
    out.forEach(function (d) { d.costo = d.punti * PREZZO; });
    return out;
  }
  function costo(v, P, id) { var d = domande(v, P).filter(function (x) { return x.id === id; })[0]; return d ? d.costo : 0; }

  /* Correzione delle parti chiuse. v ha le soluzioni (ok, accetta, soluzioni_gantt). usati = id degli aiuti chiesti. */
  function grade(v, P, r, usati) {
    if (prj(v)) return mod(v).grade(v, P, r, usati);
    r = r || {}; usati = usati || [];
    function paga(id, p) { return usati.indexOf(id) >= 0 ? Math.max(0, p - costo(v, P, id)) : p; }
    var g = { conv: [], so: [], web: [], gantt: [], media: [], parti: {}, aiuti: 0 };
    var pc = P.conversioni / v.conversioni.length, tot = 0;
    v.conversioni.forEach(function (c, i) { var o = convOk(c, r.conv && r.conv[i]); g.conv.push(o); tot += paga("c" + i, o ? pc : 0); });
    g.parti.conversioni = tot;
    var ps = P.so / v.so.length; tot = 0;
    v.so.forEach(function (q, i) { var o = r.so && r.so[i] === q.ok; g.so.push(o); tot += paga("s" + i, o ? ps : 0); });
    g.parti.so = tot;
    var acc = []; v.web.forEach(function (w) { acc = acc.concat(w.accetta); });
    var pw = P.web / acc.length; tot = 0;
    acc.forEach(function (a, k) { var val = norm(r.web && r.web[k]); var o = a.some(function (x) { return norm(x) === val; }); g.web.push(o); tot += paga("w" + k, o ? pw : 0); });
    g.parti.web = tot;
    var pG = puntiGantt(P, v); tot = 0;
    v.soluzioni_gantt.forEach(function (s, gi) {
      var bars = (r.proc && r.proc.gantt && r.proc.gantt[gi]) || [[], [], [], []], tl = s.timeline, ok = 0, extra = 0;
      for (var t = 0; t < tl.length; t++) {
        var who = []; bars.forEach(function (rb, row) { if ((rb || []).some(function (b) { return b[0] <= t && t < b[1]; })) who.push(row); });
        if (who.length === (tl[t] == null ? 0 : 1) && (tl[t] == null || who[0] === tl[t])) ok++;
      }
      bars.forEach(function (rb) { (rb || []).forEach(function (b) { extra += Math.max(0, b[1] - Math.max(b[0], tl.length)); }); });
      ok = Math.max(0, ok - extra);
      var lordi = Math.round(ok / tl.length * pG * 2) / 2, punti = paga("g" + gi, lordi), m = num(r.proc && r.proc.media && r.proc.media[gi]);
      var mOk = m !== null && Math.abs(m - s.media) < 0.01;
      g.gantt.push({ giuste: ok, totale: tl.length, lordi: lordi, punti: punti, bars: bars });
      g.media.push(mOk);
      tot += punti + (mOk ? 1 : 0);
    });
    g.parti.processi = tot;
    g.chiuse = g.parti.conversioni + g.parti.so + g.parti.web + g.parti.processi;
    g.aiuti = usati.length;
    return g;
  }
  /* Punti di una domanda aperta dopo l'aiuto (i punti li dà il docente) */
  function aperta(v, P, i, dati, usati) { return usati && usati.indexOf("a" + i) >= 0 ? Math.max(0, dati - costo(v, P, "a" + i)) : dati; }

  /* Gli aiuti di una versione, costruiti dalle soluzioni (li usa build.js). Uno per domanda. */
  function sup(n) { return String(n).split("").map(function (d) { return "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]; }).join(""); }
  function suggerimenti(v) {
    if (prj(v)) return mod(v).suggerimenti(v);
    var s = {};
    v.conversioni.forEach(function (c, i) {
      if (c.da === 10) {
        var x = +c.x, passi = [];
        for (var k = 0; k < 2 && x > 0; k++) { passi.push(x + " ÷ " + c.a + " = " + Math.floor(x / c.a) + " resto " + (x % c.a)); x = Math.floor(x / c.a); }
        s["c" + i] = "Le prime divisioni: " + passi.join("; ") + ". Il risultato ha " + giusta(c).length + " cifre.";
      } else {
        var n = c.x.length, pot = [];
        for (var e = n - 1; e >= 0; e--) pot.push(c.da + sup(e) + " = " + Math.pow(c.da, e));
        s["c" + i] = "I valori delle potenze, da sinistra a destra: " + pot.join(", ") + ". Moltiplica ognuno per la sua cifra e somma.";
      }
    });
    v.so.forEach(function (q, i) {
      var sb = q.opzioni.map(function (_, k) { return k; }).filter(function (k) { return k !== q.ok; }).slice(0, 2);
      s["s" + i] = "Non è «" + q.opzioni[sb[0]] + "» e non è «" + q.opzioni[sb[1]] + "».";
    });
    var k = 0;
    v.web.forEach(function (w) { w.accetta.forEach(function (a) {
      var x = a[0], n = Math.max(1, Math.ceil(x.length / 3));
      s["w" + k++] = "La risposta ha " + x.length + " caratteri e comincia con «" + x.slice(0, n) + "».";
    }); });
    v.soluzioni_gantt.forEach(function (sg, gi) {
      var seq = [], prev;
      sg.timeline.forEach(function (p) { if (p !== prev && p != null) seq.push("P" + (p + 1)); prev = p; });
      s["g" + gi] = "L'ordine in cui i processi usano la CPU (senza i tempi): " + seq.join(" → ") + ".";
    });
    v.aperte.forEach(function (q, i) { s["a" + i] = q.spunto; });
    return s;
  }

  var api = { PREZZO: PREZZO, norm: norm, num: num, fmt: fmt, giusta: giusta, convOk: convOk, digitVal: digitVal,
    domande: domande, costo: costo, grade: grade, aperta: aperta, suggerimenti: suggerimenti };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NovaulaCorrezione = api;
})(this);
