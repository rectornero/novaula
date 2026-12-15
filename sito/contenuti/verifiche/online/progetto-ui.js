/* Novaula · verifiche online di progetto (5F GPOI): la parte che vede lo studente e il dettaglio per il docente.
   La usano verifica.js (studente(ctx), correggi(ctx)) e consegne.js (docente(...)). Calcoli e correzione in progetto.js.
   Risposte salvate in r: wbs { A: pacchetto }, te, frecce ["Inizio>A", "A>B", …], pos { A: [x, y] } (solo disegno),
   cpm { A: { es, ef, ls, lf, slack }, durata }, critiche [id], gantt { A: [inizio, fine] }, aperte [testo]. */
(function () {
  "use strict";
  var N = window.NovaulaProgetto;
  var COL = ["#2f6fde", "#d0541f", "#11845f", "#7e45cc", "#b8860b"];
  var SVGNS = "http://www.w3.org/2000/svg";

  function svg(tag, attrs) {
    var el = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) el.setAttribute(k, attrs[k]); });
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(typeof arguments[i] === "string" ? document.createTextNode(arguments[i]) : arguments[i]);
    return el;
  }
  function giorni(n) { return n + (n === 1 ? " giorno" : " giorni"); }

  /* ================= Studente ================= */
  function studente(x) {
    var h = x.h, d = x.d, r = x.r, V = x.V, P = V.punti, corr = x.corr, g = corr && corr.g, q = N.quote(d, P);
    var bloccato = !!corr || x.stato.consegnata;
    var stim = N.stimata(d);

    /* Il caso: Charter e attività */
    var caso = h("section", { class: "card" }, h("h2", { text: "Il caso: " + d.caso.nome }), h("p", { text: d.caso.intro }));
    caso.appendChild(h("table", { class: "charter" }, h("caption", { text: "Project Charter" }),
      d.caso.charter.map(function (c) { return h("tr", null, h("th", { text: c[0] }), h("td", { text: c[1] })); })));
    caso.appendChild(h("p", null, h("b", { text: "Le attività" }), " (durate in giorni lavorativi). Tutto il resto della verifica si costruisce da qui."));
    caso.appendChild(h("div", { class: "gantt-wrap" }, h("table", { class: "att" },
      h("tr", null, h("th", { text: "ID" }), h("th", { text: "Attività" }), h("th", { text: "Durata" }), h("th", { text: "Predecessori" })),
      d.attivita.map(function (a) {
        return h("tr", null, h("td", { class: "id", text: a.id }), h("td", { text: a.nome }),
          h("td", { class: "num", text: a.stime ? "? (vedi esercizio 2)" : String(a.durata) }), h("td", { text: a.pred.length ? a.pred.join(", ") : "—" }));
      }))));
    x.wrap.appendChild(caso);

    /* 1. WBS */
    r.wbs = r.wbs || {};
    var s1 = x.section(x.wrap, "1. La WBS", P.wbs, "Il progetto è in cima; sotto, i quattro pacchetti di lavoro sono i deliverable del Charter. " +
      "Trascina ogni attività nel pacchetto che la produce (oppure toccala e poi tocca il pacchetto). I codici 1.1, 1.2… si scrivono da soli. Ogni attività al posto giusto vale " + x.punti(q.w) + ".");
    s1.appendChild(wbs(x, d, r, g, bloccato));
    x.add(s1, aiutiLista(x, "Aiuti per la WBS (uno per attività)", d.attivita.map(function (a, i) { return [a.id + " · " + a.nome, "w" + i]; })));

    /* 2. PERT */
    r.frecce = r.frecce || []; r.pos = r.pos || {};
    var s2 = x.section(x.wrap, "2. PERT: la durata stimata e il reticolo", P.pert, null);
    s2.appendChild(h("h3", { text: "a) La durata attesa di " + stim.id }));
    s2.appendChild(h("p", null, "Per «" + stim.nome + "» il gruppo ha dato tre stime: ottimistica ", h("b", { text: "o = " + stim.stime.o }),
      ", più probabile ", h("b", { text: "m = " + stim.stime.m }), ", pessimistica ", h("b", { text: "p = " + stim.stime.p }),
      " giorni. Calcola la durata attesa con la formula del PERT e usala in tutto il resto (" + x.punti(q.te) + ")."));
    var teIn = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": "Durata attesa di " + stim.id, value: r.te || "", style: "width:6em" });
    teIn.addEventListener("input", function () { r.te = teIn.value; x.save(); });
    if (g) teIn.className = g.te ? "is-ok" : "is-bad";
    s2.appendChild(h("div", { class: "row" }, h("span", { class: "mono" }, "tₑ = (o + 4m + p) ÷ 6 = "), teIn, h("span", { text: "giorni" }), x.hintBtn("p0")));
    x.add(s2, x.hintBox("p0"));
    if (g && !g.te) s2.appendChild(h("p", { class: "bad-mark small", text: "Soluzione: (" + stim.stime.o + " + 4 × " + stim.stime.m + " + " + stim.stime.p + ") ÷ 6 = " + N.te(stim.stime) }));
    s2.appendChild(h("h3", { text: "b) Il reticolo (attività sui nodi)" }));
    s2.appendChild(h("p", { class: "muted", text: "Disegna le frecce: dall'Inizio alle attività senza predecessori, da ogni predecessore alla sua attività, dalle ultime attività alla Fine. Vale " + x.punti(q.ret) + ": conta le frecce giuste e toglie quelle sbagliate." }));
    s2.appendChild(h("div", { class: "nota small" }, h("b", { text: "Come si usa. " }),
      "Tocca un nodo e poi un altro: compare la freccia dal primo al secondo. Toccali di nuovo nello stesso ordine per toglierla (o usa × nell'elenco sotto). ",
      "Trascina i nodi per sistemare il disegno, come faresti sul quaderno."));
    s2.appendChild(h("div", null, x.hintBtn("p1")));
    x.add(s2, x.hintBox("p1"));
    s2.appendChild(reticolo(x, d, r, g, bloccato));

    /* 3. CPM */
    r.cpm = r.cpm || {}; r.critiche = r.critiche || [];
    var n = d.attivita.length;
    var s3 = x.section(x.wrap, "3. Il calcolo CPM", P.cpm, "Completa la tabella: andata (ES, EF) da sinistra a destra, ritorno (LS, LF) dalla Fine all'Inizio, poi lo slack (lo slittamento). " +
      "Per " + stim.id + " usa la tua durata attesa. Ogni riga vale " + x.punti(q.k) + " (un quinto per casella giusta); la durata del progetto e il percorso critico 1 punto ciascuno.");
    s3.appendChild(h("div", { class: "nodo-legenda" },
      h("div", { class: "nodo" }, h("span", { text: "ES" }), h("span", { text: "durata" }), h("span", { text: "EF" }), h("b", { text: "ID" }), h("span", { text: "LS" }), h("span", { text: "slack" }), h("span", { text: "LF" })),
      h("p", { class: "small muted" }, "ES = il più grande EF dei predecessori (0 se non ne ha) · EF = ES + durata", h("br"),
        "LF = il più piccolo LS dei successori (la durata del progetto se non ne ha) · LS = LF − durata · slack = LS − ES")));
    s3.appendChild(cpmTabella(x, d, r, g, bloccato));
    var durIn = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", "aria-label": "Durata del progetto", value: r.cpm.durata || "", style: "width:5em" });
    durIn.addEventListener("input", function () { r.cpm.durata = durIn.value; x.save(); });
    if (g) durIn.className = g.cpm.durata ? "is-ok" : "is-bad";
    s3.appendChild(h("div", { class: "row" }, h("label", { class: "row" }, h("b", { text: "Durata del progetto:" }), durIn, "giorni"), x.hintBtn("k" + n)));
    x.add(s3, x.hintBox("k" + n));
    s3.appendChild(h("div", { class: "row" }, h("span", null, h("b", { text: "Percorso critico: " }), "spunta la colonna «Critica» delle attività con slack 0."), x.hintBtn("k" + (n + 1))));
    x.add(s3, x.hintBox("k" + (n + 1)));
    if (g) s3.appendChild(h("p", { class: "sol" }, h("b", { text: "CPM: " + x.fmt(g.parti.cpm) + " su " + P.cpm + " punti. " }),
      "Durata " + g.sol.durata + " giorni; percorso critico " + g.sol.critiche.join(" → ") + ". " + (g.coerente ? "Corretto con la tua durata di " + stim.id + " (sbagliata ma usata in modo coerente). " : "") +
      "Le caselle sbagliate sono in rosso, con il valore giusto accanto."));

    /* 4. Gantt */
    r.gantt = r.gantt || {};
    var s4 = x.section(x.wrap, "4. Il diagramma di Gantt", P.gantt, "Disegna ogni attività come una barra che parte al più presto (il suo ES) e dura quanto la sua durata. Ogni barra giusta vale " + x.punti(q.g) + ".");
    s4.appendChild(h("div", { class: "nota small" }, h("b", { text: "Come si usa. " }),
      "Ogni riga è un'attività, ogni colonna un giorno di lavoro. Premi su un giorno e trascina per disegnare la barra; trascina il centro per spostarla, i bordi per allungarla. ",
      "Tocca una barra e premi × per toglierla. ES = 0 vuol dire che l'attività comincia il giorno 1."));
    s4.appendChild(ganttProgetto(x, d, r, g, bloccato));
    x.add(s4, aiutiLista(x, "Aiuti per il Gantt (uno per barra)", d.attivita.map(function (a, i) { return [a.id + " · " + a.nome, "g" + i]; })));
    if (g) s4.appendChild(h("p", { class: "sol" }, h("b", { text: "Gantt: " + x.fmt(g.parti.gantt) + " su " + P.gantt + " punti. " }), "Nella riga sotto ogni attività, in verde, la barra giusta."));

    /* 5. Domande aperte */
    r.aperte = r.aperte || [];
    var s5 = x.section(x.wrap, "5. Domande aperte", P.aperte, "Rispondi con frasi complete, con parole tue. Ogni domanda vale " + x.punti(q.a) + ".");
    s5.appendChild(h("p", { class: "nota small", text: "Non scrivere nomi, né il tuo né quelli dei compagni: rispondi solo alla domanda." }));
    d.aperte.forEach(function (qq, i) {
      var ta = h("textarea", { "aria-label": "Risposta " + (i + 1), maxlength: 4000 });
      ta.value = r.aperte[i] || "";
      ta.addEventListener("input", function () { r.aperte[i] = ta.value; x.save(); });
      s5.appendChild(h("p", null, h("b", { text: (i + 1) + ". " }), qq.q, " ", x.hintBtn("a" + i)));
      x.add(s5, x.hintBox("a" + i));
      s5.appendChild(ta);
      if (corr && qq.guida) s5.appendChild(h("div", { class: "sol" }, h("b", { text: "Che cosa doveva esserci (correggi da solo" + (x.hintText("a" + i) ? ", poi togli " + x.punti(N.costo(d, P, "a" + i)) + " per l'aiuto" : "") + "):" }),
        h("ul", { style: "margin:4px 0 0;padding-left:20px" }, qq.guida.map(function (t) { return h("li", { text: t }); }))));
    });
  }

  /* Un elenco di aiuti chiuso in un riquadro, per non riempire la pagina */
  function aiutiLista(x, titolo, voci) {
    var h = x.h, usati = voci.filter(function (v) { return x.hintText(v[1]); }).length;
    if (x.corr && !usati) return null;
    var det = h("details", { class: "aiuti-lista" }, h("summary", { text: "💡 " + titolo + (usati ? " · usati: " + usati : "") }));
    if (usati) det.open = true;
    voci.forEach(function (v) {
      var li = h("div", { class: "aiuto-voce" }, h("span", { text: v[0] }), x.hintBtn(v[1]));
      det.appendChild(li); x.add(det, x.hintBox(v[1]));
    });
    return det;
  }

  /* ---------- WBS: albero con trascinamento ---------- */
  function wbs(x, d, r, g, bloccato) {
    var h = x.h, sel = null;
    var box = h("div", { class: "wbs" });
    function codice(id) {
      var k = r.wbs[id]; if (k == null) return "";
      var dentro = d.attivita.filter(function (a) { return r.wbs[a.id] === k; }).map(function (a) { return a.id; });
      return (k + 1) + "." + (dentro.indexOf(id) + 1);
    }
    function chip(a) {
      var cls = "wbs-chip" + (sel === a.id ? " sel" : "");
      if (g) cls += N.wbsOk(d, a.id, r.wbs[a.id]) ? " ok" : " bad";
      var el = h("div", { class: cls, "data-id": a.id, tabindex: bloccato ? null : 0, role: bloccato ? null : "button", "aria-label": a.id + " " + a.nome },
        r.wbs[a.id] != null ? h("span", { class: "wbs-cod", text: codice(a.id) }) : null, h("b", { text: a.id }), " " + a.nome);
      if (g && !N.wbsOk(d, a.id, r.wbs[a.id])) el.appendChild(h("span", { class: "bad-mark small", text: " → " + [].concat(d.wbs[a.id]).map(function (k) { return d.pacchetti[k]; }).join(" o ") }));
      if (!bloccato) {
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sel = sel === a.id ? null : a.id; draw(); } });
        el.addEventListener("pointerdown", function (e) { trascina(e, el, a.id); });
      }
      return el;
    }
    function metti(id, k) { if (k == null) delete r.wbs[id]; else r.wbs[id] = k; sel = null; x.save(); draw(); }
    function trascina(e, el, id) {
      e.preventDefault();
      var x0 = e.clientX, y0 = e.clientY, ghost = null, moved = false;
      function move(ev) {
        if (!moved && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
        if (!moved) { moved = true; ghost = el.cloneNode(true); ghost.classList.add("ghost"); document.body.appendChild(ghost); el.classList.add("lift"); }
        ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px";
        box.querySelectorAll(".wbs-drop").forEach(function (z) { z.classList.remove("over"); });
        var z = zona(ev); if (z) z.classList.add("over");
      }
      function up(ev) {
        document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
        if (ghost) ghost.remove();
        if (!moved) { sel = sel === id ? null : id; draw(); return; }
        var z = zona(ev);
        if (z) metti(id, z.dataset.k === "" ? null : +z.dataset.k); else draw();
      }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
    }
    function zona(ev) { var t = document.elementFromPoint(ev.clientX, ev.clientY); return t && t.closest ? t.closest(".wbs-drop") : null; }
    function drop(k, contenuto, cls) {
      var z = h("div", { class: "wbs-drop " + (cls || ""), "data-k": k == null ? "" : String(k) }, contenuto);
      z.addEventListener("click", function (e) { if (sel && !e.target.closest(".wbs-chip")) metti(sel, k); });
      return z;
    }
    function draw() {
      box.textContent = "";
      box.appendChild(h("div", { class: "wbs-root" }, h("span", { class: "wbs-cod", text: "0" }), d.caso.nome));
      var cols = h("div", { class: "wbs-cols", style: "--k:" + d.pacchetti.length });
      d.pacchetti.forEach(function (p, k) {
        cols.appendChild(drop(k, [h("div", { class: "wbs-pack", style: "border-color:" + COL[k] }, h("span", { class: "wbs-cod", text: String(k + 1) }), p),
          d.attivita.filter(function (a) { return r.wbs[a.id] === k; }).map(chip)]));
      });
      box.appendChild(cols);
      var libere = d.attivita.filter(function (a) { return r.wbs[a.id] == null; });
      if (!bloccato || libere.length) box.appendChild(drop(null, [h("p", { class: "small muted", text: libere.length ? "Attività da sistemare" + (sel ? " · ora tocca un pacchetto" : "") : "Tutte le attività sono nella WBS. Per toglierne una, trascinala qui." }), libere.map(chip)], "wbs-tray"));
    }
    draw();
    return box;
  }

  /* ---------- Reticolo: nodi trascinabili, frecce a due tocchi ---------- */
  function reticolo(x, d, r, g, bloccato) {
    var h = x.h, W = 900, H = 330, NW = 70, NH = 46, sel = null;
    var ids = ["Inizio"].concat(d.attivita.map(function (a) { return a.id; }), ["Fine"]);
    function etichetta(id) { return id; }
    function base(id) {
      if (id === "Inizio") return [50, H / 2]; if (id === "Fine") return [W - 50, H / 2];
      var i = d.attivita.map(function (a) { return a.id; }).indexOf(id), cols = Math.ceil(d.attivita.length / 2);
      return [170 + (i % cols) * ((W - 340) / (cols - 1)), i < cols ? 85 : H - 85];
    }
    function pos(id) { var p = r.pos[id]; return p && isFinite(p[0]) && isFinite(p[1]) ? p : base(id); }
    var E = g ? N.frecce(d) : null;
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "ret", role: "img", "aria-label": "Reticolo da disegnare" });
    var defs = svg("defs", null);
    [["m", "#172033"], ["mok", "#127048"], ["mbad", "#b42318"], ["mmiss", "#9aa1b2"]].forEach(function (m) {
      defs.appendChild(svg("marker", { id: "ret-" + m[0], viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, svg("path", { d: "M0,0 L10,5 L0,10 z", fill: m[1] })));
    });
    el.appendChild(defs);
    var gFrecce = svg("g", null), gNodi = svg("g", null);
    el.appendChild(gFrecce); el.appendChild(gNodi);
    var lista = h("div", { class: "frecce-lista" });

    function bordo(a, b) { // punto sul bordo del nodo a, verso b
      var dx = b[0] - a[0], dy = b[1] - a[1]; if (!dx && !dy) return a;
      var sx = (NW / 2 + 3) / Math.abs(dx || 1e-9), sy = (NH / 2 + 3) / Math.abs(dy || 1e-9), s = Math.min(sx, sy);
      return [a[0] + dx * s, a[1] + dy * s];
    }
    function freccia(k, cls) {
      var ab = k.split(">"), p = pos(ab[0]), q = pos(ab[1]), s = bordo(p, q), e = bordo(q, p);
      var m = { ok: "mok", bad: "mbad", miss: "mmiss" }[cls] || "m";
      return svg("line", { x1: s[0], y1: s[1], x2: e[0], y2: e[1], class: "fr " + (cls || ""), "marker-end": "url(#ret-" + m + ")" });
    }
    function draw() {
      gFrecce.textContent = ""; gNodi.textContent = "";
      r.frecce.forEach(function (k) { gFrecce.appendChild(freccia(k, g ? (E.indexOf(k) >= 0 ? "ok" : "bad") : "")); });
      if (g) E.forEach(function (k) { if (r.frecce.indexOf(k) < 0) gFrecce.appendChild(freccia(k, "miss")); });
      ids.forEach(function (id) {
        var p = pos(id), a = d.attivita.filter(function (z) { return z.id === id; })[0];
        var nodo = svg("g", { class: "nodo-r" + (sel === id ? " sel" : "") + (id === "Inizio" || id === "Fine" ? " estremo" : ""), transform: "translate(" + p[0] + "," + p[1] + ")", "data-id": id, tabindex: bloccato ? null : 0 },
          svg("rect", { x: -NW / 2, y: -NH / 2, width: NW, height: NH, rx: 10 }),
          svg("text", { y: a ? -2 : 5, "text-anchor": "middle", class: "t1" }, etichetta(id)),
          a ? svg("text", { y: 15, "text-anchor": "middle", class: "t2" }, a.stime ? "tₑ" : giorni(a.durata)) : null);
        if (!bloccato) {
          nodo.addEventListener("pointerdown", function (e) { tocca(e, id); });
          nodo.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); scegli(id); } });
        }
        gNodi.appendChild(nodo);
      });
      lista.textContent = "";
      lista.appendChild(h("span", { class: "small muted", text: r.frecce.length ? "Le tue frecce (" + r.frecce.length + "):" : "Nessuna freccia per ora." }));
      r.frecce.forEach(function (k, i) {
        var ab = k.split(">"), cls = g ? (E.indexOf(k) >= 0 ? " ok" : " bad") : "";
        lista.appendChild(h("span", { class: "fr-tag" + cls }, etichetta(ab[0]) + " → " + etichetta(ab[1]),
          bloccato ? null : h("button", { type: "button", "aria-label": "Togli la freccia", text: "×", onclick: function () { r.frecce.splice(i, 1); x.save(); draw(); } })));
      });
      if (g) {
        var R = g.reticolo;
        lista.appendChild(h("p", { class: "sol", style: "width:100%" }, h("b", { text: "Reticolo: " + R.giuste + " frecce giuste su " + R.totale + (R.sbagliate.length ? ", " + R.sbagliate.length + " in più" : "") + ". " }),
          R.mancanti.length ? "Mancavano (in grigio tratteggiato): " + R.mancanti.map(function (k) { return k.split(">").map(etichetta).join(" → "); }).join(", ") + "." : "Nessuna freccia mancante."));
      }
    }
    function scegli(id) {
      if (!sel) { if (id !== "Fine") sel = id; }
      else if (sel === id) sel = null;
      else {
        if (id !== "Inizio") {
          var k = sel + ">" + id, i = r.frecce.indexOf(k);
          if (i >= 0) r.frecce.splice(i, 1); else r.frecce.push(k);
          x.save();
        }
        sel = null;
      }
      draw();
    }
    function punto(e) { var pt = el.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = el.getScreenCTM(); var p = m ? pt.matrixTransform(m.inverse()) : pt; return [p.x, p.y]; }
    function tocca(e, id) {
      e.preventDefault(); e.stopPropagation();
      var p0 = punto(e), start = pos(id).slice(), moved = false;
      function move(ev) {
        var p = punto(ev), dx = p[0] - p0[0], dy = p[1] - p0[1];
        if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
        moved = true;
        r.pos[id] = [Math.round(Math.max(NW / 2, Math.min(W - NW / 2, start[0] + dx))), Math.round(Math.max(NH / 2, Math.min(H - NH / 2, start[1] + dy)))];
        draw();
      }
      function up() {
        document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
        if (moved) x.save(); else scegli(id);
      }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
    }
    draw();
    var tools = bloccato ? null : h("div", { class: "row" },
      h("button", { class: "btn small", type: "button", text: "Rimetti i nodi al loro posto", onclick: function () { r.pos = {}; x.r.pos = r.pos; x.save(); draw(); } }),
      h("button", { class: "btn small", type: "button", text: "Togli tutte le frecce", onclick: function () { r.frecce.length = 0; x.save(); draw(); } }));
    return h("div", null, h("div", { class: "ret-wrap" }, el), lista, tools);
  }

  /* ---------- Tabella CPM ---------- */
  function cpmTabella(x, d, r, g, bloccato) {
    var h = x.h, t = h("table", { class: "cpm" });
    t.appendChild(h("tr", null, ["Att.", "Durata", "ES", "EF", "LS", "LF", "Slack", "Critica", ""].map(function (c) { return h("th", { text: c }); })));
    var boxes = h("div");
    d.attivita.forEach(function (a, i) {
      var mine = r.cpm[a.id] = r.cpm[a.id] || {}, R = g ? g.sol.righe[a.id] : null, G = g ? g.cpm.righe[i] : null;
      var tr = h("tr", null, h("td", { class: "id", text: a.id }), h("td", { class: "num", text: a.stime ? "tₑ" : String(a.durata) }));
      N.CAMPI.forEach(function (c, ci) {
        var inp = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", maxlength: 3, "aria-label": c.toUpperCase() + " di " + a.id, value: mine[c] || "" });
        inp.addEventListener("input", function () { mine[c] = inp.value; x.save(); });
        var td = h("td", null, inp);
        if (G) { inp.className = G.celle[ci] ? "is-ok" : "is-bad"; if (!G.celle[ci]) td.appendChild(h("span", { class: "giusto", text: String(R[c]) })); }
        tr.appendChild(td);
      });
      var cb = h("input", { type: "checkbox", "aria-label": a.id + " è critica" });
      cb.checked = r.critiche.indexOf(a.id) >= 0;
      cb.addEventListener("change", function () {
        var k = r.critiche.indexOf(a.id);
        if (cb.checked && k < 0) r.critiche.push(a.id); if (!cb.checked && k >= 0) r.critiche.splice(k, 1);
        x.save();
      });
      var tdc = h("td", { class: R && R.slack === 0 ? "crit-sol" : "" }, cb);
      tr.appendChild(tdc);
      tr.appendChild(h("td", { class: "hint-cell" }, x.hintBtn("k" + i, true)));
      t.appendChild(tr);
      x.add(boxes, x.hintBox("k" + i));
    });
    return h("div", null, h("div", { class: "gantt-wrap" }, t), boxes);
  }

  /* ---------- Gantt del progetto: una barra per attività ---------- */
  function ganttProgetto(x, d, r, g, bloccato) {
    var h = x.h, sol = N.cpm(d), Nd = sol.durata + 3, selected = null;
    var box = h("div", { class: "gantt gp", style: "--n:" + Nd }), tracks = [];
    var head = h("div", { class: "g-row gp-head" }, h("div", { class: "g-lab" }), h("div", { class: "gp-days" }));
    for (var k = 1; k <= Nd; k++) head.lastChild.appendChild(h("span", { text: String(k) }));
    box.appendChild(head);
    function colAt(tr, cx) { var b = tr.getBoundingClientRect(); return Math.max(0, Math.min(Nd - 1, Math.floor((cx - b.left) / b.width * Nd))); }
    function draw() {
      tracks.forEach(function (tr, i) {
        var a = d.attivita[i], b = r.gantt[a.id];
        tr.textContent = "";
        if (!b) return;
        var cls = "bar" + (selected === a.id ? " sel" : "");
        if (g) cls += g.gantt.barre[i] ? " ok" : " bad";
        tr.appendChild(h("div", { class: cls, "data-p": String(i % 5), style: "left:" + (b[0] / Nd * 100) + "%;width:" + ((b[1] - b[0]) / Nd * 100) + "%", title: a.id + ": giorni " + (b[0] + 1) + "–" + b[1] },
          h("span", { class: "h l", "data-h": "l" }), a.id, h("span", { class: "h r", "data-h": "r" }),
          h("button", { class: "x", type: "button", "aria-label": "Togli la barra", text: "×", onpointerdown: function (e) { e.stopPropagation(); },
            onclick: function (e) { e.stopPropagation(); delete r.gantt[a.id]; selected = null; x.save(); draw(); } })));
      });
    }
    d.attivita.forEach(function (a, i) {
      var tr = h("div", { class: "g-track", "aria-label": "Riga di " + a.id });
      tracks.push(tr);
      box.appendChild(h("div", { class: "g-row" }, h("div", { class: "g-lab", text: a.id }), tr));
      if (g) {
        var R = g.sol.righe[a.id], st = h("div", { class: "g-track sol" }, h("div", { class: "bar", "data-p": String(i % 5), style: "left:" + (R.es / Nd * 100) + "%;width:" + (R.durata / Nd * 100) + "%;cursor:default", text: a.id }));
        box.appendChild(h("div", { class: "g-row sol-row" }, h("div", { class: "g-lab small", text: "✓" }), st));
      }
      var drag = null;
      tr.addEventListener("pointerdown", function (e) {
        if (bloccato) return;
        e.preventDefault();
        var col = colAt(tr, e.clientX), barEl = e.target.closest(".bar"), handle = e.target.dataset && e.target.dataset.h, b = r.gantt[a.id];
        if (barEl && b) drag = handle ? { mode: handle, b: b } : { mode: "move", b: b, off: col - b[0], len: b[1] - b[0], start: col, moved: false };
        else { b = r.gantt[a.id] = [col, col + 1]; selected = null; drag = { mode: "new", b: b, anchor: col }; }
        tr.setPointerCapture(e.pointerId);
        draw();
      });
      tr.addEventListener("pointermove", function (e) {
        if (!drag) return;
        var col = colAt(tr, e.clientX), b = drag.b;
        if (drag.mode === "new") { b[0] = Math.min(drag.anchor, col); b[1] = Math.max(drag.anchor, col) + 1; }
        else if (drag.mode === "r") b[1] = Math.max(b[0] + 1, col + 1);
        else if (drag.mode === "l") b[0] = Math.min(b[1] - 1, col);
        else { if (col !== drag.start) drag.moved = true; b[0] = Math.max(0, Math.min(Nd - drag.len, col - drag.off)); b[1] = b[0] + drag.len; }
        draw();
      });
      function end() {
        if (!drag) return;
        var dd = drag; drag = null;
        selected = dd.mode === "move" && !dd.moved ? (selected === a.id ? null : a.id) : null;
        x.save(); draw();
      }
      tr.addEventListener("pointerup", end); tr.addEventListener("pointercancel", end);
    });
    draw();
    var tools = bloccato ? null : h("div", { class: "gantt-tools" }, h("button", { class: "btn small", type: "button", text: "Svuota il Gantt", onclick: function () {
      Object.keys(r.gantt).forEach(function (k) { delete r.gantt[k]; }); selected = null; x.save(); draw();
    } }));
    return h("div", null, h("div", { class: "gantt-wrap" }, box), tools);
  }

  /* Correzione della simulazione */
  function correggi(x) {
    var d = x.d, P = x.V.punti, g = N.grade(d, P, x.r, Object.keys(x.stato.aiuti || {})), f = x.fmt;
    var righe = ["WBS: " + f(g.parti.wbs) + " su " + P.wbs, "PERT: " + f(g.parti.pert) + " su " + P.pert, "CPM: " + f(g.parti.cpm) + " su " + P.cpm,
      "Gantt: " + f(g.parti.gantt) + " su " + P.gantt, "Domande aperte: da correggere con la traccia, " + P.aperte + " punti"];
    if (g.aiuti) righe.push("Aiuti usati: " + g.aiuti + " (già tolti dai punti)");
    return { g: g, totale: g.chiuse, max: P.wbs + P.pert + P.cpm + P.gantt, righe: righe };
  }

  /* ================= Docente (consegne.js) ================= */
  function docente(h, out, s, v, g, P, usati, mark, aiuto, sec) {
    var r = s.risposte || {}, f = N.fmt;
    sec("1. WBS", g.parti.wbs, P.wbs);
    out.appendChild(h("ul", null, v.attivita.map(function (a, i) {
      var k = (r.wbs || {})[a.id];
      return h("li", null, a.id + " · " + a.nome + ": «" + (k != null ? v.pacchetti[k] : "non messa") + "»", mark(g.wbs[i]),
        g.wbs[i] ? null : h("span", { class: "muted", text: " (giusto: " + [].concat(v.wbs[a.id]).map(function (j) { return v.pacchetti[j]; }).join(" o ") + ")" }), aiuto("w" + i));
    })));
    sec("2. PERT", g.parti.pert, P.pert);
    var st = N.stimata(v), R = g.reticolo;
    out.appendChild(h("p", null, "Durata attesa di " + st.id + ": «" + (r.te || "") + "»", mark(g.te), g.te ? null : h("span", { class: "muted", text: " (giusta: " + N.te(st.stime) + ")" }), aiuto("p0")));
    out.appendChild(h("p", null, "Reticolo: " + R.giuste + " frecce giuste su " + R.totale + ", " + R.sbagliate.length + " sbagliate → " + f(R.lordi) + " punti", aiuto("p1")));
    if (R.sbagliate.length) out.appendChild(h("p", { class: "muted small", text: "In più: " + R.sbagliate.join(", ").replace(/>/g, "→") }));
    if (R.mancanti.length) out.appendChild(h("p", { class: "muted small", text: "Mancanti: " + R.mancanti.join(", ").replace(/>/g, "→") }));
    sec("3. CPM", g.parti.cpm, P.cpm);
    if (g.coerente) out.appendChild(h("p", { class: "muted small", text: "Corretto con la durata sbagliata dello studente (" + r.te + "), usata in modo coerente: vale di più." }));
    var t = h("table", { class: "co-cpm" }, h("tr", null, ["Att.", "ES", "EF", "LS", "LF", "Slack", "Punti"].map(function (c) { return h("th", { text: c }); })));
    v.attivita.forEach(function (a, i) {
      var mine = (r.cpm || {})[a.id] || {}, G = g.cpm.righe[i], S = g.sol.righe[a.id];
      t.appendChild(h("tr", null, h("td", { text: a.id }), N.CAMPI.map(function (c, ci) {
        return h("td", { class: G.celle[ci] ? "co-ok" : "co-bad", text: (mine[c] != null && mine[c] !== "" ? mine[c] : "·") + (G.celle[ci] ? "" : " (" + S[c] + ")") });
      }), h("td", null, f(G.punti), aiuto("k" + i))));
    });
    out.appendChild(h("div", { class: "co-scroll" }, t));
    var n = v.attivita.length;
    out.appendChild(h("p", null, "Durata: «" + ((r.cpm || {}).durata || "") + "»", mark(g.cpm.durata), g.cpm.durata ? null : h("span", { class: "muted", text: " (giusta: " + g.sol.durata + ")" }), aiuto("k" + n),
      " · Critiche: «" + (r.critiche || []).slice().sort().join(", ") + "»", mark(g.cpm.critiche), g.cpm.critiche ? null : h("span", { class: "muted", text: " (giuste: " + g.sol.critiche.join(", ") + ")" }), aiuto("k" + (n + 1))));
    sec("4. Gantt", g.parti.gantt, P.gantt);
    var Nd = g.sol.durata + 3, gt = h("table", { class: "co-gantt" });
    v.attivita.forEach(function (a, i) {
      var b = (r.gantt || {})[a.id], S = g.sol.righe[a.id], tr = h("tr", null, h("th", { text: a.id }));
      for (var u = 0; u < Nd; u++) {
        var mio = b && b[0] <= u && u < b[1], giusto = S.es <= u && u < S.ef;
        tr.appendChild(h("td", { style: mio ? "background:" + (giusto ? COL[2] : COL[1]) : giusto ? "background:#ddf3e8" : "" }));
      }
      tr.appendChild(h("td", { class: "co-lab" }, g.gantt.barre[i] ? "✓" : "✗", aiuto("g" + i)));
      gt.appendChild(tr);
    });
    var ax = h("tr", { class: "co-ax" }, h("th")); for (var u = 1; u <= Nd; u++) ax.appendChild(h("td", { text: String(u) })); gt.appendChild(ax);
    out.appendChild(h("p", { class: "muted small", text: "Verde pieno: barra dello studente al posto giusto; arancione: sbagliata; verde chiaro: dove doveva stare." }));
    out.appendChild(h("div", { class: "co-scroll" }, gt));
  }

  window.NovaulaProgettoUI = { studente: studente, correggi: correggi, docente: docente };
})();
