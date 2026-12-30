/* Novaula · Verifiche online, lato docente (3.13.0).
   Gli studenti consegnano con il solo codice anonimo del foglietto (funzione verifica_consegna); qui il docente
   apre e chiude le consegne, legge le risposte accanto alla chiave, vede i punti calcolati per le parti chiuse
   (le aperte le valuta lui: i punti che scrive qui non si salvano) e cancella le consegne quando ha registrato i voti.
   Condizioni di Licensing (audits/2026-12-10-pr73-verifiche-online.md): nessun nome, solo il docente legge,
   cancellazione dopo la registrazione e comunque dopo 30 giorni, con conferma. Nessun timer: tutto si legge
   quando si apre la pagina o si tocca «Aggiorna».
   app.js chiama:
     NovaulaConsegne.page(contenitore, aiuti)   #/docente/consegne
     NovaulaConsegne.board(contenitore, aiuti)  in Area docente: consegne con più di 30 giorni */
(function () {
  "use strict";
  var COL = ["#2f6fde", "#d0541f", "#11845f", "#7e45cc"];
  var ALGO = { fcfs: "FCFS", sjf: "SJF senza prelazione", srtf: "SJF con prelazione", rr: "Round Robin q = 2" };

  function ok(res) { if (res.error) throw res.error; return res.data; }
  function fmt(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }
  function norm(s) { return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim().replace(/;$/, "").replace(/\s*([<>\/="])\s*/g, "$1"); }
  function num(s) { var x = parseFloat(String(s == null ? "" : s).replace(",", ".").trim()); return isNaN(x) ? null : x; }
  function when(t) { return new Date(t).toLocaleString("it-IT", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }

  /* Punti delle parti chiuse e aiuti: stesse regole della simulazione (contenuti/verifiche/online/correzione.js) */
  var C = window.NovaulaCorrezione;
  function grade(v, P, r, usati) { return C.grade(v, P, r, usati); }

  function page(app, x) {
    var h = x.h, sb = x.sb;
    app.appendChild(h("a", { class: "back", href: "#/docente", text: "← Area docente" }));
    app.appendChild(h("h1", { text: "Verifiche online" }));
    app.appendChild(h("p", { class: "muted", text: "Gli studenti scrivono solo il codice del tuo foglietto, mai il nome. Apri le consegne all'inizio della prova: si chiudono da sole all'ora che scegli. Dopo aver registrato i voti sul registro, cancella le consegne (al massimo restano 30 giorni)." }));
    var box = h("div");
    app.appendChild(box);
    load();

    async function load() {
      box.textContent = "";
      box.appendChild(h("p", { class: "empty", text: "Caricamento…" }));
      var fin, rows, aiuti;
      try {
        fin = ok(await sb.from("verifiche_online_finestre").select("*").order("aggiornata", { ascending: false }));
        rows = ok(await sb.from("verifiche_online").select("*").order("consegnata"));
        aiuti = ok(await sb.from("verifiche_online_aiuti").select("verifica,codice,domanda"));
      } catch (e) { box.textContent = ""; box.appendChild(x.notice("err", x.errText(e))); return; }
      box.textContent = "";
      if (!fin.length) { box.appendChild(h("p", { class: "empty", text: "Nessuna verifica online per ora." })); return; }
      fin.forEach(function (f) { box.appendChild(card(f, rows.filter(function (r) { return r.verifica === f.verifica; }), aiuti.filter(function (a) { return a.verifica === f.verifica; }))); });
    }

    function card(f, subs, aiuti) {
      var K = f.chiave || {}, open = f.aperta_fino && new Date(f.aperta_fino) > new Date();
      var link = K.url ? location.origin + location.pathname.replace(/[^/]*$/, "") + K.url : null;
      async function setWindow(min) {
        ok(await sb.from("verifiche_online_finestre").update({ aperta_fino: min ? new Date(Date.now() + min * 60000).toISOString() : null, aggiornata: new Date().toISOString() }).eq("verifica", f.verifica));
        load();
      }
      var c = h("section", { class: "card" },
        h("h2", { text: f.titolo }),
        h("p", null, open ? h("b", { style: "color:#127048", text: "Consegne aperte fino alle " + new Date(f.aperta_fino).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) }) : h("b", { text: "Consegne chiuse" }),
          " · " + subs.length + (subs.length === 1 ? " consegna" : " consegne")),
        link ? h("p", { class: "small" }, "Link per gli studenti: ", h("a", { href: link, target: "_blank", rel: "noopener", text: link })) : null,
        h("div", { class: "row" },
          h("button", { class: "btn" + (open ? "" : " primary"), type: "button", text: "Apri per 1 ora", onclick: function () { setWindow(60).catch(function (e) { x.toast(x.errText(e)); }); } }),
          h("button", { class: "btn", type: "button", text: "Apri per 2 ore", onclick: function () { setWindow(120).catch(function (e) { x.toast(x.errText(e)); }); } }),
          open ? h("button", { class: "btn", type: "button", text: "Chiudi le consegne", onclick: function () { setWindow(0).catch(function (e) { x.toast(x.errText(e)); }); } }) : null,
          h("button", { class: "btn", type: "button", text: "Aggiorna", onclick: load }),
          subs.length ? h("button", { class: "btn", type: "button", text: "⬇ Esporta per Risultati", title: "Un file da aprire con Risultati, l'app offline sul tuo PC", onclick: function () { esporta(f, subs, aiuti); } }) : null));
      if (subs.length) c.appendChild(h("p", { class: "muted small", text: "«Esporta per Risultati» scarica un file con i soli codici, da aprire con Risultati sul tuo PC (offline). Dopo averlo importato, cancella il file scaricato; le consegne qui si cancellano comunque entro 30 giorni." }));
      var senza = aiuti.filter(function (a) { return !subs.some(function (s) { return s.codice === a.codice; }); }).map(function (a) { return a.codice; })
        .filter(function (c, i, all) { return all.indexOf(c) === i; });
      if (senza.length) c.appendChild(h("p", { class: "notice hand-in-note small", text: "Hanno chiesto aiuti ma non hanno consegnato: " + senza.join(", ") + ". Se un codice non è sul tuo foglietto, qualcuno ha provato a prendere aiuti gratis." }));
      if (subs.length) {
        var maxChiuse = K.punti ? Object.keys(K.punti).reduce(function (a, k) { return k === "aperte" ? a : a + K.punti[k]; }, 0) : 32;
        var list = h("div", { class: "stack" });
        subs.forEach(function (s) {
          // aiuti: quelli segnati dal server per questo codice, più quelli che la pagina ha messo nella consegna
          var usati = aiuti.filter(function (a) { return a.codice === s.codice; }).map(function (a) { return a.domanda; });
          ((s.risposte && s.risposte.aiuti) || []).forEach(function (id) { if (usati.indexOf(id) < 0) usati.push(id); });
          var v = K.varianti && K.varianti[s.variante], g = v ? grade(v, K.punti, s.risposte, usati) : null;
          var d = h("details", { class: "co-sub" },
            h("summary", null, h("b", { text: s.codice }), " · versione " + s.variante + " · " + when(s.consegnata) +
              (g ? " · parti chiuse " + fmt(g.chiuse) + "/" + maxChiuse : "") + (usati.length ? " · " + usati.length + (usati.length === 1 ? " aiuto" : " aiuti") : "")));
          d.addEventListener("toggle", function () { if (d.open && d.children.length === 1) d.appendChild(detail(h, s, v, g, K, usati)); });
          list.appendChild(d);
        });
        c.appendChild(list);
        c.appendChild(h("p", { class: "muted small", text: "Se un codice compare più volte, vale l'ultima consegna (la funzione accetta al massimo 3 invii per codice)." }));
        c.appendChild(h("div", { class: "row" }, x.confirmBtn("Voti registrati: cancella le " + subs.length + " consegne", "btn", async function () {
          ok(await sb.from("verifiche_online").delete().eq("verifica", f.verifica));
          ok(await sb.from("verifiche_online_aiuti").delete().eq("verifica", f.verifica));
          x.toast("Consegne cancellate."); load();
        })));
      }
      return c;
    }
  }

  /* File per Risultati (strumenti/risultati/risultati.html, offline sul PC del docente): chiave, consegne e aiuti di
     una verifica, solo codici. Si scarica sul PC e lì si corregge; non passa da nessun altro servizio. */
  function esporta(f, subs, aiuti) {
    var o = { format: "novaula-consegne/1", verifica: f.verifica, titolo: f.titolo, esportato: new Date().toISOString(), chiave: f.chiave,
      consegne: subs.map(function (s) { return { codice: s.codice, variante: s.variante, risposte: s.risposte, iniziata: s.iniziata, consegnata: s.consegnata }; }),
      aiuti: aiuti.map(function (a) { return { codice: a.codice, domanda: a.domanda }; }) };
    var a = document.createElement("a"), url = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: "application/json" }));
    a.href = url; a.download = f.verifica + ".consegne.json"; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  function detail(h, s, v, g, K, usati) {
    var r = s.risposte || {}, P = K.punti;
    if (!v) return h("p", { class: "notice err", text: "Manca la chiave per la versione " + s.variante + "." });
    var out = h("div", { class: "co-detail" });
    function mark(okv) { return h("span", { class: okv ? "co-ok" : "co-bad", text: okv ? " ✓" : " ✗" }); }
    function sec(t, pts, max) { out.appendChild(h("h3", { text: t + (pts != null ? " · " + fmt(pts) + "/" + max : "") })); }
    function aiuto(id) { return usati.indexOf(id) >= 0 ? h("span", { class: "co-hint", text: " 💡 aiuto −" + fmt(C.costo(v, P, id)) }) : null; }
    if (usati.length) out.appendChild(h("p", { class: "muted small", text: "Aiuti usati: " + usati.length + ". Ogni aiuto costa metà dei punti della sua domanda, già tolti nei punti qui sotto (per le aperte, dal punteggio che scrivi tu)." }));

    if (v.tipo === "progetto") window.NovaulaProgettoUI.docente(h, out, s, v, g, P, usati, mark, aiuto, sec);
    else if (v.tipo === "sezioni") window.NovaulaSezioniUI.docente(h, out, s, v, g, P, usati, mark, aiuto, sec);
    else {
    sec("1. Conversioni", g.parti.conversioni, P.conversioni);
    out.appendChild(h("ul", null, v.conversioni.map(function (c, i) {
      var lav = (r.lav || {})["c" + i] || {}, passi = "";
      if (c.da === 10) passi = (lav.q || []).map(function (q, k) { return q || (lav.r || [])[k] ? (k === 0 ? c.x : (lav.d || [])[k] || "?") + "÷" + c.a + "=" + (q || "?") + " r" + ((lav.r || [])[k] || "?") : ""; }).filter(Boolean).join("; ");
      else passi = (lav.v || []).map(function (x, k) { return x || (lav.c || [])[k] ? (x || "?") + "×" + ((lav.c || [])[k] || "?") : ""; }).filter(Boolean).join(" + ");
      return h("li", null, c.x + "₍" + c.da + "₎ → base " + c.a + ": «" + ((r.conv || [])[i] || "") + "»", mark(g.conv[i]), g.conv[i] ? null : h("span", { class: "muted", text: " (giusto: " + C.giusta(c) + ")" }), aiuto("c" + i),
        passi ? h("div", { class: "muted small", text: "Schema: " + passi }) : null);
    })));

    sec("2. Sistema operativo", g.parti.so, P.so);
    out.appendChild(h("ol", null, v.so.map(function (q, i) {
      var a = r.so ? r.so[i] : null;
      return h("li", null, q.q, h("br"), "«" + (a != null ? q.opzioni[a] : "nessuna risposta") + "»", mark(g.so[i]), g.so[i] ? null : h("span", { class: "muted", text: " (giusta: " + q.opzioni[q.ok] + ")" }), aiuto("s" + i));
    })));

    sec("3. HTML e CSS", g.parti.web, P.web);
    var k = 0, lis = [];
    v.web.forEach(function (w) { w.aiuti.forEach(function (a, j) {
      lis.push(h("li", null, a + ": «" + ((r.web || [])[k] || "") + "»", mark(g.web[k]), g.web[k] ? null : h("span", { class: "muted", text: " (giusto: " + w.accetta[j][0] + ")" }), aiuto("w" + k))); k++;
    }); });
    out.appendChild(h("ol", null, lis));

    sec("4. Processi", g.parti.processi, P.processi);
    var procs = v.processi.tabella;
    v.soluzioni_gantt.forEach(function (sg, gi) {
      var G = g.gantt[gi], N = v.processi.celle;
      out.appendChild(h("p", null, h("b", { text: ALGO[sg.algo] + ": " }), fmt(G.punti) + " punti (" + G.giuste + " unità giuste su " + G.totale + ")", aiuto("g" + gi)));
      var t = h("table", { class: "co-gantt" });
      function row(label, fill) {
        var tr = h("tr", null, h("th", { text: label }));
        for (var u = 0; u < N; u++) { var p = fill(u); tr.appendChild(h("td", { style: p != null ? "background:" + COL[p] : "" })); }
        return tr;
      }
      procs.forEach(function (_, p) { t.appendChild(row("P" + (p + 1), function (u) { return ((G.bars[p] || []).some(function (b) { return b[0] <= u && u < b[1]; })) ? p : null; })); });
      t.appendChild(row("Sol.", function (u) { return sg.timeline[u] == null ? null : sg.timeline[u]; }));
      var ax = h("tr", { class: "co-ax" }, h("th")); for (var u = 0; u < N; u++) ax.appendChild(h("td", { text: String(u) })); t.appendChild(ax);
      out.appendChild(h("div", { class: "co-scroll" }, t));
      var m = r.proc && r.proc.media ? r.proc.media[gi] : "";
      out.appendChild(h("p", null, "Attesa media: «" + (m || "") + "»", mark(g.media[gi]), g.media[gi] ? null : h("span", { class: "muted", text: " (giusta: " + fmt(sg.media) + "; se è coerente con il suo Gantt vale 0,5)" })));
    });

    }

    sec("Domande aperte", null);
    var aperte = [];
    v.aperte.forEach(function (q, i) {
      var inp = h("input", { type: "number", min: 0, max: P.aperte / v.aperte.length, step: 0.5, value: "", style: "width:5em", "aria-label": "Punti domanda " + (i + 1) });
      aperte.push(inp);
      inp.addEventListener("input", upd);
      out.appendChild(h("div", { class: "co-open" },
        h("p", null, h("b", { text: (i + 1) + ". " }), q.q, aiuto("a" + i)),
        h("blockquote", { text: (r.aperte || [])[i] || "(nessuna risposta)" }),
        h("ul", { class: "muted small" }, q.guida.map(function (x) { return h("li", { text: x }); })),
        h("label", null, "Punti (non si salvano): ", inp, " / " + P.aperte / v.aperte.length)));
    });
    var tot = h("p", { class: "co-tot" });
    function upd() {
      var a = aperte.reduce(function (s, inp, i) { return s + C.aperta(v, P, i, num(inp.value) || 0, usati); }, 0), p = g.chiuse + a;
      tot.textContent = "Totale " + fmt(p) + " / 40 · voto " + fmt(p / 4);
    }
    upd();
    out.appendChild(tot);
    out.appendChild(h("button", { class: "btn small", type: "button", text: "🖨️ Stampa questa consegna", onclick: function () {
      document.body.classList.add("co-print"); out.closest("details").classList.add("co-printing");
      window.print();
      document.body.classList.remove("co-print"); out.closest("details").classList.remove("co-printing");
    } }));
    return out;
  }

  /* In Area docente: consegne con più di 30 giorni, da cancellare con conferma */
  async function board(app, x) {
    var h = x.h, n;
    try { n = ok(await x.sb.rpc("verifiche_online_scadute", { p_cancella: false })); } catch (e) { return; }
    if (!n) return;
    var c = h("div", { class: "card" },
      h("p", null, h("b", { text: n + (n === 1 ? " consegna online ha" : " consegne online hanno") + " più di 30 giorni. " }), "Vanno cancellate: i voti sono sul registro."),
      h("div", { class: "row" }, x.confirmBtn("Cancella " + n + (n === 1 ? " consegna" : " consegne"), "btn primary", async function () {
        ok(await x.sb.rpc("verifiche_online_scadute", { p_cancella: true }));
        c.remove(); x.toast("Consegne cancellate.");
      }), h("a", { class: "btn", href: "#/docente/consegne", text: "Prima guardale" })));
    app.appendChild(c);
  }

  window.NovaulaConsegne = { page: page, board: board, grade: grade };
})();
