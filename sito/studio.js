/* Novaula · Studio in autonomia (3.26.0).
   Lo studente apre una sessione con il codice del suo banco o PC (niente nomi) e studia da solo: lezioni a ritmo giusto
   con le tappe (domande di controllo), esercizi, relazione del giorno. Tre tipi di traguardi per lezione:
   📘 Conoscenze (tappe superate), 🛠️ Abilità (esercizi fatti), 🧭 Competenze (la lezione usata nel proprio progetto,
   con codice o screenshot nella relazione). I traguardi sono un gioco per orientarsi: non sono voti e non certificano nulla.

   Inattività (Licensing S1): si misura SOLO qui sul dispositivo. Dopo t1 minuti senza input compare «Ci sei?» e lo
   studente sceglie cosa sta facendo. Se nessuno risponde per altri t2 minuti parte UN segnale «assente» con il codice
   del banco: il docente lo vede nella sua pagina e passa a controllare. Al server arrivano solo gli stati scelti dallo
   studente (attivo, fuori, pausa, aiuto, fine) più quell'unico «assente». Niente tasti, schede o minuti contati.
   Segnali: funzione studio_segnale (parola della classe). Traguardi: solo conteggi, con la chiave del quaderno
   (studio_traguardi_*); senza chiave restano sul dispositivo. Finché le funzioni non esistono tutto resta qui.

   Usato da: index.html (app), contenuti/percorso/percorso.js (lezioni ed esercizi), relazione.js.
   window.NovaulaStudio: sessione, avvia, termina, segnale, mark, traguardi, lezione, deck, board, docente, ... */
