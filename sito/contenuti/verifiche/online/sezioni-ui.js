/* Novaula · verifiche online «a sezioni» (5G, 1D, 1E…): la parte che vede lo studente e il dettaglio per il docente.
   La usano verifica.js (studente(ctx), correggi(ctx)) e consegne.js (docente(...)). Regole e correzione in sezioni.js.
   Risposte in r.s[lettera]: scelta { i: opzione }, conversioni e somme { ris: [], lav: {} }, spazi { k: testo },
   categorie { i: gruppo }, ordina { ordine: [indici] }, verita { i: [0/1…] }, numeri { i: testo }; aperte in r.aperte. */
(function () {
  "use strict";
  var S = window.NovaulaSezioni;
  var COL = ["#2f6fde", "#d0541f", "#11845f", "#7e45cc", "#b8860b"];

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, R) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ================= Studente ================= */
  function studente(x) {
    var h = x.h, d = x.d, r = x.r, corr = x.corr, g = corr && corr.g, R = rng(x.stato.seme || 1);
    var bloccato = !!corr || x.stato.consegnata, n = 0;
    r.s = r.s || {};
    d.sezioni.forEach(function (s, k) {
      var L = S.lettera(k, s), it = S.items(s), p = s.punti / it.length, G = g && g.sezioni[k];
      n++;
      var box = x.section(x.wrap, n + ". " + s.titolo, s.punti, s.testo || null);
      if (s.nota) box.appendChild(h("div", { class: "nota small", text: s.nota }));
      var rs = s.tipo === "aperte" ? null : (r.s[L] = r.s[L] || {});
      var ctx = { x: x, h: h, s: s, L: L, rs: rs, G: G, p: p, bloccato: bloccato, R: R, box: box };
      ({ scelta: scelta, conversioni: conversioni, somme: somme, spazi: spazi, categorie: categorie, ordina: ordina, verita: verita, numeri: numeri, aperte: aperte })[s.tipo](ctx);
      if (G && !G.aperte) box.appendChild(h("p", { class: "sol" }, h("b", { text: s.titolo + ": " + x.fmt(G.punti) + " su " + s.punti + " punti." })));
    });
  }
  function voce(c) { return c.x.punti(c.p); }

  function scelta(c) {
    var h = c.h, x = c.x;
    c.box.appendChild(h("p", { class: "muted small", text: "Una sola risposta per domanda: ognuna vale " + voce(c) + "." }));
    c.s.domande.forEach(function (q, i) {
      var order = shuffle(q.opzioni.map(function (_, k) { return k; }), c.R);
      var f = h("fieldset", { class: "mc", style: "border:0;padding:0;margin:0" }, h("legend", { class: "q", text: (i + 1) + ". " + q.q }), h("div", null, x.hintBtn(c.L + i)), x.hintBox(c.L + i));
      order.forEach(function (k) {
        var inp = h("input", { type: "radio", name: c.L + "-" + i, value: k });
        if (c.rs[i] === k) inp.checked = true;
        inp.addEventListener("change", function () { c.rs[i] = k; x.save(); });
        var cls = c.G ? (k === q.ok ? "giusta" : c.rs[i] === k ? "sbagliata" : "") : "";
        f.appendChild(h("label", { class: cls }, inp, h("span", { text: q.opzioni[k] })));
      });
      c.box.appendChild(f);
    });
  }

  function cella(c, arr, k, label, cls) {
    var inp = c.h("input", { type: "text", autocomplete: "off", spellcheck: "false", autocapitalize: "characters", class: cls || "", "aria-label": label, value: arr[k] || "" });
    inp.addEventListener("input", function () { arr[k] = inp.value; c.x.save(); });
    return inp;
  }
  function conversioni(c) {
    var h = c.h, x = c.x;
    c.rs.ris = c.rs.ris || []; c.rs.lav = c.rs.lav || {};
    c.box.appendChild(h("p", { class: "nota small" }, h("b", { text: "Due metodi. " }),
      "Da base 10 a un'altra base: dividi per la base, scrivi quoziente e resto, continua con il quoziente finché arriva a 0, poi leggi i resti dal basso verso l'alto. ",
      "Da un'altra base a base 10: sotto ogni cifra scrivi il valore della sua potenza, moltiplica per la cifra e somma. Le cifre A–F valgono 10–15. Lo schema aiuta ma non dà punti; ogni conversione vale " + voce(c) + "."));
    c.s.numeri.forEach(function (cv, i) {
      var lav = c.rs.lav[i] = c.rs.lav[i] || {}, box = h("div", { class: "cv" }), ok = c.G && c.G.esiti[i];
      var inp = h("input", { type: "text", autocomplete: "off", spellcheck: "false", autocapitalize: "characters", class: "cv-res" + (c.G ? ok ? " is-ok" : " is-bad" : ""), "aria-label": cv.x + " in base " + cv.a, value: c.rs.ris[i] || "" });
      inp.addEventListener("input", function () { c.rs.ris[i] = inp.value; x.save(); });
      box.appendChild(h("div", { class: "cv-head" }, h("span", { class: "cv-n" }, String.fromCharCode(97 + i) + ") ", h("b", null, cv.x, h("sub", { text: String(cv.da) })), " in base " + cv.a), x.hintBtn(c.L + i)));
      x.add(box, x.hintBox(c.L + i));
      if (cv.da === 10) {
        var righe = parseInt(cv.x, 10).toString(cv.a).length + 2;
        lav.d = lav.d || []; lav.q = lav.q || []; lav.r = lav.r || [];
        var t = h("table", { class: "ladder" }, h("tr", null, h("th", { text: "Numero" }), h("th"), h("th", { text: "Quoziente" }), h("th", { text: "Resto" })));
        for (var k = 0; k < righe; k++) t.appendChild(h("tr", null,
          h("td", null, k === 0 ? h("b", { class: "mono", text: cv.x }) : cella(c, lav.d, k, "Numero, riga " + (k + 1))),
          h("td", { class: "op", text: "÷ " + cv.a + " =" }), h("td", null, cella(c, lav.q, k, "Quoziente, riga " + (k + 1))),
          h("td", { class: "resto" }, cella(c, lav.r, k, "Resto, riga " + (k + 1)))));
        box.appendChild(h("div", { class: "cv-work" }, t, h("p", { class: "muted small cv-arrow", text: "↑ leggi i resti dal basso verso l'alto" })));
      } else {
        var nn = cv.x.length; lav.v = lav.v || []; lav.c = lav.c || [];
        var tb = h("table", { class: "pesi" }), r1 = h("tr", null, h("th", { text: "Potenza" })), r2 = h("tr", null, h("th", { text: "Valore (peso)" })), r3 = h("tr", null, h("th", { text: "Cifra" }));
        for (var j = 0; j < nn; j++) {
          r1.appendChild(h("td", { class: "pot" }, String(cv.da), h("sup", { text: String(nn - 1 - j) })));
          r2.appendChild(h("td", null, cella(c, lav.v, j, "Valore di " + cv.da + " alla " + (nn - 1 - j))));
          r3.appendChild(h("td", null, cella(c, lav.c, j, "Cifra sotto " + cv.da + " alla " + (nn - 1 - j), "cifra")));
        }
        x.add(tb, [r1, r2, r3]);
        box.appendChild(h("div", { class: "cv-work" }, h("div", { class: "gantt-wrap" }, tb)));
      }
      var res = h("label", { class: "cv-out" }, "Risultato: ", h("span", { class: "mono" }, cv.x, h("sub", { text: String(cv.da) }), " = "), inp, h("sub", { text: String(cv.a) }));
      if (c.G && !ok) res.appendChild(h("span", { class: "bad-mark small", text: " soluzione: " + S.giusta(cv) }));
      box.appendChild(res);
      c.box.appendChild(box);
    });
  }

  function somme(c) {
    var h = c.h, x = c.x;
    c.rs.ris = c.rs.ris || []; c.rs.lav = c.rs.lav || {};
    c.box.appendChild(h("p", { class: "nota small" }, h("b", { text: "In colonna, da destra. " }),
      "Somma: 0 + 0 = 0, 0 + 1 = 1, 1 + 1 = 10 (scrivi 0, riporti 1), 1 + 1 + 1 = 11 (scrivi 1, riporti 1). Sottrazione: 0 − 1 = 1 con il prestito di 1 dalla colonna a sinistra. ",
      "La riga gialla è per i riporti (o i prestiti): aiuta ma non dà punti. Ogni conto vale " + voce(c) + "."));
    c.s.conti.forEach(function (ct, i) {
      var W = Math.max(ct.a.length, ct.b.length) + 1, lav = c.rs.lav[i] = c.rs.lav[i] || [], ok = c.G && c.G.esiti[i];
      var t = h("table", { class: "colonna" });
      var rip = h("tr", { class: "rip" }, h("th", { text: ct.op === "-" ? "prestiti" : "riporti" }));
      for (var j = 0; j < W; j++) rip.appendChild(h("td", null, cella(c, lav, j, "Riporto, colonna " + (j + 1), "rip")));
      function riga(seg, num) { var tr = h("tr", null, h("th", { text: seg })); var pad = W - num.length; for (var j = 0; j < W; j++) tr.appendChild(h("td", { class: "mono", text: j < pad ? "" : num[j - pad] })); return tr; }
      x.add(t, [rip, riga("", ct.a), riga(ct.op === "-" ? "−" : "+", ct.b)]);
      var inp = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", class: "cv-res" + (c.G ? ok ? " is-ok" : " is-bad" : ""), "aria-label": "Risultato del conto " + (i + 1), value: c.rs.ris[i] || "" });
      inp.addEventListener("input", function () { c.rs.ris[i] = inp.value; x.save(); });
      var box = h("div", { class: "cv" }, h("div", { class: "cv-head" }, h("span", { class: "cv-n" }, String.fromCharCode(97 + i) + ") ", h("b", { class: "mono", text: ct.a + " " + (ct.op === "-" ? "−" : "+") + " " + ct.b }), " in base 2"), x.hintBtn(c.L + i)));
      x.add(box, x.hintBox(c.L + i));
      box.appendChild(h("div", { class: "gantt-wrap" }, t));
      var out = h("label", { class: "cv-out" }, "Risultato: ", inp, h("sub", { text: "2" }));
      if (c.G && !ok) out.appendChild(h("span", { class: "bad-mark small", text: " soluzione: " + S.somma(ct) }));
      box.appendChild(out);
      c.box.appendChild(box);
    });
  }

  function spazi(c) {
    var h = c.h, x = c.x, nb = 0, acc = S.accetta(c.s);
    c.box.appendChild(h("p", { class: "muted small", text: "Scrivi negli spazi gialli quello che manca (" + voce(c) + " per spazio). Sotto trovi che cosa deve fare ogni spazio. Maiuscole e spazi non contano." }));
    c.s.blocchi.forEach(function (b) {
      if (b.intro) c.box.appendChild(h("p", { text: b.intro }));
      var el = h(b.codice ? "pre" : "p", { class: b.codice ? "code" : "spazi-testo" });
      b.testo.split(/(⟦\d+⟧)/).forEach(function (part) {
        var m = /^⟦(\d+)⟧$/.exec(part);
        if (!m) { el.appendChild(document.createTextNode(part)); return; }
        var k = +m[1];
        var inp = h("input", { type: "text", autocomplete: "off", spellcheck: "false", autocapitalize: "off", "aria-label": "Spazio " + (k + 1), value: c.rs[k] || "" });
        inp.addEventListener("input", function () { c.rs[k] = inp.value; x.save(); });
        if (c.G) inp.className = c.G.esiti[k] ? "is-ok" : "is-bad";
        el.appendChild(h("span", { class: "n", text: String(k + 1) }));
        el.appendChild(inp);
      });
      c.box.appendChild(el);
      var ol = h("ol", { class: "aiuti", start: nb + 1 });
      b.aiuti.forEach(function (a, j) {
        var k = nb + j, li = h("li", null, a, " ", x.hintBtn(c.L + k), x.hintBox(c.L + k));
        if (c.G) li.appendChild(h("span", { class: c.G.esiti[k] ? "ok-mark" : "bad-mark", text: c.G.esiti[k] ? "  ✓" : "  ✗ soluzione: " + acc[k][0] }));
        ol.appendChild(li);
      });
      nb += b.aiuti.length;
      c.box.appendChild(ol);
    });
  }

  /* Carte da trascinare nei gruppi (o da toccare, poi toccare il gruppo) */
  function categorie(c) {
    var h = c.h, x = c.x, s = c.s, sel = null, R = c.R;
    var ordine = shuffle(s.carte.map(function (_, i) { return i; }), R);
    c.box.appendChild(h("p", { class: "muted small", text: "Trascina ogni carta nel gruppo giusto (oppure toccala e poi tocca il gruppo). Ogni carta al posto giusto vale " + voce(c) + "." }));
    var wrap = h("div", { class: "wbs cat" });
    function chip(i) {
      var cls = "wbs-chip" + (sel === i ? " sel" : "");
      if (c.G) cls += c.G.esiti[i] ? " ok" : " bad";
      var el = h("div", { class: cls, "data-i": String(i), tabindex: c.bloccato ? null : 0, role: c.bloccato ? null : "button" }, s.carte[i].t);
      if (c.G && !c.G.esiti[i]) el.appendChild(h("span", { class: "bad-mark small", text: " → " + [].concat(s.carte[i].ok).map(function (k) { return s.gruppi[k]; }).join(" o ") }));
      if (!c.bloccato) {
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sel = sel === i ? null : i; draw(); } });
        el.addEventListener("pointerdown", function (e) { trascina(e, el, i); });
      }
      return el;
    }
    function metti(i, k) { if (k == null) delete c.rs[i]; else c.rs[i] = k; sel = null; x.save(); draw(); }
    function zona(ev) { var t = document.elementFromPoint(ev.clientX, ev.clientY); return t && t.closest ? t.closest(".wbs-drop") : null; }
    function trascina(e, el, i) {
      e.preventDefault();
      var x0 = e.clientX, y0 = e.clientY, ghost = null, moved = false;
      function move(ev) {
        if (!moved && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
        if (!moved) { moved = true; ghost = el.cloneNode(true); ghost.classList.add("ghost"); document.body.appendChild(ghost); el.classList.add("lift"); }
        ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px";
        wrap.querySelectorAll(".wbs-drop").forEach(function (z) { z.classList.remove("over"); });
        var z = zona(ev); if (z) z.classList.add("over");
      }
      function up(ev) {
        document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
        if (ghost) ghost.remove();
        if (!moved) { sel = sel === i ? null : i; draw(); return; }
        var z = zona(ev); if (z) metti(i, z.dataset.k === "" ? null : +z.dataset.k); else draw();
      }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
    }
    function drop(k, contenuto, cls) {
      var z = h("div", { class: "wbs-drop " + (cls || ""), "data-k": k == null ? "" : String(k) }, contenuto);
      z.addEventListener("click", function (e) { if (sel != null && !e.target.closest(".wbs-chip")) metti(sel, k); });
      return z;
    }
    function draw() {
      wrap.textContent = "";
      var cols = h("div", { class: "wbs-cols" });
      s.gruppi.forEach(function (gname, k) {
        cols.appendChild(drop(k, [h("div", { class: "wbs-pack", style: "border-color:" + COL[k % 5] }, gname), ordine.filter(function (i) { return c.rs[i] === k; }).map(chip)]));
      });
      wrap.appendChild(cols);
      var libere = ordine.filter(function (i) { return c.rs[i] == null; });
      if (!c.bloccato || libere.length) wrap.appendChild(drop(null, [h("p", { class: "small muted", text: libere.length ? "Carte da sistemare" + (sel != null ? " · ora tocca un gruppo" : "") : "Tutte le carte sono a posto. Per toglierne una, trascinala qui." }), libere.map(chip)], "wbs-tray"));
    }
    draw();
    c.box.appendChild(wrap);
    aiutiLista(c, s.carte.map(function (k, i) { return [k.t, c.L + i]; }));
  }

  function aiutiLista(c, voci) {
    var h = c.h, x = c.x, usati = voci.filter(function (v) { return x.hintText(v[1]); }).length;
    if (x.corr && !usati) return;
    var det = h("details", { class: "aiuti-lista" }, h("summary", { text: "💡 Aiuti (uno per voce)" + (usati ? " · usati: " + usati : "") }));
    if (usati) det.open = true;
    voci.forEach(function (v) { det.appendChild(h("div", { class: "aiuto-voce" }, h("span", { text: v[0] }), x.hintBtn(v[1]))); x.add(det, x.hintBox(v[1])); });
    c.box.appendChild(det);
  }

  /* Passi da mettere in ordine: trascina, oppure le frecce */
  function ordina(c) {
    var h = c.h, x = c.x, s = c.s;
    if (!Array.isArray(c.rs.ordine) || c.rs.ordine.length !== s.passi.length) {
      var o = shuffle(s.passi.map(function (_, i) { return i; }), c.R), tries = 0;
      while (o.every(function (v, i) { return v === S.giusto(s, i); }) && tries++ < 5) o = shuffle(o, c.R);
      c.rs.ordine = o; x.save();
    }
    c.box.appendChild(h("p", { class: "muted small", text: "Metti i passi in ordine, dal primo all'ultimo: trascinali, oppure usa le frecce. Ogni passo al posto giusto vale " + voce(c) + "." }));
    var ol = h("ol", { class: "ordina" });
    function draw() {
      ol.textContent = "";
      c.rs.ordine.forEach(function (idx, pos) {
        var cls = "ord" + (c.G ? (c.G.esiti[pos] ? " ok" : " bad") : "");
        var li = h("li", { class: cls, "data-pos": String(pos) }, h("span", { class: "ord-n", text: String(pos + 1) }), h("span", { class: "ord-t", text: s.passi[idx] }),
          c.bloccato ? null : h("span", { class: "ord-b" },
            h("button", { type: "button", class: "btn small", "aria-label": "Su", text: "↑", disabled: pos === 0 ? true : null, onclick: function () { sposta(pos, pos - 1); } }),
            h("button", { type: "button", class: "btn small", "aria-label": "Giù", text: "↓", disabled: pos === s.passi.length - 1 ? true : null, onclick: function () { sposta(pos, pos + 1); } })));
        if (c.G && !c.G.esiti[pos]) li.appendChild(h("span", { class: "bad-mark small", text: " → qui: «" + s.passi[S.giusto(s, pos)] + "»" }));
        if (!c.bloccato) li.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; trascina(e, pos); });
        ol.appendChild(li);
      });
    }
    function sposta(a, b) { var o = c.rs.ordine, v = o.splice(a, 1)[0]; o.splice(b, 0, v); x.save(); draw(); }
    function trascina(e, pos) {
      e.preventDefault();
      var cur = pos;
      function move(ev) {
        var t = document.elementFromPoint(ev.clientX, ev.clientY), li = t && t.closest ? t.closest(".ordina li") : null;
        if (li && li.parentNode === ol) { var to = +li.dataset.pos; if (to !== cur) { sposta(cur, to); cur = to; ol.children[cur].classList.add("lift"); } }
      }
      function up() { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up); draw(); }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
      ol.children[pos].classList.add("lift");
    }
    draw();
    c.box.appendChild(ol);
    aiutiLista(c, s.passi.map(function (_, i) { return ["Posto " + (i + 1), c.L + i]; }));
  }

  function verita(c) {
    var h = c.h, x = c.x, s = c.s;
    c.box.appendChild(h("p", { class: "muted small" }, "Completa la colonna dei risultati con 0 (falso) o 1 (vero). Simboli: ", h("b", { text: "AND" }), " vero solo se sono veri tutti e due; ",
      h("b", { text: "OR" }), " vero se almeno uno è vero; ", h("b", { text: "NOT" }), " rovescia. Ogni tabella vale " + voce(c) + ", in parti uguali per riga."));
    var grid = h("div", { class: "verita-grid" });
    s.espressioni.forEach(function (e, i) {
      var mie = c.rs[i] = c.rs[i] || [], G = c.G && c.G.esiti[i], vv = S.vars(s, e), rows = S.righe(vv);
      var t = h("table", { class: "verita" }, h("tr", null, vv.map(function (v) { return h("th", { text: v }); }), h("th", { class: "out", text: e.e })));
      rows.forEach(function (rw, j) {
        var inp = h("input", { type: "text", inputmode: "numeric", maxlength: 1, autocomplete: "off", "aria-label": e.e + ", riga " + (j + 1), value: mie[j] == null ? "" : String(mie[j]) });
        inp.addEventListener("input", function () { inp.value = inp.value.replace(/[^01]/g, ""); mie[j] = inp.value; x.save(); });
        var td = h("td", { class: "out" }, inp);
        if (G) { var okr = String(mie[j]) === String(G.sol[j]); inp.className = okr ? "is-ok" : "is-bad"; if (!okr) td.appendChild(h("span", { class: "giusto", text: String(G.sol[j]) })); }
        t.appendChild(h("tr", null, vv.map(function (v) { return h("td", { class: "mono", text: String(rw[v]) }); }), td));
      });
      grid.appendChild(h("div", { class: "verita-box" }, h("p", null, h("b", { text: String.fromCharCode(97 + i) + ") " + e.e }), " ", x.hintBtn(c.L + i)), x.hintBox(c.L + i), t));
    });
    c.box.appendChild(grid);
  }

  function numeri(c) {
    var h = c.h, x = c.x;
    c.box.appendChild(h("p", { class: "muted small", text: "Scrivi solo il numero (la calcolatrice è in basso a destra). Ogni risposta vale " + voce(c) + "." }));
    c.s.domande.forEach(function (q, i) {
      var inp = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": "Risposta " + (i + 1), value: c.rs[i] || "", style: "width:9em" });
      inp.addEventListener("input", function () { c.rs[i] = inp.value; x.save(); });
      if (c.G) inp.className = c.G.esiti[i] ? "is-ok" : "is-bad";
      c.box.appendChild(h("div", { class: "num-q" }, h("p", null, h("b", { text: (i + 1) + ". " }), q.q, " ", x.hintBtn(c.L + i)), x.hintBox(c.L + i),
        h("label", { class: "row" }, inp, q.unita || "", c.G && !c.G.esiti[i] ? h("span", { class: "bad-mark small", text: " soluzione: " + S.fmt(q.ok) + (q.unita ? " " + q.unita : "") }) : null)));
    });
  }

  function aperte(c) {
    var h = c.h, x = c.x, r = x.r;
    r.aperte = r.aperte || [];
    c.box.appendChild(h("p", { class: "muted small", text: "Rispondi con frasi complete, con parole tue. Ogni domanda vale " + voce(c) + "." }));
    c.box.appendChild(h("p", { class: "nota small", text: "Non scrivere nomi, né il tuo né quelli dei compagni: rispondi solo alla domanda." }));
    c.s.domande.forEach(function (q, i) {
      var ta = h("textarea", { "aria-label": "Risposta " + (i + 1), maxlength: 4000 });
      ta.value = r.aperte[i] || "";
      ta.addEventListener("input", function () { r.aperte[i] = ta.value; x.save(); });
      c.box.appendChild(h("p", null, h("b", { text: (i + 1) + ". " }), q.q, " ", x.hintBtn("a" + i)));
      x.add(c.box, x.hintBox("a" + i));
      c.box.appendChild(ta);
      if (x.corr && q.guida) c.box.appendChild(h("div", { class: "sol" }, h("b", { text: "Che cosa doveva esserci (correggi da solo" + (x.hintText("a" + i) ? ", poi togli " + x.punti(c.p / 2) + " per l'aiuto" : "") + "):" }),
        h("ul", { style: "margin:4px 0 0;padding-left:20px" }, q.guida.map(function (t) { return h("li", { text: t }); }))));
    });
  }

  function correggi(x) {
    var d = x.d, g = S.grade(d, x.V.punti, x.r, Object.keys(x.stato.aiuti || {})), f = x.fmt;
    var righe = d.sezioni.map(function (s, k) { return s.tipo === "aperte" ? s.titolo + ": da correggere con la traccia, " + s.punti + " punti" : s.titolo + ": " + f(g.sezioni[k].punti) + " su " + s.punti; });
    if (g.aiuti) righe.push("Aiuti usati: " + g.aiuti + " (già tolti dai punti)");
    return { g: g, totale: g.chiuse, max: g.maxChiuse, righe: righe };
  }

  /* ================= Docente (consegne.js) ================= */
  function docente(h, out, sub, v, g, P, usati, mark, aiuto, sec) {
    var r = sub.risposte || {}, f = S.fmt, n = 0;
    v.sezioni.forEach(function (s, k) {
      if (s.tipo === "aperte") return;
      var L = S.lettera(k, s), rs = (r.s || {})[L] || {}, G = g.sezioni[k];
      n++;
      sec(n + ". " + s.titolo, G.punti, s.punti);
      var ul = h("ul");
      if (s.tipo === "scelta") s.domande.forEach(function (q, i) { ul.appendChild(h("li", null, q.q + " «" + (rs[i] != null ? q.opzioni[rs[i]] : "nessuna") + "»", mark(G.esiti[i]), G.esiti[i] ? null : h("span", { class: "muted", text: " (giusta: " + q.opzioni[q.ok] + ")" }), aiuto(L + i))); });
      else if (s.tipo === "conversioni") s.numeri.forEach(function (cv, i) { ul.appendChild(h("li", null, cv.x + "₍" + cv.da + "₎ → base " + cv.a + ": «" + ((rs.ris || [])[i] || "") + "»", mark(G.esiti[i]), G.esiti[i] ? null : h("span", { class: "muted", text: " (giusto: " + S.giusta(cv) + ")" }), aiuto(L + i))); });
      else if (s.tipo === "somme") s.conti.forEach(function (ct, i) { ul.appendChild(h("li", null, ct.a + " " + ct.op + " " + ct.b + ": «" + ((rs.ris || [])[i] || "") + "»", mark(G.esiti[i]), G.esiti[i] ? null : h("span", { class: "muted", text: " (giusto: " + S.somma(ct) + ")" }), aiuto(L + i))); });
      else if (s.tipo === "spazi") { var acc = S.accetta(s), k2 = 0; s.blocchi.forEach(function (b) { b.aiuti.forEach(function (a) { var i = k2++; ul.appendChild(h("li", null, a + ": «" + (rs[i] || "") + "»", mark(G.esiti[i]), G.esiti[i] ? null : h("span", { class: "muted", text: " (giusto: " + acc[i][0] + ")" }), aiuto(L + i))); }); }); }
      else if (s.tipo === "categorie") s.carte.forEach(function (cd, i) { ul.appendChild(h("li", null, cd.t + ": «" + (rs[i] != null ? s.gruppi[rs[i]] : "non messa") + "»", mark(G.esiti[i]), G.esiti[i] ? null : h("span", { class: "muted", text: " (giusto: " + [].concat(cd.ok).map(function (j) { return s.gruppi[j]; }).join(" o ") + ")" }), aiuto(L + i))); });
      else if (s.tipo === "ordina") (rs.ordine || []).forEach(function (idx, pos) { ul.appendChild(h("li", null, (pos + 1) + ". " + s.passi[idx], mark(G.esiti[pos]), aiuto(L + pos))); });
      else if (s.tipo === "verita") s.espressioni.forEach(function (e, i) { var E = G.esiti[i]; ul.appendChild(h("li", null, e.e + ": " + E.giuste + " righe giuste su " + E.totale + " · «" + (rs[i] || []).join("") + "» (giusto: " + E.sol.join("") + ")", aiuto(L + i))); });
      else if (s.tipo === "numeri") s.domande.forEach(function (q, i) { ul.appendChild(h("li", null, q.q + " «" + (rs[i] || "") + "»", mark(G.esiti[i]), G.esiti[i] ? null : h("span", { class: "muted", text: " (giusto: " + f(q.ok) + ")" }), aiuto(L + i))); });
      out.appendChild(ul);
    });
  }

  window.NovaulaSezioniUI = { studente: studente, correggi: correggi, docente: docente };
})();
