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

  /* Punti delle parti chiuse, con le stesse regole della simulazione */
  function grade(v, P, r) {
    r = r || {};
    var g = { conv: [], so: [], web: [], gantt: [], media: [], parti: {} };
    var nConv = v.conversioni.d2b.length + v.conversioni.b2d.length, pc = 0;
    v.conversioni.d2b.forEach(function (x, i) { var o = norm(r.conv && r.conv.d2b && r.conv.d2b[i]).replace(/^0+(?=.)/, "") === x.toString(2); g.conv.push(o); if (o) pc++; });
    v.conversioni.b2d.forEach(function (x, i) { var o = num(r.conv && r.conv.b2d && r.conv.b2d[i]) === parseInt(x, 2); g.conv.push(o); if (o) pc++; });
    g.parti.conversioni = pc * P.conversioni / nConv;
    var ps = 0; v.so.forEach(function (q, i) { var o = r.so && r.so[i] === q.ok; g.so.push(o); if (o) ps++; });
    g.parti.so = ps * P.so / v.so.length;
    var acc = []; v.web.forEach(function (w) { acc = acc.concat(w.accetta); });
    var pw = 0; acc.forEach(function (a, k) { var val = norm(r.web && r.web[k]); var o = a.some(function (x) { return norm(x) === val; }); g.web.push(o); if (o) pw++; });
    g.parti.web = pw * P.web / acc.length;
    var pG = P.processi / v.soluzioni_gantt.length - 1, pp = 0;
    v.soluzioni_gantt.forEach(function (s, gi) {
      var bars = (r.proc && r.proc.gantt && r.proc.gantt[gi]) || [[], [], [], []], tl = s.timeline, giuste = 0, extra = 0;
      for (var t = 0; t < tl.length; t++) {
        var who = []; bars.forEach(function (rb, row) { if ((rb || []).some(function (b) { return b[0] <= t && t < b[1]; })) who.push(row); });
        if (who.length === (tl[t] == null ? 0 : 1) && (tl[t] == null || who[0] === tl[t])) giuste++;
      }
      bars.forEach(function (rb) { (rb || []).forEach(function (b) { extra += Math.max(0, b[1] - Math.max(b[0], tl.length)); }); });
      giuste = Math.max(0, giuste - extra);
      var punti = Math.round(giuste / tl.length * pG * 2) / 2, m = num(r.proc && r.proc.media && r.proc.media[gi]);
      var mOk = m !== null && Math.abs(m - s.media) < 0.01;
      g.gantt.push({ giuste: giuste, totale: tl.length, punti: punti, bars: bars });
      g.media.push(mOk);
      pp += punti + (mOk ? 1 : 0);
    });
    g.parti.processi = pp;
    g.chiuse = g.parti.conversioni + g.parti.so + g.parti.web + g.parti.processi;
    return g;
  }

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
      var fin, rows;
      try {
        fin = ok(await sb.from("verifiche_online_finestre").select("*").order("aggiornata", { ascending: false }));
        rows = ok(await sb.from("verifiche_online").select("*").order("consegnata"));
      } catch (e) { box.textContent = ""; box.appendChild(x.notice("err", x.errText(e))); return; }
      box.textContent = "";
      if (!fin.length) { box.appendChild(h("p", { class: "empty", text: "Nessuna verifica online per ora." })); return; }
      fin.forEach(function (f) { box.appendChild(card(f, rows.filter(function (r) { return r.verifica === f.verifica; }))); });
    }

    function card(f, subs) {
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
          h("button", { class: "btn", type: "button", text: "Aggiorna", onclick: load })));
      if (subs.length) {
        var maxChiuse = K.punti ? K.punti.conversioni + K.punti.so + K.punti.web + K.punti.processi : 32;
        var list = h("div", { class: "stack" });
        subs.forEach(function (s) {
          var v = K.varianti && K.varianti[s.variante], g = v ? grade(v, K.punti, s.risposte) : null;
          var d = h("details", { class: "co-sub" },
            h("summary", null, h("b", { text: s.codice }), " · versione " + s.variante + " · " + when(s.consegnata) +
              (g ? " · parti chiuse " + fmt(g.chiuse) + "/" + maxChiuse : "")));
          d.addEventListener("toggle", function () { if (d.open && d.children.length === 1) d.appendChild(detail(h, s, v, g, K)); });
          list.appendChild(d);
        });
        c.appendChild(list);
        c.appendChild(h("p", { class: "muted small", text: "Se un codice compare più volte, vale l'ultima consegna (la funzione accetta al massimo 3 invii per codice)." }));
        c.appendChild(h("div", { class: "row" }, x.confirmBtn("Voti registrati: cancella le " + subs.length + " consegne", "btn", async function () {
          ok(await sb.from("verifiche_online").delete().eq("verifica", f.verifica));
          x.toast("Consegne cancellate."); load();
        })));
      }
      return c;
    }
  }

  function detail(h, s, v, g, K) {
    var r = s.risposte || {}, P = K.punti;
    if (!v) return h("p", { class: "notice err", text: "Manca la chiave per la versione " + s.variante + "." });
    var out = h("div", { class: "co-detail" });
    function mark(okv) { return h("span", { class: okv ? "co-ok" : "co-bad", text: okv ? " ✓" : " ✗" }); }
    function sec(t, pts, max) { out.appendChild(h("h3", { text: t + (pts != null ? " · " + fmt(pts) + "/" + max : "") })); }

    sec("1. Conversioni", g.parti.conversioni, P.conversioni);
    var items = v.conversioni.d2b.map(function (n, i) { return [n + "₁₀", (r.conv && r.conv.d2b || [])[i], n.toString(2)]; })
      .concat(v.conversioni.b2d.map(function (n, i) { return [n + "₂", (r.conv && r.conv.b2d || [])[i], String(parseInt(n, 2))]; }));
    out.appendChild(h("ul", null, items.map(function (it, i) { return h("li", null, it[0] + " → «" + (it[1] || "") + "»", mark(g.conv[i]), g.conv[i] ? null : h("span", { class: "muted", text: " (giusto: " + it[2] + ")" })); })));

    sec("2. Sistema operativo", g.parti.so, P.so);
    out.appendChild(h("ol", null, v.so.map(function (q, i) {
      var a = r.so ? r.so[i] : null;
      return h("li", null, q.q, h("br"), "«" + (a != null ? q.opzioni[a] : "nessuna risposta") + "»", mark(g.so[i]), g.so[i] ? null : h("span", { class: "muted", text: " (giusta: " + q.opzioni[q.ok] + ")" }));
    })));

    sec("3. HTML e CSS", g.parti.web, P.web);
    var k = 0, lis = [];
    v.web.forEach(function (w) { w.aiuti.forEach(function (a, j) {
      lis.push(h("li", null, a + ": «" + ((r.web || [])[k] || "") + "»", mark(g.web[k]), g.web[k] ? null : h("span", { class: "muted", text: " (giusto: " + w.accetta[j][0] + ")" }))); k++;
    }); });
    out.appendChild(h("ol", null, lis));

    sec("4. Processi", g.parti.processi, P.processi);
    var procs = v.processi.tabella;
    v.soluzioni_gantt.forEach(function (sg, gi) {
      var G = g.gantt[gi], N = v.processi.celle;
      out.appendChild(h("p", null, h("b", { text: ALGO[sg.algo] + ": " }), fmt(G.punti) + " punti (" + G.giuste + " unità giuste su " + G.totale + ")"));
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

    sec("5. Domande aperte", null);
    var aperte = [];
    v.aperte.forEach(function (q, i) {
      var inp = h("input", { type: "number", min: 0, max: P.aperte / v.aperte.length, step: 0.5, value: "", style: "width:5em", "aria-label": "Punti domanda " + (i + 1) });
      aperte.push(inp);
      inp.addEventListener("input", upd);
      out.appendChild(h("div", { class: "co-open" },
        h("p", null, h("b", { text: (i + 1) + ". " }), q.q),
        h("blockquote", { text: (r.aperte || [])[i] || "(nessuna risposta)" }),
        h("ul", { class: "muted small" }, q.guida.map(function (x) { return h("li", { text: x }); })),
        h("label", null, "Punti (non si salvano): ", inp, " / " + P.aperte / v.aperte.length)));
    });
    var tot = h("p", { class: "co-tot" });
    function upd() {
      var a = aperte.reduce(function (s, i) { return s + (num(i.value) || 0); }, 0), p = g.chiuse + a;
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
