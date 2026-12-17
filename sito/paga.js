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
   - «Today» (oro): la paga del giorno (stipendio / giorni lun–ven del mese, festivi feriali compresi, come la
     notifica), che sale dalla prima all'ultima lezione; poi la pioggia di monete e il salvadanaio del mese.
   I tre contatori stanno in un solo riquadro, il pulsante ↻ passa al prossimo (Nero, 17/12/2026). Ognuno ha il suo
   interruttore (Nero, 17/12/2026: «switchable and always on»), ricordato sul dispositivo.
   Fuori da home e Area docente i contatori accesi restano in una piccola barra fissa in basso a destra («dock»),
   con un suo interruttore «On every page» e una × per toglierla al volo (per esempio prima di proiettare alla LIM).
   app.js chiama window.NovaulaPaga(contenitore, aiuti) -> funzione di chiusura, e window.NovaulaPaga.dock(aiuti)
   a ogni cambio di pagina. */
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
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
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
    var total = 0, before = 0, days = [], wdays = [];
    for (var i = 1; i <= n; i++) {
      var d = new Date(y, m, i), s = daySecs(slotsOn(by, d));
      if (wd(d) <= 5) wdays.push(i); // paga del giorno: lun–ven, festivi feriali compresi (come la notifica)
      if (s) days.push(i);
      total += s;
      if (i < now.getDate()) before += s;
    }
    return { pay: pay, by: by, total: total, before: before, days: days, wdays: wdays, daily: pay / wdays.length,
      wdBefore: wdays.filter(function (i) { return i < now.getDate(); }).length, start: start, end: end, day: now.getDate(),
      schoolRate: total ? pay / (total / 3600) : 0, alwaysRate: pay / ((end - start) / 3600000) };
  }
  function at(M, now) {
    var t = daySecOf(now), today = slotsOn(M.by, now), done = doneSecs(today, t);
    // «Today»: la paga del giorno (stipendio / giorni lun–ven del mese) matura dalla prima all'ultima lezione
    var weekday = wd(now) <= 5, raw = weekday ? M.by[wd(now)] || [] : [];
    var s0 = raw.length ? raw[0][0] : 8 * 3600, s1 = raw.length ? raw[raw.length - 1][1] : 14 * 3600;
    var frac = weekday ? Math.max(0, Math.min(1, (t - s0) / (s1 - s0))) : 0;
    return {
      day: M.daily * frac, dayFrac: frac, dayFrom: s0, dayTo: s1, weekday: weekday,
      dayLive: weekday && t >= s0 && t < s1, dayDone: weekday && t >= s1,
      dayMonth: M.daily * (M.wdBefore + frac),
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

  /* ---------- Interruttori: quali contatori sono accesi e quale si vede (sul dispositivo) ---------- */
  var KINDS = ["today", "school", "always"];
  var NAMES = { today: "📅 Today", school: "🏫 At school", always: "🌍 Always on" };
  var PREF_KEY = "novaula-paga-on";
  function prefs() {
    var p = {}; try { p = JSON.parse(store(PREF_KEY) || "{}") || {}; } catch (e) { p = {}; }
    var o = { today: p.today !== false, school: p.school !== false, always: p.always !== false, dock: p.dock !== false };
    o.on = KINDS.filter(function (k) { return o[k]; });
    o.show = o.on.indexOf(p.show) >= 0 ? p.show : o.on[0] || null; // il contatore nel riquadro
    return o;
  }
  function savePrefs(o) { store(PREF_KEY, JSON.stringify({ today: o.today, school: o.school, always: o.always, dock: o.dock, show: o.show })); }
  function changed() { prefSubs.forEach(function (fn) { fn(); }); paintAll(true); refreshDock(); }
  function setPref(k, v) { var p = prefs(); p[k] = !!v; if (v && KINDS.indexOf(k) >= 0) p.show = k; savePrefs(p); changed(); }
  function nextCounter() {
    var p = prefs(); if (p.on.length < 2) return;
    p.show = p.on[(p.on.indexOf(p.show) + 1) % p.on.length]; savePrefs(p); changed();
  }

  /* ---------- Motore unico: stipendio e orario caricati una volta, un solo tic al secondo ---------- */
  var M = null, rows = null, loading = null, views = [], prefSubs = [], tick = null, cardViews = 0;
  function ensure(sb) {
    if (!loading) loading = Promise.all([monthlyPay(sb), window.NovaulaOrarioData ? window.NovaulaOrarioData.load(sb).catch(function () { return []; }) : []]).then(function (r) {
      rows = r[1]; M = model(r[0], rows, new Date());
    });
    return loading;
  }
  function paintAll(changed) {
    if (!M) return;
    var now = new Date();
    if (now >= M.end || now.getDate() !== M.day) { M = model(M.pay, rows, now); changed = true; } // giorno o mese nuovo
    var A = at(M, now);
    views.forEach(function (fn) { fn(changed, A, now); });
  }
  function loop() {
    clearTimeout(tick); tick = null;
    if (!views.length) return;
    if (document.visibilityState === "visible") paintAll(false);
    tick = setTimeout(loop, 1000 - (Date.now() % 1000) + 5);
  }
  function addView(fn) { views.push(fn); if (!tick) loop(); return function () { views = views.filter(function (v) { return v !== fn; }); }; }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") paintAll(false); });

  function switchBtn(h, label, key) {
    var b = h("button", { class: "pg-sw", type: "button", role: "switch" }, h("span", { class: "pg-knob", "aria-hidden": "true" }), h("span", { text: label }));
    b.addEventListener("click", function () { setPref(key, !prefs()[key]); });
    return { el: b, sync: function (p) { b.setAttribute("aria-checked", p[key] ? "true" : "false"); } };
  }
  // classe e cifra di ogni contatore, uguali nel riquadro e nel dock
  function look(kind, A) {
    if (kind === "today") return { cls: A.dayLive ? "pg-live" : "pg-still", v: A.day };
    if (kind === "school") return { cls: A.inLesson ? "pg-live" : "pg-still", v: A.school };
    return { cls: "pg-night", v: A.always };
  }

  /* ---------- Il riquadro grande (home e Area docente): un contatore alla volta, ↻ passa al prossimo ---------- */
  window.NovaulaPaga = function (box, x) {
    var h = x.h, rained = false, stopped = false;
    function makeCard(kind) {
      var c = { kind: kind, mtr: meter(h) };
      c.eyebrow = h("p", { class: "pg-eyebrow" }); c.title = h("p", { class: "pg-title" }); c.state = h("span", { class: "pc-state" });
      c.sub = h("p", { class: "pc-sub" }); c.bar = h("i"); c.rate = h("p", { class: "pc-rate" });
      c.icon = h("span", { class: "pg-pig", text: kind === "today" ? "🐷" : kind === "school" ? "🏫" : "🌍" });
      c.coins = kind !== "always" ? h("div", { class: "pg-coins" }) : null;
      c.next = h("button", { class: "pg-next", type: "button", text: "↻" });
      c.next.addEventListener("click", nextCounter);
      c.el = h("section", { class: "pg-card", "aria-label": NAMES[kind].slice(3) + " wage counter", "aria-live": "off" },
        h("div", { class: "pg-top" },
          h("div", { class: "pg-jar", "aria-hidden": "true" }, h("span", { class: "pg-drop", text: "🪙" }), c.icon),
          h("div", { class: "pg-head" }, c.eyebrow, c.title, c.state), c.next),
        c.mtr.el, c.sub,
        h("div", { class: "pg-month" }, h("div", { class: "pg-bar", "aria-hidden": "true" }, c.bar), c.coins, c.rate));
      return c;
    }
    var cards = {}; KINDS.forEach(function (k) { cards[k] = makeCard(k); });
    var sws = KINDS.map(function (k) { return switchBtn(h, NAMES[k], k); }).concat([switchBtn(h, "📌 On every page", "dock")]);
    var bar = h("div", { class: "pg-switches", role: "group", "aria-label": "Money counters" },
      h("span", { class: "pg-sw-label", text: "Money counters" }), sws.map(function (s) { return s.el; }));
    var slot = h("div", { class: "pg-slot" }, KINDS.map(function (k) { return cards[k].el; }));
    var wrap = h("div", { class: "pg-wrap" }, bar, slot);
    box.appendChild(wrap);

    var ready = false;
    function syncPrefs() {
      var p = prefs();
      sws.forEach(function (s) { s.sync(p); });
      KINDS.forEach(function (k) {
        var c = cards[k], nx = p.on[(p.on.indexOf(k) + 1) % p.on.length];
        c.el.hidden = p.show !== k;
        c.next.hidden = p.on.length < 2;
        c.next.setAttribute("aria-label", "Show " + (nx ? NAMES[nx].slice(3) : "") + " counter");
        c.next.title = nx ? "Next: " + NAMES[nx] : "";
      });
      slot.hidden = !ready || !p.show;
      return p;
    }
    function coins(c, list, now, todayIn) {
      c.coins.textContent = "";
      list.forEach(function (d) { c.coins.appendChild(h("span", { class: "pg-coin" + (d < now.getDate() ? " in" : d === now.getDate() && todayIn ? " in today" : ""), title: d + " " + MONTHS[now.getMonth()] })); });
    }
    function view(changed, A, now) {
      if (stopped || !A) return;
      var p = syncPrefs(), c = cards[p.show];
      if (!c) return;
      c.el.className = "pg-card " + look(p.show, A).cls;
      c.mtr.set(look(p.show, A).v);
      if (p.show === "today") {
        // «Today»: la paga del giorno, come il riquadro dorato di fine giornata, ma sale durante la giornata
        var left = M.wdays.length - M.wdBefore - (A.dayDone ? 1 : 0);
        c.eyebrow.textContent = "Today · " + DAYS[now.getDay()] + " " + now.getDate() + " " + MONTHS[now.getMonth()];
        c.title.textContent = A.dayDone ? CHEERS[now.getDate() % CHEERS.length] : "Today's pay";
        c.state.className = "pc-state" + (A.dayLive ? " on" : "");
        c.state.textContent = !A.weekday ? "Paused · weekend, no daily pay" : A.dayLive ? "● Earning now, until " + hm(A.dayTo) : A.dayDone ? "Done · school's out since " + hm(A.dayTo) : "Paused · starts at " + hm(A.dayFrom);
        c.sub.textContent = "Daily pay " + eur(M.daily) + " · " + MONTHS[now.getMonth()] + " so far " + eur(A.dayMonth) + " of " + eur(M.pay);
        c.bar.style.width = (A.dayFrac * 100).toFixed(3) + "%";
        c.rate.textContent = left > 0 ? left + (left === 1 ? " working day to go" : " working days to go") + " in " + MONTHS[now.getMonth()] : "Full month earned! 🎉";
        if (changed || c.coins.children.length !== M.wdays.length) coins(c, M.wdays, now, A.dayDone);
        if (A.dayDone && !rained) {
          rained = true;
          var key = "novaula-paga-vista-" + iso(now);
          if (!store(key)) { store(key, "1"); rain(c.el); }
        }
      } else if (p.show === "school") {
        // «At school»: oro nuovo mentre sale, oro di sempre con il riflesso quando è fermo
        c.eyebrow.textContent = "At school · " + MONTHS[now.getMonth()];
        c.title.textContent = A.over && A.lessonsToday ? CHEERS[now.getDate() % CHEERS.length] : "Paid by the lesson hour";
        c.state.className = "pc-state" + (A.inLesson ? " on" : "");
        c.state.textContent = A.inLesson ? "● Teaching now, coins coming in" : A.off ? OFF_TEXT[A.off] : A.next ? "Paused · next lesson at " + hm(A.next[0]) : A.over ? "Paused · school's out since " + hm(A.over) : "Paused · no lessons today";
        c.sub.textContent = A.lessonsToday ? "Today +" + eur(A.schoolToday) + (A.schoolToday < A.today ? " of " + eur(A.today) : "") + " · " + hours(daySecs(slotsOn(M.by, now))) + " of lessons" : "Month pay " + eur(M.pay);
        c.bar.style.width = Math.min(100, A.school / M.pay * 100).toFixed(3) + "%";
        c.rate.textContent = M.total ? eur(M.schoolRate) + " an hour of lessons · " + hours(M.total) + " of lessons in " + MONTHS[now.getMonth()] : "No lessons this month: the full pay is already counted";
        if (changed || c.coins.children.length !== M.days.length) coins(c, M.days, now, A.over);
      } else {
        // «Always on»: verde notte, non si ferma mai
        c.eyebrow.textContent = "Always on · " + MONTHS[now.getMonth()];
        c.title.textContent = "Paid round the clock";
        c.state.className = "pc-state on";
        c.state.textContent = "● Running, holidays too";
        c.sub.textContent = "Today +" + eur(A.alwaysToday) + " · month pay " + eur(M.pay);
        c.bar.style.width = Math.min(100, A.always / M.pay * 100).toFixed(3) + "%";
        c.rate.textContent = eur(M.alwaysRate) + " an hour, round the clock · " + eur(M.alwaysRate * 24) + " a day";
      }
    }
    syncPrefs(); // il riquadro resta nascosto finché non arrivano i conti
    prefSubs.push(syncPrefs);
    var off = null;
    cardViews++; refreshDock();
    ensure(x.sb).then(function () { if (stopped) return; ready = true; off = addView(view); paintAll(true); }).catch(function () { wrap.remove(); });
    return function () {
      if (stopped) return; stopped = true; if (off) off();
      prefSubs = prefSubs.filter(function (f) { return f !== syncPrefs; });
      cardViews--; refreshDock();
    };
  };

  /* ---------- Il dock: il contatore scelto su ogni altra pagina (tocco = prossimo) ---------- */
  var dock = null, dockCtx = null, dockOff = null;
  function refreshDock() {
    if (!dock) return;
    var p = prefs(), show = dockCtx && dockCtx.teacher && p.dock && p.show && !cardViews;
    dock.hidden = !show;
    if (show && !dockOff) {
      ensure(dockCtx.sb).then(function () { if (!dockOff && !dock.hidden) { dockOff = addView(paintDock); paintAll(true); } }).catch(function () {});
    } else if (!show && dockOff) { dockOff(); dockOff = null; }
  }
  function paintDock(changed, A) {
    if (!A || !dock) return;
    var p = prefs(); if (!p.show) return;
    var L = look(p.show, A);
    dock.chip.className = "pg-chip " + L.cls;
    dock.icon.textContent = NAMES[p.show].slice(0, 2);
    dock.chip.title = NAMES[p.show].slice(3) + (p.on.length > 1 ? " · tap for the next counter" : "");
    dock.mtr.set(L.v);
  }
  window.NovaulaPaga.dock = function (x) {
    dockCtx = x;
    if (!dock && x.teacher) {
      var h = x.h, mtr = meter(h), icon = h("span", { "aria-hidden": "true" });
      var chip = h("button", { class: "pg-chip pg-still", type: "button" }, icon, mtr.el);
      chip.addEventListener("click", nextCounter);
      var close = h("button", { class: "pg-dock-x", type: "button", "aria-label": "Hide the money counters on other pages", title: "Hide on other pages (turn back on from the home page)", text: "×" });
      close.addEventListener("click", function () { setPref("dock", false); });
      dock = h("aside", { class: "pg-dock", "aria-label": "Money counters" }, chip, close);
      dock.chip = chip; dock.icon = icon; dock.mtr = mtr;
      dock.hidden = true;
      document.body.appendChild(dock);
    }
    refreshDock();
  };
  window.NovaulaPaga.offReason = offReason; // per prove dalla console
})();
