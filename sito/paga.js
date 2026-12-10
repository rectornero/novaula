/* Novaula · Paga, solo per il docente (testi in inglese, su richiesta del docente).
   Sopra le lezioni (home e Area docente) due riquadri affiancati, sempre visibili insieme, con due contatori che
   salgono ogni secondo (fianco a fianco su PC e LIM, uno sotto l'altro sul telefono).
   - «At school» (oro): lo stipendio del mese maturato a ore di lezione. Paga oraria = stipendio del mese / ore di
     lezione del mese (orario × giorni di scuola: niente sabato, domenica, festività e vacanze del calendario sotto).
     Sale solo durante le lezioni, con l'oro nuovo; fermo, ha l'oro di sempre con il riflesso che passa. Dopo
     l'ultima lezione mostra quanto ha reso la giornata, con la pioggia di monete al primo sguardo.
   - «Always on» (verde notte): lo stipendio del mese spalmato su tutte le ore del mese, weekend compresi. Non si
     ferma mai.
   Tutto si calcola sul telefono: l'orario è quello già caricato per le lezioni, lo stipendio si legge da
   teacher_wage_today() al massimo una volta ogni 30 giorni e resta sul dispositivo. Il conteggio al secondo non fa
   richieste di rete e si ferma quando la scheda è nascosta.
   app.js chiama window.NovaulaPaga(contenitore, aiuti) -> funzione di chiusura. */
