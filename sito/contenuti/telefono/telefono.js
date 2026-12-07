/* Novaula · Lezioni da telefono: barra di avanzamento, indice, riprendi da dove eri, tema chiaro/scuro, torna su,
   esercizi che si correggono da soli.
   Niente dati personali: punto di lettura, tema, esercizi fatti e risposte scritte restano solo su questo telefono
   (localStorage). Nessuna risposta viene inviata. */
(function () {
  "use strict";
  var doc = document.documentElement, body = document.body;
  var chiave = "telefono:" + location.pathname.split("/").pop();
  function leggi(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function scrivi(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* modalità privata: pazienza */ } }

  // Tema: segue il telefono, il pulsante lo forza
  var tema = leggi("telefono:tema");
  if (tema) doc.setAttribute("data-tema", tema);
  var bt = document.querySelector("[data-azione=tema]");
  if (bt) bt.addEventListener("click", function () {
    var scuro = doc.getAttribute("data-tema") ? doc.getAttribute("data-tema") === "scuro" : matchMedia("(prefers-color-scheme: dark)").matches;
    var nuovo = scuro ? "chiaro" : "scuro";
    doc.setAttribute("data-tema", nuovo); scrivi("telefono:tema", nuovo);
  });

  // Avanzamento e pulsante «su»
  var barra = document.querySelector(".barra .prog i");
  var su = document.createElement("button");
  su.className = "su"; su.type = "button"; su.setAttribute("aria-label", "Torna all'inizio"); su.textContent = "↑";
  su.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  body.appendChild(su);
  var tappe = [].slice.call(document.querySelectorAll(".tappa[id]"));
  var salva = 0;
  function aggiorna() {
    var max = doc.scrollHeight - innerHeight, y = scrollY;
    if (barra) barra.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + "%";
    su.classList.toggle("vis", y > 900);
    clearTimeout(salva);
    salva = setTimeout(function () {
      var cur = null;
      tappe.forEach(function (t) { if (t.getBoundingClientRect().top < 120) cur = t; });
      if (cur) scrivi(chiave, cur.id);
    }, 400);
  }
  addEventListener("scroll", aggiorna, { passive: true });
  aggiorna();

  // Riprendi da dove eri rimasto
  var ultima = leggi(chiave), dest = ultima && document.getElementById(ultima);
  if (dest && !location.hash && tappe.indexOf(dest) > 0) {
    var nome = (dest.querySelector("h2") || {}).textContent || "";
    var box = document.createElement("div");
    box.className = "riprendi"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Riprendi la lettura");
    box.innerHTML = "<span></span><button class='si' type='button'>Riprendi</button><button class='no' type='button' aria-label='Chiudi'>✕</button>";
    box.firstChild.textContent = "Eri arrivato a: " + nome;
    box.querySelector(".si").addEventListener("click", function () { dest.scrollIntoView({ behavior: "smooth" }); box.remove(); });
    box.querySelector(".no").addEventListener("click", function () { box.remove(); });
    body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 12000);
  }

  // Indice: chiude dopo il tocco
  var ind = document.querySelector("details.indice");
  if (ind) ind.addEventListener("click", function (e) { if (e.target.tagName === "A") ind.open = false; });

  // Esercizi: quiz a un tocco, menu, caselle, scelte, ordinamento. Tutto si corregge sul telefono.
  if (body.hasAttribute("data-esercizi")) {
    var chiaveEs = "telefono-es:" + location.pathname.split("/").pop();
    var fatti = {};
    try { fatti = JSON.parse(leggi(chiaveEs) || "{}") || {}; } catch (e) { fatti = {}; }
    var sezioni = [].slice.call(document.querySelectorAll("[data-es]"));
    var punti = document.querySelector(".punteggio");
    var $ = function (el, sel) { return [].slice.call(el.querySelectorAll(sel)); };
    var conta = function () {
      var n = sezioni.filter(function (s) { return fatti[s.id]; }).length;
      if (punti) punti.textContent = "Esercizi fatti: " + n + " su " + sezioni.length;
    };
    var stato = function (sez, testo, ok) {
      var st = sez.querySelector(".stato"); if (st) st.textContent = testo;
      sez.classList.toggle("fatto", !!ok);
      if (ok) { fatti[sez.id] = 1; scrivi(chiaveEs, JSON.stringify(fatti)); }
      conta();
    };
    var bottone = function (testo, cls, fn) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = testo; if (cls) b.className = cls;
      b.addEventListener("click", fn); return b;
    };
    var norm = function (v) { return String(v).trim().toLowerCase().replace(/,/g, ".").replace(/\s+/g, " "); };

    sezioni.forEach(function (sez) {
      var perche = [].slice.call(sez.children).filter(function (c) { return c.classList.contains("perche"); })[0];
      if (fatti[sez.id]) { sez.classList.add("fatto"); var st0 = sez.querySelector(".stato"); if (st0) st0.textContent = "✓ fatto"; }

      // Quiz: la risposta si vede subito
      var quiz = $(sez, ".quiz");
      quiz.forEach(function (q) {
        var giusta = +q.getAttribute("data-giusta");
        $(q, ".opz button").forEach(function (b, i) {
          b.setAttribute("aria-pressed", "false");
          b.addEventListener("click", function () {
            if (q.hasAttribute("data-fatto")) return;
            q.setAttribute("data-fatto", i === giusta ? "si" : "no");
            b.setAttribute("aria-pressed", "true");
            $(q, ".opz button")[giusta].classList.add("giusta");
            if (i !== giusta) b.classList.add("sbagliata");
            var w = q.querySelector(".perche"); if (w) w.classList.add("vis");
            var risposte = quiz.filter(function (x) { return x.hasAttribute("data-fatto"); });
            if (risposte.length === quiz.length) {
              var ok = quiz.filter(function (x) { return x.getAttribute("data-fatto") === "si"; }).length;
              stato(sez, ok === quiz.length ? "✓ tutto giusto" : ok + " su " + quiz.length, ok === quiz.length);
              if (riprova) riprova.hidden = false;
            }
          });
        });
      });
      var riprova = null;
      if (quiz.length) {
        var az0 = document.createElement("div"); az0.className = "azioni";
        riprova = bottone("Riprova", "sec", function () {
          quiz.forEach(function (q) {
            q.removeAttribute("data-fatto");
            $(q, ".opz button").forEach(function (b) { b.className = ""; b.setAttribute("aria-pressed", "false"); });
            var w = q.querySelector(".perche"); if (w) w.classList.remove("vis");
          });
          riprova.hidden = true; sez.scrollIntoView({ behavior: "smooth" });
        });
        riprova.hidden = true; az0.appendChild(riprova); sez.appendChild(az0);
        return;
      }

      // Scelte (sì/no, categorie): un gruppo di pulsanti per ogni voce
      $(sez, ".classifica").forEach(function (ul) {
        var scelte = ul.getAttribute("data-scelte").split("|");
        $(ul, "li").forEach(function (li) {
          var g = document.createElement("div"); g.className = "sceltine"; g.setAttribute("role", "group");
          g.setAttribute("aria-label", li.querySelector(".voce").textContent);
          scelte.forEach(function (t, i) {
            g.appendChild(bottone(t, "", function () {
              $(g, "button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
              this.setAttribute("aria-pressed", "true"); li.setAttribute("data-scelta", i); li.classList.remove("giusta", "sbagliata");
            }));
          });
          $(g, "button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          li.appendChild(g);
        });
      });

      // Metti in ordine: frecce su e giù
      $(sez, "ol.ordina").forEach(function (ol) {
        var voci = $(ol, "li");
        voci.forEach(function (li, i) { li.setAttribute("data-k", i); });
        var mix = (ol.getAttribute("data-mescola") || "").split(",").map(Number);
        if (mix.length === voci.length) mix.forEach(function (k) { ol.appendChild(voci[k]); });
        var frecce = function () {
          $(ol, "li").forEach(function (li, i, tutti) {
            li.querySelector(".su-o").disabled = i === 0; li.querySelector(".giu-o").disabled = i === tutti.length - 1;
          });
        };
        voci.forEach(function (li) {
          var testo = document.createElement("span"); while (li.firstChild) testo.appendChild(li.firstChild); li.appendChild(testo);
          var f = document.createElement("span"); f.className = "frecce";
          var sposta = function (dir) {
            var altro = dir < 0 ? li.previousElementSibling : li.nextElementSibling; if (!altro) return;
            ol.insertBefore(dir < 0 ? li : altro, dir < 0 ? altro : li);
            $(ol, "li").forEach(function (x) { x.classList.remove("giusta", "sbagliata"); });
            li.classList.remove("mosso"); void li.offsetWidth; li.classList.add("mosso"); frecce();
          };
          var su = bottone("↑", "su-o", function () { sposta(-1); this.disabled || this.focus(); }); su.setAttribute("aria-label", "Sposta su");
          var giu = bottone("↓", "giu-o", function () { sposta(1); this.disabled || this.focus(); }); giu.setAttribute("aria-label", "Sposta giù");
          f.appendChild(su); f.appendChild(giu); li.appendChild(f);
        });
        frecce();
      });

      var esito = document.createElement("p"); esito.className = "esito"; esito.setAttribute("aria-live", "polite");
      var controlla = function () {
        var ok = 0, tot = 0, vuote = 0;
        $(sez, "select[data-giusta], input[data-giusta]").forEach(function (el) {
          tot++; el.classList.remove("giusta", "sbagliata");
          if (!el.value.trim()) { vuote++; return; }
          var giuste = el.getAttribute("data-giusta").split("|").map(norm);
          var bene = giuste.indexOf(norm(el.value)) >= 0; if (bene) ok++;
          el.classList.add(bene ? "giusta" : "sbagliata");
        });
        $(sez, ".classifica li").forEach(function (li) {
          tot++; li.classList.remove("giusta", "sbagliata");
          if (!li.hasAttribute("data-scelta")) { vuote++; return; }
          var bene = li.getAttribute("data-scelta") === li.getAttribute("data-giusta"); if (bene) ok++;
          li.classList.add(bene ? "giusta" : "sbagliata");
        });
        $(sez, "ol.ordina li").forEach(function (li, i) {
          tot++; var bene = +li.getAttribute("data-k") === i; if (bene) ok++;
          li.classList.toggle("giusta", bene); li.classList.toggle("sbagliata", !bene);
        });
        esito.className = "esito vis " + (ok === tot ? "ok" : "ko");
        esito.textContent = ok === tot ? "Tutto giusto!" :
          vuote ? "Mancano ancora " + vuote + " risposte." : ok + " su " + tot + " giuste: correggi quelle in rosso e ricontrolla.";
        if (ok === tot && perche) perche.classList.add("vis");
        var vista = sez.hasAttribute("data-vista");
        stato(sez, ok === tot ? (vista ? "soluzione vista" : "✓ tutto giusto") : ok + " su " + tot, ok === tot && !vista);
      };
      var soluzione = function () {
        $(sez, "select[data-giusta], input[data-giusta]").forEach(function (el) { el.value = el.getAttribute("data-giusta").split("|")[0]; el.className = "giusta"; });
        $(sez, ".classifica li").forEach(function (li) {
          var g = +li.getAttribute("data-giusta"); li.setAttribute("data-scelta", g); li.className = "giusta";
          $(li, ".sceltine button").forEach(function (b, i) { b.setAttribute("aria-pressed", i === g ? "true" : "false"); });
        });
        $(sez, "ol.ordina").forEach(function (ol) {
          $(ol, "li").sort(function (a, b) { return a.getAttribute("data-k") - b.getAttribute("data-k"); })
            .forEach(function (li) { ol.appendChild(li); li.className = "giusta"; });
          $(ol, "li").forEach(function (li, i, t) { li.querySelector(".su-o").disabled = i === 0; li.querySelector(".giu-o").disabled = i === t.length - 1; });
        });
        sez.setAttribute("data-vista", "");
        if (perche) perche.classList.add("vis");
        esito.className = "esito vis ok"; esito.textContent = "Ecco la soluzione. Rileggila, poi premi Ricomincia e prova da solo.";
      };
      var ricomincia = function () {
        $(sez, "select[data-giusta], input[data-giusta]").forEach(function (el) { el.value = ""; el.className = ""; });
        $(sez, ".classifica li").forEach(function (li) {
          li.removeAttribute("data-scelta"); li.className = "";
          $(li, ".sceltine button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        });
        $(sez, "ol.ordina").forEach(function (ol) {
          var mix = (ol.getAttribute("data-mescola") || "").split(",").map(Number), voci = $(ol, "li");
          var perK = {}; voci.forEach(function (li) { perK[li.getAttribute("data-k")] = li; li.className = ""; });
          mix.forEach(function (k) { if (perK[k]) ol.appendChild(perK[k]); });
          $(ol, "li").forEach(function (li, i, t) { li.querySelector(".su-o").disabled = i === 0; li.querySelector(".giu-o").disabled = i === t.length - 1; });
        });
        if (perche) perche.classList.remove("vis");
        esito.className = "esito";
        sez.removeAttribute("data-vista");
      };
      var az = document.createElement("div"); az.className = "azioni";
      az.appendChild(bottone("Controlla", "", controlla));
      az.appendChild(bottone("Soluzione", "sec", soluzione));
      az.appendChild(bottone("Ricomincia", "sec", ricomincia));
      if (perche) { sez.insertBefore(az, perche); sez.insertBefore(esito, perche); }
      else { sez.appendChild(az); sez.appendChild(esito); }
      $(sez, "select, input").forEach(function (el) { el.addEventListener("change", function () { el.classList.remove("giusta", "sbagliata"); }); });
    });
    conta();

    // Risposte scritte: restano su questo telefono, così puoi riprenderle
    $(document, "textarea[data-salva]").forEach(function (t) {
      var k = "telefono-r:" + location.pathname.split("/").pop() + ":" + t.getAttribute("data-salva");
      t.value = leggi(k) || "";
      var timer = 0;
      t.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { scrivi(k, t.value); }, 500); });
    });
  }

  // Il collegamento alle slide e agli esercizi conserva ?da= (come nelle slide)
  var m = /[?&]da=[^&#]+/.exec(location.search);
  if (m) [].forEach.call(document.querySelectorAll("a[data-tieni]"), function (a) { a.href += (a.href.indexOf("?") < 0 ? "?" : "&") + m[0].slice(1); });
})();
