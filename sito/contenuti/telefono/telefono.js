/* Novaula · Lezioni da telefono: barra di avanzamento, indice, riprendi da dove eri, tema chiaro/scuro, torna su.
   Niente dati personali: il punto di lettura e il tema restano solo su questo telefono (localStorage). */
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

  // Il collegamento alle slide e agli esercizi conserva ?da= (come nelle slide)
  var m = /[?&]da=[^&#]+/.exec(location.search);
  if (m) [].forEach.call(document.querySelectorAll("a[data-tieni]"), function (a) { a.href += (a.href.indexOf("?") < 0 ? "?" : "&") + m[0].slice(1); });
})();
