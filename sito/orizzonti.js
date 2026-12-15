/* Novaula · Metodo Orizzonti (dal 2027): il gioco dell'imparare, guidato dagli studenti.
   Ogni studente sceglie il proprio orizzonte e il proprio progetto di studio; la classe condivide i turni
   di insegnamento, i cerchi di idee (lim.js) e una Biblioteca comune. Il docente diventa una guida.

   Questo file disegna le schede delle classi che usano il metodo:
   - Orizzonte: le regole del gioco in parole semplici e la pagina da stampare «Il mio orizzonte»
   - Diari: diari di progetto aperti e senza firma (solo chi ha la chiave del diario ci scrive)
   - Biblioteca: lezioni, libro, materiali e verifiche di sempre, più le pagine scritte dalla classe

   Niente dati personali: nessun nome, nessun obiettivo, nessun voto arriva mai a Novaula.
   Obiettivo e prove vivono sul quaderno dello studente; il voto finale lo scrive il docente sul registro.

   Dati: tabelle orizzonti_diari / orizzonti_voci / biblioteca_pagine / biblioteca_versioni
   (aggiornamenti/2026-12-15-orizzonti.sql). Finché il database non le ha, tutto resta su questo dispositivo
   con alcuni esempi, così il campione si può provare senza scrivere nulla online. */
