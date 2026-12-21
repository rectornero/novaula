/* Pagine e cornici (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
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
  function chips(box, list, get, set, after) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); after(); };
      box.appendChild(b);
    });
  }
  function pad(s, n) { while (s.length < n) s = "0" + s; return s; }
  function mig(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); } // 36884 → 36 884
  var SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function pot(e) { return "2" + String(e).split("").map(function (c) { return SUP[+c]; }).join(""); }
  function hx(n, cifre) { return "0x" + pad(n.toString(16).toUpperCase(), cifre || 1); }

  /* =================== 1 · Traduzione =================== */
  var DIM = [[4, "16 byte"], [8, "256 byte"], [10, "1 KB"], [12, "4 KB"]];
  var LEZIONE = [2, 7, 0, 11, 4, 9, 3, -1];
  var T = { off: 12, pb: 3, tab: LEZIONE.slice(), ind: 20500 };
  var size = function () { return Math.pow(2, T.off); };
  var npag = function () { return Math.pow(2, T.pb); };
  var nfr = function () { return npag() * 2; };
  var maxInd = function () { return npag() * size() - 1; };

  function mescola() {
    var fr = []; for (var i = 0; i < nfr(); i++) fr.push(i);
    for (i = fr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = fr[i]; fr[i] = fr[j]; fr[j] = t; }
    T.tab = [];
    for (i = 0; i < npag(); i++) T.tab.push(fr[i]);
    // circa una pagina su quattro resta sul disco
    var su = Math.max(1, Math.round(npag() / 4));
    for (i = 0; i < su; i++) T.tab[Math.floor(Math.random() * npag())] = -1;
  }

  function bitRow(box, parti) {
    box.textContent = "";
    parti.forEach(function (p) {
      var cells = el("div", { class: "cells" });
      for (var j = 0; j < (p.pre || 0); j++) cells.appendChild(el("span", { class: "c sp", "aria-hidden": "true" }));
      for (var i = 0; i < p.bits.length; i++) cells.appendChild(el("span", { class: "c " + p.cls, text: p.bits[i] }));
      box.appendChild(el("div", { class: "grp" }, [cells, el("span", { class: "lab", text: p.lab })]));
    });
  }

  function drawTrad(skip) {
    chips($("dim"), DIM, function () { return T.off; }, function (o) {
      var p = Math.floor(T.ind / size()), d = T.ind % size();
      T.off = o; T.ind = p * size() + Math.min(d, size() - 1);
    }, drawTrad);
    chips($("npag"), [[2, "4 pagine"], [3, "8 pagine"], [4, "16 pagine"]], function () { return T.pb; }, function (b) {
      if (b === T.pb) return;
      T.pb = b; mescola(); T.ind = Math.min(T.ind, maxInd());
    }, drawTrad);
    var L = T.pb + T.off, F = T.pb + 1 + T.off;
    $("spazio").textContent = "Pagine da " + mig(size()) + " = " + pot(T.off) + " byte, quindi l'offset usa " + T.off + " bit. " + npag() + " pagine = " + pot(T.pb) + ", quindi il numero di pagina usa " + T.pb + " bit. Indirizzi logici da " + L + " bit (da 0 a " + mig(maxInd()) + "). La RAM ha " + nfr() + " frame: indirizzi fisici da " + F + " bit.";
    var sl = $("slider"); sl.max = String(maxInd()); sl.value = String(T.ind);
    if (skip !== "dec") { $("dec").value = String(T.ind); $("dec").classList.remove("bad"); }
    if (skip !== "hex") { $("hex").value = T.ind.toString(16).toUpperCase(); $("hex").classList.remove("bad"); }

    var p = Math.floor(T.ind / size()), d = T.ind % size(), f = T.tab[p];
    var bl = pad(T.ind.toString(2), L);
    bitRow($("bit-log"), [{ bits: bl.slice(0, T.pb), pre: 1, cls: "pg", lab: "pag. " + p }, { bits: bl.slice(T.pb), cls: "of", lab: "offset " + d }]);

    var ol = $("passi"); ol.textContent = "";
    ol.appendChild(el("li", null, [el("b", { text: "Dividi. " }), mig(T.ind) + " ÷ " + mig(size()) + " = " + p + " con resto " + mig(d) + ", perché " + p + " × " + mig(size()) + " = " + mig(p * size()) + ". Pagina ", el("b", { text: String(p) }), ", offset ", el("b", { text: mig(d) }), ". In bit non serve dividere: basta tagliare gli ultimi " + T.off + " bit."]));
    if (T.off % 4 === 0) ol.appendChild(el("li", { class: "small muted", text: "In esadecimale: " + T.off + " bit di offset sono " + (T.off / 4) + " cifre, quindi " + hx(T.ind) + " si taglia in " + hx(p) + " | " + pad(d.toString(16).toUpperCase(), T.off / 4) + "." }));
    if (f < 0) {
      ol.appendChild(el("li", null, [el("b", { text: "Cerca " }), "la pagina " + p + " nella tabella: non è in RAM (bit di validità 0)."]));
      ol.appendChild(el("li", { class: "esito fault", text: "Page fault! La MMU si ferma e chiama il sistema operativo, che deve caricare la pagina " + p + " dal disco in un frame libero, aggiornare la tabella e far ripetere l'istruzione. Prova a darle un frame nella tabella." }));
      bitRow($("bit-fis"), [{ bits: "?".repeat(T.pb + 1), cls: "fr", lab: "frame ?" }, { bits: bl.slice(T.pb), cls: "of", lab: "offset " + d }]);
    } else {
      var fis = f * size() + d;
      ol.appendChild(el("li", null, [el("b", { text: "Cerca " }), "la pagina " + p + " nella tabella: è nel frame ", el("b", { text: String(f) }), "."]));
      ol.appendChild(el("li", null, [el("b", { text: "Ricomponi. " }), f + " × " + mig(size()) + " + " + mig(d) + " = ", el("span", { class: "big", text: mig(fis) }), " (" + hx(fis) + "). L'offset non cambia: cambia solo la parte davanti."]));
      var bf = pad(fis.toString(2), F);
      bitRow($("bit-fis"), [{ bits: bf.slice(0, T.pb + 1), cls: "fr", lab: "frame " + f }, { bits: bf.slice(T.pb + 1), cls: "of", lab: "offset " + d }]);
    }

    var tb = $("ptab"); tb.textContent = "";
    tb.appendChild(el("tr", null, [el("th", { scope: "col", text: "Pagina" }), el("th", { scope: "col", text: "Frame" }), el("th", { scope: "col", text: "In RAM?" })]));
    T.tab.forEach(function (fr, i) {
      var s = el("select", { "aria-label": "Frame della pagina " + i });
      s.appendChild(el("option", { value: "-1", text: "su disco" }));
      for (var k = 0; k < nfr(); k++) s.appendChild(el("option", { value: String(k), text: String(k) }));
      s.value = String(fr);
      s.addEventListener("change", function () {
        var nv = parseInt(s.value, 10), altro = T.tab.indexOf(nv);
        if (nv >= 0 && altro >= 0 && altro !== i) T.tab[altro] = T.tab[i]; // due pagine non possono stare nello stesso frame: si scambiano
        T.tab[i] = nv; drawTrad();
        var ss = $("ptab").querySelectorAll("select"); if (ss[i]) ss[i].focus();
      });
      tb.appendChild(el("tr", { class: i === p ? "sel" : "" }, [el("td", { text: String(i) }), el("td", null, [s]), el("td", { text: fr < 0 ? "no (0)" : "sì (1)" })]));
    });

    var ram = $("ram"); ram.textContent = "";
    for (var k = 0; k < nfr(); k++) {
      var pg = T.tab.indexOf(k);
      ram.appendChild(el("div", { class: pg < 0 ? "" : k === f ? "hit" : "usato" }, ["frame " + k, el("b", { text: pg < 0 ? "libero" : "pag. " + pg })]));
    }
  }

  function leggiInd(id) {
    var raw = $(id).value.trim().replace(/\s+/g, "");
    if (id === "hex") raw = raw.replace(/^0x/i, "");
    if (raw === "") return;
    var ok = id === "dec" ? /^\d+$/.test(raw) : /^[0-9a-f]+$/i.test(raw);
    var v = ok ? parseInt(raw, id === "dec" ? 10 : 16) : NaN;
    if (!ok) { $(id).classList.add("bad"); $("msg-ind").textContent = id === "dec" ? "Qui solo cifre da 0 a 9." : "In esadecimale: cifre da 0 a 9 e lettere da A a F."; return; }
    if (v > maxInd()) { $(id).classList.add("bad"); $("msg-ind").textContent = "Con " + npag() + " pagine da " + mig(size()) + " byte l'indirizzo logico più grande è " + mig(maxInd()) + ": oltre, il programma esce dal suo spazio e la MMU lo ferma (violazione di protezione)."; return; }
    $(id).classList.remove("bad"); $("msg-ind").textContent = "";
    T.ind = v; drawTrad(id);
  }
  $("dec").addEventListener("input", function () { leggiInd("dec"); });
  $("hex").addEventListener("input", function () { leggiInd("hex"); });
  ["dec", "hex"].forEach(function (id) { $(id).addEventListener("blur", function () { $("msg-ind").textContent = ""; drawTrad(); }); });
  $("slider").addEventListener("input", function () { T.ind = parseInt($("slider").value, 10) || 0; $("msg-ind").textContent = ""; drawTrad(); });
  $("mescola").onclick = function () { mescola(); drawTrad(); };
  $("esempio").onclick = function () { T.off = 12; T.pb = 3; T.tab = LEZIONE.slice(); T.ind = 20500; $("msg-ind").textContent = ""; drawTrad(); };

  /* =================== 2 · Sostituzione =================== */
  var PRESET = {
    lezione: ["Esempio della lezione", "1 3 0 3 5 6 3 1 6 5 2 3", 3],
    belady: ["Anomalia di Belady", "1 2 3 4 1 2 5 1 2 3 4 5", 3],
    localita: ["Località", "1 2 1 3 1 2 1 4 1 2 1 3", 3],
    giro: ["Giro troppo largo", "1 2 3 4 1 2 3 4 1 2 3 4", 3]
  };
  var Q = { refs: [], n: 3, alg: "fifo", passo: Infinity, play: null, preset: "lezione" };
  var NOMI = { fifo: "FIFO", lru: "LRU", opt: "Ottimo (OPT)" };
  var SPIEGA = {
    fifo: "FIFO (First In, First Out, «il primo che entra è il primo che esce»): quando serve posto esce la pagina entrata in RAM per prima, come in una coda. Facilissimo, ma può buttare fuori una pagina usata di continuo solo perché è vecchia.",
    lru: "LRU (Least Recently Used, «usata meno di recente»): esce la pagina che non si usa da più tempo. Guarda indietro: se una pagina non serve da un po', probabilmente non servirà presto.",
    opt: "Ottimo (OPT, detto anche ottimale): esce la pagina che servirà più tardi, o mai più. Guarda avanti nel futuro: dà il numero minimo possibile di page fault, ma un sistema vero non conosce il futuro. Si usa solo come metro di paragone."
  };

  function simula(refs, n, alg) {
    var fr = [], caricata = [], uso = [], passi = [], faults = 0;
    for (var i = 0; i < n; i++) { fr.push(null); caricata.push(-1); uso.push(-1); }
    refs.forEach(function (pg, t) {
      var dove = fr.indexOf(pg), s = { pagina: pg, fault: false, nuovo: -1, colpo: -1, vittima: null, perche: "", ordine: "" };
      if (dove >= 0) {
        s.colpo = dove; uso[dove] = t;
        s.perche = "La pagina " + pg + " è già in RAM (frame " + dove + "): nessun page fault." + (alg === "lru" ? " LRU si segna che è appena stata usata." : alg === "fifo" ? " FIFO non cambia l'ordine: conta solo quando è entrata." : "");
      } else {
        faults++; s.fault = true;
        var libero = fr.indexOf(null), v;
        if (libero >= 0) {
          v = libero;
          s.perche = "Page fault: la pagina " + pg + " non è in RAM. Il frame " + v + " è libero: la carica lì.";
        } else {
          var idx = []; for (i = 0; i < n; i++) idx.push(i);
          if (alg === "fifo") {
            v = idx.sort(function (a, b) { return caricata[a] - caricata[b]; })[0];
            s.perche = "Page fault: la pagina " + pg + " non è in RAM e i frame sono pieni. FIFO toglie la pagina entrata per prima: la " + fr[v] + " (entrata al passo " + (caricata[v] + 1) + ").";
          } else if (alg === "lru") {
            v = idx.sort(function (a, b) { return uso[a] - uso[b]; })[0];
            s.perche = "Page fault: la pagina " + pg + " non è in RAM e i frame sono pieni. LRU toglie la pagina usata meno di recente: la " + fr[v] + " (ultimo uso al passo " + (uso[v] + 1) + ").";
          } else {
            var prossimo = function (k) { var j = refs.indexOf(fr[k], t + 1); return j < 0 ? Infinity : j; };
            v = idx.sort(function (a, b) { return (prossimo(b) - prossimo(a)) || (caricata[a] - caricata[b]); })[0];
            var pv = prossimo(v);
            s.perche = "Page fault: la pagina " + pg + " non è in RAM e i frame sono pieni. L'ottimo guarda avanti e toglie la pagina che servirà più tardi: la " + fr[v] + (pv === Infinity ? ", che non servirà più." : ", che servirà di nuovo solo al passo " + (pv + 1) + ".");
          }
          s.vittima = fr[v];
          s.perche += " La pagina " + pg + " prende il suo posto nel frame " + v + ".";
        }
        fr[v] = pg; caricata[v] = t; uso[v] = t; s.nuovo = v;
      }
      var pieni = []; for (i = 0; i < n; i++) if (fr[i] !== null) pieni.push(i);
      if (alg === "fifo") s.ordine = "Ordine di ingresso, dalla più vecchia: " + pieni.sort(function (a, b) { return caricata[a] - caricata[b]; }).map(function (k) { return fr[k]; }).join(", ") + ".";
      else if (alg === "lru") s.ordine = "Dalla usata meno di recente alla più recente: " + pieni.sort(function (a, b) { return uso[a] - uso[b]; }).map(function (k) { return fr[k]; }).join(", ") + ".";
      else s.ordine = "Prossimo uso: " + pieni.map(function (k) { var j = refs.indexOf(fr[k], t + 1); return fr[k] + " → " + (j < 0 ? "mai più" : "passo " + (j + 1)); }).join(" · ") + ".";
      s.frame = fr.slice(); s.faults = faults;
      passi.push(s);
    });
    return { passi: passi, faults: faults };
  }

  function leggiRif() {
    var raw = $("rif").value.trim();
    var tok = raw === "" ? [] : raw.split(/[\s,;]+/).filter(Boolean);
    var refs = [], bad = false;
    tok.forEach(function (x) { if (/^\d{1,2}$/.test(x)) refs.push(parseInt(x, 10)); else bad = true; });
    var msg = "";
    if (bad) msg = "Ho ignorato quello che non è un numero di pagina (da 0 a 99).";
    if (refs.length > 30) { refs = refs.slice(0, 30); msg = "Tengo solo i primi 30 riferimenti."; }
    $("rif").classList.toggle("bad", bad);
    $("msg-rif").textContent = msg;
    Q.refs = refs;
  }

  function drawSost() {
    chips($("preset"), Object.keys(PRESET).map(function (k) { return [k, PRESET[k][0]]; }), function () { return Q.preset; }, function (k) {
      stop(); Q.preset = k; $("rif").value = PRESET[k][1]; Q.n = PRESET[k][2]; $("nframe").value = String(Q.n); Q.passo = Infinity; leggiRif();
    }, drawSost);
    chips($("algs"), [["fifo", "FIFO"], ["lru", "LRU"], ["opt", "Ottimo"]], function () { return Q.alg; }, function (a) { stop(); Q.alg = a; Q.passo = Infinity; }, drawSost);
    $("nframe-v").textContent = String(Q.n);
    $("spiega-alg").textContent = SPIEGA[Q.alg];
    var R = simula(Q.refs, Q.n, Q.alg), N = Q.refs.length, k = Math.min(Q.passo, N);
    var tb = $("sost"); tb.textContent = "";
    var head = el("tr", null, [el("th", { class: "rl", scope: "row", text: "pagina" })]);
    Q.refs.forEach(function (pg, t) { head.appendChild(el("th", { scope: "col", class: (t === k - 1 ? "now" : "") + (t >= k ? " fut" : ""), text: String(pg) })); });
    tb.appendChild(head);
    for (var f = 0; f < Q.n; f++) {
      var tr = el("tr", null, [el("td", { class: "rl", text: "frame " + f })]);
      R.passi.forEach(function (s, t) {
        var vis = t < k, v = s.frame[f];
        tr.appendChild(el("td", { class: "f" + (vis && s.nuovo === f ? " nuovo" : "") + (vis && s.colpo === f ? " hitc" : "") + (t === k - 1 ? " now" : ""), text: vis && v !== null ? String(v) : "" }));
      });
      tb.appendChild(tr);
    }
    var fl = el("tr", null, [el("td", { class: "rl", text: "page fault" })]);
    R.passi.forEach(function (s, t) { fl.appendChild(el("td", { class: "x", text: t < k && s.fault ? "×" : "" })); });
    tb.appendChild(fl);

    var fatti = k > 0 ? R.passi[k - 1].faults : 0;
    $("contatore").textContent = N ? "Page fault: " + fatti + " su " + k + " riferiment" + (k === 1 ? "o" : "i") + (k < N ? " (passo " + k + " di " + N + ")" : "") : "Scrivi una stringa di riferimenti.";
    if (!N) { $("perche").textContent = ""; $("ordine").textContent = ""; }
    else if (k === 0) { $("perche").textContent = "Passo 0: i " + Q.n + " frame sono vuoti. Premi ▶ per il primo riferimento."; $("ordine").textContent = ""; }
    else {
      var s = R.passi[k - 1];
      $("perche").textContent = "Passo " + k + ". " + s.perche + (k === N ? " Fine: " + R.faults + " page fault su " + N + " riferimenti con " + Q.n + " frame." : "");
      $("ordine").textContent = s.ordine;
    }
    $("p-play").textContent = Q.play ? "⏸ Pausa" : "▶ Avvia";
    drawConf();
  }

  function drawConf() {
    var box = $("conf"); box.textContent = "";
    if (!Q.refs.length) return;
    var dati = [], max = 1;
    for (var n = 1; n <= 7; n++) {
      var r = { n: n, fifo: simula(Q.refs, n, "fifo").faults, lru: simula(Q.refs, n, "lru").faults, opt: simula(Q.refs, n, "opt").faults };
      dati.push(r); max = Math.max(max, r.fifo, r.lru, r.opt);
    }
    dati.forEach(function (r) {
      var bars = el("div", { class: "bars" });
      ["fifo", "lru", "opt"].forEach(function (a) {
        bars.appendChild(el("div", { class: "bar b-" + a, style: "width:" + (r[a] / max * 100) + "%", title: NOMI[a] + ": " + r[a] + " page fault", text: String(r[a]) }));
      });
      box.appendChild(el("div", { class: "r" + (r.n === Q.n ? " sel" : ""), role: "group", "aria-label": r.n + " frame: FIFO " + r.fifo + ", LRU " + r.lru + ", ottimo " + r.opt + " page fault" }, [el("span", { class: "lab", text: r.n + " frame" }), bars]));
    });
    var bel = [];
    for (var i = 0; i < dati.length - 1; i++) if (dati[i + 1].fifo > dati[i].fifo) bel.push("con " + dati[i].n + " frame FIFO fa " + dati[i].fifo + " page fault, con " + dati[i + 1].n + " ne fa " + dati[i + 1].fifo);
    $("belady").hidden = !bel.length;
    $("belady").textContent = bel.length ? "Anomalia di Belady: " + bel.join("; ") + ". Più RAM, più page fault! Succede solo con FIFO: LRU e l'ottimo non ce l'hanno." : "";
  }

  function stop() { if (Q.play) { clearInterval(Q.play); Q.play = null; } }
  function vai(k) { Q.passo = Math.max(0, Math.min(Q.refs.length, k)); drawSost(); }
  var cur = function () { return Math.min(Q.passo, Q.refs.length); };
  $("p-inizio").onclick = function () { stop(); vai(0); };
  $("p-fine").onclick = function () { stop(); vai(Infinity); };
  $("p-indietro").onclick = function () { stop(); vai(cur() - 1); };
  $("p-avanti").onclick = function () { stop(); vai(cur() + 1); };
  $("p-play").onclick = function () {
    if (Q.play) { stop(); drawSost(); return; }
    if (cur() >= Q.refs.length) Q.passo = 0;
    Q.play = setInterval(function () {
      if (cur() >= Q.refs.length) { stop(); drawSost(); return; }
      vai(cur() + 1);
    }, 900);
    drawSost();
  };
  $("rif").addEventListener("input", function () { stop(); Q.preset = null; Q.passo = Infinity; leggiRif(); drawSost(); });
  $("nframe").addEventListener("input", function () { stop(); Q.n = parseInt($("nframe").value, 10) || 1; Q.passo = Infinity; drawSost(); });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con «come nella lezione», scrivi 4095 e poi 4096. Dove finiscono nella RAM?",
      "4095 è l'ultimo byte della pagina 0 (offset 4095), che sta nel frame 2: fisico 12 287. 4096 è il primo byte della pagina 1 (offset 0), che sta nel frame 7: fisico 28 672. Due byte vicini nel programma finiscono lontani nella RAM, e al programma non importa: vede solo i suoi indirizzi logici."],
    ["Scegli pagine da 4 KB e guarda l'indirizzo in esadecimale mentre muovi lo slider.",
      "4 KB = 4096 = 2¹² byte: l'offset è fatto dagli ultimi 12 bit, cioè dalle ultime 3 cifre esadecimali (ogni cifra esadecimale vale 4 bit). La MMU non fa divisioni: taglia i bit. Per questo le pagine hanno sempre come misura una potenza di 2."],
    ["Manda «su disco» la pagina dell'indirizzo che stai guardando, poi ridalle un frame.",
      "Senza frame la traduzione non si può fare: è un page fault. Nei computer veri il sistema operativo cerca un frame libero, legge la pagina dal disco, scrive il frame nella tabella e fa ripetere l'istruzione. Il programma non se ne accorge, ma aspetta: leggere dal disco è migliaia di volte più lento che leggere dalla RAM."],
    ["Nella parte 2, carica l'«Esempio della lezione» e confronta FIFO, LRU e Ottimo con 3 frame.",
      "FIFO fa 10 page fault, LRU 9, l'ottimo 7. Guarda il passo 6 con FIFO: esce la pagina 3 solo perché è entrata presto, e al passo 7 serve di nuovo. LRU guarda il passato e se ne accorge; l'ottimo guarda il futuro e sceglie sempre meglio. Nessun algoritmo può fare meno di 7 su questa stringa con 3 frame."],
    ["Carica «Anomalia di Belady», scegli FIFO e passa da 3 a 4 frame.",
      "Con 3 frame FIFO fa 9 page fault, con 4 frame ne fa 10: più RAM, più page fault! È l'anomalia scoperta da László Bélády nel 1969. Con 4 frame le pagine restano dentro più a lungo, ma escono «nel momento sbagliato» per questa stringa. LRU e l'ottimo non hanno l'anomalia: con LRU la stessa stringa scende da 10 a 8. Guarda il grafico in fondo: la barra di FIFO sale."],
    ["Carica «Giro troppo largo» e prova LRU con 3 frame, poi con 4.",
      "Con 3 frame LRU sbaglia sempre: ogni volta butta fuori proprio la pagina che servirà tra poco, e fa 12 page fault su 12. Con 4 frame le pagine del giro stanno tutte in RAM: solo 4 page fault, i primi. Quando un processo ha meno frame delle pagine che usa davvero, passa il tempo ad aspettare il disco: si chiama thrashing, e il computer diventa lentissimo."],
    ["Carica «Località» e guarda quanti page fault fa LRU con 2 e con 3 frame.",
      "Questa stringa torna spesso sulla pagina 1, come fanno i programmi veri, che usano a lungo le stesse pagine (si chiama località). LRU tiene in RAM le pagine usate di recente, e così la pagina 1 non esce quasi mai. Per questo i sistemi veri usano idee simili a LRU."],
    ["Scrivi una stringa tua, per esempio le pagine che userebbe un ciclo for su un array grande: 0 1 2 3 4 5 6 7.",
      "Se ogni pagina si usa una volta sola, tutti gli algoritmi fanno lo stesso numero di page fault: uno per pagina. Nessuna regola può indovinare una pagina mai vista. Le differenze tra FIFO, LRU e ottimo si vedono solo quando le pagine ritornano."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  drawTrad();
  $("rif").value = PRESET.lezione[1]; leggiRif(); drawSost();
})();
