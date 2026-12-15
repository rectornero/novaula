/* Novaula · Attrezzi di bordo del metodo Orizzonti: strumenti pratici per chi impara guidando la classe.

   Primo attrezzo: «Turno di insegnamento». Chi ha scoperto qualcosa prepara il suo turno in quattro passi
   (il gancio, l'idea, provate voi, la domanda che resta), con i minuti di ognuno, poi lo porta sulla LIM:
   a tutto schermo, un passo alla volta, con il suo timer. La scaletta si può anche stampare.

   Niente dati personali: nessun nome, nessun voto. I turni restano solo su questo dispositivo (localStorage)
   e non vanno mai online. Il file viene chiamato da orizzonti.js (scheda Orizzonte, indirizzo #/c/<classe>/orizzonte/turno). */
(function () {
  "use strict";

  var x = null; // aiuti da orizzonti.js (h, toast, notice, confirmBtn, classParts, datiPersonali…)

  var PASSI = [
    { k: "gancio", ico: "🪝", nome: "Il gancio", quota: 0.15,
      domanda: "Come accendi la curiosità nei primi minuti?",
      aiuto: "Una domanda strana, un oggetto, un mistero, una piccola sfida. Niente definizioni all'inizio: prima la voglia di sapere.",
      esempio: "Mostro 5 carte con dei puntini e dico: con queste conto fino a 31. Chi indovina come?" },
    { k: "idea", ico: "💡", nome: "L'idea", quota: 0.3,
      domanda: "Se la classe ricorda una sola cosa, quale?",
      aiuto: "Scrivila in una frase sola. Poi pensa a come la mostri: un disegno alla lavagna, un esempio, una demo dal vivo.",
      esempio: "Ogni carta vale il doppio di quella prima. Girata conta, coperta no: è così che il computer scrive i numeri con 0 e 1." },
    { k: "prova", ico: "🛠️", nome: "Provate voi", quota: 0.4,
      domanda: "Cosa fa la classe con l'idea, con le proprie mani?",
      aiuto: "Un'attività breve, da soli o a coppie: costruire, risolvere, provare a rompere. Tu giri tra i banchi e aiuti.",
      esempio: "A coppie: scrivete in binario il numero delle vostre scarpe. Chi finisce prova con 100 (servono 7 carte)." },
    { k: "resta", ico: "🧭", nome: "La domanda che resta", quota: 0.15,
      domanda: "Come capisci se l'idea è arrivata? E dove porta dopo?",
      aiuto: "Una domanda di controllo che si risponde in dieci secondi, e una che apre un orizzonte nuovo per chi vuole andare oltre.",
      esempio: "Quanto fa 11111? E con 8 carte, fin dove si arriva? Perché proprio lì?" }
  ];
  var DURATE = [10, 15, 20, 30, 45, 60];
  var PRIMA = [
    "Ho spiegato l'idea a voce a un compagno, in un minuto.",
    "So cosa scrivo o disegno alla lavagna.",
    "Ho provato io per primo l'attività di «Provate voi»: funziona.",
    "Se qualcuno chiede una cosa che non so, rispondo: «Non lo so: lo scopriamo insieme».",
    "Ho deciso con il prof quando fare il turno."
  ];
  var ESEMPIO = {
    titolo: "Contare in binario con le carte",
    durata: 20,
    serve: "5 cartoncini per coppia con 1, 2, 4, 8, 16 puntini; la lavagna.",
    fonti: "La pagina «Contare in binario con le carte» della Biblioteca; https://it.wikipedia.org/wiki/Sistema_numerico_binario",
    testi: PASSI.map(function (p) { return p.esempio; })
  };

  /* ---------- Dati: solo su questo dispositivo ---------- */
  var KEY = "novaula-turni";
  function tutti() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function salvaTutti(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function turni(cid) { return tutti().filter(function (t) { return t.cid === cid; }).sort(function (a, b) { return a.updated < b.updated ? 1 : -1; }); }
  function uno(id) { return tutti().filter(function (t) { return t.id === id; })[0] || null; }
  function salva(t) {
    t.updated = new Date().toISOString();
    var a = tutti().filter(function (o) { return o.id !== t.id; }); a.push(t); salvaTutti(a);
  }
  function togli(id) { salvaTutti(tutti().filter(function (t) { return t.id !== id; })); }
  function uid() { return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2); }
  function dividi(durata) {
    var m = PASSI.map(function (p) { return Math.max(1, Math.round(durata * p.quota)); });
    var diff = durata - m.reduce(function (s, v) { return s + v; }, 0);
    m[2] = Math.max(1, m[2] + diff);
    return m;
  }
  function nuovo(cid, da) {
    var d = da || {};
    var durata = d.durata || 20, min = dividi(durata);
    return { id: uid(), cid: cid, titolo: d.titolo || "", durata: durata, serve: d.serve || "", fonti: d.fonti || "",
      passi: PASSI.map(function (p, i) { return { min: min[i], testo: (d.testi || [])[i] || "" }; }), fatto: [], updated: new Date().toISOString() };
  }
  function somma(t) { return t.passi.reduce(function (s, p) { return s + (+p.min || 0); }, 0); }
  function clock(sec) { var neg = sec < 0; sec = Math.abs(Math.round(sec)); return (neg ? "+" : "") + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); }
  function base(c) { return "#/c/" + c.id + "/orizzonte/turno"; }

  /* =====================================================================
     Riquadro «Attrezzi di bordo» nella scheda Orizzonte
     ===================================================================== */
  function riquadro(c, aiuti) {
    x = aiuti;
    var h = x.h;
    return h("section", { class: "at-shelf", "aria-label": "Attrezzi di bordo" },
      h("h2", { class: "oz-h", text: "Attrezzi di bordo" }),
      h("div", { class: "at-tools" }, list(c).map(function (a) {
        return h("a", { class: "at-tool", href: a.href },
          h("span", { class: "at-tool-ico", "aria-hidden": "true", text: a.ico }),
          a.badge ? h("span", { class: "at-tool-k", text: a.badge + " su questo dispositivo" }) : null,
          h("h3", { text: a.title }),
          h("p", { text: a.line }),
          h("span", { class: "at-go", text: "Apri →" }));
      })));
  }

  /* =====================================================================
     Pagina del Turno di insegnamento
     ===================================================================== */
  function pagina(c, box, sub, aiuti) {
    x = aiuti;
    if (/^rotta/.test(sub || "")) return rottaPagina(c, box, sub);
    if (/^kit/.test(sub || "")) return kitPagina(c, box);
    var id = (sub || "").split("~")[1];
    if (id) { var t = uno(id); if (t && t.cid === c.id) return editor(c, box, t); }
    return elenco(c, box);
  }

  function elenco(c, box) {
    var h = x.h, lista = turni(c.id);
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/orizzonte", text: "← Orizzonte" }));
    box.appendChild(h("section", { class: "oz-hero at-hero" },
      h("p", { class: "oz-eyebrow", text: "Attrezzi di bordo · " + x.classParts(c)[0] }),
      h("h2", { class: "oz-motto", text: "Oggi la classe la prendi tu." }),
      h("p", { class: "oz-lede", text: "Hai scoperto qualcosa che vale la pena condividere? Preparalo in quattro passi: il gancio, l'idea, provate voi, la domanda che resta. Poi aprilo sulla LIM e guida tu, con il tempo sotto controllo." })));

    box.appendChild(h("section", { class: "at-steps", "aria-label": "I quattro passi" }, PASSI.map(function (p, i) {
      return h("div", { class: "oz-moment at-step-card" },
        h("span", { class: "oz-ico", "aria-hidden": "true", text: p.ico }),
        h("h3", { text: (i + 1) + ". " + p.nome }),
        h("p", { text: p.aiuto }));
    })));

    var row = h("div", { class: "oz-h-row" },
      h("h2", { class: "oz-h", text: lista.length ? "I tuoi turni" : "Il tuo primo turno" }),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn primary", onclick: function () { var t = nuovo(c.id); salva(t); location.hash = base(c) + "~" + t.id; } }, "＋ Nuovo turno"),
        h("button", { type: "button", class: "btn", onclick: function () { var t = nuovo(c.id, ESEMPIO); salva(t); location.hash = base(c) + "~" + t.id; } }, "Parti da un esempio")));
    box.appendChild(row);

    if (!lista.length) box.appendChild(h("p", { class: "empty", text: "Ancora nessun turno su questo dispositivo. Inizia da zero o da un esempio già pronto da modificare." }));
    else box.appendChild(h("div", { class: "oz-grid" }, lista.map(function (t) {
      var pieni = t.passi.filter(function (p) { return p.testo.trim(); }).length;
      return h("article", { class: "card at-card" },
        h("p", { class: "oz-diary-k" }, h("span", { class: "oz-tag", text: somma(t) + " min" }), h("span", { text: pieni + " passi su 4 · " + x.fmtDate(t.updated) })),
        h("h3", { text: t.titolo || "Turno senza titolo" }),
        h("div", { class: "row" },
          h("a", { class: "btn", href: base(c) + "~" + t.id, text: "Modifica" }),
          h("button", { type: "button", class: "btn primary", onclick: function () { lim(c, t); } }, "▶ Sulla LIM"),
          x.confirmBtn("Elimina", "btn link danger", async function () { togli(t.id); x.route(); })));
    })));
    box.appendChild(h("p", { class: "muted small at-note", text: "I turni restano solo su questo dispositivo: niente nomi, niente voti, nulla va online. Su un PC della scuola, eliminali quando hai finito." }));
  }

  function editor(c, box, t) {
    var h = x.h, msg = h("div"), totale = h("span", { class: "at-sum" });
    box.appendChild(h("a", { class: "back oz-back", href: base(c), text: "← I tuoi turni" }));

    function aggiorna() {
      var s = somma(t);
      totale.textContent = s === t.durata ? "Totale: " + s + " minuti ✓" : "Totale: " + s + " su " + t.durata + " minuti";
      totale.classList.toggle("off", s !== t.durata);
    }
    function salvaOra() {
      var w = x.datiPersonali([t.titolo, t.serve, t.fonti].concat(t.passi.map(function (p) { return p.testo; })).join("\n"));
      if (w) msg.replaceChildren(x.notice("err", w)); else msg.replaceChildren();
      salva(t); aggiorna();
      return !w;
    }

    var titolo = h("input", { type: "text", maxlength: 120, value: t.titolo, placeholder: "Es. Contare in binario con le carte", "aria-label": "Di cosa parla il turno" });
    titolo.addEventListener("input", function () { t.titolo = titolo.value; salvaOra(); });

    var minInputs = [];
    var durSel = h("div", { class: "at-dur", role: "group", "aria-label": "Quanto dura" }, DURATE.map(function (d) {
      return h("button", { type: "button", class: "btn" + (d === t.durata ? " on" : ""), "aria-pressed": String(d === t.durata), onclick: function () {
        t.durata = d; var m = dividi(d); t.passi.forEach(function (p, i) { p.min = m[i]; minInputs[i].value = m[i]; });
        Array.prototype.forEach.call(durSel.children, function (b) { var on = b.textContent === d + "'"; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
        salvaOra();
      } }, d + "'");
    }));

    var passi = PASSI.map(function (p, i) {
      var area = h("textarea", { rows: 3, maxlength: 1200, placeholder: "Per esempio: " + p.esempio });
      area.value = t.passi[i].testo;
      area.addEventListener("input", function () { t.passi[i].testo = area.value; salvaOra(); });
      var min = h("input", { type: "number", min: 1, max: 60, value: t.passi[i].min, "aria-label": "Minuti per " + p.nome });
      min.addEventListener("input", function () { var v = Math.max(1, Math.min(60, parseInt(min.value, 10) || 1)); t.passi[i].min = v; salvaOra(); });
      minInputs.push(min);
      return h("section", { class: "card at-pass" },
        h("div", { class: "at-pass-head" },
          h("span", { class: "at-pass-ico", "aria-hidden": "true", text: p.ico }),
          h("div", null, h("h3", { text: (i + 1) + ". " + p.nome }), h("p", { class: "at-q", text: p.domanda })),
          h("label", { class: "at-min" }, min, h("span", { text: "min" }))),
        h("p", { class: "muted small", text: p.aiuto }),
        area);
    });

    var serve = h("textarea", { rows: 2, maxlength: 600, placeholder: "Es. cartoncini, un video di 2 minuti, il PC della LIM collegato…" });
    serve.value = t.serve; serve.addEventListener("input", function () { t.serve = serve.value; salvaOra(); });
    var fonti = h("textarea", { rows: 2, maxlength: 600, placeholder: "Una pagina della Biblioteca, un link https://, un libro, un video…" });
    fonti.value = t.fonti; fonti.addEventListener("input", function () { t.fonti = fonti.value; salvaOra(); });

    var check = h("ul", { class: "at-check" }, PRIMA.map(function (txt, i) {
      var cb = h("input", { type: "checkbox" }); cb.checked = (t.fatto || []).indexOf(i) >= 0;
      cb.addEventListener("change", function () {
        t.fatto = (t.fatto || []).filter(function (n) { return n !== i; }); if (cb.checked) t.fatto.push(i); salvaOra();
      });
      return h("li", null, h("label", null, cb, h("span", { text: txt })));
    }));

    box.appendChild(h("h2", { class: "oz-h", text: "Prepara il turno" }));
    box.appendChild(h("section", { class: "card at-top" },
      h("label", { class: "at-field" }, h("b", { text: "Di cosa parla?" }), titolo),
      h("div", { class: "at-field" }, h("b", { text: "Quanto dura?" }), durSel, h("p", { class: "muted small", text: "I minuti si dividono da soli tra i passi: poi cambiali come vuoi." }))));
    passi.forEach(function (p) { box.appendChild(p); });
    box.appendChild(h("section", { class: "card at-extra" },
      h("label", { class: "at-field" }, h("b", { text: "Cosa mi serve" }), serve),
      h("label", { class: "at-field" }, h("b", { text: "Da dove l'ho imparato" }), fonti)));
    box.appendChild(h("section", { class: "card at-before" },
      h("h3", { text: "Prima del turno" }),
      check));
    box.appendChild(h("div", { class: "at-bar" }, totale,
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", onclick: function () { if (salvaOra()) stampa(c, t); } }, h("span", { "aria-hidden": "true", text: "🖨️ " }), "Stampa la scaletta"),
        h("button", { type: "button", class: "btn primary", onclick: function () { if (salvaOra()) lim(c, t); } }, "▶ Avvia sulla LIM")),
      msg));
    box.appendChild(h("p", { class: "muted small at-note", text: "Si salva da solo, solo su questo dispositivo. Niente nomi: né il tuo né quelli dei compagni." }));
    aggiorna();
  }

  /* =====================================================================
     Sulla LIM: un passo alla volta, a tutto schermo, con il timer del passo.
     Lo stesso motore serve il Turno e la Rotta di oggi:
     piano = { kicker, titolo, passi: [{ ico, nome, min, testo, lista, azione }], fine: function (h, piano, minuti) -> nodo }
     ===================================================================== */
  var R = null; // stato del piano in corso
  function lim(c, t) {
    corri(c, {
      kicker: x.classParts(c)[0] + " · Turno di insegnamento",
      titolo: t.titolo || "Il mio turno",
      passi: PASSI.map(function (p, i) { return { ico: p.ico, nome: p.nome, min: +t.passi[i].min || 1, testo: t.passi[i].testo.trim(), vuoto: p.domanda }; }),
      fine: function (h, piano, usati) {
        return [
          h("p", { class: "at-big-ico", "aria-hidden": "true", text: "⚓" }),
          h("h2", { class: "at-lim-step", text: "Approdo: turno finito!" }),
          h("p", { class: "at-lim-text", text: usati ? "Ci avete messo circa " + usati + " minuti su " + totale(piano) + " previsti." : "Grazie per aver guidato la classe." }),
          h("div", { class: "at-stars" },
            h("div", null, h("span", { "aria-hidden": "true", text: "⭐" }), h("b", { text: "Una cosa che ha funzionato" })),
            h("div", null, h("span", { "aria-hidden": "true", text: "⭐" }), h("b", { text: "Un'altra cosa che ha funzionato" })),
            h("div", null, h("span", { "aria-hidden": "true", text: "🌱" }), h("b", { text: "Un desiderio per il prossimo turno" }))),
          h("p", { class: "at-lim-hint", text: "Due stelle e un desiderio, a voce, da chi vuole. Il turno è anche una prova: segnalo sul tuo quaderno." })];
      }
    });
  }
  function totale(piano) { return piano.passi.reduce(function (s, p) { return s + p.min; }, 0); }
  function corri(c, piano) {
    if (R) chiudi();
    var h = x.h;
    R = { c: c, P: piano, i: 0, left: piano.passi[0].min * 60, running: false, endAt: 0, tick: null, lock: null, audio: null, rang: false, start: 0, fine: false };
    var el = h("div", { class: "at-lim", role: "dialog", "aria-modal": "true", "aria-label": piano.kicker, style: "--cc:" + x.cc });
    R.el = el;
    R.keys = function (e) {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.key === "Escape" && !document.fullscreenElement) { chiudi(); return; }
      if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); play(); }
      else if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); vai(1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); vai(-1); }
    };
    R.hash = function () { chiudi(); };
    document.addEventListener("keydown", R.keys);
    window.addEventListener("hashchange", R.hash);
    document.body.appendChild(el);
    document.body.classList.add("at-open");
    disegna();
  }
  function chiudi() {
    if (!R) return;
    clearInterval(R.tick); rilascia();
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    document.removeEventListener("keydown", R.keys);
    window.removeEventListener("hashchange", R.hash);
    R.el.remove(); document.body.classList.remove("at-open");
    R = null;
  }
  function durata() { return R.P.passi[R.i].min * 60; }
  function rimasto() { return R.running ? (R.endAt - Date.now()) / 1000 : R.left; }
  function play() {
    if (R.fine) return;
    if (R.running) { R.left = rimasto(); R.running = false; clearInterval(R.tick); rilascia(); }
    else {
      try { R.audio = R.audio || new (window.AudioContext || window.webkitAudioContext)(); R.audio.resume(); } catch (e) {}
      if (!R.start) R.start = Date.now();
      R.endAt = Date.now() + R.left * 1000; R.running = true;
      clearInterval(R.tick); R.tick = setInterval(batti, 250);
      if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (l) { if (R) R.lock = l; }).catch(function () {});
    }
    disegna();
  }
  function rilascia() { if (R && R.lock) { R.lock.release().catch(function () {}); R.lock = null; } }
  function batti() {
    if (!R) return;
    if (R.running && rimasto() <= 0 && !R.rang) { R.rang = true; suona(); }
    var tm = R.el.querySelector(".at-time");
    if (tm) { var s = rimasto(); tm.textContent = clock(s); tm.classList.toggle("over", s < 0); }
    var bar = R.el.querySelector(".at-prog i");
    if (bar) bar.style.width = Math.min(100, 100 * (1 - Math.max(0, rimasto()) / durata())) + "%";
  }
  function suona() {
    var a = R.audio; if (!a) return;
    try {
      [0, .3, .6].forEach(function (d) {
        var o = a.createOscillator(), g = a.createGain(), s = a.currentTime + d;
        o.frequency.value = 660; o.connect(g); g.connect(a.destination);
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.3, s + .02); g.gain.exponentialRampToValueAtTime(0.0001, s + .25);
        o.start(s); o.stop(s + .3);
      });
    } catch (e) {}
  }
  function vai(d) {
    var n = R.i + d, N = R.P.passi.length;
    if (R.fine) { if (d < 0) { R.fine = false; n = N - 1; } else return; }
    if (n < 0) return;
    var era = R.running;
    clearInterval(R.tick); R.running = false; R.rang = false;
    if (n >= N) { R.fine = true; rilascia(); disegna(); return; }
    R.i = n; R.left = durata();
    if (era) { play(); return; }
    disegna();
  }
  function disegna() {
    var h = x.h, P = R.P, p = P.passi[R.i], N = P.passi.length;
    var head = h("header", { class: "at-lim-head" },
      h("div", { class: "at-lim-title" },
        h("p", { class: "at-lim-k", text: P.kicker }),
        h("h1", { text: P.titolo })),
      h("ol", { class: "at-dots" + (N > 5 ? " many" : ""), "aria-label": "Passi" }, P.passi.map(function (q, i) {
        return h("li", { class: (i < R.i || R.fine ? "done" : "") + (i === R.i && !R.fine ? " on" : ""), "aria-current": i === R.i && !R.fine ? "step" : null },
          h("button", { type: "button", "aria-label": "Vai al passo " + (i + 1) + ": " + q.nome, onclick: function () { R.fine = false; R.i = i; vai(0); } },
            h("span", { "aria-hidden": "true", text: q.ico }), h("span", { class: "at-dot-n", text: q.nome })));
      })),
      h("div", { class: "at-lim-win" },
        h("button", { type: "button", class: "at-round", title: "Schermo intero", "aria-label": "Schermo intero", text: "⛶", onclick: function () {
          if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
          else if (R.el.requestFullscreen) R.el.requestFullscreen().catch(function () {});
        } }),
        h("button", { type: "button", class: "at-round", title: "Chiudi", "aria-label": "Chiudi", text: "✕", onclick: chiudi })));

    var corpo;
    if (R.fine) {
      corpo = h("main", { class: "at-lim-body at-end" }, P.fine(h, P, R.start ? Math.round((Date.now() - R.start) / 60000) : 0));
    } else {
      corpo = h("main", { class: "at-lim-body" + (p.lista || p.azione ? " dense" : "") },
        h("p", { class: "at-lim-n", text: "Passo " + (R.i + 1) + " di " + N + (p.chi ? " · " + p.chi : "") }),
        h("h2", { class: "at-lim-step" }, h("span", { "aria-hidden": "true", text: p.ico + " " }), p.nome),
        p.testo ? h("p", { class: "at-lim-text", text: p.testo }) : h("p", { class: "at-lim-text muted", text: p.vuoto || "" }),
        p.lista ? h("ol", { class: "at-lim-list" }, p.lista.map(function (l) { return h("li", { text: l }); })) : null,
        p.azione ? p.azione(h) : null,
        h("div", { class: "at-clock" },
          h("p", { class: "at-time" + (rimasto() < 0 ? " over" : ""), text: clock(rimasto()) }),
          h("div", { class: "at-prog", "aria-hidden": "true" }, h("i", { style: "width:" + Math.min(100, 100 * (1 - Math.max(0, rimasto()) / durata())) + "%" }))));
    }
    var piede = h("footer", { class: "at-lim-foot" },
      h("button", { type: "button", class: "btn", disabled: R.i === 0 && !R.fine, onclick: function () { vai(-1); } }, "◀ Indietro"),
      R.fine ? h("button", { type: "button", class: "btn primary", onclick: chiudi }, "Chiudi") :
        h("button", { type: "button", class: "btn primary at-play", onclick: play }, R.running ? "⏸ Pausa" : (R.left < durata() ? "▶ Riprendi" : "▶ Via")),
      R.fine ? null : h("button", { type: "button", class: "btn", onclick: function () { vai(1); } }, R.i === N - 1 ? "Fine ⚓" : "Avanti ▶"),
      h("span", { class: "at-keys small", text: "Spazio = via/pausa · frecce = passi" }));
    R.el.replaceChildren(head, corpo, piede);
    var b = R.el.querySelector(".at-play"); if (b) b.focus();
  }


  /* =====================================================================
     ROTTA DI OGGI: modelli d'ora (50/60 minuti, due ore, senza computer…) da avviare sulla LIM
     ===================================================================== */
  var TAPPE = {
    rotta:    { ico: "🧭", nome: "Rotta", testo: "Scrivi nel diario cosa esplori oggi: una domanda, un passo, una cosa da costruire." },
    racconto: { ico: "🏮", nome: "Racconto di bordo", chi: "la guida", testo: "La guida racconta cosa ha trovato nel suo progetto. Non è una lezione: è un viaggio condiviso.",
      lista: ["Una domanda o un enigma", "Cosa ho trovato, con un esempio concreto", "Una domanda aperta che vi lascio: può diventare il vostro progetto"] },
    frontale: { ico: "🎙️", nome: "Lezione frontale", chi: "la guida o uno studente", testo: "Chi conosce bene un argomento lo spiega a tutti. Si ascolta, si prendono appunti, si fanno domande.",
      lista: ["Di cosa parliamo e a cosa ci serve", "Le idee, una alla volta, con esempi alla lavagna", "Domande: chi chiede aiuta tutta la classe"] },
    esplora:  { ico: "⛵", nome: "Esplorazione", flex: true, testo: "Ognuno sul proprio progetto, con la Biblioteca e gli attrezzi aperti.",
      lista: ["Bloccato? Scegli un passo più piccolo", "Ancora fermo? Chiedi a un compagno", "Poi alla guida, che risponde con una domanda"] },
    cerchio:  { ico: "💡", nome: "Cerchio di idee", testo: "Gruppi a caso. Ognuno racconta in un minuto dove è arrivato; gli altri regalano un'idea, una fonte, un aiuto.", cerchi: true },
    turno:    { ico: "🎤", nome: "Turno di insegnamento", chi: "uno studente", testo: "Chi ha scoperto qualcosa prende la classe. Il turno si avvia da Orizzonte → Turno di insegnamento." },
    vetrina:  { ico: "🖼️", nome: "Vetrina delle prove", flex: true, testo: "Chi vuole mostra cosa ha costruito o scoperto: una demo, una pagina, un oggetto. Ognuno fa una domanda a chi presenta." },
    punto:    { ico: "📍", nome: "Punto nave", testo: "Sul quaderno, il tuo foglio «Punto nave». Intanto la guida passa al banco per un colloquio di due minuti, a tu per tu.",
      lista: ["Dove sono rispetto al mio orizzonte", "La prova che porto", "Il voto che propongo, e perché", "Il prossimo passo"], giro: true },
    pausa:    { ico: "☕", nome: "Pausa", testo: "Alzatevi, respirate, guardate lontano." },
    diario:   { ico: "📓", nome: "Diario", testo: "Cosa ho imparato oggi? Qual è il prossimo passo, piccolo?" },
    rottaC:   { ico: "🧭", nome: "Rotta sul quaderno", testo: "Sul quaderno: la data, la domanda di oggi, il primo passo." },
    esploraC: { ico: "📖", nome: "Esplorazione su carta", flex: true, testo: "Quaderno, capitoli stampati, carte delle idee. Si scrive, si disegna, si prova a mano.",
      lista: ["Disegna lo schema di quello che stai capendo", "Prova a spiegarlo a voce a chi ti siede accanto", "Segna le domande da cercare quando avrai un computer"] },
    diarioC:  { ico: "📓", nome: "Diario sul quaderno", testo: "Sul quaderno: cosa ho imparato, il prossimo passo. Su Novaula si copia dopo, solo se vuoi." }
  };
  var MODELLI = [
    { id: "classica", base: 60, nome: "L'ora del viaggio", sotto: "La giornata tipo: rotta, esplorazione, cerchio, diario.", passi: [["rotta", 5], ["esplora", 40], ["cerchio", 10], ["diario", 5]] },
    { id: "frontale", base: 60, nome: "Con una lezione frontale", sotto: "Prima si ascolta chi spiega, poi ognuno riparte dal suo progetto.", passi: [["frontale", 25], ["rotta", 5], ["esplora", 25], ["diario", 5]] },
    { id: "racconto", base: 60, nome: "Con un Racconto di bordo", sotto: "La guida apre con quello che ha scoperto e lascia una domanda aperta.", passi: [["racconto", 12], ["rotta", 5], ["esplora", 28], ["cerchio", 10], ["diario", 5]] },
    { id: "turno", base: 60, nome: "Con un turno", sotto: "Uno studente prende la classe per spiegare una sua scoperta.", passi: [["rotta", 5], ["esplora", 30], ["turno", 20], ["diario", 5]] },
    { id: "vetrina", base: 60, nome: "Vetrina delle prove", sotto: "Chi è pronto mostra cosa ha costruito: una festa delle prove.", passi: [["rotta", 5], ["vetrina", 45], ["diario", 10]] },
    { id: "carta", base: 60, nome: "Senza computer", sotto: "Tutto su carta: quaderno, capitoli stampati, carte delle idee.", passi: [["rottaC", 5], ["esploraC", 35], ["cerchio", 10], ["diarioC", 10]] },
    { id: "punto", base: 60, nome: "Punto nave", sotto: "Voti in itinere senza giudizi: ognuno propone il suo, poi un colloquio al banco.", passi: [["rotta", 5], ["punto", 10], ["esplora", 40], ["diario", 5]] },
    { id: "lunga", base: 120, nome: "Due ore di viaggio", sotto: "Esplorazione lunga, con un cerchio e una pausa a metà.", passi: [["rotta", 5], ["esplora", 45], ["cerchio", 10], ["pausa", 10], ["esplora", 40], ["diario", 10]] },
    { id: "lunga-frontale", base: 120, nome: "Due ore con lezione frontale", sotto: "Si parte ascoltando, poi ognuno esplora a lungo.", passi: [["frontale", 30], ["rotta", 5], ["esplora", 45], ["pausa", 10], ["cerchio", 20], ["diario", 10]] },
    { id: "lunga-turno", base: 120, nome: "Due ore, racconto e turno", sotto: "Racconto di bordo in apertura, un turno di uno studente dopo la pausa.", passi: [["racconto", 12], ["rotta", 5], ["esplora", 53], ["pausa", 10], ["turno", 20], ["cerchio", 10], ["diario", 10]] },
    { id: "lunga-punto", base: 120, nome: "Due ore con Punto nave", sotto: "Esplorazione lunga; i colloqui del Punto nave si fanno al banco mentre tutti lavorano.", passi: [["rotta", 5], ["punto", 10], ["esplora", 45], ["pausa", 10], ["cerchio", 10], ["esplora", 30], ["diario", 10]] },
    { id: "lunga-carta", base: 120, nome: "Due ore senza computer", sotto: "Due ore su carta, con un cerchio di idee a metà.", passi: [["rottaC", 5], ["esploraC", 45], ["pausa", 10], ["cerchio", 15], ["esploraC", 35], ["diarioC", 10]] }
  ];
  var LUNGHEZZE = [50, 60, 100, 120];
  function rotteSalvate() { try { return JSON.parse(localStorage.getItem("novaula-rotte") || "{}"); } catch (e) { return {}; } }
  function salvaRotte(m) { try { localStorage.setItem("novaula-rotte", JSON.stringify(m)); } catch (e) {} }
  function lunghezza() { var v = +rotteSalvate()._L; return LUNGHEZZE.indexOf(v) >= 0 ? v : 60; }
  function adatta(m, L) {
    var passi = m.passi.map(function (p) { return { k: p[0], min: p[1], on: true, chi: TAPPE[p[0]].chi || "" }; });
    var diff = L - m.base, flex = passi.filter(function (p) { return TAPPE[p.k].flex; }), tot = flex.reduce(function (s, p) { return s + p.min; }, 0);
    var resto = diff;
    flex.forEach(function (p, i) { var d = i === flex.length - 1 ? resto : Math.round(diff * p.min / tot); p.min = Math.max(5, p.min + d); resto -= d; });
    return passi;
  }
  function pianoDi(m, L) { var sv = rotteSalvate()[m.id + "@" + L]; return sv && sv.length ? sv : adatta(m, L); }
  function modelliPer(L) { return MODELLI.filter(function (m) { return L > 60 ? m.base === 120 : m.base === 60; }); }

  function rottaPagina(c, box, sub) {
    var id = (sub || "").split("~")[1], m = MODELLI.filter(function (m) { return m.id === id; })[0];
    if (m) return rottaDettaglio(c, box, m);
    var h = x.h, L = lunghezza();
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/orizzonte", text: "← Orizzonte" }));
    box.appendChild(h("section", { class: "oz-hero at-hero" },
      h("p", { class: "oz-eyebrow", text: "Attrezzi di bordo · " + x.classParts(c)[0] }),
      h("h2", { class: "oz-motto", text: "La rotta di oggi." }),
      h("p", { class: "oz-lede", text: "Scegli come va l'ora: un modello pronto, da cambiare come vuole la classe. Poi avviala sulla LIM, una tappa alla volta, con il suo timer." })));
    box.appendChild(h("div", { class: "at-field at-len" }, h("b", { class: "at-len-k", text: "Quanto dura?" }),
      h("div", { class: "at-dur", role: "group", "aria-label": "Quanto dura" }, LUNGHEZZE.map(function (v) {
        return h("button", { type: "button", class: "btn" + (v === L ? " on" : ""), "aria-pressed": String(v === L), onclick: function () { var s = rotteSalvate(); s._L = v; salvaRotte(s); x.route(); } },
          v < 60 ? v + "'" : v === 60 ? "1 ora" : v === 100 ? "100'" : "2 ore");
      }))));
    box.appendChild(h("div", { class: "at-models" }, modelliPer(L).map(function (m) {
      var pp = pianoDi(m, L).filter(function (p) { return p.on; });
      return h("article", { class: "card at-model" },
        h("h3", { text: m.nome }),
        h("p", { class: "at-model-sub", text: m.sotto }),
        h("div", { class: "at-strip", "aria-label": "Tappe" }, pp.map(function (p) {
          return h("span", { class: "at-strip-s", style: "flex:" + p.min, title: TAPPE[p.k].nome + " · " + p.min + " min" }, h("i", { "aria-hidden": "true", text: TAPPE[p.k].ico }), h("small", { text: p.min + "'" }));
        })),
        h("div", { class: "row" },
          h("button", { type: "button", class: "btn primary", onclick: function () { avviaRotta(c, m, L); } }, "▶ Avvia sulla LIM"),
          h("a", { class: "btn", href: "#/c/" + c.id + "/orizzonte/rotta~" + m.id, text: "Cambia" })));
    })));
    box.appendChild(h("section", { class: "card at-punto-card" },
      h("span", { class: "at-pass-ico", "aria-hidden": "true", text: "📍" }),
      h("div", null, h("h3", { text: "Fogli «Punto nave»" }),
        h("p", { class: "small", text: "Per i voti in itinere senza giudizi: ognuno scrive dove è arrivato, la prova che porta e il voto che propone; poi un colloquio di due minuti al banco. Due fogli per pagina, da incollare sul quaderno. Novaula non salva nulla." })),
      h("button", { type: "button", class: "btn", onclick: function () { stampaPunto(c); } }, h("span", { "aria-hidden": "true", text: "🖨️ " }), "Stampa")));
    box.appendChild(h("p", { class: "muted small at-note", text: "Le modifiche restano su questo dispositivo, per ogni modello e durata. Nessun dato personale." }));
  }

  function rottaDettaglio(c, box, m) {
    var h = x.h, L = lunghezza(), passi = JSON.parse(JSON.stringify(pianoDi(m, L)));
    var tot = h("span", { class: "at-sum" }), lista = h("div", { class: "at-rows" });
    function salvaQui() { var s = rotteSalvate(); s[m.id + "@" + L] = passi; salvaRotte(s); }
    function conta() { var t = passi.reduce(function (s, p) { return s + (p.on ? +p.min : 0); }, 0); tot.textContent = t === L ? "Totale: " + t + " minuti ✓" : "Totale: " + t + " su " + L + " minuti"; tot.classList.toggle("off", t !== L); }
    function righe() {
      lista.replaceChildren.apply(lista, passi.map(function (p, i) {
        var T = TAPPE[p.k];
        var on = h("input", { type: "checkbox", "aria-label": "Usa la tappa " + T.nome }); on.checked = p.on;
        on.addEventListener("change", function () { p.on = on.checked; salvaQui(); righe(); });
        var min = h("input", { type: "number", min: 1, max: 120, value: p.min, "aria-label": "Minuti per " + T.nome });
        min.addEventListener("input", function () { p.min = Math.max(1, Math.min(120, parseInt(min.value, 10) || 1)); salvaQui(); conta(); });
        var chi = T.chi ? h("input", { type: "text", maxlength: 40, value: p.chi || "", placeholder: T.chi, "aria-label": "Chi guida " + T.nome }) : null;
        if (chi) chi.addEventListener("input", function () { var w = x.datiPersonali(chi.value) || (/[A-Z][a-z]+/.test(chi.value.replace(/^\S+/, "")) ? "Niente nomi: scrivi «la guida», «uno studente», «un gruppo»…" : ""); chi.setCustomValidity(w); if (!w) { p.chi = chi.value; salvaQui(); } else chi.reportValidity(); });
        function sposta(d) { var j = i + d; if (j < 0 || j >= passi.length) return; var t = passi[i]; passi[i] = passi[j]; passi[j] = t; salvaQui(); righe(); }
        return h("div", { class: "card at-row" + (p.on ? "" : " off") },
          h("label", { class: "at-row-on" }, on),
          h("span", { class: "at-pass-ico", "aria-hidden": "true", text: T.ico }),
          h("div", { class: "at-row-t" }, h("b", { text: T.nome }), h("span", { class: "small muted", text: T.testo }), chi ? h("label", { class: "at-chi" }, h("span", { class: "small", text: "Chi guida:" }), chi) : null),
          h("label", { class: "at-min" }, min, h("span", { text: "min" })),
          h("span", { class: "at-move" },
            h("button", { type: "button", class: "btn link", "aria-label": "Sposta su", text: "↑", disabled: i === 0, onclick: function () { sposta(-1); } }),
            h("button", { type: "button", class: "btn link", "aria-label": "Sposta giù", text: "↓", disabled: i === passi.length - 1, onclick: function () { sposta(1); } })));
      }));
      conta();
    }
    var agg = h("select", { "aria-label": "Aggiungi una tappa" }, h("option", { value: "", text: "＋ Aggiungi una tappa…" }),
      Object.keys(TAPPE).map(function (k) { return h("option", { value: k, text: TAPPE[k].ico + " " + TAPPE[k].nome }); }));
    agg.addEventListener("change", function () { if (!agg.value) return; passi.push({ k: agg.value, min: 10, on: true, chi: TAPPE[agg.value].chi || "" }); agg.value = ""; salvaQui(); righe(); });
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/orizzonte/rotta", text: "← Tutte le rotte" }));
    box.appendChild(h("div", { class: "oz-h-row" }, h("h2", { class: "oz-h", text: m.nome + " · " + (L === 120 ? "2 ore" : L === 60 ? "1 ora" : L + " minuti") })));
    box.appendChild(lista);
    box.appendChild(h("div", { class: "row" }, agg,
      x.confirmBtn("Torna al modello", "btn link", async function () { var s = rotteSalvate(); delete s[m.id + "@" + L]; salvaRotte(s); x.route(); })));
    box.appendChild(h("div", { class: "at-bar" }, tot,
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", onclick: function () { stampaRotta(c, m, L, passi); } }, h("span", { "aria-hidden": "true", text: "🖨️ " }), "Stampa per la lavagna"),
        h("button", { type: "button", class: "btn primary", onclick: function () { avviaRotta(c, m, L, passi); } }, "▶ Avvia sulla LIM"))));
    righe();
  }

  function avviaRotta(c, m, L, passi) {
    var pp = (passi || pianoDi(m, L)).filter(function (p) { return p.on; });
    if (!pp.length) return;
    corri(c, {
      kicker: x.classParts(c)[0] + " · La rotta di oggi",
      titolo: m.nome,
      passi: pp.map(function (p) {
        var T = TAPPE[p.k];
        return { ico: T.ico, nome: T.nome, min: +p.min, testo: T.testo, lista: T.lista, chi: T.chi ? "guida: " + (p.chi || T.chi) : "", azione: T.cerchi ? function (h) { return cerchiQui(h, c); } : T.giro && x.api.isTeacher() ? function (h) { return giroQui(h, c); } : null };
      }),
      fine: function (h) {
        return [
          h("p", { class: "at-big-ico", "aria-hidden": "true", text: "🌅" }),
          h("h2", { class: "at-lim-step", text: "Buon vento!" }),
          h("p", { class: "at-lim-text", text: "Rotta compiuta. Diario chiuso? Allora il prossimo passo è già scritto." }),
          h("p", { class: "at-lim-hint", text: "«Più basso il voto, più grande il tuo mondo.»" })];
      }
    });
  }

  // Cerchi a caso dentro la tappa: numeri del registro (stessi numero di studenti e assenti del Sorteggio sulla LIM)
  function cerchiQui(h, c) {
    var n = 24, abs = [];
    try { var v = +localStorage.getItem("lim-studenti-" + c.id); if (v >= 2 && v <= 40) n = v; } catch (e) {}
    try { var d = new Date(), k = "lim-assenti-" + c.id + "-" + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); abs = JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) {}
    var out = h("div", { class: "at-circles" });
    function forma() {
      var a = []; for (var i = 1; i <= n; i++) if (abs.indexOf(i) < 0) a.push(i);
      for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[r]; a[r] = t; }
      var k = Math.max(1, Math.round(a.length / 4)), g = []; for (var q = 0; q < k; q++) g.push([]);
      a.forEach(function (v, i) { g[i % k].push(v); });
      out.replaceChildren.apply(out, g.map(function (gr, i) { return h("div", { class: "at-circle" }, h("b", { text: "Cerchio " + (i + 1) }), h("span", { text: gr.sort(function (p, q) { return p - q; }).join(" · ") })); }));
    }
    return h("div", { class: "at-circ-wrap" }, h("button", { type: "button", class: "btn at-circ-btn", onclick: forma }, "💡 Forma i cerchi (" + (n - abs.length) + " presenti)"), out);
  }

  // Solo docente: l'ordine dei colloqui del Punto nave, per numero del registro. Non salva nulla (Licensing, 15/12/2026):
  // l'ordine vive solo in questa schermata e sparisce quando si chiude.
  function giroQui(h, c) {
    var n = 24; try { var v = +localStorage.getItem("lim-studenti-" + c.id); if (v >= 2 && v <= 40) n = v; } catch (e) {}
    var out = h("div", { class: "at-giro" });
    function giro() {
      var a = []; for (var i = 1; i <= n; i++) a.push(i);
      for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[r]; a[r] = t; }
      out.replaceChildren.apply(out, a.map(function (v) { var b = h("button", { type: "button", class: "at-giro-n", "aria-pressed": "false", text: String(v) });
        b.addEventListener("click", function () { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); }); return b; }));
    }
    return h("div", { class: "at-circ-wrap" }, h("button", { type: "button", class: "btn at-circ-btn", onclick: giro }, "🔀 Ordine dei colloqui (solo per te, non si salva)"), out);
  }

  // Foglio «Punto nave» da incollare sul quaderno: due per pagina, nessun nome, nulla salvato (parole concordate con Licensing)
  function stampaPunto(c) {
    var h = x.h;
    function linee(k) { var a = []; for (var i = 0; i < k; i++) a.push(h("span", { class: "oz-line" })); return h("div", { class: "oz-lines" }, a); }
    function foglio() {
      return h("div", { class: "at-punto" },
        h("p", { class: "oz-sheet-k", text: "Novaula · " + x.classParts(c)[0] + " · Punto nave" }),
        h("p", { class: "at-punto-d", text: "Data: ____ / ____ / ________" }),
        h("h2", { text: "1. Dove sono rispetto al mio orizzonte" }), linee(2),
        h("h2", { text: "2. La prova che porto" }),
        h("p", { class: "oz-checks" }, ["qualcosa che ho costruito", "un turno di insegnamento", "una demo", "una pagina della Biblioteca", "altro: ________"].map(function (t) { return h("span", { text: "☐ " + t }); })),
        linee(1),
        h("h2", { text: "3. Il voto che propongo: _____ / 10" }),
        h("p", { class: "oz-hint", text: "Perché, guardando i criteri di valutazione della scuola:" }), linee(2),
        h("h2", { text: "4. Il prossimo passo" }), linee(1),
        h("p", { class: "at-punto-f", text: "La valutazione la decide il prof, dopo il colloquio, e la scrive sul registro. Parla solo del tuo lavoro: niente confronti." }));
    }
    stampaFoglio(h("div", { class: "at-sheet at-sheet-punto", "aria-hidden": "true" }, foglio(), h("hr", { class: "at-cut" }), foglio()));
  }

  function stampaRotta(c, m, L, passi) {
    var h = x.h, ora = 0;
    stampaFoglio(h("div", { class: "at-sheet", "aria-hidden": "true" },
      h("header", null,
        h("p", { class: "oz-sheet-k", text: "Novaula · " + x.classParts(c)[0] + " · La rotta di oggi" }),
        h("h1", { text: m.nome }),
        h("p", { class: "at-sheet-d", text: L + " minuti" })),
      h("table", null,
        h("thead", null, h("tr", null, h("th", { text: "Quando" }), h("th", { text: "Tappa" }), h("th", { text: "Cosa si fa" }))),
        h("tbody", null, passi.filter(function (p) { return p.on; }).map(function (p) {
          var T = TAPPE[p.k], da = ora; ora += +p.min;
          return h("tr", null, h("td", { text: da + "–" + ora + "'" }), h("td", null, h("b", { text: T.ico + " " + T.nome }), T.chi ? h("div", { text: "guida: " + (p.chi || T.chi) }) : null),
            h("td", null, h("div", { text: T.testo }), T.lista ? h("div", { text: T.lista.join(" · ") }) : null));
        }))),
      h("footer", null, "«Più basso il voto, più grande il tuo mondo.»")));
  }


  /* =====================================================================
     KIT DI CARTA: tutto da stampare per le ore senza computer (e per chi preferisce la carta)
     ===================================================================== */
  var CARTE_CERCHIO = [
    ["🫳", "Rubami un'idea", "Prendi in prestito un'idea dal progetto di un compagno e di' come la useresti nel tuo."],
    ["🙃", "E se fosse il contrario?", "Capovolgi la domanda del compagno. Cosa si scopre?"],
    ["🐾", "Il passo più piccolo", "Proponi il passo più piccolo che si può fare già domani."],
    ["🎁", "Una fonte in regalo", "Regala un link, un libro, un video, una persona da cui imparare."],
    ["🧒", "Spiegamelo semplice", "Racconta il tuo progetto come a un bambino di otto anni."],
    ["🔨", "Cosa si può rompere?", "Dove potrebbe non funzionare? Come lo metti alla prova?"],
    ["✏️", "Disegnalo", "In trenta secondi disegna l'idea del compagno. Ha capito giusto?"],
    ["❓", "La domanda curiosa", "Fai la domanda che nessuno ha ancora fatto."],
    ["🔗", "Incroci", "Trovate un punto in cui due progetti del cerchio si toccano."],
    ["👥", "Chi lo userebbe?", "A chi servirebbe davvero? Come lo sai?"],
    ["🧱", "Il muro", "Dove ti sei bloccato? Il cerchio propone tre strade diverse."],
    ["✅", "La prova", "Come potresti mostrarlo alla classe? Una demo, un oggetto, un turno?"]
  ];
  var SEMI = {
    primo: ["Come fa un computer a contare solo con 0 e 1?", "Cosa succede davvero quando premi un tasto?", "Come si nasconde un messaggio segreto dentro un'immagine?", "Quanto «pesa» una foto? E un film? Perché così tanto?",
      "Come fa Internet a portare un messaggio dall'altra parte del mondo in un secondo?", "Costruisci con Calc il bilancio di una gita di classe.", "Disegna il diagramma di flusso del tuo videogioco preferito.", "Come si inventa una password che nessuno indovina ma che tu ricordi?",
      "Programma un gioco di indovinelli con Flowgorithm o Scratch.", "Come funziona un QR code? Prova a leggerne uno a mano.", "Cosa c'è dentro un PC? Smontane uno, con la guida, e racconta.", "Come ragiona un'app che riconosce le canzoni?"],
    tpsi3: ["Come fa il sistema operativo a far girare tante app insieme?", "Cosa succede tra il clic su un link e la pagina che appare?", "Costruisci una pagina web che racconta una tua passione.", "Inventa il tuo cifrario segreto, poi prova a romperlo.",
      "Perché i programmatori amano l'esadecimale?", "Pianifica con un Gantt un evento vero: una gita, un torneo, una festa.", "Cosa può vedere chi sta sulla tua stessa rete Wi-Fi?", "Scrivi un programma che risolve un problema vero di casa tua.",
      "Dove finisce un file quando lo cancelli?", "Con Arduino (anche su Tinkercad) accendi un LED con un sensore.", "Caccia al bug: perché un programma si blocca?", "Accendi un piccolo server web sul tuo PC e guarda cosa riceve."],
    gpoi: ["Scrivi il Project Charter di un progetto vero: un concerto, un'app, una festa.", "Scomponi con una WBS un progetto che ti piace, fino ai pacchetti di lavoro.", "Quanto costa davvero un'app? Prepara un preventivo credibile.", "Qual è il percorso critico per organizzare la cena di fine anno?",
      "Fate uno sprint Agile di una settimana su un vostro progetto.", "Disegna il Business Model Canvas di un'idea tua.", "Intervista chi gestisce progetti al lavoro (con domande preparate prima).", "Cosa può andare storto nel tuo progetto? Costruisci il registro dei rischi.",
      "Studia un progetto famoso che è fallito: perché è andata così?", "Sicurezza sul lavoro in un'azienda informatica: cosa serve davvero?", "Quanto costa un'ora di lavoro di uno sviluppatore? Fai i conti.", "Prepara il pitch di due minuti del tuo progetto."],
    tpsi5: ["Crea la tua prima app Android con Kotlin.", "Come si attacca una password, e come la si difende? (solo su sistemi tuoi)", "Costruisci un'API REST e un piccolo client che la usa.", "Una chat con i socket: due PC che si parlano.",
      "Cosa succede in una connessione HTTPS? Osservala con Wireshark sulla tua rete.", "Disegna il flusso di un accesso con token.", "Impacchetta un tuo programma con Docker e fallo girare ovunque.", "SQL injection e XSS: come nascono e come si chiudono, su un sito di prova tuo.",
      "Progetta un servizio distribuito: cosa succede se un server cade?", "Costruisci un bot che ti aiuta a studiare.", "Come si dimostra chi ha scritto un messaggio? La firma digitale.", "Il tuo portfolio web, da mostrare dopo il diploma."]
  };
  function semiDi(c) {
    var p = x.classParts(c), code = String(p[0]).toLowerCase(), sub = String(p[1] || "").toLowerCase();
    if (/gpoi/.test(sub)) return SEMI.gpoi;
    if (/^5/.test(code)) return SEMI.tpsi5;
    if (/^[34]/.test(code)) return SEMI.tpsi3;
    return SEMI.primo;
  }
  var STAMPABILI = [
    { id: "diario", ico: "📓", nome: "Pagine di diario", riga: "Quattro voci per pagina, con le sei icone del diario e il prossimo passo.", fai: function (c) { stampaDiario(c); } },
    { id: "semi", ico: "🌱", nome: "Carte dei semi", riga: "Dodici domande e progetti per partire, scelti per questa classe. Da ritagliare e pescare.", fai: function (c) { stampaCarte(c, "Semi di orizzonte", semiDi(c).map(function (t, i) { return ["🌱", "Seme " + (i + 1), t]; })); } },
    { id: "cerchio", ico: "💡", nome: "Carte del cerchio di idee", riga: "Dodici carte per far girare le idee nei cerchi: una a testa, a caso.", fai: function (c) { stampaCarte(c, "Carte del cerchio di idee", CARTE_CERCHIO); } },
    { id: "turno", ico: "🎤", nome: "Scaletta del turno in bianco", riga: "I quattro passi del turno di insegnamento, da compilare a mano.", fai: function (c) { stampa(c, nuovo(c.id)); } },
    { id: "punto", ico: "📍", nome: "Fogli «Punto nave»", riga: "Per i voti in itinere: due fogli per pagina, senza nome.", fai: function (c) { stampaPunto(c); } }
  ];

  function kitPagina(c, box) {
    var h = x.h;
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/orizzonte", text: "← Orizzonte" }));
    box.appendChild(h("section", { class: "oz-hero at-hero" },
      h("p", { class: "oz-eyebrow", text: "Attrezzi di bordo · " + x.classParts(c)[0] }),
      h("h2", { class: "oz-motto", text: "Il kit di carta." }),
      h("p", { class: "oz-lede", text: "Niente computer oggi? Il viaggio continua sul quaderno. Stampa quello che serve: diario, carte dei semi e del cerchio, scaletta del turno, Punto nave. Su Novaula si copia dopo, solo se vuoi." })));
    box.appendChild(h("div", { class: "at-kit" }, STAMPABILI.map(function (k) {
      return h("article", { class: "card at-kit-item" },
        h("span", { class: "at-pass-ico", "aria-hidden": "true", text: k.ico }),
        h("div", null, h("h3", { text: k.nome }), h("p", { class: "small", text: k.riga })),
        h("button", { type: "button", class: "btn", onclick: function () { k.fai(c); } }, h("span", { "aria-hidden": "true", text: "🖨️ " }), "Stampa"));
    })));
    box.appendChild(h("p", { class: "muted small at-note", text: "Per la rotta dell'ora senza computer: «La rotta di oggi» → «Senza computer» → Stampa per la lavagna." }));
  }

  function stampaDiario(c) {
    var h = x.h;
    function linee(k) { var a = []; for (var i = 0; i < k; i++) a.push(h("span", { class: "oz-line" })); return h("div", { class: "oz-lines" }, a); }
    function voce() {
      return h("section", { class: "at-dv" },
        h("p", { class: "at-dv-top" }, h("b", { text: "Data: ____ / ____" }),
          ["🧪 Ho provato", "🔎 Ho scoperto", "🛠️ Ho costruito", "❓ Mi chiedo", "🍂 Ho lasciato perdere", "🧱 Mi sono bloccato"].map(function (t) { return h("span", { text: "☐ " + t }); })),
        linee(5),
        h("p", { class: "at-dv-next", text: "Prossimo passo: ____________________________________________" }));
    }
    stampaFoglio(h("div", { class: "at-sheet at-sheet-diario", "aria-hidden": "true" },
      h("header", null, h("p", { class: "oz-sheet-k", text: "Novaula · " + x.classParts(c)[0] + " · Diario di progetto" }),
        h("p", { class: "at-dv-oriz", text: "Il mio orizzonte: ______________________________________________" })),
      voce(), voce(), voce(), voce(),
      h("footer", null, "Senza nome: il diario è tuo. Se vuoi, copialo su Novaula con la chiave del tuo diario.")));
  }
  function stampaCarte(c, titolo, carte) {
    var h = x.h;
    stampaFoglio(h("div", { class: "at-sheet at-sheet-carte", "aria-hidden": "true" },
      h("p", { class: "oz-sheet-k", text: "Novaula · " + x.classParts(c)[0] + " · " + titolo + " · da ritagliare" }),
      h("div", { class: "at-cards" }, carte.map(function (k) {
        return h("div", { class: "at-pc" }, h("span", { class: "at-pc-i", text: k[0] }), h("b", { text: k[1] }), h("p", { text: k[2] }));
      }))));
  }

  /* ---------- Scaletta da stampare ---------- */
  function stampa(c, t) {
    var h = x.h, ora = 0;
    var sheet = h("div", { class: "at-sheet", "aria-hidden": "true" },
      h("header", null,
        h("p", { class: "oz-sheet-k", text: "Novaula · " + x.classParts(c)[0] + " · Turno di insegnamento" }),
        h("h1", { text: t.titolo || "Il mio turno" }),
        h("p", { class: "at-sheet-d", text: somma(t) + " minuti" })),
      h("table", null,
        h("thead", null, h("tr", null, h("th", { text: "Quando" }), h("th", { text: "Passo" }), h("th", { text: "Cosa faccio" }))),
        h("tbody", null, PASSI.map(function (p, i) {
          var da = ora; ora += +t.passi[i].min;
          return h("tr", null, h("td", { text: da + "–" + ora + "'" }), h("td", null, h("b", { text: p.ico + " " + p.nome })), h("td", { text: t.passi[i].testo || "—" }));
        }))),
      t.serve ? h("section", null, h("h2", { text: "Cosa mi serve" }), h("p", { text: t.serve })) : null,
      t.fonti ? h("section", null, h("h2", { text: "Da dove l'ho imparato" }), h("p", { text: t.fonti })) : null,
      h("section", null, h("h2", { text: "Prima del turno" }), h("ul", null, PRIMA.map(function (s, i) { return h("li", { text: ((t.fatto || []).indexOf(i) >= 0 ? "☑ " : "☐ ") + s }); }))),
      h("footer", null, "Due stelle e un desiderio alla fine. Scaletta preparata su Novaula: resta sul tuo quaderno."));
    stampaFoglio(sheet);
  }
  function stampaFoglio(sheet) {
    document.body.appendChild(sheet);
    document.body.classList.add("at-printing");
    function done() { document.body.classList.remove("at-printing"); sheet.remove(); window.removeEventListener("afterprint", done); }
    window.addEventListener("afterprint", done);
    setTimeout(function () { window.print(); setTimeout(function () { if (!window.matchMedia || !matchMedia("print").matches) done(); }, 1000); }, 50);
  }

  /* Per la home d'azione di orizzonti.js: un elenco di attrezzi da mostrare come schede.
     Ogni attrezzo si apre in #/c/<classe>/orizzonte/<id>[~altro]: un solo pezzo di indirizzo, perché app.js passa solo quello.
     orizzonti.js chiama pagina(c, box, sub, aiuti) quando gestisce(sub) è vero. */
  var ELENCO = [
    { id: "rotta", ico: "🧭", title: "La rotta di oggi", line: "Come va l'ora: modelli pronti (un'ora, due ore, lezione frontale, turno, senza computer) da avviare sulla LIM." },
    { id: "kit", ico: "🖨️", title: "Il kit di carta", line: "Tutto da stampare per le ore senza computer: diario, carte dei semi e del cerchio, scaletta del turno, Punto nave." },
    { id: "turno", ico: "🎤", title: "Turno di insegnamento", line: "Prepara in quattro passi la tua spiegazione alla classe e portala sulla LIM, con il timer di ogni passo." }
  ];
  function list(c) {
    return ELENCO.map(function (a) {
      var n = a.id === "turno" ? turni(c.id).length : 0;
      return Object.assign({ href: "#/c/" + c.id + "/orizzonte/" + a.id, badge: n ? n + (n === 1 ? " pronto" : " pronti") : "" }, a);
    });
  }
  function gestisce(sub) { var k = String(sub || "").split("~")[0]; return ELENCO.some(function (a) { return a.id === k; }); }

  window.NovaulaAttrezzi = { list: list, gestisce: gestisce, pagina: pagina, riquadro: riquadro, chiudi: chiudi };
})();
