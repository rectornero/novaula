/* Novaula · verifiche online di progetto (5F GPOI): dal Project Charter e dalle attività a WBS, PERT, CPM e Gantt.
   Calcoli, correzione e aiuti, uguali per la simulazione (verifica.js + progetto-ui.js), per il docente (consegne.js)
   e per chi costruisce le pagine (strumenti/verifiche-online/build-5f.js).
   Una versione (v) ha: tipo "progetto", caso { nome, charter: [[voce, testo]…] }, attivita [{ id, nome, durata | stime {o,m,p}, pred: [] }],
   pacchetti [nomi], aperte [{ q, spunto, guida }]; con le soluzioni anche wbs { A: indice del pacchetto } e suggerimenti.
   Punti P: { wbs, pert, cpm, gantt, aperte }.
   Id delle domande: w0… attività nella WBS, p0 durata PERT, p1 reticolo, k0… righe CPM, k(n) durata, k(n+1) percorso critico,
   g0… barre del Gantt, a0… domande aperte. Un aiuto costa metà dei punti della domanda; i punti non scendono sotto zero. */
(function (root) {
  "use strict";
  var PREZZO = 0.5;
  function num(s) { var x = parseFloat(String(s == null ? "" : s).replace(",", ".").trim()); return isNaN(x) ? null : x; }
  function fmt(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }
  function mezzo(x) { return Math.round(x * 2) / 2; }

  function stimata(v) { return v.attivita.filter(function (a) { return a.stime; })[0]; }
  function te(s) { return (s.o + 4 * s.m + s.p) / 6; }
  /* Le durate: quella stimata con PERT si può sostituire (per correggere in modo coerente con la durata dello studente) */
  function durate(v, teX) {
    var d = {};
    v.attivita.forEach(function (a) { d[a.id] = a.stime ? (teX != null ? teX : te(a.stime)) : a.durata; });
    return d;
  }
  function successori(v) {
    var s = {}; v.attivita.forEach(function (a) { s[a.id] = []; });
    v.attivita.forEach(function (a) { a.pred.forEach(function (p) { s[p].push(a.id); }); });
    return s;
  }
  /* CPM: andata (ES, EF) e ritorno (LS, LF); le attività sono già in ordine (i predecessori vengono prima) */
  function cpm(v, teX) {
    var d = durate(v, teX), succ = successori(v), r = {}, fine = 0;
    v.attivita.forEach(function (a) {
      var es = a.pred.reduce(function (m, p) { return Math.max(m, r[p].ef); }, 0);
      r[a.id] = { es: es, ef: es + d[a.id], durata: d[a.id] };
      fine = Math.max(fine, r[a.id].ef);
    });
    v.attivita.slice().reverse().forEach(function (a) {
      var lf = succ[a.id].reduce(function (m, s) { return Math.min(m, r[s].ls); }, fine);
      r[a.id].lf = lf; r[a.id].ls = lf - d[a.id]; r[a.id].slack = lf - r[a.id].ef;
    });
    var critiche = v.attivita.filter(function (a) { return r[a.id].slack === 0; }).map(function (a) { return a.id; });
    return { righe: r, durata: fine, critiche: critiche, succ: succ };
  }
  /* Frecce del reticolo: "Inizio>A", "A>B", "H>Fine" */
  function frecce(v) {
    var out = [], succ = successori(v);
    v.attivita.forEach(function (a) {
      if (!a.pred.length) out.push("Inizio>" + a.id);
      a.pred.forEach(function (p) { out.push(p + ">" + a.id); });
    });
    v.attivita.forEach(function (a) { if (!succ[a.id].length) out.push(a.id + ">Fine"); });
    return out;
  }

  function ok(v, id, k) { return k != null && [].concat(v.wbs[id]).indexOf(k) >= 0; }
  var CAMPI = ["es", "ef", "ls", "lf", "slack"];
  function quote(v, P) {
    var n = v.attivita.length;
    return { w: P.wbs / n, te: P.pert / 4, ret: P.pert * 3 / 4, k: (P.cpm - 2) / n, kDur: 1, kCrit: 1, g: P.gantt / n, a: P.aperte / v.aperte.length };
  }
  function domande(v, P) {
    var q = quote(v, P), n = v.attivita.length, out = [];
    v.attivita.forEach(function (_, i) { out.push({ id: "w" + i, punti: q.w }); });
    out.push({ id: "p0", punti: q.te }, { id: "p1", punti: q.ret });
    v.attivita.forEach(function (_, i) { out.push({ id: "k" + i, punti: q.k }); });
    out.push({ id: "k" + n, punti: q.kDur }, { id: "k" + (n + 1), punti: q.kCrit });
    v.attivita.forEach(function (_, i) { out.push({ id: "g" + i, punti: q.g }); });
    v.aperte.forEach(function (_, i) { out.push({ id: "a" + i, punti: q.a }); });
    out.forEach(function (d) { d.costo = d.punti * PREZZO; });
    return out;
  }
  function costo(v, P, id) { var d = domande(v, P).filter(function (x) { return x.id === id; })[0]; return d ? d.costo : 0; }

  /* CPM e Gantt di uno studente, confrontati con una soluzione */
  function gradeCpm(v, q, r, sol, paga) {
    var n = v.attivita.length, righe = [], tot = 0, rc = r.cpm || {};
    v.attivita.forEach(function (a, i) {
      var mine = rc[a.id] || {}, celle = CAMPI.map(function (c) { return num(mine[c]) === sol.righe[a.id][c]; });
      var giuste = celle.filter(Boolean).length, lordi = Math.round(giuste / 5 * q.k * 10) / 10;
      righe.push({ celle: celle, giuste: giuste, punti: paga("k" + i, lordi) });
      tot += righe[i].punti;
    });
    var durOk = num(rc.durata) === sol.durata;
    var scelte = (r.critiche || []).slice().sort().join(","), critOk = scelte === sol.critiche.slice().sort().join(",");
    tot += paga("k" + n, durOk ? q.kDur : 0) + paga("k" + (n + 1), critOk ? q.kCrit : 0);
    return { righe: righe, durata: durOk, critiche: critOk, punti: tot };
  }
  function gradeGantt(v, q, r, sol, paga) {
    var barre = [], tot = 0, rg = r.gantt || {};
    v.attivita.forEach(function (a, i) {
      var b = rg[a.id], s = sol.righe[a.id], ok = !!b && b[0] === s.es && b[1] === s.ef;
      barre.push(ok); tot += paga("g" + i, ok ? q.g : 0);
    });
    return { barre: barre, punti: tot };
  }

  /* Correzione delle parti chiuse. usati = id degli aiuti chiesti. */
  function grade(v, P, r, usati) {
    r = r || {}; usati = usati || [];
    var q = quote(v, P);
    function paga(id, p) { return usati.indexOf(id) >= 0 ? Math.max(0, p - costo(v, P, id)) : p; }
    var g = { parti: {}, aiuti: usati.length };
    // WBS
    var rw = r.wbs || {}, tot = 0;
    g.wbs = v.attivita.map(function (a, i) { var o = ok(v, a.id, rw[a.id]); tot += paga("w" + i, o ? q.w : 0); return o; });
    g.parti.wbs = tot;
    // PERT: durata attesa e reticolo
    var s = stimata(v), giusta = te(s.stime), mio = num(r.te);
    g.te = mio !== null && Math.abs(mio - giusta) < 0.01;
    var E = frecce(v), mie = (r.frecce || []).filter(function (x, i, all) { return all.indexOf(x) === i; });
    var buone = mie.filter(function (x) { return E.indexOf(x) >= 0; }), cattive = mie.filter(function (x) { return E.indexOf(x) < 0; });
    var mancanti = E.filter(function (x) { return mie.indexOf(x) < 0; });
    var retLordi = mezzo(Math.max(0, (buone.length - cattive.length) / E.length) * q.ret);
    g.reticolo = { giuste: buone.length, totale: E.length, sbagliate: cattive, mancanti: mancanti, lordi: retLordi };
    g.parti.pert = paga("p0", g.te ? q.te : 0) + paga("p1", retLordi);
    // CPM e Gantt: con la durata giusta, oppure con quella (sbagliata) dello studente se è un numero intero sensato
    var solOk = cpm(v), cand = [{ sol: solOk, coerente: false }];
    if (mio !== null && !g.te && mio > 0 && mio <= 30 && mio === Math.round(mio)) cand.push({ sol: cpm(v, mio), coerente: true });
    var best = null;
    cand.forEach(function (c) {
      var k = gradeCpm(v, q, r, c.sol, paga), gg = gradeGantt(v, q, r, c.sol, paga);
      if (!best || k.punti + gg.punti > best.k.punti + best.g.punti) best = { k: k, g: gg, sol: c.sol, coerente: c.coerente };
    });
    g.cpm = best.k; g.gantt = best.g; g.sol = best.sol; g.coerente = best.coerente && best.k.punti + best.g.punti > 0;
    g.parti.cpm = best.k.punti; g.parti.gantt = best.g.punti;
    g.chiuse = g.parti.wbs + g.parti.pert + g.parti.cpm + g.parti.gantt;
    return g;
  }
  function aperta(v, P, i, dati, usati) { return usati && usati.indexOf("a" + i) >= 0 ? Math.max(0, dati - costo(v, P, "a" + i)) : dati; }

  function elenco(ids) { return ids.length === 1 ? ids[0] : ids.slice(0, -1).join(", ") + " e " + ids[ids.length - 1]; }
  /* Gli aiuti di una versione (li usa build-5f.js; nella verifica vera li dà solo il server) */
  function suggerimenti(v) {
    var s = {}, sol = cpm(v), n = v.attivita.length, E = frecce(v);
    v.attivita.forEach(function (a, i) {
      var no = v.pacchetti.map(function (_, k) { return k; }).filter(function (k) { return !ok(v, a.id, k); }).slice(0, 2);
      s["w" + i] = no.length > 1 ? a.id + " non va in «" + v.pacchetti[no[0]] + "» e non va in «" + v.pacchetti[no[1]] + "»." : a.id + " non va in «" + v.pacchetti[no[0]] + "».";
    });
    var st = stimata(v);
    s.p0 = "Sostituisci i numeri nella formula: (" + st.stime.o + " + 4 × " + st.stime.m + " + " + st.stime.p + ") ÷ 6.";
    var inizio = v.attivita.filter(function (a) { return !a.pred.length; }).map(function (a) { return a.id; });
    var ultime = v.attivita.filter(function (a) { return !sol.succ[a.id].length; }).map(function (a) { return a.id; });
    s.p1 = "Dall'Inizio parte la freccia verso " + elenco(inizio) + "; verso la Fine va solo " + elenco(ultime) +
      ". Ogni predecessore della tabella è una freccia: in tutto le frecce sono " + E.length + ".";
    v.attivita.forEach(function (a, i) {
      var R = sol.righe[a.id];
      s["k" + i] = "ES di " + a.id + " = " + R.es + (a.pred.length ? " (il più grande tra gli EF di " + elenco(a.pred) + ")" : " (non ha predecessori)") +
        ". EF = ES + durata; per LF guarda i successori nel ritorno.";
    });
    s["k" + n] = "La durata del progetto è l'EF più grande: guarda l'EF di " + elenco(ultime) + ".";
    s["k" + (n + 1)] = "Le attività critiche hanno slack 0. Sono " + sol.critiche.length + " e la prima è " + sol.critiche[0] + ".";
    v.attivita.forEach(function (a, i) {
      var R = sol.righe[a.id];
      s["g" + i] = a.id + " dura " + R.durata + (R.durata === 1 ? " giorno" : " giorni") + (a.pred.length ? " e comincia il giorno dopo la fine di " + (a.pred.length > 1 ? "quella che finisce più tardi tra " : "") + elenco(a.pred) + "." : " e comincia il primo giorno.");
    });
    v.aperte.forEach(function (q, i) { s["a" + i] = q.spunto; });
    return s;
  }

  var api = { PREZZO: PREZZO, CAMPI: CAMPI, num: num, fmt: fmt, te: te, stimata: stimata, durate: durate, cpm: cpm, frecce: frecce,
    quote: quote, wbsOk: ok, domande: domande, costo: costo, grade: grade, aperta: aperta, suggerimenti: suggerimenti };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NovaulaProgetto = api;
})(this);