(function () {
  "use strict";

  // Tutte le classi giocano con il metodo Orizzonti (Nero, 15 dicembre 2026: «Restructure it completely»).
  // Per tornare a un campione basta mettere qui l'elenco, per esempio ["1d", "1e"].
  var CLASSI = null;

  // Credito scolastico (d.lgs. 62/2017, allegato A; art. 15 come cambiato dalla legge 150/2024): fascia per media M.
  // Il punteggio più alto della fascia solo con almeno 9 in comportamento.
  var CREDITO = [
    ["M < 6", null, null, "7–8"],
    ["M = 6", "7–8", "8–9", "9–10"],
    ["6 < M ≤ 7", "8–9", "9–10", "10–11"],
    ["7 < M ≤ 8", "9–10", "10–11", "11–12"],
    ["8 < M ≤ 9", "10–11", "11–12", "13–14"],
    ["9 < M ≤ 10", "11–12", "12–13", "14–15"]
  ];
  function anno(c) { return parseInt(x.classParts(c)[0], 10) || 1; }
  function creditoTab(c, stampa) {
    var h = x.h, y = anno(c);
    if (y < 3) return null;
    var col = y - 2;
    return h("div", { class: "oz-credito" },
      h("p", { class: stampa ? "oz-hint" : "small" }, h("b", { text: "Quanto costa davvero un voto (" + y + "ª): " }),
        "il credito scolastico si calcola dalla media M di tutte le materie, e anche il voto di questa materia ci entra."),
      h("table", null,
        h("thead", null, h("tr", null, h("th", { text: "Media dei voti" }), h("th", { text: "Credito in " + y + "ª" }))),
        h("tbody", null, CREDITO.filter(function (row) { return row[col]; }).map(function (row) { return h("tr", null, h("td", { text: row[0] }), h("td", { text: row[col] + " punti" })); }))),
      h("p", { class: stampa ? "oz-hint" : "small muted", text: "Il punteggio più alto della fascia si ha solo con almeno 9 in comportamento. Massimo nel triennio: 40 punti (12 + 13 + 15). Fonte: d.lgs. 62/2017, allegato A." }));
  }

  var TIPI = {
    provato:   ["🧪", "Ho provato", "Cosa hai provato a fare?"],
    trovato:   ["🔎", "Ho scoperto", "Cosa hai scoperto? Da dove viene (link, libro, persona…)?"],
    costruito: ["🛠️", "Ho costruito", "Cosa hai costruito? Metti il link se c'è."],
    domanda:   ["❓", "Mi chiedo", "Quale domanda ti è venuta?"],
    lasciato:  ["🍂", "Ho lasciato perdere", "Cosa hai lasciato, e perché? Anche questo è un risultato."],
    bloccato:  ["🧱", "Mi sono bloccato", "Cosa ti ha fermato? E qual è il prossimo passo, più piccolo?"]
  };

  var PAROLE = ("faro vela onda rotta stella nube vento isola porto ancora bussola mappa alba luna sole cielo " +
    "mare scoglio gabbiano delfino corallo nave remo timone vetta valle fiume bosco quercia volpe falco airone " +
    "cometa pianeta orbita galassia lampo tuono neve brezza duna oasi sentiero ponte torre lanterna aquilone " +
    "conchiglia balena polena prua poppa albero radice seme fiore prato collina tramonto aurora eco riva").split(" ");

  /* ---------- Aiuti ---------- */
  var x; // aiuti da app.js
  function on(cid) { return !CLASSI || CLASSI.indexOf(cid) >= 0; }
  function local(key, val) {
    try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || "null"); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; }
  }
  function uid() { return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2); }
  function ago(days) { return new Date(Date.now() - days * 86400000).toISOString(); }
  function nuovaChiave() {
    var a = new Uint32Array(4); crypto.getRandomValues(a);
    return [PAROLE[a[0] % PAROLE.length], PAROLE[a[1] % PAROLE.length], PAROLE[a[2] % PAROLE.length], String(100 + a[3] % 900)].join("-");
  }
  function pulisci(k) { return String(k || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  // Niente dati personali nei testi aperti: blocca email e numeri di telefono, ricorda di non scrivere nomi
  function datiPersonali(t) {
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) return "Togli l'indirizzo email: qui niente dati personali.";
    if (/(\+39\s?)?3\d{2}[\s.-]?\d{3}[\s.-]?\d{3,4}\b/.test(t)) return "Togli il numero di telefono: qui niente dati personali.";
    if (/\bmi chiamo\b|\bsono\s+[A-Z][a-z]+\s+[A-Z][a-z]+/.test(t)) return "Niente nomi: né il tuo né quelli dei compagni.";
    if (/\b(voto|obiettivo)\s*(è|:)?\s*(10|[4-9])\b/i.test(t)) return "Il tuo voto obiettivo resta sul quaderno, non qui.";
    return "";
  }
  function linkOk(u) { return !u || /^https:\/\/[^\s]+$/i.test(u); }

  /* ---------- Dati: database se pronto, altrimenti questo dispositivo ---------- */
  var mode = null; // "db" | "locale"
  async function detect() {
    if (mode) return mode;
    var sb = x.api.client;
    if (!sb) return (mode = "locale");
    var r = await sb.from("orizzonti_diari").select("id").limit(1);
    mode = r.error ? "locale" : "db";
    return mode;
  }
  function ok(r) { if (r.error) throw r.error; return r.data; }

  var PAGINA_ESEMPIO = "# L'idea\nOgni carta ha un numero di puntini: 1, 2, 4, 8, 16. Ognuno è il doppio di quello prima.\n\n# Come si gioca\n- Carta girata verso l'alto = 1, girata verso il basso = 0.\n- Per fare 5 giri la carta da 4 e quella da 1: 00101.\n- Con 5 carte arrivi fino a 31.\n\n# Prova tu\nQuanto fa 10110? **Suggerimento:** somma solo le carte girate.\n\nPer capire meglio: https://it.wikipedia.org/wiki/Sistema_numerico_binario";
  function seed(cid) {
    var d1 = uid(), d2 = uid(), p1 = uid();
    return {
      diari: [
        { id: d1, class_id: cid, titolo: "Come fa un computer a contare solo con 0 e 1?", orizzonte: "Capire cosa succede davvero dentro un computer, e spiegarlo a mio cugino di 9 anni.", nascosto: false, created_at: ago(9), updated_at: ago(1), esempio: true },
        { id: d2, class_id: cid, titolo: "Il progetto della guida: una macchina può leggere la mia calligrafia?", orizzonte: "Capire come una macchina impara a riconoscere le lettere scritte a mano.", nascosto: false, created_at: ago(8), updated_at: ago(2), esempio: true }
      ],
      voci: [
        { id: uid(), diario_id: d1, tipo: "domanda", testo: "Se il computer conosce solo 0 e 1, come fa a scrivere il numero 5?", created_at: ago(9) },
        { id: uid(), diario_id: d1, tipo: "trovato", testo: "Con 3 interruttori (bit) si fanno 8 combinazioni: 000, 001, 010… Il 5 è 101 perché 4 + 0 + 1.", link: "https://it.wikipedia.org/wiki/Sistema_numerico_binario", created_at: ago(6) },
        { id: uid(), diario_id: d1, tipo: "bloccato", testo: "Non capisco perché si parte da destra. Prossimo passo più piccolo: contare da 0 a 7 con tre dita alzate o abbassate.", created_at: ago(4) },
        { id: uid(), diario_id: d1, tipo: "costruito", testo: "Un cartoncino con 5 carte (1, 2, 4, 8, 16): girandole conto fino a 31. Lo porto al turno di insegnamento di venerdì.", created_at: ago(1) },
        { id: uid(), diario_id: d2, tipo: "provato", testo: "Ho scritto la stessa frase 10 volte e l'ho fatta leggere a un'app sul telefono: ha sbagliato soprattutto le «a» e le «o».", created_at: ago(8) },
        { id: uid(), diario_id: d2, tipo: "trovato", testo: "Una macchina non «vede» la lettera: vede una griglia di quadratini chiari e scuri, cioè numeri. Impara guardando migliaia di esempi.", created_at: ago(5) },
        { id: uid(), diario_id: d2, tipo: "lasciato", testo: "Volevo allenare un modello mio, ma serve troppo tempo per raccogliere gli esempi. Per ora lo lascio e provo a spiegare la griglia con un foglio a quadretti.", created_at: ago(2) }
      ],
      pagine: [
        { id: p1, class_id: cid, titolo: "Contare in binario con le carte", versione: 2, nascosta: false, created_at: ago(3), updated_at: ago(1), esempio: true,
          testo: PAGINA_ESEMPIO }
      ],
      versioni: [
        { id: uid(), pagina_id: p1, versione: 1, titolo: "Contare in binario", testo: "Ogni carta ha 1, 2, 4, 8, 16 puntini. Girata = 1.", created_at: ago(3) },
        { id: uid(), pagina_id: p1, versione: 2, titolo: "Contare in binario con le carte", testo: PAGINA_ESEMPIO, created_at: ago(1) }
      ]
    };
  }
  function LS(cid) {
    var k = "orizzonti-" + cid, db = local(k);
    if (!db) { db = seed(cid); local(k, db); }
    return { db: db, save: function () { local(k, db); } };
  }
  // Parola della classe (Licensing C1): diari e pagine li legge solo chi la conosce. Il docente la sceglie e la dice
  // in classe; ogni dispositivo la ricorda. In anteprima (solo dispositivo) la parola è «orizzonte».
  var PAROLA_ANTEPRIMA = "orizzonte";
  function parola(cid) { return (local("orizzonti-parole") || {})[cid] || ""; }
  function salvaParola(cid, w) { var m = local("orizzonti-parole") || {}; if (w) m[cid] = w; else delete m[cid]; local("orizzonti-parole", m); }
  function localParola(cid) { return local("orizzonti-parola-" + cid) || PAROLA_ANTEPRIMA; }
  function stessa(a, b) { return pulisci(a) === pulisci(b) && pulisci(a).length > 0; }
  function porta(cid) { if (!x.api.isTeacher() && !stessa(parola(cid), localParola(cid))) throw new Error("Parola della classe non valida"); }
  var TAB = { orizzonti_diari: "diari", orizzonti_voci: "voci", biblioteca_pagine: "pagine", biblioteca_versioni: "versioni" };
  function flag(r, tabella) { return tabella === "orizzonti_diari" ? "nascosto" : "nascosta"; }

  var dati = {
    entra: async function (cid, w) {
      if (await detect() === "db") return !!ok(await x.api.client.rpc("oz_entra", { cid: cid, parola: w }));
      return stessa(w, localParola(cid));
    },
    impostaParola: async function (cid, w) {
      if (await detect() === "db") return ok(await x.api.client.rpc("oz_parola_imposta", { cid: cid, parola: w }));
      if (pulisci(w).length < 8) throw new Error("Parola troppo corta (almeno 8 lettere o cifre)");
      local("orizzonti-parola-" + cid, w);
    },
    diari: async function (cid) {
      if (await detect() === "db") return ok(await x.api.client.rpc("oz_diari", { cid: cid, parola: parola(cid) }));
      porta(cid);
      return LS(cid).db.diari.filter(function (d) { return !d.nascosto || x.api.isTeacher(); }).sort(function (a, b) { return a.updated_at < b.updated_at ? 1 : -1; });
    },
    voci: async function (cid, ids) {
      if (await detect() === "db") return ok(await x.api.client.rpc("oz_voci", { cid: cid, parola: parola(cid) })).filter(function (v) { return ids.indexOf(v.diario_id) >= 0; });
      porta(cid);
      return LS(cid).db.voci.filter(function (v) { return ids.indexOf(v.diario_id) >= 0 && (!v.nascosta || x.api.isTeacher()); }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
    },
    creaDiario: async function (cid, titolo, orizzonte, chiave) {
      if (await detect() === "db") return ok(await x.api.client.rpc("diario_crea", { cid: cid, parola: parola(cid), titolo: titolo, orizzonte: orizzonte, chiave: chiave }));
      porta(cid);
      var s = LS(cid), now = new Date().toISOString(), id = uid();
      s.db.diari.push({ id: id, class_id: cid, titolo: titolo, orizzonte: orizzonte || null, chiave: pulisci(chiave), nascosto: false, created_at: now, updated_at: now });
      s.save(); return id;
    },
    trovaDiario: async function (cid, chiave) {
      if (await detect() === "db") return ok(await x.api.client.rpc("diario_trova", { cid: cid, parola: parola(cid), chiave: chiave }));
      porta(cid);
      var d = LS(cid).db.diari.filter(function (d) { return d.chiave && d.chiave === pulisci(chiave) && !d.nascosto; })[0];
      return d ? d.id : null;
    },
    scrivi: async function (cid, did, chiave, tipo, testo, link) {
      if (await detect() === "db") return ok(await x.api.client.rpc("diario_scrivi", { did: did, chiave: chiave, tipo: tipo, testo: testo, link: link || null }));
      var s = LS(cid), d = s.db.diari.filter(function (d) { return d.id === did; })[0];
      if (!d || d.chiave !== pulisci(chiave)) throw new Error("Chiave del diario non valida");
      var now = new Date().toISOString();
      s.db.voci.push({ id: uid(), diario_id: did, tipo: tipo, testo: testo, link: link || null, created_at: now });
      d.updated_at = now; s.save();
    },
    // Docente: nasconde o mostra di nuovo (mostrare toglie anche la segnalazione). Ciò che è nascosto da 30 giorni si cancella.
    nascondi: async function (cid, tabella, id, val) {
      var f = flag(null, tabella), patch = {};
      patch[f] = val; patch[f + "_at"] = val ? new Date().toISOString() : null;
      patch[tabella === "orizzonti_diari" ? "segnalato" : "segnalata"] = false;
      if (await detect() === "db") return ok(await x.api.client.from(tabella).update(patch).eq("id", id));
      var s = LS(cid);
      s.db[TAB[tabella]].forEach(function (r) { if (r.id === id) Object.assign(r, patch); });
      s.save();
    },
    // Chiunque nella classe: nasconde subito, finché il docente non guarda (Licensing C3)
    segnala: async function (cid, tabella, id) {
      if (await detect() === "db") return ok(await x.api.client.rpc("oz_segnala", { cid: cid, parola: parola(cid), tabella: tabella, rid: id }));
      porta(cid);
      var f = flag(null, tabella), s = LS(cid);
      s.db[TAB[tabella]].forEach(function (r) { if (r.id === id) { r[f] = true; r[f + "_at"] = new Date().toISOString(); r[tabella === "orizzonti_diari" ? "segnalato" : "segnalata"] = true; } });
      s.save();
    },
    pagine: async function (cid) {
      if (await detect() === "db") return ok(await x.api.client.rpc("oz_pagine", { cid: cid, parola: parola(cid) }));
      porta(cid);
      var s = LS(cid), T = x.api.isTeacher();
      // come nel database: la pagina mostra la sua ultima versione non nascosta
      return s.db.pagine.filter(function (p) { return !p.nascosta || T; }).map(function (p) {
        var v = s.db.versioni.filter(function (v) { return v.pagina_id === p.id && (!v.nascosta || T); }).sort(function (a, b) { return b.versione - a.versione; })[0];
        // come nel database (Licensing R1): mai il testo della pagina, solo quello di una versione visibile
        return v ? Object.assign({}, p, { titolo: v.titolo, testo: v.testo, versione: v.versione, updated_at: v.created_at }) : null;
      }).filter(Boolean).sort(function (a, b) { return a.updated_at < b.updated_at ? 1 : -1; });
    },
    versioni: async function (cid, pid) {
      if (await detect() === "db") return ok(await x.api.client.rpc("oz_versioni", { cid: cid, parola: parola(cid), pid: pid }));
      porta(cid);
      var T = x.api.isTeacher();
      return LS(cid).db.versioni.filter(function (v) { return v.pagina_id === pid && (!v.nascosta || T); }).sort(function (a, b) { return b.versione - a.versione; });
    },
    salvaPagina: async function (cid, pid, titolo, testo) {
      if (await detect() === "db") return ok(await x.api.client.rpc("pagina_salva", { pid: pid || null, cid: cid, parola: parola(cid), titolo: titolo, testo: testo }));
      porta(cid);
      var s = LS(cid), now = new Date().toISOString();
      if (!pid) {
        pid = uid();
        s.db.pagine.push({ id: pid, class_id: cid, titolo: titolo, testo: testo, versione: 1, nascosta: false, created_at: now, updated_at: now });
        s.db.versioni.push({ id: uid(), pagina_id: pid, versione: 1, titolo: titolo, testo: testo, created_at: now });
      } else {
        var p = s.db.pagine.filter(function (p) { return p.id === pid; })[0];
        if (!p) throw new Error("Pagina sconosciuta");
        if (p.nascosta) throw new Error("Questa pagina è nascosta finché il docente non la guarda");
        p.versione++; p.titolo = titolo; p.testo = testo; p.updated_at = now;
        s.db.versioni.push({ id: uid(), pagina_id: pid, versione: p.versione, titolo: titolo, testo: testo, created_at: now });
      }
      s.save(); return pid;
    }
  };

  // Chiavi dei diari di questo dispositivo: { "<id diario>": "parola-parola-parola-123" }
  function mieChiavi() { return local("orizzonti-chiavi") || {}; }
  function salvaChiave(id, k) { var m = mieChiavi(); m[id] = k; local("orizzonti-chiavi", m); }
  function dimenticaChiave(id) { var m = mieChiavi(); delete m[id]; local("orizzonti-chiavi", m); }

  function avvisoLocale(box) {
    if (mode !== "locale") return;
    box.appendChild(x.h("p", { class: "oz-local" },
      x.h("b", { text: "Anteprima. " }),
      "Diari e pagine restano solo su questo dispositivo, con alcuni esempi. Diventano condivisi con la classe quando il metodo sarà attivato."));
  }

  /* ---------- Parola della classe: il cancello davanti a diari e pagine ---------- */
  function dentro(cid) { return x.api.isTeacher() || !!parola(cid); }
  function cancello(c, box, msg) {
    var h = x.h, err = h("div");
    var form = h("form", { class: "row oz-form" },
      h("input", { type: "text", name: "w", required: true, "aria-label": "Parola della classe", placeholder: "La parola della classe", autocomplete: "off", autocapitalize: "none", spellcheck: "false" }),
      h("button", { class: "btn primary", type: "submit", text: "Entra" }));
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var w = form.w.value.trim();
      try {
        if (!(await dati.entra(c.id, w))) { err.replaceChildren(x.notice("err", "Non è la parola giusta. Chiedila al prof.")); return; }
        salvaParola(c.id, w); x.route();
      } catch (e2) { err.replaceChildren(x.notice("err", x.errText(e2))); }
    });
    box.appendChild(h("section", { class: "oz-gate card" },
      h("h2", { text: "🔒 Solo per la classe" }),
      h("p", { text: msg || "Diari e pagine scritti dalla classe li legge solo la classe. Scrivi la parola della classe che ti ha dato il prof: questo dispositivo se la ricorda." }),
      mode === "locale" ? h("p", { class: "oz-local small" }, h("b", { text: "Anteprima: " }), "la parola è «" + localParola(c.id) + "».") : null,
      form, err));
  }
  // Se la parola salvata non vale più (il prof l'ha cambiata), si torna al cancello
  function errore(c, box, e) {
    box.textContent = "";
    if (/Parola della classe/i.test((e && e.message) || "")) { salvaParola(c.id, null); return cancello(c, box, "La parola della classe è cambiata: chiedi al prof quella nuova."); }
    box.appendChild(x.notice("err", x.errText(e)));
  }
  // Licensing C4: regole per scrivere e licenza dei testi della classe
  function regole() {
    return x.h("p", { class: "oz-ground small", text: "Scrivi con parole tue. Le citazioni brevi vanno con autore, opera e anno. Immagini solo con licenza libera, come link. Niente foto di persone, niente nomi, niente dati personali." });
  }
  function licenza(c) {
    var h = x.h;
    return h("p", { class: "oz-license small muted" }, "I testi sono della classe e sono pubblicati con licenza ",
      h("a", { href: "https://creativecommons.org/licenses/by-sa/4.0/", target: "_blank", rel: "noopener license", text: "CC BY-SA 4.0" }),
      " (https://creativecommons.org/licenses/by-sa/4.0/), attribuiti a \"la classe " + x.classParts(c)[0] + "\". Chi vuole togliere un proprio testo lo chiede al docente.");
  }
  function segnalaBtn(c, tabella, id, label) {
    if (x.api.isTeacher()) return null;
    return x.confirmBtn(label || "⚑ Segnala", "btn link oz-flag", async function () {
      await dati.segnala(c.id, tabella, id);
      x.toast("Grazie: resta nascosto finché il prof non lo guarda.");
      x.route();
    });
  }
  // «Esci» per i PC condivisi della scuola: toglie da questo dispositivo la parola della classe e le chiavi dei diari
  function esci(c) {
    if (x.api.isTeacher() || !parola(c.id)) return null;
    return x.confirmBtn("🚪 Esci da questo dispositivo", "btn link oz-exit", async function () {
      salvaParola(c.id, null);
      local("orizzonti-chiavi", {});
      x.toast("Fatto: parola della classe e chiavi tolte da questo dispositivo.");
      x.route();
    });
  }
  function tagSegnalato(r) {
    return x.api.isTeacher() && (r.segnalato || r.segnalata) ? x.h("span", { class: "oz-tag warn", text: "Segnalato" }) : null;
  }

  /* ---------- Testo semplice delle pagine: # titolo, - elenco, **grassetto**, link https ---------- */
  function inline(t) {
    var h = x.h, out = [], re = /(\*\*[^*]+\*\*|https:\/\/[^\s)]+)/g, last = 0, m;
    while ((m = re.exec(t))) {
      if (m.index > last) out.push(document.createTextNode(t.slice(last, m.index)));
      if (m[0].slice(0, 2) === "**") out.push(h("strong", { text: m[0].slice(2, -2) }));
      else out.push(h("a", { href: m[0], target: "_blank", rel: "noopener nofollow ugc", text: m[0].replace(/^https:\/\/(www\.)?/, "").slice(0, 60) }));
      last = re.lastIndex;
    }
    if (last < t.length) out.push(document.createTextNode(t.slice(last)));
    return out;
  }
  function render(testo) {
    var h = x.h, root = h("div", { class: "oz-page-text" }), ul = null;
    String(testo || "").split(/\n/).forEach(function (line) {
      var l = line.trim();
      if (/^[-*]\s+/.test(l)) { if (!ul) { ul = h("ul"); root.appendChild(ul); } ul.appendChild(h("li", null, inline(l.replace(/^[-*]\s+/, "")))); return; }
      ul = null;
      if (!l) return;
      if (/^#\s+/.test(l)) root.appendChild(h("h3", { text: l.replace(/^#+\s+/, "") }));
      else root.appendChild(h("p", null, inline(l)));
    });
    return root;
  }

  /* =====================================================================
     Scheda ORIZZONTE: il gioco in parole semplici + pagina da stampare
     ===================================================================== */
  /* Scheda ORIZZONTE = la plancia di ogni giorno: il tuo diario, le cose da fare, cosa succede a bordo.
     Le regole del gioco stanno dietro un link («Come si gioca», #/c/<id>/orizzonte/guida). */
  async function orizzonteTab(c, box, sub) {
    var h = x.h, code = x.classParts(c)[0], A = window.NovaulaAttrezzi;
    if (sub === "guida") return guidaTab(c, box);
    if (sub && A && A.pagina && (!A.gestisce || A.gestisce(sub))) return A.pagina(c, box, sub, Object.assign({ datiPersonali: datiPersonali }, x));
    var ax = Object.assign({ datiPersonali: datiPersonali }, x);
    box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    await detect().catch(function () {});
    var aperto = dentro(c.id), diari = [], voci = [], pagine = [], mats = [];
    try { mats = await x.api.materials(c.id); } catch (e) { mats = []; }
    if (aperto) {
      try { diari = await dati.diari(c.id); voci = await dati.voci(c.id, diari.map(function (d) { return d.id; })); pagine = await dati.pagine(c.id); }
      catch (e) { box.textContent = ""; return errore(c, box, e); }
    }
    box.textContent = "";
    if (aperto) avvisoLocale(box);
    var url = function (t) { return "#/c/" + c.id + "/" + t; };

    box.appendChild(h("header", { class: "oz-deck-head" },
      h("div", null,
        h("p", { class: "oz-eyebrow", text: "A bordo · " + code + " · " + new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }) }),
        h("h2", { class: "oz-deck-title", text: "Oggi, dove vuoi arrivare?" })),
      h("a", { class: "oz-guide-link", href: url("orizzonte/guida") }, h("span", { "aria-hidden": "true", text: "📜 " }), "Come si gioca")));

    // 1. Il tuo diario: scrivi subito
    var chiavi = mieChiavi(), mio = diari.filter(function (d) { return chiavi[d.id]; })[0];
    var diarioBox = h("section", { class: "oz-today card" });
    box.appendChild(diarioBox);
    if (!aperto) {
      diarioBox.appendChild(h("h3", { text: "📓 Il tuo diario" }));
      cancello(c, diarioBox, "Scrivi la parola della classe che ti ha dato il prof: si aprono diari e pagine della classe, e questo dispositivo se la ricorda.");
    } else if (mio) {
      var mie = voci.filter(function (v) { return v.diario_id === mio.id; }), ult = mie[0];
      diarioBox.appendChild(h("div", { class: "oz-today-head" },
        h("div", null, h("p", { class: "oz-diary-k", text: "Il tuo diario · " + mie.length + (mie.length === 1 ? " voce" : " voci") }), h("h3", { text: "📓 " + mio.titolo }),
          ult ? h("p", { class: "oz-last" }, h("span", { text: "Ultima volta: " }), h("span", { "aria-hidden": "true", text: TIPI[ult.tipo][0] + " " }), ult.testo.length > 120 ? ult.testo.slice(0, 120) + "…" : ult.testo) : h("p", { class: "muted small", text: "Ancora nessuna voce: inizia da quello che hai provato oggi." })),
        h("a", { class: "btn", href: url("diari/" + mio.id), text: "Apri il diario →" })));
      diarioBox.appendChild(vocePerDiario(c, mio, chiavi[mio.id]));
    } else {
      diarioBox.appendChild(h("h3", { text: "📓 Inizia oggi il tuo diario" }));
      diarioBox.appendChild(h("p", { class: "muted small", text: "Una domanda che ti incuriosisce basta per partire. Il diario non ha nome: ti diamo una chiave da scrivere sul quaderno." }));
      diarioBox.appendChild(nuovoDiarioForm(c));
      diarioBox.appendChild(chiaveForm(c));
    }

    // 2. Le cose da fare oggi
    function tile(ico, t, line, href, onclick) {
      var inner = [h("span", { class: "oz-ico", "aria-hidden": "true", text: ico }), h("h3", { text: t }), h("p", { text: line })];
      return href ? h("a", { class: "oz-moment oz-act", href: href }, inner) : h("button", { type: "button", class: "oz-moment oz-act", onclick: onclick }, inner);
    }
    box.appendChild(h("h2", { class: "oz-h", text: "Da fare oggi" }));
    var rotta = null;
    try { rotta = A && A.list ? (A.list(c) || []).filter(function (t) { return t.id === "rotta"; })[0] : null; } catch (e) { rotta = null; }
    box.appendChild(h("section", { class: "oz-moments oz-acts", "aria-label": "Da fare oggi" },
      rotta ? tile(rotta.ico || "🧭", rotta.title || "Rotta di oggi", rotta.line || "Il programma di quest'ora, passo per passo sulla LIM.", rotta.href || url("orizzonte/rotta")) : null,
      tile("🔎", "Esplora", "Cerca tra lezioni, libro, materiali e pagine della classe.", url("biblioteca")),
      tile("✍️", "Scrivi una pagina", "Hai capito qualcosa? Mettilo nella Biblioteca per tutti.", url("biblioteca/nuova")),
      tile("👀", "Sbircia i diari", "Guarda dove stanno andando gli altri: idee, fonti, blocchi.", url("diari")),
      window.NovaulaLimOpen ? tile("💡", "Cerchio di idee", "La LIM forma gruppi a caso per scambiarvi idee.", null, function () {
        window.NovaulaLimOpen(c.id, "cerchi", { h: h, findClass: x.findClass, classParts: x.classParts, classColor: x.classColor, classIds: function () { return [c.id]; } });
      }) : null,
      tile("🧱", "Mi sono bloccato", mio ? "Scrivilo nel diario e scegli un passo più piccolo." : "Scrivilo nel diario: è il primo passo per ripartire.", mio ? url("diari/" + mio.id) : url("diari")),
      tile("🖨️", "Il mio orizzonte", "Stampa la pagina dell'obiettivo da incollare sul quaderno.", null, function () { stampa(c); })));

    // 3. Gli attrezzi (turni di insegnamento e gli altri strumenti)
    if (A && A.riquadro) { try { var r = A.riquadro(c, ax); if (r) box.appendChild(r); } catch (e) { /* un attrezzo rotto non blocca la plancia */ } }

    // 4. Cosa succede a bordo
    var feed = [];
    // Mai niente di nascosto o segnalato nel riepilogo, nemmeno per il docente: la sua sessione va sulla LIM (Licensing F1).
    // Le pagine non dicono se la loro ultima versione è nascosta: per il docente restano fuori dal riepilogo (sono in Biblioteca).
    var teacherView = x.api.isTeacher();
    voci.slice(0, 60).forEach(function (v) {
      if (v.nascosta || v.segnalata) return;
      var d = diari.filter(function (dd) { return dd.id === v.diario_id; })[0]; if (!d || d.nascosto || d.segnalato) return;
      feed.push({ at: v.created_at, ico: TIPI[v.tipo][0], k: TIPI[v.tipo][1] + " · " + d.titolo, t: v.testo, href: url("diari/" + d.id) });
    });
    if (!teacherView) pagine.forEach(function (p) { if (p.nascosta || p.segnalata) return; feed.push({ at: p.updated_at, ico: "📄", k: "Pagina della classe" + (p.versione > 1 ? " · versione " + p.versione : ""), t: p.titolo, href: url("biblioteca/" + p.id) }); });
    (mats || []).slice(0, 6).forEach(function (m) {
      var u = m.url || (m.pdf_url || "");
      feed.push({ at: m.created_at, ico: "📚", k: "Nuovo in Biblioteca", t: m.title, href: u ? x.openHref(u, c.id, "orizzonte", m) : url("biblioteca"), ext: !!u });
    });
    feed.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    box.appendChild(h("h2", { class: "oz-h", text: "A bordo, ultimamente" }));
    box.appendChild(feed.length ? h("ul", { class: "oz-feed card" }, feed.slice(0, 8).map(function (f) {
      return h("li", null, h("a", Object.assign({ href: f.href }, f.ext ? { target: "_blank", rel: "noopener" } : {}),
        h("span", { class: "oz-feed-ico", "aria-hidden": "true", text: f.ico }),
        h("span", { class: "oz-feed-txt" }, h("span", { class: "oz-feed-k", text: f.k + " · " + x.fmtDate(f.at) }), h("span", { text: f.t.length > 110 ? f.t.slice(0, 110) + "…" : f.t }))));
    })) : h("p", { class: "empty", text: "Ancora tutto calmo: la prima voce può essere la tua." }));

    if (x.api.isTeacher()) box.appendChild(parolaDocente(c));
  }

  // La guida: regole del gioco, voto-obiettivo, credito, «se ti blocchi». Dietro il link «Come si gioca».
  function guidaTab(c, box) {
    var h = x.h, code = x.classParts(c)[0], prima = /^1/.test(code);
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/orizzonte", text: "← Torna a bordo" }));
    box.appendChild(h("section", { class: "oz-hero" },
      h("p", { class: "oz-eyebrow", text: "Il gioco dell'imparare · " + code }),
      h("h2", { class: "oz-motto", text: "Più basso il voto, più grande il tuo mondo." }),
      h("p", { class: "oz-lede", text: "Qui nessuno fa lezione dalla cattedra. Ognuno sceglie il proprio orizzonte, cioè quello che vuole scoprire, e ci va con un progetto tutto suo. Il prof è una guida che esplora insieme a voi." })));

    box.appendChild(h("section", { class: "oz-moments", "aria-label": "Come si gioca" },
      [["🧭", "Scegli il tuo orizzonte", "Una cosa che ti incuriosisce davvero. Può arrivare da un'idea tua, da una lezione della Biblioteca o da un cerchio di idee."],
       ["📓", "Tieni il diario", "Scrivi cosa provi, scopri, costruisci, lasci perdere. Senza nome: solo tu sai qual è il tuo.", "diari"],
       ["💡", "Cerchi di idee", "La LIM forma gruppi a caso. Ognuno mette il suo progetto accanto a quello degli altri: idee, fonti, aiuto. Poi il cerchio si scioglie."],
       ["🎤", "Turni di insegnamento", "Hai scoperto qualcosa? Prendi la classe e spiegalo, per tutto il tempo che ti serve."],
       ["📚", "La Biblioteca", "Lezioni, libro e verifiche di sempre, più le pagine che scrivete voi. Aperta a tutti.", "biblioteca"],
       ["✅", "La prova", "Quando ti senti pronto, dimostri il tuo obiettivo nel modo che scegli tu."]
      ].map(function (m) {
        var inner = [h("span", { class: "oz-ico", "aria-hidden": "true", text: m[0] }), h("h3", { text: m[1] }), h("p", { text: m[2] })];
        return m[3] ? h("a", { class: "oz-moment", href: "#/c/" + c.id + "/" + m[3] }, inner) : h("div", { class: "oz-moment" }, inner);
      })));

    var limBtn = window.NovaulaLimOpen ? h("button", { type: "button", class: "btn", onclick: function () {
      window.NovaulaLimOpen(c.id, "cerchi", { h: h, findClass: x.findClass, classParts: x.classParts, classColor: x.classColor, classIds: function () { return [c.id]; } });
    } }, h("span", { "aria-hidden": "true", text: "💡 " }), "Cerchi di idee sulla LIM") : null;

    box.appendChild(h("section", { class: "oz-goal card" },
      h("div", null,
        h("h3", { text: "Il voto è il tuo obiettivo" }),
        h("ul", { class: "oz-rules" },
          h("li", null, h("b", { text: "Scegli" }), " il voto a cui punti e decidi tu cosa vuol dire 10 per te: il 10 è l'asticella che ci mettiamo da soli."),
          h("li", null, h("b", { text: "Dimostra" }), " come preferisci: qualcosa che costruisci, un turno di insegnamento, una demo, una verifica online."),
          h("li", null, h("b", { text: "Mai bloccato:" }), " puoi spostare l'obiettivo quando vuoi. Alzarlo chiede una prova nuova; sceglierne uno più basso allarga l'orizzonte che hai davanti."),
          h("li", null, h("b", { text: "Il 6 è un eroe che vuole viaggiare." }), " Sceglierlo è coraggio: è lo strumento per sfidare i tuoi limiti, con più mondo ancora da esplorare davanti a te."),
          prima ? h("li", null, h("b", { text: "In prima" }), " il voto non pesa ancora sul credito scolastico: è il momento migliore per esplorare lontano.") : null),
        h("p", { class: "muted small", text: "Obiettivo e prove stanno sul tuo quaderno, non su Novaula. Il voto finale lo scrive il prof sul registro." }),
        prima ? null : h("p", { class: "small" }, h("b", { text: "Scegli a occhi aperti. " }), "Ogni voto conta anche per il credito scolastico: ecco la tabella vera, perché il viaggio lo scegli tu."),
        creditoTab(c, false)),
      h("div", { class: "row oz-actions" },
        h("button", { type: "button", class: "btn primary", onclick: function () { stampa(c); } }, h("span", { "aria-hidden": "true", text: "🖨️ " }), "Stampa «Il mio orizzonte»"),
        limBtn)));

    box.appendChild(h("section", { class: "oz-stuck card" },
      h("h3", { text: "Se ti blocchi" }),
      h("ol", null,
        h("li", null, "Scrivi nel diario cosa ti ha fermato (🧱) e scegli un passo più piccolo. È un'informazione utile anche agli altri."),
        h("li", null, "Se succede ancora, un compagno che ci è già passato cammina con te per un po'."),
        h("li", null, "Se dura, parli con il prof del tuo orizzonte: cosa ti incuriosisce fuori da scuola? Da lì nasce un progetto davvero tuo.")),
      h("p", { class: "muted small", text: "Fiducia, amicizia, sostegno: ogni orizzonte è tuo, ma lo sfidiamo insieme." })));
  }

  // Docente: sceglie la parola della classe (la dice in classe; nel database resta solo il suo hash)
  function parolaDocente(c) {
    var h = x.h, msg = h("div");
    var form = h("form", { class: "row oz-form" },
      h("input", { type: "text", name: "w", required: true, minlength: 8, maxlength: 60, "aria-label": "Nuova parola della classe", placeholder: "Es. vela-del-mattino", autocomplete: "off" }),
      h("button", { class: "btn", type: "submit", text: "Imposta" }));
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await dati.impostaParola(c.id, form.w.value.trim()); salvaParola(c.id, form.w.value.trim()); form.reset(); msg.replaceChildren(x.notice("ok", "Fatto. Dilla in classe o scrivila alla LIM: chi ha quella vecchia dovrà inserirla di nuovo.")); }
      catch (err) { msg.replaceChildren(x.notice("err", x.errText(err))); }
    });
    return h("section", { class: "oz-teacher card" },
      h("h3", { text: "🔒 Parola della classe (solo docente)" }),
      h("p", { class: "muted small", text: "Diari e pagine della classe si leggono solo con questa parola. Novaula non la mostra: ne tiene solo un'impronta. Cambiala quando vuoi, per esempio se esce dalla classe." }),
      form, msg);
  }

  /* Pagina «Il mio orizzonte» da stampare e incollare sul quaderno. Si compila a mano: nulla viene salvato. */
  function stampa(c) {
    var h = x.h, code = x.classParts(c)[0], prima = /^1/.test(code);
    function linee(n) { var a = []; for (var i = 0; i < n; i++) a.push(h("span", { class: "oz-line" })); return h("div", { class: "oz-lines" }, a); }
    var sheet = h("div", { class: "oz-sheet", "aria-hidden": "true" },
      h("header", null,
        h("p", { class: "oz-sheet-k", text: "Novaula · " + code + " · Il gioco dell'imparare" }),
        h("h1", { text: "Il mio orizzonte" }),
        h("p", { class: "oz-sheet-motto", text: "«Più basso il voto, più grande il tuo mondo.»" })),
      h("section", null, h("h2", { text: "1. L'orizzonte che inseguo" }), h("p", { class: "oz-hint", text: "Cosa voglio scoprire, capire o saper fare?" }), linee(3)),
      h("section", null, h("h2", { text: "2. Il mio progetto di studio" }), h("p", { class: "oz-hint", text: "Cosa farò, concretamente, per arrivarci?" }), linee(3)),
      h("section", { class: "oz-sheet-two" },
        h("div", null, h("h2", { text: "3. Il voto che scelgo" }), h("p", { class: "oz-big", text: "_____ / 10" }), h("p", { class: "oz-hint", text: "Il 6 è un eroe che vuole viaggiare: sceglierlo è coraggio." })),
        h("div", null, h("h2", { text: "4. La mia asticella per il 10" }), h("p", { class: "oz-hint", text: "Per me il 10 vuol dire…" }), linee(3))),
      h("section", null, h("h2", { text: "5. Come lo dimostrerò" }),
        h("p", { class: "oz-checks" }, ["qualcosa che costruisco", "un turno di insegnamento", "una demo", "una verifica online", "altro: ____________"].map(function (t) { return h("span", { text: "☐ " + t }); }))),
      h("section", null, h("h2", { text: "6. Se cambio obiettivo" }),
        h("p", { class: "oz-hint", text: "Alzarlo chiede una prova nuova. Sceglierne uno più basso allarga l'orizzonte." }),
        h("table", null, h("thead", null, h("tr", null, h("th", { text: "Data" }), h("th", { text: "Nuovo voto" }), h("th", { text: "Perché / prova" }))),
          h("tbody", null, [0, 1, 2, 3].map(function () { return h("tr", null, h("td"), h("td"), h("td")); })))),
      prima ? null : h("section", null, h("h2", { text: "Prima di scegliere: il credito scolastico" }), creditoTab(c, true)),
      h("section", null, h("h2", { text: "7. La chiave del mio diario" }), h("p", { class: "oz-hint", text: "Le parole che Novaula ti dà quando apri il diario. Servono per scriverci da un altro dispositivo." }), linee(1)),
      h("footer", null, prima ? "In prima il voto non pesa sul credito scolastico. " : "", "Questa pagina resta sul tuo quaderno: Novaula non salva né obiettivi né voti."));
    document.body.appendChild(sheet);
    document.body.classList.add("oz-printing");
    function done() { document.body.classList.remove("oz-printing"); sheet.remove(); window.removeEventListener("afterprint", done); }
    window.addEventListener("afterprint", done);
    setTimeout(function () { window.print(); setTimeout(function () { if (!window.matchMedia || !matchMedia("print").matches) done(); }, 1000); }, 50);
  }

  /* =====================================================================
     Scheda DIARI: diari di progetto aperti, senza firma
     ===================================================================== */
  async function diariTab(c, box, aperto) {
    var h = x.h;
    box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    await detect().catch(function () {});
    if (!dentro(c.id)) { box.textContent = ""; return cancello(c, box); }
    var diari, voci;
    try { diari = await dati.diari(c.id); voci = await dati.voci(c.id, diari.map(function (d) { return d.id; })); }
    catch (e) { return errore(c, box, e); }
    box.textContent = "";
    avvisoLocale(box);
    var per = {}; voci.forEach(function (v) { (per[v.diario_id] = per[v.diario_id] || []).push(v); });
    var chiavi = mieChiavi();
    if (aperto) {
      var d = diari.filter(function (d) { return d.id === aperto; })[0];
      if (d) return diario(c, box, d, per[d.id] || [], chiavi[d.id]);
    }
    var miei = diari.filter(function (d) { return chiavi[d.id]; });
    box.appendChild(h("section", { class: "oz-mine card" },
      h("h2", { text: miei.length ? "Il tuo diario" : "Inizia il tuo diario" }),
      miei.length ? h("div", { class: "oz-mine-list" }, miei.map(function (d) {
        return h("a", { class: "btn primary", href: "#/c/" + c.id + "/diari/" + d.id }, "📓 " + d.titolo);
      })) : null,
      miei.length ? null : h("p", { class: "muted", text: "Un diario racconta il tuo progetto: cosa provi, scopri, costruisci, lasci perdere. Non ha nome. Ricevi una chiave da scrivere sul quaderno: serve per scriverci, anche da un altro dispositivo." }),
      nuovoDiarioForm(c),
      chiaveForm(c)));

    box.appendChild(h("div", { class: "oz-h-row" }, h("h2", { class: "oz-h", text: "I diari della classe" }), esci(c)));
    if (!diari.length) { box.appendChild(h("p", { class: "empty", text: "Ancora nessun diario. Il primo può essere il tuo." })); box.appendChild(licenza(c)); return; }
    box.appendChild(h("div", { class: "oz-grid" }, diari.map(function (d) {
      var vv = per[d.id] || [], ult = vv[0];
      return h("a", { class: "oz-diary card" + (d.nascosto ? " oz-hidden" : ""), href: "#/c/" + c.id + "/diari/" + d.id },
        h("p", { class: "oz-diary-k" }, chiavi[d.id] ? h("span", { class: "oz-tag", text: "Tuo" }) : null, d.esempio ? h("span", { class: "oz-tag soft", text: "Esempio" }) : null,
          d.nascosto ? h("span", { class: "oz-tag warn", text: "Nascosto" }) : null, tagSegnalato(d), h("span", { text: vv.length + (vv.length === 1 ? " voce" : " voci") + " · " + x.fmtDate(d.updated_at) })),
        h("h3", { text: d.titolo }),
        d.orizzonte ? h("p", { class: "oz-oriz" }, h("span", { "aria-hidden": "true", text: "🧭 " }), d.orizzonte) : null,
        ult ? h("p", { class: "oz-last" }, h("span", { "aria-hidden": "true", text: TIPI[ult.tipo][0] + " " }), ult.testo.length > 140 ? ult.testo.slice(0, 140) + "…" : ult.testo) : null);
    })));
    box.appendChild(licenza(c));
  }

  function nuovoDiarioForm(c) {
    var h = x.h, msg = h("div");
    var form = h("form", { class: "stack oz-form" },
      h("label", null, "Il tuo progetto, come una domanda o un titolo", h("input", { type: "text", name: "titolo", required: true, minlength: 3, maxlength: 120, placeholder: "Es. Come fa il telefono a sapere dove sono?" })),
      h("label", null, "Il tuo orizzonte (facoltativo)", h("textarea", { name: "orizzonte", maxlength: 400, rows: 2, placeholder: "Cosa vuoi scoprire o saper fare alla fine?" })),
      h("p", { class: "no-names small", text: "Niente nomi, voti o dati personali: il diario lo legge tutta la classe." }), regole(),
      h("div", { class: "row" }, h("button", { class: "btn primary", type: "submit", text: "Crea il diario" })), msg);
    var det = h("details", { class: "oz-details" }, h("summary", { text: "＋ Nuovo diario" }), form);
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var t = form.titolo.value.trim(), o = form.orizzonte.value.trim(), w = datiPersonali(t + " " + o);
      if (w) { msg.replaceChildren(x.notice("err", w)); return; }
      var k = nuovaChiave(), btn = form.querySelector("button"); btn.disabled = true;
      try {
        var id = await dati.creaDiario(c.id, t, o, k);
        salvaChiave(id, k);
        det.replaceWith(h("div", { class: "oz-key", role: "status" },
          h("p", { text: "Il tuo diario è pronto. Questa è la sua chiave: scrivila subito sul quaderno, sulla pagina «Il mio orizzonte»." }),
          h("p", { class: "oz-key-val", text: k }),
          h("p", { class: "muted small", text: "Su questo dispositivo la chiave è già salvata. Senza chiave, da un altro dispositivo non potrai scriverci. Nessuno, nemmeno il prof, può recuperarla." }),
          h("a", { class: "btn primary", href: "#/c/" + c.id + "/diari/" + id, text: "Apri il diario →" })));
      } catch (err) { btn.disabled = false; msg.replaceChildren(x.notice("err", x.errText(err))); }
    });
    return det;
  }

  function chiaveForm(c) {
    var h = x.h, msg = h("div");
    var form = h("form", { class: "row oz-form" },
      h("input", { type: "text", name: "k", required: true, "aria-label": "Chiave del diario", placeholder: "parola-parola-parola-123", autocomplete: "off", autocapitalize: "none", spellcheck: "false" }),
      h("button", { class: "btn", type: "submit", text: "Apri" }), msg);
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var k = form.k.value.trim();
      try {
        var id = await dati.trovaDiario(c.id, k);
        if (!id) { msg.replaceChildren(x.notice("err", "Nessun diario con questa chiave in questa classe.")); return; }
        salvaChiave(id, k); location.hash = "#/c/" + c.id + "/diari/" + id;
      } catch (err) { msg.replaceChildren(x.notice("err", x.errText(err))); }
    });
    return h("details", { class: "oz-details" }, h("summary", { text: "🔑 Ho già un diario: entra con la chiave" }), form);
  }

  function diario(c, box, d, vv, chiave) {
    var h = x.h, teacher = x.api.isTeacher();
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/diari", text: "← Tutti i diari" }));
    box.appendChild(h("header", { class: "oz-diary-head" },
      h("p", { class: "oz-diary-k" }, chiave ? h("span", { class: "oz-tag", text: "Il tuo diario" }) : null, d.esempio ? h("span", { class: "oz-tag soft", text: "Esempio" }) : null,
        tagSegnalato(d), h("span", { text: "Iniziato il " + x.fmtDate(d.created_at) })),
      h("h2", { text: d.titolo }),
      d.orizzonte ? h("p", { class: "oz-oriz" }, h("span", { "aria-hidden": "true", text: "🧭 " }), d.orizzonte) : null,
      h("div", { class: "row" }, teacher ? x.confirmBtn(d.nascosto ? "Mostra di nuovo" : "Nascondi il diario", "btn link danger", async function () {
        await dati.nascondi(c.id, "orizzonti_diari", d.id, !d.nascosto); x.route();
      }) : chiave ? null : segnalaBtn(c, "orizzonti_diari", d.id, "⚑ Segnala il diario"))));

    if (chiave && !d.nascosto) box.appendChild(vocePerDiario(c, d, chiave));
    else if (!chiave) box.appendChild(h("p", { class: "muted small", text: "Tutta la classe legge i diari. Ci scrive solo chi ha la chiave. Se trovi qualcosa che non va (nomi, offese, testo copiato), segnalalo: si nasconde subito finché il prof non lo guarda." }));

    if (!vv.length) { box.appendChild(h("p", { class: "empty", text: "Ancora nessuna voce." })); return; }
    box.appendChild(h("ol", { class: "oz-timeline" }, vv.map(function (v) {
      var t = TIPI[v.tipo] || ["•", v.tipo];
      return h("li", { class: "oz-entry" + (v.nascosta ? " oz-hidden" : ""), "data-tipo": v.tipo },
        h("span", { class: "oz-entry-ico", "aria-hidden": "true", text: t[0] }),
        h("div", { class: "oz-entry-body" },
          h("p", { class: "oz-entry-k" }, h("b", { text: t[1] }), " · " + x.fmtTime(v.created_at), v.nascosta ? " · nascosta" : "", " ", tagSegnalato(v)),
          render(v.testo),
          v.link ? h("p", null, h("a", { href: v.link, target: "_blank", rel: "noopener nofollow ugc", text: "🔗 " + v.link.replace(/^https:\/\/(www\.)?/, "").slice(0, 70) })) : null,
          teacher ? x.confirmBtn(v.nascosta ? "Mostra" : "Nascondi", "btn link danger", async function () { await dati.nascondi(c.id, "orizzonti_voci", v.id, !v.nascosta); x.route(); }) : chiave ? null : segnalaBtn(c, "orizzonti_voci", v.id)));
    })));
    box.appendChild(licenza(c));
    if (chiave) box.appendChild(h("p", { class: "small muted oz-forget" }, "La chiave di questo diario è salvata su questo dispositivo. ",
      x.confirmBtn("Toglila da qui (es. PC della scuola)", "btn link", async function () { dimenticaChiave(d.id); x.route(); })));
  }

  function vocePerDiario(c, d, chiave) {
    var h = x.h, msg = h("div"), tipo = "trovato";
    var area = h("textarea", { name: "testo", required: true, maxlength: 2000, rows: 3, placeholder: TIPI[tipo][2] });
    var tipi = h("div", { class: "oz-types", role: "radiogroup", "aria-label": "Tipo di voce" }, Object.keys(TIPI).map(function (k) {
      return h("button", { type: "button", role: "radio", "aria-checked": String(k === tipo), "data-tipo": k, onclick: function () {
        tipo = k; area.placeholder = TIPI[k][2];
        Array.prototype.forEach.call(tipi.children, function (b) { b.setAttribute("aria-checked", String(b.getAttribute("data-tipo") === k)); });
      } }, h("span", { "aria-hidden": "true", text: TIPI[k][0] + " " }), TIPI[k][1]);
    }));
    var form = h("form", { class: "stack oz-form oz-write card" },
      h("h3", { text: "Scrivi nel diario" }), tipi, area,
      h("label", null, "Link (facoltativo)", h("input", { name: "link", type: "url", maxlength: 500, placeholder: "https://…" })),
      h("p", { class: "no-names small", text: "Senza nomi, voti o dati personali. Lo legge tutta la classe." }), regole(),
      h("div", { class: "row" }, h("button", { class: "btn primary", type: "submit", text: "Aggiungi" })), msg);
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var t = area.value.trim(), l = form.link.value.trim(), w = datiPersonali(t);
      if (w) { msg.replaceChildren(x.notice("err", w)); return; }
      if (!linkOk(l)) { msg.replaceChildren(x.notice("err", "Il link deve iniziare con https://")); return; }
      var b = form.querySelector("button[type=submit]"); b.disabled = true;
      try { await dati.scrivi(c.id, d.id, chiave, tipo, t, l); x.route(); }
      catch (err) { b.disabled = false; msg.replaceChildren(x.notice("err", x.errText(err))); }
    });
    return form;
  }

  /* =====================================================================
     Scheda BIBLIOTECA: tutto ciò che esiste, aperto a tutti, più le pagine della classe
     ===================================================================== */
  async function bibliotecaTab(c, box, aperta) {
    var h = x.h;
    box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
    var pagine = [], mats, aperto = true;
    await detect().catch(function () {});
    aperto = dentro(c.id);
    try { mats = await x.api.materials(c.id); if (aperto) pagine = await dati.pagine(c.id); }
    catch (e) { return errore(c, box, e); }
    box.textContent = "";
    if (aperta && !aperto) return cancello(c, box);
    if (aperta === "nuova") return editor(c, box, null);
    if (aperta) {
      var p = pagine.filter(function (p) { return p.id === aperta.split("~")[0]; })[0];
      if (p) return /~modifica$/.test(aperta) ? editor(c, box, p) : /~storia$/.test(aperta) ? storia(c, box, p) : pagina(c, box, p);
    }
    avvisoLocale(box);

    var q = h("input", { type: "search", class: "oz-search", placeholder: "Cerca tra lezioni, materiali e pagine della classe…", "aria-label": "Cerca nella Biblioteca" });
    var results = h("div", { class: "oz-results", "aria-live": "polite" });
    box.appendChild(h("div", { class: "oz-search-wrap" }, q));
    box.appendChild(results);
    q.addEventListener("input", function () {
      var s = q.value.trim().toLowerCase();
      if (s.length < 2) { results.textContent = ""; return; }
      var hit = function (t) { return (t || "").toLowerCase().indexOf(s) >= 0; };
      var pp = pagine.filter(function (p) { return hit(p.titolo) || hit(p.testo); }).slice(0, 12);
      var mm = mats.filter(function (m) { return hit(m.title) || hit(m.description); }).slice(0, 20);
      results.replaceChildren(
        !pp.length && !mm.length ? h("p", { class: "empty", text: "Niente trovato. Forse è la pagina che manca: scrivila tu!" }) : null,
        pp.length ? h("ul", { class: "oz-hits" }, pp.map(function (p) { return h("li", null, h("a", { href: "#/c/" + c.id + "/biblioteca/" + p.id }, h("span", { class: "oz-tag soft", text: "Pagina della classe" }), " " + p.titolo)); })) : null,
        mm.length ? h("ul", { class: "oz-hits" }, mm.map(function (m) {
          return h("li", null, h("a", { href: x.openHref(m.url || x.api.materialUrl(m), c.id, "biblioteca", m), target: "_blank", rel: "noopener" }, h("span", { class: "oz-tag soft", text: x.kindOf(m) }), " " + m.title));
        })) : null);
    });

    // Scaffali: ciò che c'era resta com'era, ora aperto a chi vuole esplorare
    var libro = x.libro(c.id);
    box.appendChild(h("div", { class: "oz-shelves" },
      h("a", { class: "oz-shelf card", href: "#/c/" + c.id + "/programma" }, h("span", { class: "oz-ico", "aria-hidden": "true", text: "🗺️" }), h("h3", { text: "Lezioni" }), h("p", { text: "Tutte le lezioni in ordine, con slide, attività e ripasso. Un sentiero già tracciato, se ti serve." })),
      libro ? h("a", { class: "oz-shelf card", href: "contenuti/libri/" + libro[0] + ".pdf", download: libro[0] + ".pdf" }, h("span", { class: "oz-ico", "aria-hidden": "true", text: "📘" }), h("h3", { text: "Il libro della classe" }), h("p", { text: "«" + libro[1] + "», testo, esercizi e soluzioni (PDF, circa " + libro[2] + " MB)." })) : null,
      h("a", { class: "oz-shelf card", href: "#/c/" + c.id + "/materiali" }, h("span", { class: "oz-ico", "aria-hidden": "true", text: "🗂️" }), h("h3", { text: "Materiali" }), h("p", { text: mats.length + " tra slide, PDF, attività e link." })),
      h("a", { class: "oz-shelf card", href: "#/c/" + c.id + "/verifiche" }, h("span", { class: "oz-ico", "aria-hidden": "true", text: "📝" }), h("h3", { text: "Verifiche e prove" }), h("p", { text: "Le verifiche di prima, per allenarti o come una delle prove che puoi scegliere." }))));

    box.appendChild(h("div", { class: "oz-h-row" }, h("h2", { class: "oz-h", text: "Scritte dalla classe" }),
      aperto ? h("a", { class: "btn primary", href: "#/c/" + c.id + "/biblioteca/nuova", text: "＋ Scrivi una pagina" }) : null));
    if (!aperto) return cancello(c, box);
    if (esci(c)) box.appendChild(h("div", { class: "row" }, esci(c)));
    box.appendChild(h("p", { class: "muted small", text: "Pagine senza firma, scritte da voi per chi viene dopo, lette solo dalla classe. Chiunque può migliorarle; ogni versione resta. Se qualcosa non va, segnalalo: si nasconde subito finché il prof non lo guarda." }));
    if (!pagine.length) { box.appendChild(h("p", { class: "empty", text: "Ancora nessuna pagina. Hai scoperto qualcosa? Spiegalo qui." })); box.appendChild(licenza(c)); return; }
    box.appendChild(h("div", { class: "oz-grid" }, pagine.map(function (p) {
      var first = String(p.testo || "").replace(/^#.*$/gm, "").replace(/^\s*[-*]\s+/gm, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
      return h("a", { class: "oz-pagecard card" + (p.nascosta ? " oz-hidden" : ""), href: "#/c/" + c.id + "/biblioteca/" + p.id },
        h("p", { class: "oz-diary-k" }, p.esempio ? h("span", { class: "oz-tag soft", text: "Esempio" }) : null, p.nascosta ? h("span", { class: "oz-tag warn", text: "Nascosta" }) : null, tagSegnalato(p),
          h("span", { text: "versione " + p.versione + " · " + x.fmtDate(p.updated_at) })),
        h("h3", { text: p.titolo }),
        h("p", { class: "oz-last", text: first.length > 160 ? first.slice(0, 160) + "…" : first }));
    })));
    box.appendChild(licenza(c));
  }

  function pagina(c, box, p) {
    var h = x.h, teacher = x.api.isTeacher();
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/biblioteca", text: "← Biblioteca" }));
    box.appendChild(h("article", { class: "oz-page card" + (p.nascosta ? " oz-hidden" : "") },
      h("p", { class: "oz-diary-k" }, h("span", { text: "Pagina della classe · versione " + p.versione + " · " + x.fmtDate(p.updated_at) })),
      h("h2", { text: p.titolo }),
      render(p.testo),
      h("div", { class: "row oz-actions" },
        p.nascosta ? null : h("a", { class: "btn primary", href: "#/c/" + c.id + "/biblioteca/" + p.id + "~modifica", text: "✏️ Migliora questa pagina" }),
        h("a", { class: "btn", href: "#/c/" + c.id + "/biblioteca/" + p.id + "~storia", text: "Versioni" }),
        teacher ? x.confirmBtn(p.nascosta ? "Mostra di nuovo" : "Nascondi la pagina", "btn link danger", async function () { await dati.nascondi(c.id, "biblioteca_pagine", p.id, !p.nascosta); x.route(); }) : segnalaBtn(c, "biblioteca_pagine", p.id, "⚑ Segnala la pagina")),
      licenza(c)));
  }

  async function storia(c, box, p) {
    var h = x.h, vv;
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/biblioteca/" + p.id, text: "← " + p.titolo }));
    try { vv = await dati.versioni(c.id, p.id); } catch (e) { return errore(c, box, e); }
    box.appendChild(h("h2", { class: "oz-h", text: "Tutte le versioni" }));
    box.appendChild(h("ol", { class: "oz-versions" }, vv.map(function (v) {
      return h("li", { class: v.nascosta ? "oz-hidden" : null }, h("details", null,
        h("summary", null, h("b", { text: "Versione " + v.versione }), " · " + x.fmtTime(v.created_at) + " · " + v.titolo, v.nascosta ? " · nascosta " : " ", tagSegnalato(v)),
        render(v.testo),
        x.api.isTeacher() ? x.confirmBtn(v.nascosta ? "Mostra questa versione" : "Nascondi questa versione", "btn link danger", async function () { await dati.nascondi(c.id, "biblioteca_versioni", v.id, !v.nascosta); x.route(); })
          : segnalaBtn(c, "biblioteca_versioni", v.id, "⚑ Segnala questa versione")));
    })));
  }

  function editor(c, box, p) {
    var h = x.h, msg = h("div");
    var preview = h("div", { class: "oz-preview card" });
    var area = h("textarea", { name: "testo", required: true, maxlength: 20000, rows: 14, placeholder: "# Un titoletto\nSpiega con parole tue. Una riga che inizia con - diventa un elenco. **grassetto**. I link https:// diventano cliccabili." });
    if (p) area.value = p.testo;
    function paint() { preview.replaceChildren(h("p", { class: "oz-diary-k", text: "Anteprima" }), render(area.value)); }
    area.addEventListener("input", paint);
    var form = h("form", { class: "stack oz-form" },
      h("label", null, "Titolo", h("input", { type: "text", name: "titolo", required: true, minlength: 3, maxlength: 120, value: p ? p.titolo : null })),
      h("label", null, "Testo", area),
      regole(), licenza(c),
      h("div", { class: "row" },
        h("button", { class: "btn primary", type: "submit", text: p ? "Salva la nuova versione" : "Pubblica la pagina" }),
        h("a", { class: "btn", href: "#/c/" + c.id + "/biblioteca" + (p ? "/" + p.id : ""), text: "Annulla" })), msg);
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var t = form.titolo.value.trim(), body = area.value.trim(), w = datiPersonali(t + "\n" + body);
      if (w) { msg.replaceChildren(x.notice("err", w)); return; }
      var b = form.querySelector("button[type=submit]"); b.disabled = true;
      try { var id = await dati.salvaPagina(c.id, p && p.id, t, body); location.hash = "#/c/" + c.id + "/biblioteca/" + id; }
      catch (err) { b.disabled = false; msg.replaceChildren(x.notice("err", x.errText(err))); }
    });
    box.appendChild(h("a", { class: "back oz-back", href: "#/c/" + c.id + "/biblioteca", text: "← Biblioteca" }));
    box.appendChild(h("h2", { class: "oz-h", text: p ? "Migliora la pagina" : "Una pagina nuova per la Biblioteca" }));
    box.appendChild(h("div", { class: "oz-editor" }, form, preview));
    paint();
  }

  /* ---------- Interfaccia per app.js ---------- */
  // Riquadro in home: il nuovo metodo si vede subito, con un tasto per ogni classe che lo usa
  function banner(a) {
    var h = a.h, cls = a.classes.filter(function (c) { return on(c.id); });
    if (!cls.length) return null;
    return h("section", { class: "oz-banner", style: "--cc:" + a.classColor(cls[0]) },
      h("p", { class: "oz-eyebrow", text: "Novità · il gioco dell'imparare" }),
      h("h2", { class: "oz-motto", text: "Più basso il voto, più grande il tuo mondo." }),
      h("p", { class: "oz-lede", text: "Niente lezioni dalla cattedra: ognuno sceglie il proprio orizzonte, tiene il diario del suo progetto e scrive la Biblioteca della classe." }),
      h("div", { class: "row oz-banner-go" }, cls.map(function (c) {
        return h("a", { class: "btn oz-banner-btn", href: "#/c/" + c.id + "/orizzonte" }, "🧭 " + a.classParts(c)[0] + " · entra →");
      })));
  }

  window.NovaulaOrizzonti = {
    banner: banner,
    on: on,
    tabs: [["orizzonte", "Orizzonte"], ["diari", "Diari"], ["biblioteca", "Biblioteca"], ["aiuto", "Aiuto"], ["chat", "Chat"]],
    // le schede di sempre restano raggiungibili dalla Biblioteca
    shelfOf: function (tab) { return ["programma", "materiali", "verifiche"].indexOf(tab) >= 0 ? "biblioteca" : tab === "domande" ? "chat" : tab; },
    show: function (tab, c, box, aiuti, sub) {
      x = aiuti;
      box.style.setProperty("--cc", aiuti.cc);
      box.classList.add("oz");
      if (tab === "diari") return diariTab(c, box, sub);
      if (tab === "biblioteca") return bibliotecaTab(c, box, sub);
      return orizzonteTab(c, box, sub);
    }
  };
})();
