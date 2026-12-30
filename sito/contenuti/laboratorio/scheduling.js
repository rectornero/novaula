/* La sala d'attesa della CPU (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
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
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); drawAll(); };
      box.appendChild(b);
    });
  }
  // Numeri all'italiana: virgola, al massimo due decimali.
  function fmt(x) {
    if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x));
    return x.toFixed(2).replace(/0+$/, "").replace(".", ",");
  }

  var COLORI = ["#F2B544", "#7FB8E6", "#E8765A", "#8FD19E", "#C3A6F0", "#F4A3C0", "#9ED9D6", "#D9C38F"];
  var MAXP = 8;

  var PRESET = {
    lezione: { nome: "Esempio della lezione", p: [["P1", 0, 6, 2], ["P2", 0, 3, 1], ["P3", 0, 8, 4], ["P4", 0, 2, 3]] },
    convoglio: { nome: "Effetto convoglio", p: [["P1", 0, 24, 3], ["P2", 0, 3, 1], ["P3", 0, 3, 2]] },
    arrivi: { nome: "Arrivi diversi", p: [["A", 0, 5, 2], ["B", 1, 3, 1], ["C", 2, 6, 3], ["D", 4, 2, 2]] },
    fame: { nome: "Il lungo che non parte", p: [["A", 0, 2, 1], ["L", 1, 9, 5], ["B", 1, 2, 1], ["C", 3, 2, 1], ["D", 5, 2, 1], ["E", 7, 2, 1], ["F", 9, 2, 1]] },
    buco: { nome: "CPU che resta libera", p: [["X", 0, 3, 1], ["Y", 6, 2, 1], ["Z", 7, 4, 1]] }
  };
  var S = { procs: [], alg: "fcfs", q: 4, prel: false, t: 0, play: null, preset: "lezione" };

  function carica(k) {
    S.preset = k;
    S.procs = PRESET[k].p.map(function (r, i) { return { nome: r[0], arr: r[1], burst: r[2], pri: r[3], col: COLORI[i % COLORI.length] }; });
    S.t = Infinity;
  }

  var ALG = [
    ["fcfs", "FCFS"], ["sjf", "SJF"], ["srtf", "SRTF"], ["rr", "Round Robin"], ["pri", "Priorità"]
  ];
  var SPIEGA = {
    fcfs: "FCFS (First Come, First Served, «chi prima arriva prima è servito»): la CPU va al primo della fila, che la tiene finché ha finito. Senza prelazione.",
    sjf: "SJF (Shortest Job First, «prima il lavoro più corto»): quando la CPU si libera, va al processo con il burst più corto tra quelli già arrivati. Senza prelazione: chi parte, finisce.",
    srtf: "SRTF (Shortest Remaining Time First, «prima chi ha meno lavoro rimasto»): è SJF con prelazione. Se arriva un processo che ha bisogno di meno tempo di quanto ne resta a quello in CPU, gli toglie la CPU.",
    rr: "Round Robin («a turno»): ognuno usa la CPU al massimo per un quanto di tempo, poi torna in fondo alla coda. Con prelazione. Convenzione della lezione: chi arriva nello stesso istante in cui scade un quanto entra in coda prima del processo interrotto.",
    pri: "Priorità: la CPU va al processo pronto più importante; qui 1 è la priorità più alta. A parità, va prima chi è arrivato prima."
  };
  function nomeAlg(a, prel, q) {
    return a === "fcfs" ? "FCFS" : a === "sjf" ? "SJF" : a === "srtf" ? "SRTF" : a === "rr" ? "Round Robin, q = " + q : "Priorità " + (prel ? "con prelazione" : "senza prelazione");
  }

  /* ---------- Il simulatore: un'unità di tempo alla volta ---------- */
  function simula(P, alg, q, prel) {
    var n = P.length, rem = [], start = [], fine = [], ready = [], units = [];
    var cur = -1, used = 0, nDone = 0, t = 0, finitoPrima = [];
    for (var i = 0; i < n; i++) { rem.push(P[i].burst); start.push(-1); fine.push(-1); }
    var nm = function (i) { return P[i].nome; };
    var chiave = alg === "sjf" ? function (i) { return P[i].burst; } : alg === "srtf" ? function (i) { return rem[i]; } : function (i) { return P[i].pri; };
    var cmp = function (a, b) { return (chiave(a) - chiave(b)) || (P[a].arr - P[b].arr) || (a - b); };
    var conPrel = alg === "srtf" || (alg === "pri" && prel);

    while (nDone < n && t < 2000) {
      var note = [], perche = "", prev = cur, scaduto = -1, tolto = -1;
      finitoPrima.forEach(function (i) { note.push(nm(i) + " ha finito."); });
      finitoPrima = [];
      var arrivati = [];
      for (i = 0; i < n; i++) if (P[i].arr === t) { ready.push(i); arrivati.push(nm(i)); }
      if (arrivati.length) note.push((arrivati.length > 1 ? "Arrivano " : "Arriva ") + arrivati.join(", ") + ".");

      if (alg === "rr" && cur >= 0 && used >= q) { ready.push(cur); scaduto = cur; cur = -1; }

      if (alg === "fcfs" || alg === "rr") {
        if (cur < 0 && ready.length) { cur = ready.shift(); used = 0; }
      } else {
        var cand = ready.slice().sort(cmp);
        if (cur < 0) {
          if (cand.length) { cur = cand[0]; ready.splice(ready.indexOf(cur), 1); used = 0; }
        } else if (conPrel && cand.length && chiave(cand[0]) < chiave(cur)) {
          tolto = cur; ready.push(cur); cur = cand[0]; ready.splice(ready.indexOf(cur), 1); used = 0;
        }
      }

      // Perché è andata così (per la sezione «istante per istante»).
      if (cur < 0) perche = "Nessun processo è pronto: la CPU resta libera, e nel Gantt resta un buco.";
      else if (scaduto >= 0 && scaduto === cur) perche = "Il quanto di " + nm(cur) + " è finito, ma in coda non c'è nessun altro: riparte subito con un nuovo quanto.";
      else if (scaduto >= 0) perche = "Il quanto di " + nm(scaduto) + " è finito: torna in fondo alla coda (gli restano " + rem[scaduto] + " unità). Tocca a " + nm(cur) + ", il primo della coda.";
      else if (tolto >= 0) perche = alg === "srtf"
        ? "Prelazione! " + nm(cur) + " ha bisogno ancora di " + rem[cur] + " unità di CPU, " + nm(tolto) + " di " + rem[tolto] + ": vince chi ha meno lavoro rimasto. " + nm(cur) + " prende la CPU e " + nm(tolto) + " torna in coda."
        : "Prelazione! " + nm(cur) + " ha priorità " + P[cur].pri + ", più alta di quella di " + nm(tolto) + " (" + P[tolto].pri + "): prende la CPU e " + nm(tolto) + " torna in coda.";
      else if (cur !== prev) {
        var unico = ready.length === 0;
        if (alg === "fcfs") perche = "La CPU è libera: tocca a " + nm(cur) + ", il primo della fila (arrivato a t = " + P[cur].arr + ").";
        else if (alg === "rr") perche = "La CPU è libera: tocca a " + nm(cur) + ", il primo della coda. Può tenerla al massimo " + q + " unità, poi torna in fondo.";
        else if (unico) perche = "La CPU è libera e " + nm(cur) + " è l'unico pronto: parte lui.";
        else if (alg === "sjf") perche = "La CPU è libera: tra i processi arrivati, " + nm(cur) + " ha il burst più corto (" + P[cur].burst + ").";
        else if (alg === "srtf") perche = "La CPU è libera: tra i processi arrivati, " + nm(cur) + " è quello con meno lavoro rimasto (" + rem[cur] + ").";
        else perche = "La CPU è libera: tra i processi arrivati, " + nm(cur) + " ha la priorità più alta (" + P[cur].pri + ").";
      } else {
        if (alg === "rr") perche = nm(cur) + " continua: ha usato " + used + " unità del suo quanto di " + q + ".";
        else if (!ready.length) perche = nm(cur) + " continua: nessuno aspetta.";
        else if (alg === "srtf") perche = nm(cur) + " continua: in coda nessuno ha meno lavoro rimasto (" + nm(cur) + " ha ancora bisogno di " + rem[cur] + " unità).";
        else if (conPrel) perche = nm(cur) + " continua: in coda nessuno ha una priorità più alta della sua (" + P[cur].pri + ").";
        else perche = nm(cur) + " continua: senza prelazione tiene la CPU fino alla fine, anche se altri aspettano.";
      }

      var coda = alg === "fcfs" || alg === "rr" ? ready.slice() : ready.slice().sort(cmp);
      units.push({ run: cur, ready: coda, rem: rem.slice(), why: note.concat([perche]).join(" ") });

      if (cur >= 0) {
        if (start[cur] < 0) start[cur] = t;
        rem[cur]--; used++;
        if (rem[cur] === 0) { fine[cur] = t + 1; nDone++; finitoPrima.push(cur); cur = -1; }
      }
      t++;
    }
    // Segmenti del Gantt: unità consecutive dello stesso processo diventano un rettangolo solo.
    var seg = [];
    units.forEach(function (u, k) {
      var last = seg[seg.length - 1];
      if (last && last.run === u.run) last.b = k + 1; else seg.push({ run: u.run, a: k, b: k + 1 });
    });
    var cambi = 0, ultimo = -1;
    seg.forEach(function (s) { if (s.run < 0) return; if (ultimo >= 0 && s.run !== ultimo) cambi++; ultimo = s.run; });
    var st = P.map(function (p, i) { var c = fine[i] - p.arr; return { comp: c, att: c - p.burst, risp: start[i] - p.arr, inizio: start[i], fine: fine[i] }; });
    var media = function (k) { return st.reduce(function (s, x) { return s + x[k]; }, 0) / n; };
    return { units: units, seg: seg, T: t, st: st, cambi: cambi, att: media("att"), comp: media("comp"), risp: media("risp") };
  }

  /* ---------- Tabella dei processi ---------- */
  function righe() {
    var tb = $("righe"); tb.textContent = "";
    S.procs.forEach(function (p, i) {
      var tr = el("tr");
      var nome = el("input", { type: "text", maxlength: "6", "aria-label": "Nome del processo " + (i + 1), autocomplete: "off", spellcheck: "false" });
      nome.value = p.nome;
      nome.addEventListener("input", function () { p.nome = nome.value.trim() || "P" + (i + 1); S.preset = null; drawRes(); });
      tr.appendChild(el("td", null, [el("div", { class: "nome" }, [el("span", { class: "dot", style: "background:" + p.col, "aria-hidden": "true" }), nome])]));
      [["arr", "Arrivo", 0, 99], ["burst", "Burst", 1, 30], ["pri", "Priorità", 1, 9]].forEach(function (c) {
        var inp = el("input", { type: "number", inputmode: "numeric", min: String(c[2]), max: String(c[3]), step: "1", "aria-label": c[1] + " di " + p.nome });
        inp.value = String(p[c[0]]);
        inp.addEventListener("input", function () {
          var v = parseInt(inp.value, 10);
          if (isNaN(v) || v < c[2] || v > c[3]) return;
          p[c[0]] = v; S.preset = null; stop(); S.t = Infinity; drawRes();
        });
        inp.addEventListener("change", function () {
          var v = parseInt(inp.value, 10);
          if (isNaN(v)) v = p[c[0]];
          v = Math.max(c[2], Math.min(c[3], v));
          inp.value = String(v);
          if (v !== p[c[0]]) { p[c[0]] = v; S.t = Infinity; drawRes(); }
        });
        tr.appendChild(el("td", null, [inp]));
      });
      var x = el("button", { class: "x", type: "button", "aria-label": "Togli " + p.nome, title: "Togli questo processo", text: "×" });
      if (S.procs.length <= 1) x.disabled = true;
      x.onclick = function () { S.procs.splice(i, 1); S.preset = null; stop(); S.t = Infinity; drawAll(); };
      tr.appendChild(el("td", null, [x]));
      tb.appendChild(tr);
    });
    $("aggiungi").disabled = S.procs.length >= MAXP;
    $("nproc").textContent = S.procs.length >= MAXP ? "Al massimo " + MAXP + " processi." : "";
  }
  $("aggiungi").onclick = function () {
    if (S.procs.length >= MAXP) return;
    var usati = S.procs.map(function (p) { return p.col; });
    var col = COLORI.filter(function (c) { return usati.indexOf(c) < 0; })[0] || COLORI[0];
    var k = S.procs.length + 1, nome = "P" + k;
    while (S.procs.some(function (p) { return p.nome === nome; })) nome = "P" + (++k);
    S.procs.push({ nome: nome, arr: 0, burst: 3, pri: 3, col: col });
    S.preset = null; stop(); S.t = Infinity; drawAll();
    var ins = $("righe").querySelectorAll("tr:last-child input"); if (ins.length) ins[0].focus();
  };

  /* ---------- Disegno ---------- */
  var R = null;
  function pill(i, extra, cls) {
    var p = S.procs[i];
    return el("span", { class: "pill" + (cls ? " " + cls : ""), style: "background:" + p.col }, [p.nome, extra ? el("small", { text: extra }) : null]);
  }

  function drawGantt() {
    var g = $("gantt"), T = R.T; g.textContent = "";
    g.style.width = "max(100%, " + (T * 28 + 32) + "px)";
    var pc = function (x) { return (x / T * 100) + "%"; };
    var arrows = el("div", { class: "arrows", "aria-hidden": "true" }), track = el("div", { class: "track" }), ticks = el("div", { class: "ticks", "aria-hidden": "true" });
    var perT = {};
    S.procs.forEach(function (p) { (perT[p.arr] = perT[p.arr] || []).push(p.nome); });
    Object.keys(perT).forEach(function (k) {
      if (+k > T) return;
      arrows.appendChild(el("span", { class: "arr", style: "left:" + pc(+k) + (+k === 0 ? ";transform:translateX(-6px);text-align:left" : ""), text: perT[k].join(" ") + "\n↓" }));
    });
    var tempi = {};
    R.seg.forEach(function (s) {
      var lab = s.run < 0 ? "libera" : S.procs[s.run].nome;
      var d = el("div", { class: "seg" + (s.run < 0 ? " idle" : ""), style: "left:" + pc(s.a) + ";width:" + pc(s.b - s.a) + (s.run >= 0 ? ";background:" + S.procs[s.run].col : ""), title: lab + ": da " + s.a + " a " + s.b, text: s.run < 0 && s.b - s.a < 2 ? "" : lab });
      track.appendChild(d);
      tempi[s.a] = 1; tempi[s.b] = 1;
    });
    var t = Math.min(S.t, T);
    if (t < T) track.appendChild(el("div", { class: "futuro", style: "left:" + pc(t) }));
    if (S.t !== Infinity) track.appendChild(el("div", { class: "cur", style: "left:" + pc(t) }));
    Object.keys(tempi).forEach(function (k) { ticks.appendChild(el("span", { class: "tk", style: "left:" + pc(+k), text: k })); });
    var desc = R.seg.map(function (s) { return (s.run < 0 ? "CPU libera" : S.procs[s.run].nome) + " da " + s.a + " a " + s.b; }).join("; ");
    track.setAttribute("aria-label", desc);
    track.setAttribute("role", "img");
    g.appendChild(arrows); g.appendChild(track); g.appendChild(ticks);
  }

  function drawTab() {
    var n = S.procs.length, tb = $("res"); tb.textContent = "";
    tb.appendChild(el("tr", null, ["Processo", "Arrivo", "Burst", "Inizio", "Fine", "Completamento", "Attesa", "Risposta"].map(function (h) { return el("th", { scope: "col", text: h }); })));
    S.procs.forEach(function (p, i) {
      var s = R.st[i];
      tb.appendChild(el("tr", null, [el("td", null, [pill(i)]), el("td", { text: String(p.arr) }), el("td", { text: String(p.burst) }), el("td", { text: String(s.inizio) }), el("td", { text: String(s.fine) }), el("td", { text: String(s.comp) }), el("td", { text: String(s.att) }), el("td", { text: String(s.risp) })]));
    });
    tb.appendChild(el("tr", { class: "avg" }, [el("td", { text: "Media" }), el("td"), el("td"), el("td"), el("td"), el("td", { text: fmt(R.comp) }), el("td", { text: fmt(R.att) }), el("td", { text: fmt(R.risp) })]));
    var m = $("medie"); m.textContent = "";
    var somma = function (k) { return "(" + R.st.map(function (s) { return s[k]; }).join(" + ") + ") ÷ " + n; };
    [["att", "Attesa media", R.att], ["comp", "Completamento medio", R.comp], ["risp", "Risposta media", R.risp]].forEach(function (x) {
      m.appendChild(el("div", { title: somma(x[0]) }, [el("span", { text: x[1] }), el("b", { text: fmt(x[2]) }), el("span", { text: somma(x[0]) })]));
    });
    m.appendChild(el("div", null, [el("span", { text: "Cambi di processo" }), el("b", { text: String(R.cambi) }), el("span", { text: "Tutto finisce a t = " + R.T })]));
  }

  function drawPasso() {
    var T = R.T, t = Math.min(S.t, T);
    $("tempo").max = String(T); $("tempo").value = String(t); $("tempo-v").textContent = String(t);
    var u = R.units[t];
    var cpu = $("s-cpu"), coda = $("s-coda"), fuori = $("s-fuori"), fin = $("s-finiti");
    [cpu, coda, fuori, fin].forEach(function (b) { b.textContent = ""; });
    var vuoto = function (b, t2) { b.appendChild(el("span", { class: "vuoto", text: t2 })); };
    var rem = u ? u.rem : S.procs.map(function () { return 0; });
    var etichetta = function (i) {
      return S.alg === "sjf" ? "burst " + S.procs[i].burst : S.alg === "pri" ? "priorità " + S.procs[i].pri : "resta " + rem[i];
    };
    if (u && u.run >= 0) cpu.appendChild(pill(u.run, "resta " + rem[u.run], "cpu")); else vuoto(cpu, u ? "nessuno: CPU libera" : "nessuno");
    if (u && u.ready.length) u.ready.forEach(function (i, k) { coda.appendChild(pill(i, (S.alg === "fcfs" || S.alg === "rr" ? (k + 1) + "° · " : "") + etichetta(i))); });
    else vuoto(coda, "vuota");
    S.procs.forEach(function (p, i) {
      if (p.arr > t) fuori.appendChild(pill(i, "arriva a " + p.arr));
      else if (R.st[i].fine <= t) fin.appendChild(pill(i, "a " + R.st[i].fine));
    });
    if (!fuori.childNodes.length) vuoto(fuori, "nessuno");
    if (!fin.childNodes.length) vuoto(fin, "nessuno");
    var nota = S.alg === "sjf" || S.alg === "srtf" || S.alg === "pri" ? " La coda è mostrata nell'ordine in cui la guarda lo scheduler." : "";
    $("perche").textContent = u ? "t = " + t + ". " + u.why + nota : "t = " + T + ". Tutti i processi hanno finito. L'ultimo esce dalla CPU a t = " + T + ".";
    $("p-play").textContent = S.play ? "⏸ Pausa" : "▶ Avvia";
  }

  function drawConf() {
    var tb = $("conf"); tb.textContent = "";
    tb.appendChild(el("tr", null, ["Algoritmo", "Attesa media", "Completamento medio", "Risposta media", "Cambi"].map(function (h) { return el("th", { scope: "col", text: h }); })));
    [["fcfs", false], ["sjf", false], ["srtf", false], ["rr", false], ["pri", false], ["pri", true]].forEach(function (a) {
      var r = simula(S.procs, a[0], S.q, a[1]);
      var sel = a[0] === S.alg && (a[0] !== "pri" || a[1] === S.prel);
      tb.appendChild(el("tr", { class: sel ? "sel" : "" }, [el("td", { text: nomeAlg(a[0], a[1], S.q) }), el("td", { text: fmt(r.att) }), el("td", { text: fmt(r.comp) }), el("td", { text: fmt(r.risp) }), el("td", { text: String(r.cambi) })]));
    });
  }

  function drawRes() {
    R = simula(S.procs, S.alg, S.q, S.prel);
    drawGantt(); drawTab(); drawPasso(); drawConf();
  }

  function drawAll() {
    chips($("preset"), Object.keys(PRESET).map(function (k) { return [k, PRESET[k].nome]; }), function () { return S.preset; }, function (k) { stop(); carica(k); });
    chips($("algs"), ALG, function () { return S.alg; }, function (a) { stop(); S.alg = a; S.t = Infinity; });
    chips($("prel"), [[false, "senza"], [true, "con"]], function () { return S.prel; }, function (v) { stop(); S.prel = v; S.t = Infinity; });
    $("quanto-box").hidden = S.alg !== "rr";
    $("prel-box").hidden = S.alg !== "pri";
    $("spiega-alg").textContent = SPIEGA[S.alg] + (S.alg === "pri" ? (S.prel ? " Con prelazione: se arriva un processo più importante, toglie subito la CPU a quello che sta lavorando." : " Senza prelazione: chi parte, finisce, anche se nel frattempo arriva qualcuno più importante.") : "");
    righe(); drawRes();
  }

  $("quanto").addEventListener("input", function () { S.q = parseInt($("quanto").value, 10) || 1; $("quanto-v").textContent = String(S.q); stop(); S.t = Infinity; drawRes(); });

  /* ---------- Istante per istante ---------- */
  function vai(t) { S.t = Math.max(0, Math.min(R.T, t)); drawGantt(); drawPasso(); }
  function stop() { if (S.play) { clearInterval(S.play); S.play = null; } }
  $("tempo").addEventListener("input", function () { stop(); vai(parseInt($("tempo").value, 10) || 0); });
  $("p-inizio").onclick = function () { stop(); vai(0); };
  $("p-fine").onclick = function () { stop(); vai(R.T); };
  $("p-indietro").onclick = function () { stop(); vai(Math.min(S.t, R.T) - 1); };
  $("p-avanti").onclick = function () { stop(); vai(Math.min(S.t, R.T) + 1); };
  $("p-play").onclick = function () {
    if (S.play) { stop(); drawPasso(); return; }
    if (S.t >= R.T) S.t = 0;
    S.play = setInterval(function () {
      if (S.t >= R.T) { stop(); drawPasso(); return; }
      vai(S.t + 1);
    }, 700);
    vai(S.t);
  };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Scegli «Effetto convoglio» e FCFS. Quanto aspettano in media? Poi passa a SJF.",
      "Con FCFS P1 dura 24 e parte per primo: P2 aspetta 24 e P3 27, quindi l'attesa media è (0 + 24 + 27) ÷ 3 = 17. Con SJF i due corti passano davanti: (0 + 3 + 6) ÷ 3 = 3. È l'effetto convoglio: un camion lento in testa a una strada stretta fa rallentare tutte le macchine dietro. Il lavoro totale è lo stesso, cambia solo l'ordine."],
    ["Sempre con il convoglio, prova il Round Robin con quanto 4. Poi metti il quanto a 1 e a 10, e guarda la colonna «Cambi».",
      "Con quanto 4 l'attesa media è (6 + 4 + 7) ÷ 3 ≈ 5,67: i corti non aspettano più tutto P1. Con quanto 1 i cambi di processo diventano tanti: nei computer veri ogni cambio (cambio di contesto) costa un po' di tempo, che qui non contiamo. Con un quanto più lungo del burst più lungo, il Round Robin diventa uguale a FCFS. Il quanto è un compromesso."],
    ["Con l'«Esempio della lezione», confronta l'attesa media e la risposta media nella tabella in fondo.",
      "SJF ha l'attesa media più bassa (4,5) tra gli algoritmi senza prelazione: ogni corto messo davanti a un lungo fa risparmiare più di quanto costa. Il Round Robin con quanto 3 ha un'attesa media più alta (7,75) ma una risposta media buona (4,5): tutti partono presto. Per un sistema in cui le persone aspettano una reazione (il PC, il telefono) conta la risposta."],
    ["Carica «Il lungo che non parte» con SJF e guarda quando parte L. Poi prova il Round Robin.",
      "Con SJF i corti continuano ad arrivare e passano sempre davanti a L, che parte solo a t = 12, quando la fila si svuota. Se i corti non smettessero mai, L non partirebbe mai: si chiama starvation («morire di fame»). La cura nei sistemi veri è l'aging (invecchiamento): più un processo aspetta, più sale la sua priorità. Con il Round Robin L lavora a turno con gli altri e non resta mai fermo a lungo."],
    ["Carica «Arrivi diversi» e confronta SJF e SRTF passo per passo, guardando cosa succede a t = 1.",
      "Con SJF a t = 0 c'è solo A, che parte e, senza prelazione, finisce anche se a t = 1 arriva B, più corto. Con SRTF a t = 1 B ha bisogno di 3 unità e ad A ne restano 4: B toglie la CPU ad A (prelazione). L'attesa media scende da 3,75 a 3,25. SRTF dà l'attesa media più bassa possibile, ma ha bisogno di conoscere in anticipo quanto dura ogni processo, cosa che il sistema può solo stimare."],
    ["Scegli «Priorità» e cambia la priorità di P3 a 1 nell'esempio della lezione. Poi prova con e senza prelazione dando a un processo un arrivo più tardi.",
      "Il processo con priorità 1 passa davanti a tutti. A parità di priorità va prima chi è arrivato prima. Senza prelazione un processo importante che arriva tardi aspetta che finisca quello in CPU; con prelazione gli toglie subito la CPU. SJF è in fondo una regola a priorità: la priorità è il burst."],
    ["Carica «CPU che resta libera» e guarda il Gantt tra 3 e 6.",
      "Tra 3 e 6 non c'è nessun processo pronto: X ha finito e Y arriva solo a 6. La CPU resta libera e nel Gantt c'è un buco. Attenzione ai conti: il completamento è fine − arrivo, non l'istante di fine. Y finisce a 8 ma è arrivato a 6, quindi il suo completamento è 2."],
    ["Con FCFS o SJF guarda le colonne «Attesa» e «Risposta». Con il Round Robin sono ancora uguali?",
      "Senza prelazione un processo, quando parte, va fino in fondo: l'attesa avviene tutta prima di partire, e risposta e attesa coincidono. Con la prelazione un processo può partire presto (risposta bassa) e poi aspettare ancora in coda più volte: l'attesa totale si calcola come completamento − burst."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  carica("lezione");
  drawAll();
})();
