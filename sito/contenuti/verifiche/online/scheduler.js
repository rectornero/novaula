/* Novaula · verifiche online: calcola il Gantt corretto di FCFS, SJF (con e senza prelazione) e Round Robin.
   Usato solo dalla simulazione (correzione immediata) e dagli strumenti che preparano le soluzioni.
   Convenzioni (le stesse delle slide «Processi e scheduling»):
   - a parità di scelta vince chi è arrivato prima, poi il numero più basso (P1 prima di P2);
   - SJF con prelazione: a ogni unità di tempo lavora chi ha la durata residua più corta tra gli arrivati;
     a parità di residuo continua chi sta già lavorando;
   - Round Robin: chi arriva nello stesso istante in cui scade il quanto entra in coda prima del processo interrotto. */
(function (root) {
  function schedule(procs, algo, q) {
    var ps = procs.map(function (p, i) { return { i: i, nome: p.nome, arrivo: p.arrivo, durata: p.durata, resto: p.durata }; });
    var total = ps.reduce(function (a, p) { return a + p.durata; }, 0), t = 0, timeline = [], left = ps.length;
    function arrived(t) { return ps.filter(function (p) { return p.arrivo <= t && p.resto > 0; }); }
    function better(a, b) { return a.arrivo !== b.arrivo ? a.arrivo - b.arrivo : a.i - b.i; }
    if (algo === "rr") {
      var queue = [], seen = {}, cur = null, slice = 0;
      var admit = function (t) { ps.forEach(function (p) { if (!seen[p.i] && p.arrivo <= t) { seen[p.i] = 1; queue.push(p); } }); };
      admit(0);
      while (left) {
        if (!cur) { if (!queue.length) { timeline.push(null); t++; admit(t); continue; } cur = queue.shift(); slice = 0; }
        timeline.push(cur.i); cur.resto--; slice++; t++;
        admit(t);
        if (cur.resto === 0) { left--; cur = null; }
        else if (slice === q) { queue.push(cur); cur = null; }
      }
      return timeline;
    }
    var running = null;
    while (left) {
      var ready = arrived(t);
      if (!ready.length) { timeline.push(null); t++; continue; }
      var pick;
      if (algo === "fcfs") pick = running || ready.sort(better)[0];
      else if (algo === "sjf") pick = running || ready.sort(function (a, b) { return a.durata - b.durata || better(a, b); })[0];
      else if (algo === "srtf") {
        pick = ready.sort(function (a, b) { return a.resto - b.resto || better(a, b); })[0];
        if (running && running.resto === pick.resto) pick = running;
      }
      timeline.push(pick.i); pick.resto--; t++;
      if (pick.resto === 0) { left--; running = null; } else running = algo === "srtf" ? pick : pick;
    }
    return timeline;
  }
  // tempi per processo a partire dalla linea del tempo
  function tempi(procs, timeline) {
    return procs.map(function (p, i) {
      var fine = timeline.lastIndexOf(i) + 1, inizio = timeline.indexOf(i);
      return { completamento: fine - p.arrivo, attesa: fine - p.arrivo - p.durata, risposta: inizio - p.arrivo, fine: fine };
    });
  }
  // segmenti consecutivi, comodi per disegnare il Gantt
  function segmenti(timeline) {
    var out = [];
    timeline.forEach(function (x, t) {
      var last = out[out.length - 1];
      if (last && last.p === x) last.fine = t + 1; else out.push({ p: x, inizio: t, fine: t + 1 });
    });
    return out;
  }
  var api = { schedule: schedule, tempi: tempi, segmenti: segmenti };
  if (typeof module !== "undefined") module.exports = api; else root.NovaulaScheduler = api;
})(this);