(function () {
  "use strict";
  var BASE = (function () { var s = document.currentScript; return s && s.src ? s.src.replace(/[^\/]*(\?.*)?$/, "") : ""; })();
  var TITOLO_ORIG = document.title;

  /* ---------- Aiuti ---------- */
  function local(key, val) {
    try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || "null"); if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; }
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "text") el.textContent = v;
      else if (k === "class") el.className = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
      else el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }
  function rc(el) { el.replaceChildren.apply(el, [].slice.call(arguments, 1).filter(function (k) { return k != null && k !== false; })); }
  function uid() { return crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, function (c) { return (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16); }); }
  function tokenNuovo() { var a = new Uint8Array(18); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function oggi() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function pulisci(k) { return String(k || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function codiceOk(c) { return /^[A-Za-z0-9-]{1,8}$/.test(c || ""); }
  function slugOk(s) { return /^[a-z0-9-]{1,60}$/.test(s || ""); }
  function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function fmtMin(ms) { var m = Math.round(ms / 60000); return m < 1 ? "ora" : m === 1 ? "1 min fa" : m + " min fa"; }
  var PAROLE = ("faro vela onda rotta stella nube vento isola porto ancora bussola mappa alba luna sole cielo mare scoglio " +
    "gabbiano delfino corallo nave remo timone vetta valle fiume bosco quercia volpe falco airone cometa pianeta orbita " +
    "galassia lampo tuono neve brezza duna oasi sentiero ponte torre lanterna aquilone conchiglia balena polena prua poppa").split(" ");
  function chiaveNuova() {
    var a = new Uint32Array(4); crypto.getRandomValues(a);
    return [PAROLE[a[0] % PAROLE.length], PAROLE[a[1] % PAROLE.length], PAROLE[a[2] % PAROLE.length], String(100 + a[3] % 900)].join("-");
  }
  // Parola della classe: la stessa del metodo Orizzonti (orizzonti.js la salva in «orizzonti-parole»)
  function parola(cid) { return (local("orizzonti-parole") || {})[cid] || ""; }

  /* ---------- Server: funzioni Supabase via REST, oppure solo dispositivo ---------- */
  var client = null, modo = null; // "db" | "locale"
  function caricaConfig() {
    if (window.PIATTAFORMA_CONFIG) return Promise.resolve();
    return new Promise(function (res) { var s = document.createElement("script"); s.src = BASE + "config.js"; s.onload = s.onerror = function () { res(); }; document.head.appendChild(s); });
  }
  function erroreLocale(e) { return e && (e.locale || e.code === "PGRST202" || e.code === "42883" || e.code === "42P01" || /could not find the function|does not exist/i.test(e.message || "")); }
  async function rpc(fn, args) {
    if (modo === "locale") { var l = new Error("locale"); l.locale = true; throw l; }
    var res;
    if (client) {
      var r = await client.rpc(fn, args);
      if (r.error) { if (erroreLocale(r.error)) { modo = "locale"; r.error.locale = true; } throw r.error; }
      res = r.data;
    } else {
      await caricaConfig();
      var c = window.PIATTAFORMA_CONFIG || {};
      if (!c.SUPABASE_URL || !c.SUPABASE_ANON_KEY) { modo = "locale"; var e0 = new Error("locale"); e0.locale = true; throw e0; }
      var resp = await fetch(c.SUPABASE_URL + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: c.SUPABASE_ANON_KEY, Authorization: "Bearer " + c.SUPABASE_ANON_KEY, "Content-Type": "application/json" }, body: JSON.stringify(args) });
      var t = await resp.text(), j = null;
      try { j = t ? JSON.parse(t) : null; } catch (x) {}
      if (!resp.ok) { var e = new Error((j && j.message) || "Errore " + resp.status); e.code = j && j.code; if (resp.status === 404 || erroreLocale(e)) { modo = "locale"; e.locale = true; } throw e; }
      res = j;
    }
    modo = "db";
    return res;
  }

  /* =====================================================================
     SESSIONE e SEGNALI
     ===================================================================== */
  var KS = "studio-sessione", KA = "studio-attivo", KL = "studio-segnali-locali";
  function sessione() {
    var s = local(KS);
    if (s && s.giorno !== oggi()) { local(KS, null); return null; }
    return s;
  }
  function aggiorna(patch) { var s = sessione(); if (!s) return null; Object.assign(s, patch); local(KS, s); return s; }
  function mark() { try { var t = Date.now(); if (t - (mark.t || 0) > 4000) { mark.t = t; localStorage.setItem(KA, String(t)); } } catch (e) {} }
  function ultimo() { var s = sessione(); return Math.max(parseInt(localStorage.getItem(KA), 10) || 0, s ? s.inizio : 0); }

  // Manda lo stato al docente (solo se è cambiato rispetto all'ultimo inviato)
  async function segnale(stato, forza) {
    var s = sessione(); if (!s) return;
    if (!forza && s.inviato === stato && s.invAtt === (s.attivita || null) && s.invLez === (s.lezione || null)) return;
    aggiorna({ inviato: stato, invAtt: s.attivita || null, invLez: s.lezione || null });
    var args = { cid: s.cid, parola: parola(s.cid), sid: s.sid, token: s.tok, codice: s.codice, stato: stato, attivita: s.attivita || null, lezione: s.lezione || null };
    try {
      var t = await rpc("studio_segnale", args);
      if (t && t.t_ci_sei) aggiorna({ t1: t.t_ci_sei, t2: t.t_assente });
      aggiorna({ server: "db" });
    } catch (e) {
      if (e.locale) { // anteprima: il «server» è questo browser, così la pagina del docente si prova anche qui
        var m = local(KL) || {};
        m[s.sid] = { sid: s.sid, class_id: s.cid, codice: s.codice.toUpperCase(), stato: stato, attivita: args.attivita, lezione: args.lezione, updated_at: new Date().toISOString() };
        local(KL, m);
        aggiorna({ server: "locale" });
      } else if (!/Troppo veloce/.test(e.message || "")) {
        aggiorna({ inviato: null, errore: e.message || String(e) });
      }
    }
  }
  function avvia(cid, codice, attivita, lezione) {
    codice = String(codice || "").trim().toUpperCase();
    if (!codiceOk(codice)) throw new Error("Il codice del banco è fatto di 1–8 lettere, cifre o trattini. Per esempio PC07 o B12.");
    var s = { sid: uid(), tok: tokenNuovo(), cid: cid, codice: codice, giorno: oggi(), inizio: Date.now(), stato: "attivo", t1: 5, t2: 3, attivita: attivita || null, lezione: lezione || null };
    local(KS, s); localStorage.setItem(KA, String(Date.now()));
    segnale("attivo", true);
    guardia();
    return s;
  }
  function termina() {
    var s = sessione(); if (!s) return;
    segnale("fine", true);
    local(KS, null);
    disegna();
  }
  // Cosa sta facendo lo studente (solo da un elenco fisso, S4): si aggiorna quando apre una lezione o la relazione
  function attivita(tipo, lezione) {
    var s = sessione(); if (!s) return;
    if (["lezione", "esercizi", "relazione", "altro"].indexOf(tipo) < 0) tipo = "altro";
    if (!slugOk(lezione)) lezione = null;
    aggiorna({ attivita: tipo, lezione: lezione });
    if (s.stato === "attivo" || s.stato === "assente") { aggiorna({ stato: "attivo" }); segnale("attivo"); }
  }
  function scegli(stato) {
    var s = sessione(); if (!s) return;
    var now = Date.now();
    if (stato === "attivo") { aggiorna({ stato: "attivo", quiete: 0 }); localStorage.setItem(KA, String(now)); segnale("attivo"); }
    else if (stato === "fuori") { aggiorna({ stato: "fuori", quiete: now + 15 * 60000 }); segnale("fuori"); }
    else if (stato === "pausa") { aggiorna({ stato: "pausa", quiete: now + 5 * 60000 }); segnale("pausa"); }
    else if (stato === "aiuto") { aggiorna({ stato: "aiuto", quiete: 0 }); localStorage.setItem(KA, String(now)); segnale("aiuto", true); }
    disegna();
  }

  /* ---------- Guardia dell'inattività: tutto sul dispositivo ---------- */
  var timer = null;
  function guardia() {
    if (timer) return;
    ["pointerdown", "keydown", "wheel", "touchstart", "input"].forEach(function (ev) { document.addEventListener(ev, function (e) { if (!e.target.closest || !e.target.closest(".studio-ask")) mark(); }, { passive: true, capture: true }); });
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("storage", function (e) { if (e.key === KS) disegna(); });
    timer = setInterval(controlla, 5000);
    setInterval(function () { fuoriOrario().then(forseChiusura); }, 60000);
    fuoriOrario().then(forseChiusura);
    controlla();
  }
  function controlla() {
    var s = sessione();
    if (!s) return disegna();
    var now = Date.now(), t1 = (s.t1 || 5) * 60000, t2 = (s.t2 || 3) * 60000;
    if ((s.stato === "fuori" || s.stato === "pausa") && now >= (s.quiete || 0)) s = aggiorna({ stato: "chiedi", chiesto: now });
    else if (s.stato === "attivo" && now - ultimo() > t1) s = aggiorna({ stato: "chiedi", chiesto: now });
    else if (s.stato === "chiedi" && now - (s.chiesto || now) > t2) { s = aggiorna({ stato: "assente" }); segnale("assente"); }
    disegna();
  }

  /* ---------- Interfaccia: pastiglia in alto e «Ci sei?» ---------- */
  var pill = null, ask = null;
  function disegna() {
    var s = sessione();
    if (!s) { if (pill) pill.remove(); if (ask) ask.remove(); pill = ask = null; document.title = TITOLO_ORIG; return; }
    if (!pill) { pill = h("div", { class: "studio-pill", role: "status" }); document.body.appendChild(pill); }
    var stati = { attivo: "in studio", fuori: "al quaderno / fuori", pausa: "in pausa", aiuto: "aspetta il prof", chiedi: "Ci sei?", assente: "il prof passa a vedere" };
    var resto = s.quiete && (s.stato === "fuori" || s.stato === "pausa") ? " · " + mmss(s.quiete - Date.now()) : "";
    pill.className = "studio-pill st-" + s.stato;
    rc(pill, 
      h("span", { class: "studio-pill-code", text: s.codice }),
      h("span", { class: "studio-pill-st", text: stati[s.stato] + resto }),
      s.stato === "aiuto" ? h("button", { type: "button", onclick: function () { scegli("attivo"); }, text: "✓ Risolto" })
        : h("button", { type: "button", title: "Chiedi aiuto al prof: arriva il tuo codice", onclick: function () { chiediAiuto(); } }, "✋", h("span", { class: "hide-s", text: " Aiuto" })),
      s.stato === "attivo" ? h("button", { type: "button", title: "Lavoro sul quaderno o fuori da Novaula (15 minuti senza domande)", onclick: function () { scegli("fuori"); } }, "📓", h("span", { class: "hide-s", text: " Fuori" })) : null,
      s.stato === "pausa" || s.stato === "fuori" ? h("button", { type: "button", onclick: function () { scegli("attivo"); }, text: "▶ Riprendo" }) : null,
      s.aiutoDa ? h("button", { type: "button", class: "studio-pill-grazie", title: "Ti ha aiutato? Dagli un punto", onclick: function () { grazie(s.aiutoDa); } }, "🤝 " + s.aiutoDa + " mi ha aiutato") : null,
      h("button", { type: "button", class: "studio-pill-end", title: "Fine dello studio per oggi", onclick: function () { var o = obiettivo(s.cid); if (!(o && o.chiuso)) return chiusura(s.cid, termina); if (confirm("Finisci lo studio di oggi su questo dispositivo?")) termina(); }, text: "Fine" }));
    var chiede = s.stato === "chiedi" || s.stato === "assente";
    document.title = chiede ? "⏰ Ci sei? · " + s.codice : TITOLO_ORIG;
    if (!chiede) { if (ask) { ask.remove(); ask = null; } return; }
    if (!ask) { ask = h("div", { class: "studio-ask", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "studio-ask-t" }); document.body.appendChild(ask); }
    var assente = s.stato === "assente";
    var attesa = (s.t2 || 3) * 60000 - (Date.now() - (s.chiesto || Date.now()));
    ask.className = "studio-ask" + (assente ? " assente" : "");
    rc(ask, h("div", { class: "studio-ask-box" },
      h("p", { class: "studio-ask-code", text: s.codice }),
      h("h2", { id: "studio-ask-t", text: assente ? "Il prof sta passando a vedere" : "Ci sei?" }),
      h("p", { text: assente ? "Il tuo codice è arrivato sulla pagina del docente. Scegli cosa stai facendo e riparti da dove eri."
        : "Da qualche minuto non vediamo movimenti su Novaula. Dicci cosa stai facendo." }),
      obiettivo(s.cid) && (obiettivo(s.cid).studio || obiettivo(s.cid).ricerca) ? h("p", { class: "studio-ask-goal" }, "🎯 Il tuo obiettivo: ", descriviObiettivo(obiettivo(s.cid))) : null,
      assente ? null : h("p", { class: "studio-ask-time" }, "Se nessuno risponde, tra ", h("b", { text: mmss(attesa) }), " il prof riceve un avviso con il codice " + s.codice + "."),
      h("div", { class: "studio-ask-btns" },
        h("button", { type: "button", class: "go", onclick: function () { scegli("attivo"); } }, "✅ Ci sono, riprendo"),
        h("button", { type: "button", onclick: function () { scegli("fuori"); } }, "📓 Lavoro sul quaderno o fuori da Novaula"),
        h("button", { type: "button", onclick: function () { scegli("attivo"); chiediAiuto(); } }, "✋ Sono bloccato: mi serve una mano"),
        h("button", { type: "button", onclick: function () { scegli("pausa"); } }, "☕ Pausa di 5 minuti")),
      h("p", { class: "studio-ask-note", text: "Niente nomi: il prof vede solo il codice del banco. Questi avvisi non servono per i voti né per il comportamento." })));
    var b = ask.querySelector("button.go"); if (b && document.activeElement && !ask.contains(document.activeElement)) b.focus();
  }

  /* =====================================================================
     TRAGUARDI: progressi delle lezioni, tappe, esercizi, relazione
     ===================================================================== */
  var KP = "studio-traguardi", KK = "studio-chiave";
  // Forma (solo conteggi e segni, niente risposte né testi): { v:1, lez: { slug: { n, v: "0101…", ntp, tp: [dopo…], nes, es: "01…", fr } },
  //   rel: { gg: giorni con relazione, ult: "aaaa-mm-gg", cod: giorni con codice, img: giorni con screenshot, usa: [slug…] }, tro: [id…] }
  function P() { var p = local(KP); if (!p || p.v !== 1) p = { v: 1, lez: {}, rel: { gg: 0, ult: "", cod: 0, img: 0, usa: [] }, tro: [] }; p.rel = p.rel || { gg: 0, ult: "", cod: 0, img: 0, usa: [] }; p.tro = p.tro || []; return p; }
  function salvaP(p, quiet) { local(KP, p); if (!quiet) { nuoviTraguardi(p); sincronizza(); } document.dispatchEvent(new CustomEvent("studio-traguardi")); }
  function lezione(slug) { var p = P(); return p.lez[slug] || null; }
  function lez(p, slug) { return p.lez[slug] = p.lez[slug] || { n: 0, v: "", ntp: 0, tp: [], nes: 0, es: "", fr: 0 }; }
  function bit(s, i, on) { s = s || ""; while (s.length <= i) s += "0"; return s.slice(0, i) + (on ? "1" : "0") + s.slice(i + 1); }
  function conta(s) { return (String(s || "").match(/1/g) || []).length; }
  function stato(slug, L) {
    L = L || lezione(slug) || { n: 0, v: "", ntp: 0, tp: [], nes: 0, es: "" };
    var letti = conta(L.v), p = P();
    return {
      letti: letti, n: L.n, tappe: (L.tp || []).length, ntp: L.ntp || 0, es: conta(L.es), nes: L.nes || 0,
      c: L.ntp > 0 && (L.tp || []).length >= L.ntp && L.n > 0 && letti >= Math.ceil(L.n * 0.8),
      a: L.nes > 0 && conta(L.es) >= Math.ceil(L.nes * 2 / 3),
      k: p.rel.usa.indexOf(slug) >= 0
    };
  }
  // Traguardi di percorso (oltre ai tre di ogni lezione)
  var TRAGUARDI = [
    ["primo-passo", "🥾", "Primo passo", "Supera la tua prima tappa"],
    ["passo-giusto", "🐢", "Passo giusto", "Finisci una lezione senza mai correre"],
    ["dieci-tappe", "⛳", "Dieci tappe", "Supera 10 tappe"],
    ["tre-conoscenze", "📚", "Tre conoscenze", "Completa le tappe di 3 lezioni"],
    ["dieci-conoscenze", "🏛️", "Dieci conoscenze", "Completa le tappe di 10 lezioni"],
    ["prima-abilita", "🛠️", "Mani in pasta", "Fai gli esercizi di una lezione"],
    ["cinque-abilita", "🧰", "Cassetta degli attrezzi", "Fai gli esercizi di 5 lezioni"],
    ["prima-competenza", "🧭", "Rotta tua", "Usa una lezione nel tuo progetto, con la prova nella relazione"],
    ["prima-relazione", "📝", "Diario di bordo", "Scrivi la tua prima relazione del giorno"],
    ["cinque-giorni", "🗓️", "Cinque giorni di rotta", "Relazione in 5 giorni diversi"],
    ["codice", "💻", "Codice in vista", "Metti del codice in una relazione"],
    ["foto", "📸", "Occhio di bordo", "Metti uno screenshot in una relazione"]
  ];
  function guadagnati(p) {
    var tot = { tappe: 0, c: 0, a: 0, k: p.rel.usa.length, giusto: false };
    Object.keys(p.lez).forEach(function (slug) {
      var L = p.lez[slug], st = stato(slug, L);
      tot.tappe += (L.tp || []).length;
      if (st.c) { tot.c++; if (!L.fr) tot.giusto = true; }
      if (st.a) tot.a++;
    });
    var ok = {
      "primo-passo": tot.tappe >= 1, "passo-giusto": tot.giusto, "dieci-tappe": tot.tappe >= 10,
      "tre-conoscenze": tot.c >= 3, "dieci-conoscenze": tot.c >= 10, "prima-abilita": tot.a >= 1, "cinque-abilita": tot.a >= 5,
      "prima-competenza": tot.k >= 1, "prima-relazione": p.rel.gg >= 1, "cinque-giorni": p.rel.gg >= 5, "codice": p.rel.cod >= 1, "foto": p.rel.img >= 1
    };
    var ids = TRAGUARDI.filter(function (t) { return ok[t[0]]; }).map(function (t) { return t[0]; });
    Object.keys(p.lez).forEach(function (slug) { var st = stato(slug, p.lez[slug]); if (st.c) ids.push("c:" + slug); if (st.a) ids.push("a:" + slug); if (st.k) ids.push("k:" + slug); });
    return ids;
  }
  function nuoviTraguardi(p) {
    var ids = guadagnati(p), nuovi = ids.filter(function (i) { return p.tro.indexOf(i) < 0; });
    if (!nuovi.length) return;
    p.tro = p.tro.concat(nuovi); local(KP, p);
    nuovi.forEach(function (id, i) { setTimeout(function () { sblocco(id); }, i * 1600); });
  }
  var TITOLI = {}; // slug → titolo (lo riempiono le pagine che li conoscono)
  function nomeTraguardo(id) {
    var t = TRAGUARDI.filter(function (x) { return x[0] === id; })[0];
    if (t) return [t[1], t[2], t[3]];
    var k = id.slice(0, 1), slug = id.slice(2), tit = TITOLI[slug] || slug.replace(/^[a-z0-9]+-/, "").replace(/-/g, " ");
    return k === "c" ? ["📘", "Conoscenza", tit] : k === "a" ? ["🛠️", "Abilità", tit] : ["🧭", "Competenza", tit];
  }
  function sblocco(id) {
    var n = nomeTraguardo(id);
    var t = h("div", { class: "studio-unlock", role: "status" },
      h("span", { class: "studio-unlock-ico", "aria-hidden": "true", text: n[0] }),
      h("span", null, h("small", { text: "Traguardo sbloccato" }), h("b", { text: n[1] }), h("span", { text: n[2] })));
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("via"); }, 3800);
    setTimeout(function () { t.remove(); }, 4500);
  }

  /* ---------- Chiave del quaderno: i traguardi seguono lo studente su ogni PC ---------- */
  function chiave() { return local(KK); }
  function unisci(a, b) { // unione: nessun progresso si perde passando da un PC all'altro
    var r = P(); r.lez = {}; r.tro = [];
    [a, b].forEach(function (p) {
      if (!p || !p.lez) return;
      Object.keys(p.lez).forEach(function (s) {
        var x = p.lez[s], y = r.lez[s] = r.lez[s] || { n: 0, v: "", ntp: 0, tp: [], nes: 0, es: "", fr: 0 };
        y.n = Math.max(y.n, x.n || 0); y.ntp = Math.max(y.ntp, x.ntp || 0); y.nes = Math.max(y.nes, x.nes || 0); y.fr = Math.max(y.fr, x.fr || 0);
        var v = "", e = "", i;
        for (i = 0; i < Math.max(y.v.length, (x.v || "").length); i++) v += (y.v[i] === "1" || (x.v || "")[i] === "1") ? "1" : "0";
        for (i = 0; i < Math.max(y.es.length, (x.es || "").length); i++) e += (y.es[i] === "1" || (x.es || "")[i] === "1") ? "1" : "0";
        y.v = v; y.es = e;
        (x.tp || []).forEach(function (t) { if (y.tp.indexOf(t) < 0) y.tp.push(t); });
      });
      var q = p.rel || {};
      r.rel.gg = Math.max(r.rel.gg, q.gg || 0); r.rel.cod = Math.max(r.rel.cod, q.cod || 0); r.rel.img = Math.max(r.rel.img, q.img || 0);
      if ((q.ult || "") > r.rel.ult) r.rel.ult = q.ult;
      (q.usa || []).forEach(function (s) { if (r.rel.usa.indexOf(s) < 0) r.rel.usa.push(s); });
      (p.tro || []).forEach(function (t) { if (r.tro.indexOf(t) < 0) r.tro.push(t); });
    });
    return r;
  }
  var syncT = null;
  function sincronizza(subito) {
    var k = chiave(); if (!k || !k.id) return;
    clearTimeout(syncT);
    syncT = setTimeout(async function () {
      try { await rpc("studio_traguardi_salva", { tid: k.id, chiave: k.chiave, dati: P() }); local(KK, Object.assign(k, { ok: Date.now(), err: null })); }
      catch (e) { if (!e.locale) local(KK, Object.assign(k, { err: e.message || String(e) })); }
    }, subito ? 50 : 12000);
  }
  window.addEventListener("pagehide", function () { if (syncT) sincronizza(true); });
  async function creaChiave(cid) {
    var k = chiaveNuova(), id = null;
    try { id = await rpc("studio_traguardi_crea", { cid: cid, parola: parola(cid), chiave: k, dati: P() }); }
    catch (e) { if (!e.locale) throw e; }
    local(KK, { cid: cid, chiave: k, id: id, ok: id ? Date.now() : null });
    return k;
  }
  async function usaChiave(cid, k) {
    k = String(k || "").trim().toLowerCase();
    if (pulisci(k).length < 12) throw new Error("La chiave è fatta di tre parole e un numero, per esempio vela-faro-luna-123.");
    var id = await rpc("studio_traguardi_trova", { cid: cid, parola: parola(cid), chiave: k });
    var dati = await rpc("studio_traguardi_leggi", { tid: id, chiave: k });
    var p = unisci(P(), dati); local(KP, p);
    local(KK, { cid: cid, chiave: k, id: id, ok: Date.now() });
    sincronizza(true);
    return p;
  }
  async function ricarica() { // all'apertura della pagina Lezioni: prende i progressi fatti su altri PC
    var k = chiave(); if (!k || !k.id) return;
    try { var dati = await rpc("studio_traguardi_leggi", { tid: k.id, chiave: k.chiave }); local(KP, unisci(P(), dati)); }
    catch (e) { if (!e.locale) local(KK, Object.assign(k, { err: e.message || String(e) })); }
  }
  function dimenticaChiave() { local(KK, null); }
  function azzeraDispositivo() { local(KK, null); local(KP, null); }

  /* ---------- Relazione: la chiama relazione.js quando lo studente salva la relazione del giorno ---------- */
  function relazioneFatta(info) { // info: { giorno, codice: bool, foto: bool, usa: [slug] } (niente testi)
    var p = P(), r = p.rel, g = info.giorno || oggi();
    var visti = local("studio-rel-giorni") || {}; // giorno → {c, f}: su questo dispositivo, per non contare due volte
    var v = visti[g] || {};
    if (!v.s) { r.gg++; v.s = 1; }
    if (info.codice && !v.c) { r.cod++; v.c = 1; }
    if (info.foto && !v.f) { r.img++; v.f = 1; }
    visti[g] = v;
    var tieni = Object.keys(visti).sort().slice(-40), nv = {}; tieni.forEach(function (d) { nv[d] = visti[d]; }); local("studio-rel-giorni", nv);
    if (g > r.ult) r.ult = g;
    // Competenza: la lezione è usata nel progetto e la relazione di quel giorno ha una prova (codice o screenshot)
    if (info.codice || info.foto) (info.usa || []).forEach(function (s) { if (slugOk(s) && r.usa.indexOf(s) < 0) r.usa.push(s); });
    salvaP(p);
  }

  /* =====================================================================
     LEZIONI ed ESERCIZI: ritmo di lettura, tappe, esercizi fatti (chiamato da percorso.js)
     ===================================================================== */
  /* ---------- Solo in aula (Licensing R1/R2): il codice serve durante l'ora di lezione della classe
     (orario.js, con festività e vacanze di agenda.js) o quando il docente accende «Studio in classe» oggi.
     A casa e fuori orario le lezioni si aprono libere, non parte nessuna sessione e non si manda niente. */
  function carica(src, pronto) {
    if (pronto()) return Promise.resolve();
    return new Promise(function (res) { var s = document.createElement("script"); s.src = BASE + src; s.onload = s.onerror = function () { res(); }; document.head.appendChild(s); });
  }
  function hm(t) { var p = String(t).split(":"); return +p[0] * 60 + +p[1]; }
  function isoOggi() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  var inClasseCache = {};
  async function oraDiLezione(cid) {
    await carica("orario.js", function () { return !!window.NovaulaOrarioData; });
    await carica("agenda.js", function () { return !!window.NovaulaAgenda; });
    var rows = [];
    try { rows = window.NovaulaOrarioData ? await window.NovaulaOrarioData.load(client) : []; } catch (e) {}
    var A = window.NovaulaAgenda && window.NovaulaAgenda._test, oggi = isoOggi();
    if (A && A.offDay(oggi, A.allEvents([]))) return false;
    var d = new Date(), wd = d.getDay() === 0 ? 7 : d.getDay(), t = d.getHours() * 60 + d.getMinutes();
    var r0 = rows.filter(function (r) { return r.class_id === cid && r.weekday === wd && hm(r.starts) - 5 <= t && t < hm(r.ends); })[0];
    fineOra[cid] = r0 ? hm(r0.ends) : null;
    return !!r0;
  }
  var fineOra = {};
  // 3.28.0: la classe che ha lezione adesso (orario + festività), per aprire il monitor giusto
  async function classeInOra(classi) {
    for (var i = 0; i < (classi || []).length; i++) { if (await oraDiLezione(classi[i].id)) return { id: classi[i].id, fine: fineOra[classi[i].id] }; }
    return null;
  }
  async function accesoOggi(cid) {
    try { var r = await rpc("studio_acceso", { cid: cid }); return r === true; }
    catch (e) { if (e.locale) { var m = local("studio-acceso-locale") || {}; return m[cid] === oggi(); } return false; }
  }
  async function inClasse(cid) {
    if (!cid) return false;
    var k = inClasseCache[cid];
    if (k && Date.now() - k.t < 60000) return k.v;
    var v = (await oraDiLezione(cid)) || (await accesoOggi(cid));
    inClasseCache[cid] = { t: Date.now(), v: v };
    return v;
  }
  // Una sessione aperta si chiude da sola quando finisce l'ora (e il docente non ha acceso lo studio)
  async function fuoriOrario() {
    var s = sessione(); if (!s || document.hidden) return;
    if (!(await inClasse(s.cid))) termina();
  }

  /* =====================================================================
     3.27.0 (Nero, 2 gen): obiettivo del giorno, lezioni della prossima verifica, «Sono pronto?», chiusura
     Tutto resta su questo dispositivo, tranne l'elenco delle lezioni segnate dal docente per la verifica.
     ===================================================================== */
  var KO = "studio-obiettivi", KP2 = "studio-pronto", KV = "studio-verifica-locale";
  function obiettivi(cid) { var m = local(KO) || {}; return Array.isArray(m[cid]) ? m[cid] : []; }
  function salvaObiettivi(cid, arr) { var m = local(KO) || {}; m[cid] = arr.slice(-12); local(KO, m); }
  function obiettivo(cid, giorno) { return obiettivi(cid).filter(function (o) { return o.giorno === (giorno || oggi()); })[0] || null; }
  function sospeso(cid) { var a = obiettivi(cid).filter(function (o) { return o.giorno < oggi(); }); var u = a[a.length - 1]; return u && !u.fatto ? u : null; }
  function fissaObiettivo(cid, o) {
    var arr = obiettivi(cid).filter(function (z) { return z.giorno !== oggi(); });
    o = { giorno: oggi(), studio: o.studio || null, ricerca: String(o.ricerca || "").slice(0, 140), fatto: false };
    arr.push(o); salvaObiettivi(cid, arr); return o;
  }
  function aggiornaObiettivo(cid, patch) {
    var arr = obiettivi(cid), o = arr.filter(function (z) { return z.giorno === oggi(); })[0];
    if (!o) { o = { giorno: oggi(), studio: null, ricerca: "", fatto: false }; arr.push(o); }
    Object.assign(o, patch); salvaObiettivi(cid, arr);
    try { document.dispatchEvent(new CustomEvent("studio:obiettivo", { detail: { cid: cid } })); } catch (e) {}
    return o;
  }
  function pronto(cid) { var m = local(KP2) || {}; return m[cid] || {}; }
  function segnaPronto(cid, tid, v) { var m = local(KP2) || {}; m[cid] = m[cid] || {}; if (v) m[cid][tid] = v; else delete m[cid][tid]; local(KP2, m); }
  function idOk(t) { return /^[A-Za-z0-9-]{1,64}$/.test(t || ""); }
  async function verifica(cid) {
    try { var r = await rpc("studio_verifica", { cid: cid }); return (Array.isArray(r) ? r : []).filter(idOk); }
    catch (e) { return ((local(KV) || {})[cid] || []).filter(idOk); }
  }
  async function segnaVerifica(cid, ids) {
    ids = ids.filter(idOk).slice(0, 100);
    if (client && modo !== "locale") {
      var r = await client.rpc("studio_segna_verifica", { cid: cid, ids: ids });
      if (!r.error) return;
      if (!erroreLocale(r.error)) throw r.error;
    }
    var m = local(KV) || {}; m[cid] = ids; local(KV, m);
  }

  // Popup di chiusura: cosa ho capito, cosa non è chiaro, obiettivo raggiunto? Finisce nella relazione del giorno.
  var chiusuraAperta = false;
  function chiusura(cid, poi) {
    if (chiusuraAperta) return; chiusuraAperta = true;
    caricaCss();
    var o = obiettivo(cid) || {}, fatto = !!o.fatto;
    var capito = h("textarea", { rows: 3, maxlength: 600, placeholder: "Oggi ho capito che…", "aria-label": "Cosa ho capito oggi" });
    var dubbi = h("textarea", { rows: 3, maxlength: 600, placeholder: "Non mi è ancora chiaro…", "aria-label": "Cosa non mi è ancora chiaro" });
    var ost = h("input", { maxlength: 200, placeholder: "Cosa mi ha fermato (facoltativo)", "aria-label": "Cosa mi ha fermato" });
    capito.value = o.capito || ""; dubbi.value = o.dubbi || ""; ost.value = o.ostacolo || "";
    var si = h("button", { type: "button", class: fatto ? "go" : "", text: "✓ Obiettivo raggiunto" }), no = h("button", { type: "button", class: fatto ? "" : "go", text: "Non del tutto" });
    function scelta(v) { fatto = v; si.className = v ? "go" : ""; no.className = v ? "" : "go"; ost.hidden = v; }
    si.onclick = function () { scelta(true); }; no.onclick = function () { scelta(false); };
    var ov = h("div", { class: "studio-ask studio-chiusura", role: "dialog", "aria-modal": "true", "aria-labelledby": "studio-chiusura-t" },
      h("div", { class: "studio-ask-box" },
        h("h2", { id: "studio-chiusura-t", text: "🏁 Prima di chiudere" }),
        o.studio || o.ricerca ? h("p", { class: "small" }, h("b", { text: "Il tuo obiettivo: " }), descriviObiettivo(o)) : null,
        o.studio || o.ricerca ? h("div", { class: "studio-chiusura-sn" }, si, no) : null,
        ost,
        h("label", { class: "studio-chiusura-l" }, h("span", { text: "Cosa ho capito" }), capito),
        h("label", { class: "studio-chiusura-l" }, h("span", { text: "Cosa non mi è ancora chiaro" }), dubbi),
        h("div", { class: "studio-ask-btns" },
          h("button", { type: "button", class: "go", onclick: function () {
            aggiornaObiettivo(cid, { fatto: fatto, capito: capito.value.trim().slice(0, 600), dubbi: dubbi.value.trim().slice(0, 600), ostacolo: fatto ? "" : ost.value.trim().slice(0, 200), chiuso: true });
            ov.remove(); chiusuraAperta = false; if (poi) poi();
          } }, "Aggiungi alla relazione"),
          h("button", { type: "button", onclick: async function () {
            aggiornaObiettivo(cid, { fatto: fatto, capito: capito.value.trim().slice(0, 600), dubbi: dubbi.value.trim().slice(0, 600), ostacolo: fatto ? "" : ost.value.trim().slice(0, 200), chiuso: true });
            await carica("relazione.js", function () { return !!window.NovaulaRelazione; });
            try { await window.NovaulaRelazione.scaricaOggi({ id: cid, name: cid.toUpperCase() }, { h: h, classParts: function (k) { return [String(k.name || k.id).split(" ")[0], ""]; }, toast: avviso }); } catch (e) { avviso("Non sono riuscito a scaricare il file: aprilo da Diari."); }
            ov.remove(); chiusuraAperta = false; if (poi) poi();
          } }, "💾 Aggiungi e salva il mio file"),
          h("button", { type: "button", onclick: function () { aggiornaObiettivo(cid, { chiuso: true }); ov.remove(); chiusuraAperta = false; if (poi) poi(); } }, "Non ora")),
        h("p", { class: "studio-ask-note", text: "Resta solo su questo dispositivo, nella relazione di oggi. Se domani cambi PC, salva il file e riaprilo da Diari con «📂 Apri il mio file». Niente nomi." })));
    scelta(fatto);
    document.body.appendChild(ov);
    setTimeout(function () { capito.focus(); }, 50);
  }
  function descriviObiettivo(o) {
    return [o.studio ? "studio «" + o.studio.title + "»" : "", o.ricerca ? "ricerco «" + o.ricerca + "»" : ""].filter(Boolean).join(" · ");
  }
  // In aula, negli ultimi 5 minuti dell'ora, la chiusura si apre da sola (una volta al giorno)
  function forseChiusura() {
    var s = sessione(); if (!s || document.hidden) return;
    var f = fineOra[s.cid]; if (f == null) return;
    var d = new Date(), t = d.getHours() * 60 + d.getMinutes(), o = obiettivo(s.cid);
    if (t >= f - 5 && t < f + 10 && !(o && o.chiuso)) chiusura(s.cid);
  }

  // Scheda «Obiettivo di oggi» (Lezioni): cosa studio + cosa ricerco; l'obiettivo lasciato a metà torna
  function obiettivoCard(c, x, temi, verif) {
    var card = h("section", { class: "studio-goal card" }), o = obiettivo(c.id), prev = sospeso(c.id), pr = pronto(c.id);
    function ridisegna() { card.replaceWith(obiettivoCard(c, x, temi, verif)); }
    card.appendChild(h("h3", { text: "🎯 Il mio obiettivo di oggi" }));
    if (o && (o.studio || o.ricerca) && !card._cambia) {
      card.appendChild(h("p", { class: "studio-goal-now" }, descriviObiettivo(o)));
      card.appendChild(h("div", { class: "row" },
        o.fatto ? h("span", { class: "studio-goal-ok", text: "✓ Raggiunto" }) : h("button", { type: "button", class: "btn", onclick: function () { aggiornaObiettivo(c.id, { fatto: true }); ridisegna(); } }, "✓ Fatto"),
        h("button", { type: "button", class: "btn ghost", onclick: function () { aggiornaObiettivo(c.id, { studio: null, ricerca: "", fatto: false }); ridisegna(); } }, "Cambia"),
        h("button", { type: "button", class: "btn ghost", onclick: function () { chiusura(c.id, ridisegna); } }, "🏁 Chiudi la giornata")));
      return card;
    }
    if (prev && !(o && o.scartato === prev.giorno)) {
      card.appendChild(h("div", { class: "studio-goal-prev" },
        h("p", null, h("b", { text: "L'ultima volta volevi: " }), descriviObiettivo(prev), prev.ostacolo ? " (ti aveva fermato: " + prev.ostacolo + ")" : ""),
        h("div", { class: "row" },
          h("button", { type: "button", class: "btn primary", onclick: function () { fissaObiettivo(c.id, prev); ridisegna(); } }, "▶ Continuo da lì"),
          h("button", { type: "button", class: "btn ghost", onclick: function () { aggiornaObiettivo(c.id, { scartato: prev.giorno }); ridisegna(); } }, "Scelgo altro"))));
      return card;
    }
    // «non ancora» prima, poi le altre della verifica, poi il resto
    var inV = temi.filter(function (t) { return verif.indexOf(t.id) >= 0; });
    var nonAncora = inV.filter(function (t) { return pr[t.id] !== "si"; }), pronte = inV.filter(function (t) { return pr[t.id] === "si"; });
    var altre = temi.filter(function (t) { return verif.indexOf(t.id) < 0; });
    function gruppo(lab, arr) { return arr.length ? h("optgroup", { label: lab }, arr.map(function (t) { return h("option", { value: t.id, text: t.title }); })) : null; }
    var sel = h("select", { name: "studio", "aria-label": "Cosa studio oggi" }, h("option", { value: "", text: "Scegli una lezione…" }),
      gruppo("📝 Verifica · non ancora pronto", nonAncora), gruppo("📝 Verifica · già pronto", pronte), gruppo("Le altre lezioni", altre));
    var ric = h("input", { name: "ricerca", maxlength: 140, placeholder: "Es. come si fa un menu a tendina in CSS", "aria-label": "Cosa ricerco oggi" });
    var msg = h("p", { class: "small", role: "alert" });
    var form = h("form", { class: "studio-goal-form" },
      h("label", null, h("span", { text: "📘 Cosa studio oggi" }), sel),
      h("label", null, h("span", { text: "🔎 Cosa ricerco oggi" }), ric),
      h("button", { class: "btn primary", type: "submit", text: "Fisso l'obiettivo" }), msg);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = temi.filter(function (z) { return z.id === sel.value; })[0];
      if (!t && !ric.value.trim()) { msg.textContent = "Scegli almeno una lezione o scrivi cosa vuoi ricercare."; return; }
      fissaObiettivo(c.id, { studio: t ? { id: t.id, title: t.title } : null, ricerca: ric.value.trim() });
      ridisegna();
    });
    card.appendChild(h("p", { class: "small muted", text: "Una lezione da studiare e una cosa da cercare per il tuo progetto. A fine ora segni com'è andata: tutto resta su questo dispositivo." }));
    card.appendChild(form);
    return card;
  }

  // Lezioni della prossima verifica nella lista di sempre: segno del docente, «Sono pronto?» dello studente
  function decoraVerifica(c, host, x, verif, prof) {
    var pr = pronto(c.id);
    [].forEach.call(host.querySelectorAll("li.topic[data-topic]"), function (li) {
      var tid = li.getAttribute("data-topic"), on = verif.indexOf(tid) >= 0, head = li.querySelector(".topic-head");
      if (!head) return;
      if (on) head.appendChild(h("span", { class: "badge studio-vbadge", text: "📝 Prossima verifica" }));
      if (prof) {
        head.appendChild(h("button", { type: "button", class: "btn link studio-vtoggle", onclick: async function () {
          var nuovo = on ? verif.filter(function (z) { return z !== tid; }) : verif.concat([tid]);
          try { await segnaVerifica(c.id, nuovo); x.route(); } catch (e) { x.toast(x.errText(e)); }
        } }, on ? "Togli dalla verifica" : "📝 Metti nella verifica"));
      } else if (on) {
        var v = pr[tid];
        var body = li.querySelector(".topic-body");
        body.appendChild(h("div", { class: "studio-pronto", role: "group", "aria-label": "Sono pronto?" },
          h("span", { class: "small", text: "Sono pronto? " }),
          h("button", { type: "button", class: "btn" + (v === "si" ? " on" : ""), "aria-pressed": v === "si" ? "true" : "false", onclick: function () { segnaPronto(c.id, tid, v === "si" ? null : "si"); x.route(); } }, "✓ Lo so spiegare"),
          h("button", { type: "button", class: "btn" + (v === "no" ? " on" : ""), "aria-pressed": v === "no" ? "true" : "false", onclick: function () { segnaPronto(c.id, tid, v === "no" ? null : "no"); x.route(); } }, "Non ancora")));
      }
    });
  }

  /* ---------- Aiuto tra banchi e richieste al prof (Nero, 2 gen; Licensing W1-W7) ----------
     Prima si scrive (solo qui) cosa si è provato e dove ci si blocca, poi si può chiamare un compagno che si è offerto
     su quella lezione, e solo dopo il prof (in una coda silenziosa, al massimo una volta ogni 20 minuti). */
  var PAUSA_PROF = 20 * 60000;
  async function offriAiuto(slug) {
    var s = sessione(); if (!s) return;
    aggiorna({ aiuta: slug || null });
    try { await rpc("studio_aiuto_offri", { cid: s.cid, parola: parola(s.cid), sid: s.sid, token: s.tok, lezione: slug || null }); }
    catch (e) { if (e.locale) { var m = local(KL) || {}; if (m[s.sid]) { m[s.sid].aiuta = slug || null; local(KL, m); } } else throw e; }
  }
  async function aiutanti(cid, slug) {
    try { var r = await rpc("studio_aiutanti", { cid: cid, parola: parola(cid), lezione: slug }); return (r || []).map(function (z) { return z.codice; }); }
    catch (e) {
      if (!e.locale) throw e;
      var m = local(KL) || {}, me = sessione();
      return Object.keys(m).map(function (k) { return m[k]; }).filter(function (r) { return r.class_id === cid && r.aiuta === slug && r.stato !== "fine" && (!me || r.sid !== me.sid); }).map(function (r) { return r.codice; });
    }
  }
  async function grazie(cod) {
    var s = sessione(); if (!s) return;
    if (!confirm("Dai un punto a " + cod + " per l'aiuto? I punti valgono solo oggi e non sono voti.")) return;
    try { await rpc("studio_grazie", { cid: s.cid, parola: parola(s.cid), sid: s.sid, token: s.tok, aiutante: cod }); }
    catch (e) {
      if (!e.locale) { avviso(e.message || String(e)); return; }
      var m = local("studio-punti-locali") || {}; m[cod] = (m[cod] || 0) + 1; local("studio-punti-locali", m);
    }
    aggiorna({ aiutoDa: null }); disegna(); avviso("Grazie! Il punto è arrivato a " + cod + ".");
  }
  function avviso(t) { var d = h("div", { class: "studio-unlock", role: "status" }, h("b", { text: t })); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4000); }
  function lezioniLette() {
    var p = P();
    return Object.keys(p.lez).filter(function (k) { var st = stato(k); return st.c || (st.n && st.letti >= Math.ceil(st.n * 0.8)); });
  }
  function chiediAiuto() {
    var s = sessione(); if (!s) return;
    caricaCss();
    var ov = h("div", { class: "studio-ask studio-aiuto", role: "dialog", "aria-modal": "true", "aria-labelledby": "studio-aiuto-t" }), box = h("div", { class: "studio-ask-box" });
    ov.appendChild(box);
    function chiudi() { ov.remove(); }
    var provato = h("textarea", { rows: 3, maxlength: 500, placeholder: "Ho provato a…", "aria-label": "Cosa ho provato" });
    var blocco = h("textarea", { rows: 2, maxlength: 300, placeholder: "Mi blocco quando / non capisco…", "aria-label": "Dove mi blocco" });
    provato.value = s.aiutoNota ? s.aiutoNota.provato || "" : ""; blocco.value = s.aiutoNota ? s.aiutoNota.blocco || "" : "";
    var msg = h("p", { class: "studio-ask-note", role: "alert" });
    rc(box,
      h("h2", { id: "studio-aiuto-t", text: "✋ Prima proviamo così" }),
      h("p", { class: "small", text: "Scrivilo in due righe: spesso, mentre lo scrivi, la soluzione arriva da sola. Resta solo su questo dispositivo." }),
      h("label", { class: "studio-chiusura-l" }, h("span", { text: "Cosa ho provato" }), provato),
      h("label", { class: "studio-chiusura-l" }, h("span", { text: "Dove mi blocco, esattamente" }), blocco),
      msg,
      h("div", { class: "studio-ask-btns" },
        h("button", { type: "button", class: "go", onclick: function () {
          if ((provato.value.trim() + blocco.value.trim()).length < 20) { msg.textContent = "Scrivi almeno una riga su cosa hai provato e dove ti blocchi."; return; }
          aggiorna({ aiutoNota: { provato: provato.value.trim(), blocco: blocco.value.trim() } });
          passo2();
        } }, "Avanti"),
        h("button", { type: "button", onclick: function () { aggiorna({ aiutoNota: { provato: provato.value.trim(), blocco: blocco.value.trim() } }); chiudi(); } }, "Ho risolto da solo")));
    async function passo2() {
      var s2 = sessione(), slug = s2.lezione, codici = [];
      rc(box, h("h2", { id: "studio-aiuto-t", text: "🤝 Chiedi a un compagno" }), h("p", { class: "small", text: "Cerco chi si è offerto di aiutare…" }));
      if (slug) { try { codici = (await aiutanti(s2.cid, slug)).filter(function (c) { return c !== s2.codice; }); } catch (e) {} }
      var attesa = s2.profAt ? PAUSA_PROF - (Date.now() - s2.profAt) : 0;
      rc(box,
        h("h2", { id: "studio-aiuto-t", text: "🤝 Chiedi a un compagno" }),
        slug ? h("p", { class: "small" }, "Sulla lezione ", h("b", { text: TITOLI[slug] || slug.replace(/-/g, " ") }), codici.length ? " si sono offerti:" : " per ora non si è offerto nessuno.")
          : h("p", { class: "small", text: "Apri la lezione su cui ti blocchi: così vedi chi può aiutarti." }),
        codici.length ? h("div", { class: "studio-aiuto-codici" }, codici.map(function (cod) {
          return h("button", { type: "button", class: "studio-aiuto-cod", onclick: function () { aggiorna({ aiutoDa: cod }); disegna(); chiudi(); avviso("Vai da " + cod + " con quello che hai scritto. Poi tocca «🤝 " + cod + " mi ha aiutato»."); } }, cod);
        })) : null,
        h("div", { class: "studio-ask-btns" },
          attesa > 0 ? h("p", { class: "small", text: "Al prof puoi chiedere di nuovo tra " + Math.ceil(attesa / 60000) + " min. Intanto prova con un compagno o rileggi la slide." })
            : h("button", { type: "button", class: "go", onclick: function () { aggiorna({ profAt: Date.now() }); scegli("aiuto"); chiudi(); } }, "🙋 Chiedi al prof (entri in coda)"),
          h("button", { type: "button", onclick: chiudi }, "Torno a provare")),
        h("p", { class: "studio-ask-note", text: "Il prof vede solo il codice del banco, in una coda. Quando arriva, mostragli cosa hai scritto." }));
    }
    document.body.appendChild(ov);
    setTimeout(function () { provato.focus(); }, 50);
  }
  function offriCard() {
    var s = sessione(), lette = lezioniLette();
    var sel = h("select", { "aria-label": "Lezione su cui puoi aiutare" }, h("option", { value: "", text: lette.length ? "No, per ora no" : "Finisci una lezione per poter aiutare" }),
      lette.map(function (k) { return h("option", { value: k, text: TITOLI[k] || k.replace(/-/g, " ") }); }));
    sel.value = s.aiuta || ""; sel.disabled = !lette.length;
    sel.addEventListener("change", function () { offriAiuto(sel.value).catch(function (e) { avviso(e.message || String(e)); }); });
    return h("div", { class: "studio-offri" },
      h("label", null, h("span", { text: "🤝 Posso aiutare i compagni su" }), sel),
      h("p", { class: "small muted", text: "Gli altri vedono solo il codice del tuo banco e la lezione. Chi aiuti può darti un punto: vale solo oggi, lo vede solo il prof e non è un voto." }));
  }

  // 3.26.0 (Nero, 2 gen): lo studio non è facoltativo. Chi apre una lezione di una classe senza aver iniziato
  // scrive prima il codice del banco. Il docente (account collegato) entra sempre.
  function profQui() {
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^sb-.*-auth-token$/.test(k) && localStorage.getItem(k)) return true; } } catch (e) {}
    return false;
  }
  // 3.28.0 (Nero, 2 gen): «Continua» riporta alla slide o alla relazione dove eri rimasto (solo su questo dispositivo)
  var KD = "studio-dove";
  function ricorda(cid, d) {
    if (!cid || !d || !/^(lezione|esercizi|relazione)$/.test(d.tipo)) return;
    var m = local(KD) || {};
    m[cid] = { giorno: oggi(), tipo: d.tipo, href: String(d.href || "").slice(0, 400), titolo: String(d.titolo || "").slice(0, 160), n: d.n || null, tot: d.tot || null, t: Date.now() };
    Object.keys(m).forEach(function (k) { if (Date.now() - (m[k].t || 0) > 14 * 864e5) delete m[k]; });
    local(KD, m);
  }
  function dove(cid) { var m = local(KD) || {}; var d = m[cid]; return d && /^(\/(?!\/)|#\/)/.test(d.href) ? d : null; }
  function continuaBtn(cid) {
    var d = dove(cid); if (!d) return null;
    var ico = d.tipo === "relazione" ? "📝" : d.tipo === "esercizi" ? "✎" : "📘";
    var dove2 = d.tipo === "relazione" ? "la relazione" : (d.titolo || "la lezione") + (d.n ? " · slide " + d.n + (d.tot ? "/" + d.tot : "") : "");
    var quando = d.giorno === oggi() ? "" : " (dal " + d.giorno.slice(8) + "/" + d.giorno.slice(5, 7) + ")";
    return h("a", { class: "btn primary studio-continua", href: d.href, onclick: function () { if (sessione()) attivita(d.tipo, null); } },
      h("span", { "aria-hidden": "true", text: "▶ " }), h("b", { text: "Continua" }), h("span", { class: "studio-continua-dove", text: " " + ico + " " + dove2 + quando }));
  }
  function classeDa() {
    var m = /(?:^|[?&])da=c(?:%2F|\/)([a-z0-9]+)/i.exec(location.search);
    if (m) return m[1];
    try { return localStorage.getItem("last-class") || null; } catch (e) { return null; }
  }
  function chiediAvvio(cid, poi) {
    caricaCss();
    var msg = h("p", { class: "studio-ask-note", role: "alert" });
    var inp = h("input", { name: "cod", required: true, maxlength: 8, pattern: "[A-Za-z0-9\\-]{1,8}", placeholder: "Es. PC07", autocomplete: "off", autocapitalize: "characters", "aria-label": "Il codice del tuo banco o PC", class: "studio-ask-input" });
    var form = h("form", { class: "studio-ask-btns" }, inp, h("button", { type: "submit", class: "go", text: "▶ Inizio a studiare" }));
    var ov = h("div", { class: "studio-ask studio-avvio", role: "dialog", "aria-modal": "true", "aria-labelledby": "studio-avvio-t" },
      h("div", { class: "studio-ask-box" },
        h("h2", { id: "studio-avvio-t", text: "🧭 Prima di iniziare" }),
        h("p", { text: "Scrivi il codice che trovi sul tuo banco o sul PC (niente nomi). Poi la lezione si apre." }),
        form, msg,
        h("p", { class: "studio-ask-note", text: "Se resti fermo per qualche minuto Novaula ti chiede «Ci sei?». Gli avvisi durano solo oggi e non servono per i voti né per il comportamento." })));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      try { avvia(cid, inp.value); ov.remove(); poi(); }
      catch (err) { msg.textContent = err.message; }
    });
    function ferma(e) { if (document.body.contains(ov) && !ov.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } else if (!document.body.contains(ov)) document.removeEventListener("keydown", ferma, true); }
    document.addEventListener("keydown", ferma, true);
    document.body.appendChild(ov);
    setTimeout(function () { inp.focus(); }, 50);
  }
  function deck(o) {
    // o: { slides, slug, title, isEx, lessonSlug, current(), go(i), setGate(fn), reader() }
    if (!o._ok && !sessione() && !profQui()) {
      var cidA = classeDa();
      if (cidA) { inClasse(cidA).then(function (si) { o._ok = true; if (si) chiediAvvio(cidA, function () { deck(o); }); else deck(o); }); return; }
    }
    var attiva = !!sessione() || /[?&]studio\b/.test(location.search);
    var slug = o.isEx ? o.lessonSlug : o.slug;
    if (!slugOk(slug)) return;
    TITOLI[slug] = o.title;
    var p = P(), L = lez(p, slug);
    if (!o.isEx) L.n = o.slides.length; else L.nes = Math.max(0, o.slides.length - 1);
    salvaP(p, true);
    caricaCss();
    if (sessione()) { guardia(); attivita(o.isEx ? "esercizi" : "lezione", slug); }
    (function () { // «Continua»: dove sono rimasto (anche a casa, solo su questo dispositivo)
      var tipo = o.isEx ? "esercizi" : "lezione";
      function qui(i) { ricorda(classeDa(), { tipo: tipo, href: location.pathname + location.search + "#" + (i + 1), titolo: o.title, n: i + 1, tot: o.slides.length }); }
      qui(o.current()); document.addEventListener("slide", function (e) { qui(e.detail.index); });
    })();
    if (o.isEx) return esercizi(o, slug);
    // 3.28.1 (Nero, 2 gen: «Where do I see questions?»): le tappe si vedono sempre, anche a casa e per il prof.
    // Senza una sessione in aula non bloccano il passo avanti: si aprono passando oltre la slide e con «⛳ Domande».

    // Parole per slide → tempo minimo (circa 4 parole al secondo, tra 6 e 50 secondi)
    var minimo = o.slides.map(function (s) {
      var c = s.cloneNode(true); [].forEach.call(c.querySelectorAll(".notes,.foot,.es-link,.fine-esercizi,script,style"), function (e) { e.remove(); });
      var w = (c.textContent || "").trim().split(/\s+/).filter(Boolean).length;
      return Math.min(50, Math.max(6, Math.round(w / 4))) * 1000;
    });
    var tappe = [], cur = o.current(), dal = Date.now(), tempo = {};
    function visto(i) { return (lezione(slug) || {}).v && lezione(slug).v[i] === "1"; }
    function segna(i) { var q = P(), l = lez(q, slug); if (l.v[i] === "1") return; l.v = bit(l.v, i, true); salvaP(q); barra(); }
    function accumula() { if (document.hidden) { dal = Date.now(); return; } tempo[cur] = (tempo[cur] || 0) + (Date.now() - dal); dal = Date.now(); if (tempo[cur] >= minimo[cur]) segna(cur); }
    setInterval(accumula, 1000);
    document.addEventListener("visibilitychange", function () { dal = Date.now(); });
    document.addEventListener("slide", function (e) {
      var prima = cur; accumula(); cur = e.detail.index; dal = Date.now(); barra();
      if (bloccaOra()) { if (o.reader()) controllaTappe(cur); }
      else { var t = o.reader() ? prossimaBloccata(0, cur) : (cur === prima + 1 ? tappaDopo(prima) : null) || (cur === o.slides.length - 1 ? tappaDopo(cur) : null); if (t && !offerte[t.dopo]) { offerte[t.dopo] = 1; apriTappa(t); } }
    });
    var offerte = {}; // senza sessione: ogni tappa si propone da sola una volta sola
    function bloccaOra() { return !!sessione() || /[?&]studio\b/.test(location.search); }

    // Barra dei progressi della lezione, sopra la barra del visualizzatore
    var pb = h("div", { class: "studio-deckbar" }), bar = document.querySelector(".viewer .bar");
    if (bar && attiva) bar.parentNode.insertBefore(pb, bar);
    var domBtn = h("button", { type: "button", class: "studio-dom-btn", hidden: true, title: "Le domande di controllo della lezione", onclick: function () {
      var l = lez(P(), slug), t = tappe.filter(function (z) { return l.tp.indexOf(z.dopo) < 0; })[0] || tappe[0]; if (t) apriTappa(t);
    } }, "⛳ ", h("span", { class: "hide-s", text: "Domande" }));
    if (bar) { var rdB = bar.querySelector(".rd"); if (rdB) bar.insertBefore(domBtn, rdB); else bar.appendChild(domBtn); }
    function barra() {
      var st = stato(slug);
      rc(pb, 
        h("span", { class: "studio-deckbar-lab", text: "📘 " + st.letti + "/" + st.n + " slide lette" + (st.ntp ? " · ⛳ " + st.tappe + "/" + st.ntp + " tappe" : "") }),
        h("span", { class: "studio-meter", "aria-hidden": "true" }, h("i", { style: "width:" + Math.round(st.letti / Math.max(1, st.n) * 100) + "%" })),
        st.c ? h("span", { class: "studio-deckbar-ok", text: "Traguardo 📘 raggiunto" }) : null);
    }
    barra();

    function tappaDopo(i) { return tappe.filter(function (t) { return t.dopo - 1 === i && lez(P(), slug).tp.indexOf(t.dopo) < 0; })[0]; }
    function prossimaBloccata(da, a) { return tappe.filter(function (t) { return t.dopo - 1 >= da && t.dopo - 1 < a && (lezione(slug).tp || []).indexOf(t.dopo) < 0; })[0]; }
    o.setGate(function (da, a) {
      if (!sessione() && !/[?&]studio\b/.test(location.search)) return true;
      if (a <= da) return true;
      var t = prossimaBloccata(da, a);
      if (t) { if (da !== t.dopo - 1) o.go(t.dopo - 1); apriTappa(t); return false; }
      if (a === da + 1 && !visto(da)) {
        accumula();
        var resta = minimo[da] - (tempo[da] || 0);
        if (resta > 1500) { avvisoRitmo(resta); var q = P(), l = lez(q, slug); l.fr = (l.fr || 0) + 1; salvaP(q, true); return false; }
      }
      return true;
    });
    function controllaTappe(i) { var t = prossimaBloccata(0, i); if (t) apriTappa(t); }

    // Le tappe: domande in contenuti/percorso/domande/<slug>.json
    fetch("domande/" + slug + ".json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.tappe) return;
      tappe = d.tappe.filter(function (t) { return t.dopo >= 1 && t.dopo <= o.slides.length; });
      var q = P(), l = lez(q, slug); l.ntp = tappe.length; salvaP(q, true); barra();
      domBtn.hidden = !tappe.length;
      if (d.obiettivi) local("studio-obiettivi-" + slug, d.obiettivi);
    }).catch(function () {});

    var avvisoT = null;
    function avvisoRitmo(ms) {
      var old = document.querySelector(".studio-ritmo"); if (old) old.remove();
      var t = h("div", { class: "studio-ritmo", role: "status" }, "🐢 Con calma: questa slide merita ancora ", h("b", { text: Math.ceil(ms / 1000) + " secondi" }), " di lettura.");
      document.body.appendChild(t); clearTimeout(avvisoT); avvisoT = setTimeout(function () { t.remove(); }, 2600);
    }
    function mescola(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    function apriTappa(t) {
      if (document.querySelector(".studio-tappa")) return;
      var n = tappe.indexOf(t) + 1, qi = 0;
      var box = h("div", { class: "studio-tappa-box" }), wrap = h("div", { class: "studio-tappa", role: "dialog", "aria-modal": "true", "aria-label": "Tappa " + n }, box);
      document.body.appendChild(wrap);
      function chiudi() { wrap.remove(); }
      function domanda() {
        var d = t.domande[qi], scelte = mescola(d.a.map(function (txt, i) { return { t: txt, ok: i === d.ok }; }));
        var fb = h("div", { class: "studio-fb", "aria-live": "polite" });
        rc(box, 
          h("p", { class: "studio-tappa-k", text: "⛳ Tappa " + n + " di " + tappe.length + " · " + t.titolo }),
          h("div", { class: "studio-dots", "aria-hidden": "true" }, t.domande.map(function (_, i) { return h("i", { class: i < qi ? "ok" : i === qi ? "on" : "" }); })),
          h("h3", { text: d.q }),
          h("div", { class: "studio-scelte" }, scelte.map(function (s) {
            return h("button", { type: "button", onclick: function (e) {
              [].forEach.call(box.querySelectorAll(".studio-scelte button"), function (b) { b.disabled = true; });
              e.currentTarget.classList.add(s.ok ? "giusta" : "sbagliata");
              if (s.ok) rc(fb, h("p", { class: "ok" }, h("b", { text: "Giusto. " }), d.perche),
                h("button", { type: "button", class: "go", onclick: function () { qi++; if (qi < t.domande.length) domanda(); else fatta(); } }, qi + 1 < t.domande.length ? "Avanti →" : "Chiudi la tappa ✓"));
              else rc(fb, h("p", { class: "no" }, h("b", { text: "Non ancora. " }), d.perche),
                h("div", { class: "row" },
                  d.slide ? h("button", { type: "button", onclick: function () { chiudi(); o.go(d.slide - 1); } }, "↩ Rileggi la slide " + d.slide) : null,
                  h("button", { type: "button", class: "go", onclick: domanda }, "Riprova")));
              var f = fb.querySelector("button.go"); if (f) f.focus();
            } }, s.t);
          })), fb,
          h("button", { type: "button", class: "studio-tappa-x", onclick: chiudi, "aria-label": "Chiudi e rileggi" }, "✕"));
      }
      function fatta() {
        var q = P(), l = lez(q, slug); if (l.tp.indexOf(t.dopo) < 0) l.tp.push(t.dopo); salvaP(q); barra();
        rc(box, h("div", { class: "studio-tappa-fine" },
          h("p", { class: "big", "aria-hidden": "true", text: "⛳" }), h("h3", { text: "Tappa " + n + " superata" }),
          h("p", { text: l.tp.length >= tappe.length ? "Hai superato tutte le tappe di questa lezione." : "Ne mancano " + (tappe.length - l.tp.length) + "." }),
          h("button", { type: "button", class: "go", onclick: function () { chiudi(); if (t.dopo < o.slides.length) o.go(t.dopo); } }, t.dopo < o.slides.length ? "Continua la lezione →" : "Fine ✓")));
        box.querySelector("button.go").focus();
      }
      domanda();
    }
  }
  // Scheda esercizi: «✓ Fatto» su ogni esercizio (lo studente lo segna dopo aver controllato la soluzione)
  function esercizi(o, slug) {
    o.slides.forEach(function (s, i) {
      if (i === 0) return;
      var b = h("button", { type: "button", class: "studio-fatto" });
      function paint() { var on = ((lezione(slug) || {}).es || "")[i - 1] === "1"; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "✓ Fatto" : "☐ L'ho fatto e ho controllato"; }
      b.addEventListener("click", function (e) { e.stopPropagation(); var q = P(), l = lez(q, slug), on = (l.es || "")[i - 1] === "1"; l.es = bit(l.es, i - 1, !on); salvaP(q); paint(); });
      paint(); s.appendChild(b);
    });
  }

  function caricaCss() {
    if (document.querySelector("link[data-studio]")) return;
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = BASE + "studio.css"; l.setAttribute("data-studio", ""); document.head.appendChild(l);
  }

  /* =====================================================================
     PAGINA «LEZIONI» (app.js → orizzonti.js): missioni, barre, traguardi
     ===================================================================== */
  async function board(c, box, x) {
    // 3.26.0 (Nero, 2 gen): la lista delle lezioni resta quella di sempre (Programma, aspetto marino);
    // qui si aggiungono solo l'avvio obbligatorio dello studio, i traguardi e la chiave.
    var h2 = x.h;
    await ricarica();
    nuoviTraguardi(P()); // traguardi guadagnati altrove (altri PC, lezioni aperte prima) si sbloccano qui
    try { (await x.api.materials(c.id)).forEach(function (m) { var k = /contenuti\/percorso\/([\w-]+)\.html/.exec(m.url || ""); if (k && !/-esercizi$/.test(k[1])) TITOLI[k[1]] = m.title; }); } catch (e) {}
    var prof = !!(x.api.isTeacher && x.api.isTeacher()), aula = await inClasse(c.id);
    if (!aula) await fuoriOrario();
    var s = sessione(), dentro = prof || !aula || !!(s && s.cid === c.id);
    if (dentro && !prof) { var cb = continuaBtn(c.id); if (cb) box.insertBefore(h2("div", { class: "studio-continua-row" }, cb), box.firstChild); } // primo sotto le schede
    if (aula || prof) box.appendChild(sessioneCard(c, x));
    else box.appendChild(aCasa());
    var host = h2("div", { class: "studio-program" + (dentro ? "" : " studio-locked") });
    if (!dentro) {
      host.appendChild(h2("p", { class: "studio-lock-note" }, h2("span", { "aria-hidden": "true", text: "🔒 " }), "Le lezioni si aprono dopo «Inizio a studiare»: scrivi prima il codice del banco qui sopra."));
      host.addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest("a"); if (!a) return;
        e.preventDefault(); e.stopPropagation();
        var inp = box.querySelector(".studio-start input");
        if (inp) { inp.scrollIntoView({ block: "center", behavior: "smooth" }); setTimeout(function () { inp.focus(); }, 300); }
        x.toast("Prima scrivi il codice del banco e tocca «Inizio a studiare».");
      }, true);
    }
    box.appendChild(host);
    var goalSlot = h("div");
    host.parentNode.insertBefore(goalSlot, host);
    if (x.programma) await x.programma(c, host);
    var verif = await verifica(c.id);
    var temi = [].map.call(host.querySelectorAll("li.topic[data-topic]"), function (li) { var t = li.querySelector(".topic-head h2"); return { id: li.getAttribute("data-topic"), title: t ? t.textContent : "" }; });
    decoraVerifica(c, host, x, verif, prof);
    if (verif.length && !prof) {
      var pr = pronto(c.id), ok = verif.filter(function (t) { return pr[t] === "si"; }).length;
      goalSlot.appendChild(h("p", { class: "studio-vsum" }, h("b", { text: "📝 Prossima verifica: " }), verif.length + (verif.length === 1 ? " lezione" : " lezioni") + " segnate dal prof · sai spiegarne " + ok + ". Lo vedi solo tu."));
    }
    if (!prof) goalSlot.appendChild(obiettivoCard(c, x, temi, verif));
    else if (verif.length) goalSlot.appendChild(h("p", { class: "studio-vsum" }, h("b", { text: "📝 Prossima verifica: " }), verif.length + (verif.length === 1 ? " lezione segnata" : " lezioni segnate") + ". Tocca «Metti nella verifica» / «Togli» su ogni lezione."));
    var p = P(), sblocc = p.tro.filter(function (t) { return TRAGUARDI.some(function (x) { return x[0] === t; }); }).length;
    box.appendChild(h2("details", { class: "studio-medals card" },
      h2("summary", null, h2("b", { text: "🏅 I tuoi traguardi " }), h2("span", { class: "muted small", text: sblocc + " su " + TRAGUARDI.length })),
      h2("ul", { class: "studio-medal-list" }, TRAGUARDI.map(function (t) {
        var on = p.tro.indexOf(t[0]) >= 0;
        return h2("li", { class: on ? "on" : "", title: t[3] }, h2("span", { class: "m-ico", "aria-hidden": "true", text: on ? t[1] : "🔒" }), h2("b", { text: t[2] }), h2("small", { text: t[3] }));
      })),
      h2("p", { class: "small muted", text: "I traguardi sono il tuo gioco per orientarti: non sono voti, non vanno sul registro e non certificano nulla. Il prof non vede i tuoi traguardi." })));
    box.appendChild(chiaveCard(c, x));
  }

  function aCasa() {
    return h("p", { class: "studio-casa" }, h("span", { "aria-hidden": "true", text: "🏠 " }), h("b", { text: "A casa non serve il codice. " }),
      "Le lezioni si aprono libere e al prof non arriva niente. Il codice del banco serve solo in aula, durante l'ora di lezione.");
  }
  function sessioneCard(c, x) {
    var s = sessione(), card = h("section", { class: "studio-session card" });
    if (s && s.cid === c.id) {
      card.appendChild(h("div", { class: "studio-session-on" },
        h("p", { class: "studio-big-code", text: s.codice }),
        h("div", null, h("h3", { text: "Sei in studio" }),
          h("p", { class: "small", text: "Il codice del tuo banco è " + s.codice + ". Se ti blocchi tocca «✋ Aiuto» in alto: il prof vede il codice e passa da te. Se lavori sul quaderno o su un altro programma, tocca «📓 Fuori»." }),
          s.server === "locale" ? h("p", { class: "small muted", text: "Anteprima: gli avvisi restano su questo dispositivo." }) : null,
          offriCard(),
          h("div", { class: "row" },
            h("a", { class: "btn", href: "#/c/" + c.id + "/diari", onclick: function () { attivita("relazione"); } }, "📝 Relazione di oggi"),
            h("button", { type: "button", class: "btn ghost", onclick: function () { if (confirm("Finisci lo studio di oggi su questo dispositivo?")) { termina(); x.route(); } } }, "Fine")))));
      return card;
    }
    var entra = !!parola(c.id) || (x.api.isTeacher && x.api.isTeacher());
    var msg = h("div");
    var form = h("form", { class: "studio-start" },
      h("label", null, h("span", { text: "Il codice del tuo banco o PC" }),
        h("input", { name: "cod", required: true, maxlength: 8, pattern: "[A-Za-z0-9\\-]{1,8}", placeholder: "Es. PC07", autocomplete: "off", autocapitalize: "characters" })),
      h("button", { class: "btn primary", type: "submit", text: "▶ Inizio a studiare" }));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      try { avvia(c.id, form.cod.value); x.route(); }
      catch (err) { rc(msg, x.notice("err", err.message)); }
    });
    card.appendChild(h("h3", { text: "🧭 Studio in autonomia" }));
    card.appendChild(h("p", { text: "Scrivi il codice che trovi sul tuo banco o sul PC (niente nomi). Se resti fermo per qualche minuto Novaula ti chiede «Ci sei?». Se non rispondi, il prof vede il codice e passa a vedere. Se ti serve una mano, lo chiami da qui." }));
    if (!entra) card.appendChild(h("p", { class: "small" }, "Prima serve la parola della classe: la trovi nella scheda ", h("a", { href: "#/c/" + c.id + "/diari", text: "Diari" }), ". Intanto puoi studiare: gli avvisi restano su questo dispositivo."));
    card.appendChild(form); card.appendChild(msg);
    card.appendChild(h("p", { class: "small muted", text: "Gli avvisi durano solo oggi e non servono per i voti o per il comportamento." }));
    return card;
  }

  function chiaveCard(c, x) {
    var k = chiave(), msg = h("div"), card = h("section", { class: "studio-key card" });
    card.appendChild(h("h3", { text: "🔑 La chiave dei traguardi" }));
    if (k && k.cid === c.id) {
      card.appendChild(h("p", null, "I tuoi traguardi sono salvati con la chiave ", h("code", { class: "studio-key-code", text: k.chiave }), ". Scrivila sul quaderno: con lei li ritrovi su ogni PC."));
      if (!k.id) card.appendChild(h("p", { class: "small muted", text: "Anteprima: per ora la chiave vale solo su questo dispositivo." }));
      if (k.err) card.appendChild(x.notice("err", "Ultimo salvataggio non riuscito: " + k.err));
      card.appendChild(h("div", { class: "row" },
        h("button", { type: "button", class: "btn ghost", onclick: function () { if (confirm("Togliere i traguardi da questo PC? Restano salvati con la chiave: li ritrovi scrivendola di nuovo.")) { azzeraDispositivo(); x.route(); } } }, "Esci da questo PC")));
      card.appendChild(h("p", { class: "small muted", text: "Se perdi la chiave, i traguardi salvati con lei non si recuperano: nessuno sa quale è tua. Ogni anno, a fine agosto, si cancellano." }));
      return card;
    }
    card.appendChild(h("p", { text: "Su un PC condiviso i traguardi si perderebbero. Con la chiave (tre parole e un numero, da scrivere sul quaderno) ti seguono ovunque. È anonima: il prof non vede i traguardi di nessuno." }));
    var form = h("form", { class: "row studio-keyform" },
      h("input", { name: "k", placeholder: "Ho già una chiave: vela-faro-luna-123", autocomplete: "off", "aria-label": "La tua chiave" }),
      h("button", { class: "btn", type: "submit", text: "Usa la mia chiave" }));
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await usaChiave(c.id, form.k.value); x.route(); }
      catch (err) { rc(msg, x.notice("err", err.locale ? "Le chiavi funzionano quando la scuola le ha attivate: per ora i traguardi restano su questo dispositivo." : err.message)); }
    });
    card.appendChild(h("div", { class: "row" }, h("button", { type: "button", class: "btn primary", onclick: async function () {
      try { var nk = await creaChiave(c.id); rc(msg, x.notice("ok", "La tua chiave è " + nk + ". Scrivila subito sul quaderno.")); setTimeout(x.route, 2500); }
      catch (err) { rc(msg, x.notice("err", err.message)); }
    } }, "✨ Crea la mia chiave")));
    card.appendChild(form); card.appendChild(msg);
    return card;
  }

  /* =====================================================================
     DOCENTE: i banchi in tempo reale (solo i codici, solo oggi)
     ===================================================================== */
  var NOMI_STATO = { aiuto: ["✋", "Chiede aiuto"], assente: ["🚶", "Passa a vedere"], fuori: ["📓", "Al quaderno / fuori"], pausa: ["☕", "In pausa"], attivo: ["🟢", "Studia"], visto: ["👀", "Visto"], fine: ["🏁", "Ha finito"] };
  var ORDINE = { aiuto: 0, assente: 1, pausa: 2, fuori: 3, attivo: 4, visto: 5, fine: 6 };
  function docente(app, x) {
    var sb = x.sb, rows = [], live = "locale", ch = null, beep = null, giaVisti = {};
    app.appendChild(h("a", { class: "back", href: "#/docente", text: "← Area docente" }));
    app.appendChild(h("h1", { text: "🧭 Studio in classe" }));
    app.appendChild(h("p", { class: "muted", text: "I banchi in studio autonomo, solo per codice. Un banco diventa «Passa a vedere» quando lo studente non risponde a «Ci sei?». Tutto si cancella a fine giornata e non serve per voti o comportamento." }));
    var filtro = h("select", { "aria-label": "Classe" }, h("option", { value: "", text: "Tutte le classi" }), (x.classes || []).map(function (c) { return h("option", { value: c.id, text: x.classParts(c)[0] }); }));
    var stato = h("p", { class: "small muted" });
    var grid = h("div", { class: "studio-desks" });
    var tempi = h("details", { class: "teacher studio-times" }, h("summary", { text: "Tempi della classe" }));
    var conta = h("section", { class: "studio-count", "aria-live": "polite" });
    var coda = h("section", { class: "studio-coda card studio-riservato" }), punti = h("section", { class: "studio-punti card studio-riservato" }), turni = h("section", { class: "studio-turni card studio-riservato" });
    var acc = h("div", { class: "studio-acc" });
    app.appendChild(h("div", { class: "row studio-desk-tools" }, filtro, stato));
    app.appendChild(acc);
    app.appendChild(conta);
    app.appendChild(h("div", { class: "studio-mon-row" }, coda, turni));
    grid.classList.add("studio-riservato");
    app.appendChild(grid);
    app.appendChild(punti);
    app.appendChild(tempi);
    // 3.28.0 (Nero, 2 gen): si apre sulla classe dell'ora (o quella nell'indirizzo), con le sue lezioni a un tocco
    var lezLink = h("a", { class: "btn ghost studio-lez-link", hidden: true });
    filtro.parentNode.appendChild(lezLink);
    function lezAgg() {
      var cid = filtro.value, c = (x.classes || []).filter(function (k) { return k.id === cid; })[0];
      lezLink.hidden = !c; if (!c) return;
      lezLink.href = "#/c/" + cid + "/lezioni"; lezLink.textContent = "📚 Lezioni di " + x.classParts(c)[0];
      if (location.hash.split("/")[3] !== cid) history.replaceState(null, "", "#/docente/studio/" + cid);
    }
    var daUrl = (location.hash.split("/")[3] || "").toLowerCase();
    if (daUrl && [].some.call(filtro.options, function (o) { return o.value === daUrl; })) filtro.value = daUrl;
    else classeInOra(x.classes).then(function (r) { if (r && !filtro.value) { filtro.value = r.id; filtro.dispatchEvent(new Event("change")); } });
    filtro.addEventListener("change", function () { T.lista = []; T.i = 0; T.fine = 0; paint(); tempiForm(); accendiForm(); turniDisegna(); lezAgg(); });
    lezAgg();
    // Fuori dall'orario della classe il codice non serve (Licensing R1): per uno studio in aula in un'altra ora, il docente lo accende per oggi
    async function accendiForm() {
      var cid = filtro.value;
      if (!cid) { rc(acc, h("p", { class: "small muted", text: "Il codice del banco serve solo durante l'ora di lezione della classe. Scegli una classe per accendere lo studio in un'altra ora di oggi." })); return; }
      var on = false;
      if (live === "db") { var r = await sb.rpc("studio_acceso", { cid: cid }); on = r.data === true; }
      else { on = (local("studio-acceso-locale") || {})[cid] === oggi(); }
      rc(acc, h("p", { class: "small" }, on ? "🟢 Studio in classe acceso per oggi: anche fuori orario i ragazzi di questa classe scrivono il codice. " : "Fuori orario, per questa classe il codice non serve. ",
        h("button", { type: "button", class: "btn", onclick: async function () {
          if (live === "db") { var r2 = await sb.rpc("studio_accendi", { cid: cid, acceso: !on }); if (r2.error) return x.toast(x.errText(r2.error)); }
          else { var m = local("studio-acceso-locale") || {}; if (on) delete m[cid]; else m[cid] = oggi(); local("studio-acceso-locale", m); }
          accendiForm();
        } }, on ? "Spegni" : "Accendi lo studio per oggi")));
    }

    function paint() {
      var now = Date.now(), cid = filtro.value;
      var vis = rows.filter(function (r) { return (!cid || r.class_id === cid) && r.stato !== "fine"; })
        .sort(function (a, b) { return (ORDINE[a.stato] - ORDINE[b.stato]) || (a.codice < b.codice ? -1 : 1); });
      grid.textContent = "";
      if (!vis.length) grid.appendChild(h("p", { class: "empty", text: "Nessun banco in studio in questo momento." }));
      vis.forEach(function (r) {
        var n = NOMI_STATO[r.stato] || ["", r.stato], cls = (x.classes || []).filter(function (c) { return c.id === r.class_id; })[0];
        var cosa = r.attivita === "relazione" ? "📝 Relazione" : r.lezione ? (r.attivita === "esercizi" ? "✎ " : "📘 ") + (TITOLI[r.lezione] || r.lezione.replace(/^[a-z0-9]+-/, "").replace(/-/g, " ")) : "";
        grid.appendChild(h("article", { class: "studio-desk st-" + r.stato },
          h("p", { class: "studio-desk-code", text: r.codice }),
          h("p", { class: "studio-desk-st" }, h("span", { "aria-hidden": "true", text: n[0] + " " }), n[1]),
          cosa ? h("p", { class: "small", text: cosa }) : null,
          h("p", { class: "small muted", text: (cls ? x.classParts(cls)[0] + " · " : "") + fmtMin(now - new Date(r.updated_at).getTime()) }),
          r.stato === "aiuto" || r.stato === "assente" ? h("button", { type: "button", class: "btn", onclick: function () { visto(r); } }, "👀 Ci sono passato") : null));
      });
      var allarmi = vis.filter(function (r) { return r.stato === "aiuto" || r.stato === "assente"; });
      contaBanchi(cid);
      document.title = (allarmi.length ? "(" + allarmi.length + ") " : "") + "Studio in classe · Novaula";
      stato.textContent = (live === "db" ? "In tempo reale." : "Anteprima: banchi di questo dispositivo.") + " " + vis.length + " in studio, " + allarmi.length + " da guardare.";
      // Solo «Passa a vedere» suona; le richieste di aiuto stanno in una coda silenziosa
      allarmi.forEach(function (r) { var k = r.sid + r.stato + r.updated_at; if (!giaVisti[k]) { giaVisti[k] = 1; if (paint.pronto && r.stato === "assente") suona(); } });
      codaDisegna(vis); puntiDisegna(cid);
      if (T.lista.length) { var nuovi = vis.map(function (r) { return r.codice; }).filter(function (c, i, a) { return a.indexOf(c) === i && T.lista.indexOf(c) < 0; }); if (nuovi.length) { T.lista = T.lista.concat(nuovi); turniDisegna(); } }
      paint.pronto = true;
    }
    // Coda delle richieste al prof, in ordine di arrivo (nessun suono, nessun popup)
    function codaDisegna(vis) {
      var q = vis.filter(function (r) { return r.stato === "aiuto"; }).sort(function (a, b) { return new Date(a.updated_at) - new Date(b.updated_at); });
      var now = Date.now();
      rc(coda, h("h3", null, "🙋 In coda per il prof ", h("span", { class: "muted small", text: q.length ? q.length + "" : "" })),
        q.length ? h("ol", { class: "studio-coda-l" }, q.map(function (r) {
          return h("li", null, h("b", { text: r.codice }), h("span", { class: "muted small", text: " · da " + fmtMin(now - new Date(r.updated_at).getTime()).replace(/ fa$/, "") + (r.lezione ? " · " + (TITOLI[r.lezione] || r.lezione) : "") }),
            h("button", { type: "button", class: "btn link", onclick: function () { visto(r); } }, "👀 Fatto"));
        })) : h("p", { class: "small muted", text: "Nessuno in coda. Prima di chiamarti, gli studenti scrivono cosa hanno provato e possono chiedere a un compagno." }));
    }
    // Punti dell'aiuto tra banchi: solo oggi, solo qui, in ordine di codice (non è una classifica, non sono voti)
    async function puntiDisegna(cid) {
      var tot = {};
      if (live === "db") {
        var q = sb.from("studio_punti").select("class_id,codice").eq("giorno", oggi());
        if (cid) q = q.eq("class_id", cid);
        var r = await q; (r.data || []).forEach(function (z) { tot[z.codice] = (tot[z.codice] || 0) + 1; });
      } else tot = local("studio-punti-locali") || {};
      var cod = Object.keys(tot).sort();
      rc(punti, h("h3", { text: "🤝 Aiuto tra banchi, oggi" }),
        cod.length ? h("ul", { class: "studio-punti-l" }, cod.map(function (k) { return h("li", null, h("b", { text: k }), " " + tot[k] + (tot[k] === 1 ? " punto" : " punti")); }))
          : h("p", { class: "small muted", text: "Ancora nessun punto. Li dà chi è stato aiutato (una volta l'ora per compagno)." }),
        h("p", { class: "small muted", text: "Valgono solo per oggi e non sono voti. Si cancellano a fine giornata." }));
    }

    // Turni alla cattedra: minuti per studente, timer, chi tocca e chi viene dopo (solo su questo dispositivo)
    var T = { lista: [], i: 0, min: parseInt(localStorage.getItem("studio-turni-min"), 10) || 4, fine: 0, tick: null };
    function chiaveTurni(cid) { return "studio-turni-" + (cid || "tutte"); }
    function caricaRimasti(cid) {
      var r = local(chiaveTurni(cid));
      if (!r) return [];
      if (r.scade < Date.now()) { local(chiaveTurni(cid), null); return []; }
      if (r.giorno !== oggi()) { local(chiaveTurni(cid), null); return (r.codici || []).slice(0, 60); } // W4: tornano una volta, alla lezione dopo
      return [];
    }
    function salvaRimasti(cid) {
      var rest = T.lista.slice(T.i + (T.fine ? 1 : 0));
      if (rest.length) local(chiaveTurni(cid), { giorno: oggi(), scade: Date.now() + 14 * 86400000, codici: rest });
      else local(chiaveTurni(cid), null);
    }
    function turniDisegna() {
      var cid = filtro.value;
      clearInterval(T.tick);
      var dai = rows.filter(function (r) { return (!cid || r.class_id === cid) && r.stato !== "fine"; }).map(function (r) { return r.codice; });
      if (!T.lista.length) T.lista = caricaRimasti(cid).concat(dai.filter(function (c, i, a) { return a.indexOf(c) === i; })).filter(function (c, i, a) { return a.indexOf(c) === i; });
      var cur = T.lista[T.i], nxt = T.lista[T.i + 1];
      var timer = h("p", { class: "studio-turni-timer" });
      function aggiornaTimer() {
        if (!T.fine) { timer.textContent = T.min + ":00"; return; }
        var r = T.fine - Date.now();
        timer.textContent = r > 0 ? mmss(r) : "Tempo!";
        timer.classList.toggle("scaduto", r <= 0);
        if (r <= 0 && !T.suonato) { T.suonato = true; suona(); }
      }
      var add = h("input", { maxlength: 8, placeholder: "PC07", "aria-label": "Aggiungi un codice", pattern: "[A-Za-z0-9\-]{1,8}" });
      var min = h("input", { type: "number", min: 1, max: 30, value: T.min, "aria-label": "Minuti per studente" });
      min.addEventListener("change", function () { T.min = Math.max(1, Math.min(30, parseInt(min.value, 10) || 4)); localStorage.setItem("studio-turni-min", String(T.min)); turniDisegna(); });
      function vai(d) { T.i = Math.max(0, Math.min(T.lista.length, T.i + d)); T.fine = 0; T.suonato = false; salvaRimasti(cid); turniDisegna(); }
      rc(turni,
        h("h3", { text: "🪑 Turni alla cattedra" }),
        h("div", { class: "row studio-turni-cfg" }, h("label", null, min, " min a testa")),
        cur ? h("div", { class: "studio-turni-now" },
          h("p", { class: "small muted", text: "Tocca a" }), h("p", { class: "studio-turni-code", text: cur }), timer,
          h("div", { class: "row" },
            T.fine ? h("button", { type: "button", class: "btn", onclick: function () { T.fine += 60000; T.suonato = false; aggiornaTimer(); } }, "+1 min")
              : h("button", { type: "button", class: "btn primary", onclick: function () { T.fine = Date.now() + T.min * 60000; T.suonato = false; turniDisegna(); } }, "▶ Inizia"),
            h("button", { type: "button", class: "btn", onclick: function () { vai(1); } }, T.fine ? "✓ Prossimo" : "Salta"))) : h("p", { class: "small muted", text: T.lista.length ? "Giro finito." : "Nessun banco in lista: arrivano da soli quando gli studenti iniziano, oppure aggiungili qui." }),
        nxt ? h("p", { class: "small" }, "Dopo: ", h("b", { text: nxt }), T.lista.length - T.i - 2 > 0 ? " e altri " + (T.lista.length - T.i - 2) : "") : null,
        h("form", { class: "row studio-turni-add", onsubmit: function (e) { e.preventDefault(); var v = add.value.trim().toUpperCase(); if (codiceOk(v) && T.lista.indexOf(v) < 0) { T.lista.push(v); salvaRimasti(cid); } turniDisegna(); } },
          add, h("button", { type: "submit", class: "btn", text: "＋" }),
          h("button", { type: "button", class: "btn ghost", onclick: function () { T.lista = []; T.i = 0; T.fine = 0; local(chiaveTurni(cid), null); T.vuota = true; turniDisegna(); } }, "Svuota")),
        h("p", { class: "small muted", text: "Chi non arriva oggi resta in testa alla prossima lezione (solo su questo dispositivo, al massimo 14 giorni)." }));
      if (T.vuota) { T.vuota = false; }
      aggiornaTimer();
      if (T.fine) T.tick = setInterval(aggiornaTimer, 1000);
    }

    // Quanti banchi hanno iniziato oggi (anche chi ha già finito) e, se il prof scrive quanti sono in aula, quanti mancano.
    // Il numero dei presenti resta solo su questo dispositivo del docente.
    function contaBanchi(cid, forza) {
      if (!forza && conta.contains(document.activeElement)) return;
      var tutti = rows.filter(function (r) { return !cid || r.class_id === cid; });
      var per = {}; tutti.forEach(function (r) { per[r.stato] = (per[r.stato] || 0) + 1; });
      var kp = "studio-presenti-" + (cid || "tutte"), pres = parseInt(localStorage.getItem(kp), 10) || 0;
      var inp = h("input", { type: "number", min: 0, max: 60, value: pres || "", placeholder: "—", "aria-label": "Studenti in aula" });
      inp.addEventListener("change", function () { var v = Math.max(0, Math.min(60, parseInt(inp.value, 10) || 0)); try { v ? localStorage.setItem(kp, String(v)) : localStorage.removeItem(kp); } catch (e) {} contaBanchi(cid, true); });
      var manca = pres ? pres - tutti.length : null;
      rc(conta,
        h("p", { class: "studio-count-big" }, String(tutti.length), h("small", { text: pres ? " su " + pres + " hanno iniziato" : tutti.length === 1 ? " banco ha iniziato" : " banchi hanno iniziato" })),
        manca == null ? null : manca > 0 ? h("p", { class: "studio-count-miss", text: "Mancano " + manca + ": fai un giro tra i banchi." }) : h("p", { class: "studio-count-ok", text: "Ci sono tutti." }),
        h("label", null, "In aula oggi", inp),
        h("ul", { class: "studio-count-st" }, ["attivo", "aiuto", "assente", "fuori", "pausa", "visto", "fine"].filter(function (k) { return per[k]; }).map(function (k) { return h("li", { text: NOMI_STATO[k][0] + " " + per[k] + " " + NOMI_STATO[k][1].toLowerCase() }); })));
    }
    function suona() {
      try { beep = beep || new (window.AudioContext || window.webkitAudioContext)(); var o = beep.createOscillator(), g = beep.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(beep.destination); o.start(); o.stop(beep.currentTime + 0.18); } catch (e) {}
      if (navigator.vibrate) navigator.vibrate(200);
    }
    async function visto(r) {
      if (live === "db") { var res = await sb.from("studio_segnali").update({ stato: "visto", updated_at: new Date().toISOString() }).eq("sid", r.sid); if (res.error) return x.toast(x.errText(res.error)); }
      else { var m = local(KL) || {}; if (m[r.sid]) { m[r.sid].stato = "visto"; local(KL, m); } }
      r.stato = "visto"; paint();
    }
    var titoliFatti = {};
    async function titoli() { // titoli delle lezioni dai materiali delle classi che hanno banchi in studio
      if (!x.materials) return;
      var cls = rows.map(function (r) { return r.class_id; }).filter(function (c, i, a) { return a.indexOf(c) === i && !titoliFatti[c]; });
      for (var i = 0; i < cls.length; i++) {
        titoliFatti[cls[i]] = 1;
        try { (await x.materials(cls[i])).forEach(function (m) { var k = /contenuti\/percorso\/([\w-]+)\.html/.exec(m.url || ""); if (k && !/-esercizi$/.test(k[1])) TITOLI[k[1]] = m.title; }); } catch (e) {}
      }
    }
    async function carica() {
      if (sb) {
        var res = await sb.from("studio_segnali").select("sid,class_id,codice,stato,attivita,lezione,updated_at");
        if (!res.error) { live = "db"; rows = res.data || []; try { await sb.rpc("studio_apri_docente"); } catch (e) {} await titoli(); paint(); return; }
      }
      live = "locale";
      var m = local(KL) || {}, inizio = new Date(); inizio.setHours(0, 0, 0, 0);
      rows = Object.keys(m).map(function (k) { return m[k]; }).filter(function (r) { return new Date(r.updated_at) >= inizio; });
      await titoli(); paint();
    }
    function ascolta() {
      if (live === "db" && sb.channel) {
        ch = sb.channel("studio-docente").on("postgres_changes", { event: "*", schema: "public", table: "studio_segnali" }, function (ev) {
          var r = ev.new && ev.new.sid ? ev.new : null, old = ev.old && ev.old.sid;
          rows = rows.filter(function (x) { return x.sid !== (r ? r.sid : old); });
          if (r) rows.push(r);
          titoli().then(paint);
        }).subscribe();
      } else window.addEventListener("storage", function (e) { if (e.key === KL) carica(); });
    }
    async function tempiForm() {
      var cid = filtro.value;
      rc(tempi, h("summary", { text: "Tempi della classe" }));
      if (!cid) { tempi.appendChild(h("p", { class: "small muted", text: "Scegli una classe per cambiare i tempi. Di solito: «Ci sei?» dopo 5 minuti senza input, avviso dopo altri 3." })); return; }
      var t = { t_ci_sei: 5, t_assente: 3 };
      if (live === "db") { var r = await sb.from("studio_classi").select("*").eq("class_id", cid).maybeSingle(); if (r.data) t = r.data; }
      var f = h("form", { class: "row" },
        h("label", null, "«Ci sei?» dopo ", h("input", { type: "number", name: "a", min: 2, max: 30, value: t.t_ci_sei, style: "width:4.5em" }), " min"),
        h("label", null, "avviso dopo altri ", h("input", { type: "number", name: "b", min: 1, max: 15, value: t.t_assente, style: "width:4.5em" }), " min"),
        h("button", { class: "btn", type: "submit", text: "Salva" }));
      f.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (live !== "db") return x.toast("Anteprima: i tempi si salvano quando la funzione è attiva nel database.");
        var r = await sb.rpc("studio_tempi", { cid: cid, ci_sei: +f.a.value, assente: +f.b.value });
        x.toast(r.error ? x.errText(r.error) : "Salvato: vale dal prossimo segnale di ogni banco.");
      });
      tempi.appendChild(f);
      tempi.appendChild(h("p", { class: "small muted", text: "Ogni banco riceve i tempi nuovi al suo prossimo segnale." }));
    }
    var tick = setInterval(function () { if (!document.hidden) paint(); }, 30000); // solo per «N min fa»: nessuna lettura dal database
    document.addEventListener("visibilitychange", function () { if (!document.hidden && live === "locale") carica(); });
    carica().then(function () { ascolta(); tempiForm(); accendiForm(); turniDisegna(); });
    return function stop() { clearInterval(tick); if (ch && sb.removeChannel) sb.removeChannel(ch); document.title = "Novaula"; };
  }
  // Riquadro in Area docente: link alla pagina
  function docenteLink(x) {
    return h("a", { class: "btn", href: "#/docente/studio" }, "🧭 Studio in classe");
  }

  window.NovaulaStudio = {
    usa: function (sb) { client = sb; },
    sessione: sessione, avvia: avvia, termina: termina, segnale: segnale, scegli: scegli, attivita: attivita, mark: mark, guardia: guardia,
    traguardi: P, lezione: lezione, stato: stato, relazioneFatta: relazioneFatta, TRAGUARDI: TRAGUARDI, titoli: TITOLI,
    chiave: chiave, creaChiave: creaChiave, usaChiave: usaChiave, dimenticaChiave: dimenticaChiave,
    deck: deck, board: board, classeInOra: classeInOra, ricorda: ricorda, dove: dove, continuaBtn: continuaBtn, sessioneCard: sessioneCard, inClasse: inClasse, aCasa: aCasa, obiettivo: obiettivo, aggiornaObiettivo: aggiornaObiettivo, chiusura: chiusura, descriviObiettivo: descriviObiettivo, chiediAiuto: chiediAiuto, docente: docente, docenteLink: docenteLink, caricaCss: caricaCss,
    _unisci: unisci, _guadagnati: guadagnati
  };
  // Se c'è una sessione aperta, la guardia parte su ogni pagina che carica questo file
  function avvio() { if (sessione()) { caricaCss(); guardia(); } }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvio); else avvio();
})();