(function () {
  "use strict";

  /* Giorni senza lezione, anno scolastico 2026/27 a Roma (calendario della Regione Lazio, circolare dell'11/02/2026,
     più il ponte dell'Immacolata dell'istituto). Intervalli [dal, al] compresi. Aggiornare ogni anno. */
  var LESSONS = ["2026-09-15", "2027-06-08"]; // primo e ultimo giorno di lezione
  var DAYS_OFF = [
    ["2026-12-07", "2026-12-08"], // ponte e Immacolata
    ["2026-12-23", "2027-01-06"], // vacanze di Natale
    ["2027-03-25", "2027-03-30"], // vacanze di Pasqua
    ["2027-04-25", "2027-04-25"], // Liberazione
    ["2027-05-01", "2027-05-01"], // Festa dei lavoratori
    ["2027-06-02", "2027-06-02"]  // Festa della Repubblica
  ];

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var CHEERS = ["Day done, well earned!", "School's out. Wallet's in.", "Another day in the piggy bank.", "Bell rang, coins sang.", "Lesson plans: paid."];
  var PAY_KEY = "novaula-paga-mese", PAY_DEFAULT = 1850, PAY_MAX_AGE = 30 * 864e5;

  function eur(n) { return "€" + Number(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function secs(t) { var p = String(t).split(":"); return +p[0] * 3600 + +p[1] * 60 + (+p[2] || 0); }
  function wd(d) { return d.getDay() === 0 ? 7 : d.getDay(); }
  function hm(sec) { var m = Math.round(sec / 60); return Math.floor(m / 60) + "." + String(m % 60).padStart(2, "0"); }
  function hours(sec) { var m = Math.round(sec / 60), hh = Math.floor(m / 60), mm = m % 60; return hh + " h" + (mm ? " " + mm + " min" : ""); }
  function daySecOf(now) { return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000; }

  // perché un giorno feriale è senza lezioni (null = si fa lezione)
  function offReason(d) {
    var k = iso(d);
    if (k < LESSONS[0] || k > LESSONS[1]) return "summer";
    for (var i = 0; i < DAYS_OFF.length; i++) {
      if (k >= DAYS_OFF[i][0] && k <= DAYS_OFF[i][1]) return i === 0 ? "immacolata" : i === 1 ? "christmas" : i === 2 ? "easter" : "holiday";
    }
    return null;
  }

  /* ---------- Stipendio: dal dispositivo, dal database solo se manca o è vecchio ---------- */
  function cachedPay() {
    try { var c = JSON.parse(store(PAY_KEY) || "null"); if (c && c.pay > 0) return c; } catch (e) { /* niente */ }
    return null;
  }
  async function monthlyPay(sb) {
    var c = cachedPay();
    if (c && Date.now() - c.at < PAY_MAX_AGE) return c.pay;
    if (sb) {
      try {
        var res = await sb.rpc("teacher_wage_today");
        var pay = res && !res.error && res.data && Number(res.data.stipendio);
        if (pay > 0) { store(PAY_KEY, JSON.stringify({ pay: pay, at: Date.now() })); return pay; }
      } catch (e) { /* si usa l'ultimo valore */ }
    }
    return c ? c.pay : PAY_DEFAULT;
  }

  /* ---------- Conti a ore ---------- */
  // intervalli di lezione per giorno della settimana (1=lun), in secondi dalla mezzanotte, uniti se si toccano
  function slotsByDay(rows) {
    var by = {};
    (rows || []).forEach(function (r) {
      var d = +r.weekday; if (d < 1 || d > 5) return;
      (by[d] = by[d] || []).push([secs(r.starts), secs(r.ends)]);
    });
    Object.keys(by).forEach(function (d) {
      var l = by[d].sort(function (a, b) { return a[0] - b[0]; }), out = [];
      l.forEach(function (x) { var last = out[out.length - 1]; if (last && x[0] <= last[1]) last[1] = Math.max(last[1], x[1]); else out.push(x.slice()); });
      by[d] = out;
    });
    return by;
  }
  function daySecs(slots) { return (slots || []).reduce(function (n, x) { return n + x[1] - x[0]; }, 0); }
  function doneSecs(slots, t) { return (slots || []).reduce(function (n, x) { return n + Math.max(0, Math.min(t, x[1]) - x[0]); }, 0); }
  function slotsOn(by, d) { return wd(d) > 5 || offReason(d) ? [] : by[wd(d)] || []; }

  // il mese in corso: tutto quello che serve per contare al secondo
  function model(pay, rows, now) {
    var by = slotsByDay(rows), y = now.getFullYear(), m = now.getMonth();
    var start = new Date(y, m, 1), end = new Date(y, m + 1, 1), n = new Date(y, m + 1, 0).getDate();
    var total = 0, before = 0, days = [];
    for (var i = 1; i <= n; i++) {
      var d = new Date(y, m, i), s = daySecs(slotsOn(by, d));
      if (s) days.push(i);
      total += s;
      if (i < now.getDate()) before += s;
    }
    return { pay: pay, by: by, total: total, before: before, days: days, start: start, end: end, day: now.getDate(),
      schoolRate: total ? pay / (total / 3600) : 0, alwaysRate: pay / ((end - start) / 3600000) };
  }
  function at(M, now) {
    var t = daySecOf(now), today = slotsOn(M.by, now), done = doneSecs(today, t);
    return {
      // mese senza lezioni (estate): lo stipendio c'è tutto, fermo
      school: M.total ? M.pay * (M.before + done) / M.total : M.pay,
      schoolToday: M.total ? M.pay * done / M.total : 0,
      today: M.total ? M.pay * daySecs(today) / M.total : 0,
      always: M.pay * (now - M.start) / (M.end - M.start),
      alwaysToday: M.alwaysRate * t / 3600,
      inLesson: today.some(function (x) { return t >= x[0] && t < x[1]; }),
      next: today.filter(function (x) { return x[0] > t; })[0],
      over: today.length && t >= today[today.length - 1][1] ? today[today.length - 1][1] : null,
      off: wd(now) > 5 ? "weekend" : offReason(now),
      lessonsToday: today.length > 0
    };
  }

  /* ---------- Cifre che scorrono: centesimi grandi, decimi di centesimo piccoli ---------- */
  function meter(h) {
    var el = h("span", { class: "pc-meter", role: "text" }), cells = [];
    function set(v) {
      var txt = "€" + v.toLocaleString("en-GB", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
      el.setAttribute("aria-label", eur(v));
      var dot = txt.indexOf(".");
      if (cells.length !== txt.length) {
        el.textContent = ""; cells = [];
        for (var i = 0; i < txt.length; i++) {
          var c = h("span", { class: "pc-d" + (i > dot + 2 ? " pc-small" : "") + (/[0-9]/.test(txt[i]) ? "" : " pc-sep"), "aria-hidden": "true", text: txt[i] });
          cells.push(c); el.appendChild(c);
        }
        return;
      }
      for (var j = 0; j < txt.length; j++) {
        if (cells[j].textContent === txt[j]) continue;
        cells[j].textContent = txt[j];
        cells[j].classList.remove("pc-roll"); void cells[j].offsetWidth; cells[j].classList.add("pc-roll");
      }
    }
    return { el: el, set: set };
  }

  function rain(card) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var box = document.createElement("div");
    box.className = "pg-rain"; box.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 18; i++) {
      var c = document.createElement("span");
      c.textContent = i % 3 ? "🪙" : "✨";
      c.style.left = (4 + Math.random() * 92) + "%";
      c.style.animationDelay = (Math.random() * 1.2).toFixed(2) + "s";
      c.style.fontSize = (16 + Math.random() * 14).toFixed(0) + "px";
      box.appendChild(c);
    }
    card.appendChild(box);
    setTimeout(function () { box.remove(); }, 4200);
  }

  var OFF_TEXT = { weekend: "Paused · weekend", immacolata: "Paused · Ponte dell'Immacolata", christmas: "Paused · Christmas holidays", easter: "Paused · Easter holidays", holiday: "Paused · day off", summer: "Paused · no lessons" };

  window.NovaulaPaga = function (box, x) {
    var h = x.h, stopped = false, tick = null, M = null, rows = null, rained = false;
    // due riquadri sempre visti insieme: «At school» e «Always on» (Nero, 9/12/2026: tutti i contatori, sempre)
    function makeCard(kind) {
      var c = { kind: kind, mtr: meter(h) };
      c.eyebrow = h("p", { class: "pg-eyebrow" }); c.title = h("p", { class: "pg-title" }); c.state = h("span", { class: "pc-state" });
      c.sub = h("p", { class: "pc-sub" }); c.bar = h("i"); c.rate = h("p", { class: "pc-rate" });
      c.icon = h("span", { class: "pg-pig", text: kind === "school" ? "🏫" : "🌍" });
      c.coins = kind === "school" ? h("div", { class: "pg-coins" }) : null;
      c.el = h("section", { class: "pg-card", "aria-label": kind === "school" ? "At school wage counter" : "Always-on wage counter", "aria-live": "off" },
        h("div", { class: "pg-top" },
          h("div", { class: "pg-jar", "aria-hidden": "true" }, h("span", { class: "pg-drop", text: "🪙" }), c.icon),
          h("div", { class: "pg-head" }, c.eyebrow, c.title, c.state)),
        c.mtr.el, c.sub,
        h("div", { class: "pg-month" }, h("div", { class: "pg-bar", "aria-hidden": "true" }, c.bar), c.coins, c.rate));
      return c;
    }
    var school = makeCard("school"), always = makeCard("always");
    var pair = h("div", { class: "pg-pair" }, school.el, always.el);
    box.appendChild(pair);

    function paint(changed) {
      if (stopped || !M) return;
      var now = new Date();
      if (now >= M.end || now.getDate() !== M.day) { M = model(M.pay, rows, now); changed = true; } // giorno o mese nuovo
      var A = at(M, now), c = school;
      // «At school»: oro nuovo mentre sale, oro di sempre con il riflesso quando è fermo
      c.el.className = "pg-card " + (A.inLesson ? "pg-live" : "pg-still");
      c.mtr.set(A.school);
      c.eyebrow.textContent = "At school · " + MONTHS[now.getMonth()];
      c.title.textContent = A.over && A.lessonsToday ? CHEERS[now.getDate() % CHEERS.length] : "Paid by the lesson hour";
      c.state.className = "pc-state" + (A.inLesson ? " on" : "");
      c.state.textContent = A.inLesson ? "● Teaching now, coins coming in" : A.off ? OFF_TEXT[A.off] : A.next ? "Paused · next lesson at " + hm(A.next[0]) : A.over ? "Paused · school's out since " + hm(A.over) : "Paused · no lessons today";
      c.sub.textContent = A.lessonsToday ? "Today +" + eur(A.schoolToday) + (A.schoolToday < A.today ? " of " + eur(A.today) : "") + " · " + hours(daySecs(slotsOn(M.by, now))) + " of lessons" : "Month pay " + eur(M.pay);
      c.bar.style.width = Math.min(100, A.school / M.pay * 100).toFixed(3) + "%";
      c.rate.textContent = M.total ? eur(M.schoolRate) + " an hour of lessons · " + hours(M.total) + " of lessons in " + MONTHS[now.getMonth()] : "No lessons this month: the full pay is already counted";
      if (changed || c.coins.children.length !== M.days.length) {
        c.coins.textContent = "";
        M.days.forEach(function (d) { c.coins.appendChild(h("span", { class: "pg-coin" + (d < now.getDate() ? " in" : d === now.getDate() && A.over ? " in today" : ""), title: d + " " + MONTHS[now.getMonth()] })); });
      }
      if (A.over && A.lessonsToday && !rained) {
        rained = true;
        var key = "novaula-paga-vista-" + iso(now);
        if (!store(key)) { store(key, "1"); rain(c.el); }
      }
      // «Always on»: verde notte, non si ferma mai
      c = always;
      c.el.className = "pg-card pg-night";
      c.mtr.set(A.always);
      c.eyebrow.textContent = "Always on · " + MONTHS[now.getMonth()];
      c.title.textContent = "Paid round the clock";
      c.state.className = "pc-state on";
      c.state.textContent = "● Running, holidays too";
      c.sub.textContent = "Today +" + eur(A.alwaysToday) + " · month pay " + eur(M.pay);
      c.bar.style.width = Math.min(100, A.always / M.pay * 100).toFixed(3) + "%";
      c.rate.textContent = eur(M.alwaysRate) + " an hour, round the clock · " + eur(M.alwaysRate * 24) + " a day";
    }
    function loop() {
      clearTimeout(tick);
      if (stopped) return;
      if (document.visibilityState === "visible") paint(false);
      tick = setTimeout(loop, 1000 - (Date.now() % 1000) + 5);
    }
    function onVis() { if (document.visibilityState === "visible") paint(false); }
    document.addEventListener("visibilitychange", onVis);
    Promise.all([monthlyPay(x.sb), window.NovaulaOrarioData ? window.NovaulaOrarioData.load(x.sb) : []]).then(function (r) {
      if (stopped) return;
      rows = r[1]; M = model(r[0], rows, new Date());
      paint(true); loop();
    }).catch(function () { pair.remove(); });
    return function () { stopped = true; clearTimeout(tick); document.removeEventListener("visibilitychange", onVis); };
  };
  window.NovaulaPaga.offReason = offReason; // per prove dalla console
})();
