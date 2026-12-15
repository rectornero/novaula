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
    var h = x.h, n = turni(c.id).length;
    return h("section", { class: "at-shelf", "aria-label": "Attrezzi di bordo" },
      h("h2", { class: "oz-h", text: "Attrezzi di bordo" }),
      h("div", { class: "at-tools" },
        h("a", { class: "at-tool", href: base(c) },
          h("span", { class: "at-tool-ico", "aria-hidden": "true", text: "🎤" }),
          h("span", { class: "at-tool-k", text: n ? n + (n === 1 ? " turno pronto" : " turni pronti") + " su questo dispositivo" : "Per chi prende la classe" }),
          h("h3", { text: "Turno di insegnamento" }),
          h("p", { text: "Hai scoperto qualcosa? Prepara il tuo turno in quattro passi, poi portalo sulla LIM con il timer di ogni passo." }),
          h("span", { class: "at-go", text: "Prepara il turno →" }))));
  }

  /* =====================================================================
     Pagina del Turno di insegnamento
     ===================================================================== */
  function pagina(c, box, sub, aiuti) {
    x = aiuti;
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
     Sulla LIM: un passo alla volta, a tutto schermo, con il timer del passo
     ===================================================================== */
  var R = null; // stato del turno in corso
  function lim(c, t) {
    if (R) chiudi();
    var h = x.h;
    R = { c: c, t: t, i: 0, left: t.passi[0].min * 60, running: false, endAt: 0, tick: null, lock: null, audio: null, rang: false, start: 0, fine: false };
    var el = h("div", { class: "at-lim", role: "dialog", "aria-modal": "true", "aria-label": "Turno di insegnamento sulla LIM", style: "--cc:" + x.cc });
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
    document.body.classList.add("lim-open");
    disegna();
  }
  function chiudi() {
    if (!R) return;
    clearInterval(R.tick); rilascia();
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    document.removeEventListener("keydown", R.keys);
    window.removeEventListener("hashchange", R.hash);
    R.el.remove(); document.body.classList.remove("lim-open");
    R = null;
  }
  function rimasto() { return R.running ? (R.endAt - Date.now()) / 1000 : R.left; }
  function play() {
    if (R.fine) return;
    if (R.running) { R.left = rimasto(); R.running = false; clearInterval(R.tick); rilascia(); }
    else {
      try { R.audio = R.audio || new (window.AudioContext || window.webkitAudioContext)(); R.audio.resume(); } catch (e) {}
      if (!R.start) R.start = Date.now();
      R.endAt = Date.now() + R.left * 1000; R.running = true;
      clearInterval(R.tick); R.tick = setInterval(batti, 250);
      if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (l) { R && (R.lock = l); }).catch(function () {});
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
    if (bar) bar.style.width = Math.min(100, 100 * (1 - Math.max(0, rimasto()) / (R.t.passi[R.i].min * 60))) + "%";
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
    var n = R.i + d;
    if (R.fine) { if (d < 0) { R.fine = false; n = PASSI.length - 1; } else return; }
    if (n < 0) return;
    var era = R.running;
    clearInterval(R.tick); R.running = false; R.rang = false;
    if (n >= PASSI.length) { R.fine = true; rilascia(); disegna(); return; }
    R.i = n; R.left = R.t.passi[n].min * 60;
    if (era) { R.running = false; play(); return; }
    disegna();
  }
  function disegna() {
    var h = x.h, t = R.t, p = PASSI[R.i], c = R.c;
    var head = h("header", { class: "at-lim-head" },
      h("div", { class: "at-lim-title" },
        h("p", { class: "at-lim-k", text: x.classParts(c)[0] + " · Turno di insegnamento" }),
        h("h1", { text: t.titolo || "Il mio turno" })),
      h("ol", { class: "at-dots", "aria-label": "Passi" }, PASSI.map(function (q, i) {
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
      var usati = R.start ? Math.round((Date.now() - R.start) / 60000) : 0;
      corpo = h("main", { class: "at-lim-body at-end" },
        h("p", { class: "at-big-ico", "aria-hidden": "true", text: "⚓" }),
        h("h2", { class: "at-lim-step", text: "Approdo: turno finito!" }),
        h("p", { class: "at-lim-text", text: usati ? "Ci avete messo circa " + usati + " minuti su " + somma(t) + " previsti." : "Grazie per aver guidato la classe." }),
        h("div", { class: "at-stars" },
          h("div", null, h("span", { "aria-hidden": "true", text: "⭐" }), h("b", { text: "Una cosa che ha funzionato" })),
          h("div", null, h("span", { "aria-hidden": "true", text: "⭐" }), h("b", { text: "Un'altra cosa che ha funzionato" })),
          h("div", null, h("span", { "aria-hidden": "true", text: "🌱" }), h("b", { text: "Un desiderio per il prossimo turno" }))),
        h("p", { class: "at-lim-hint", text: "Due stelle e un desiderio, a voce, da chi vuole. Il turno è anche una prova: segnalo sul tuo quaderno." }));
    } else {
      var testo = t.passi[R.i].testo.trim();
      corpo = h("main", { class: "at-lim-body" },
        h("p", { class: "at-lim-n", text: "Passo " + (R.i + 1) + " di " + PASSI.length }),
        h("h2", { class: "at-lim-step" }, h("span", { "aria-hidden": "true", text: p.ico + " " }), p.nome),
        h("p", { class: "at-lim-text" + (testo ? "" : " muted"), text: testo || p.domanda }),
        h("div", { class: "at-clock" },
          h("p", { class: "at-time" + (rimasto() < 0 ? " over" : ""), "aria-live": "off", text: clock(rimasto()) }),
          h("div", { class: "at-prog", "aria-hidden": "true" }, h("i", { style: "width:" + Math.min(100, 100 * (1 - Math.max(0, rimasto()) / (t.passi[R.i].min * 60))) + "%" }))));
    }
    var piede = h("footer", { class: "at-lim-foot" },
      h("button", { type: "button", class: "btn", disabled: R.i === 0 && !R.fine, onclick: function () { vai(-1); } }, "◀ Indietro"),
      R.fine ? h("button", { type: "button", class: "btn primary", onclick: chiudi }, "Chiudi") :
        h("button", { type: "button", class: "btn primary at-play", onclick: play }, R.running ? "⏸ Pausa" : (R.left < t.passi[R.i].min * 60 ? "▶ Riprendi" : "▶ Via")),
      R.fine ? null : h("button", { type: "button", class: "btn", onclick: function () { vai(1); } }, R.i === PASSI.length - 1 ? "Fine ⚓" : "Avanti ▶"),
      h("span", { class: "at-keys small", text: "Spazio = via/pausa · frecce = passi" }));
    R.el.replaceChildren(head, corpo, piede);
    var b = R.el.querySelector(".at-play"); if (b) b.focus();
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
