/* Novaula · Nuovo percorso: visualizzatore delle lezioni e delle schede di esercizi.
   Come ../lezioni/deck.js (frecce, swipe, schermo intero, PDF, segnalibro, domande), più:
   - collegamento discreto tra lezione ed esercizi (<body data-esercizi="x-esercizi.html"> nella lezione,
     <body data-lezione="x.html"> negli esercizi; data-es="3" su una slide di lezione, data-rif="5" su un esercizio);
   - lettura sul telefono: in verticale le slide diventano una pagina da scorrere (pulsante Aa per cambiare);
   - ?bozza mostra gli spazi per le immagini ancora da generare.
   Con ?pdf mostra tutte le slide una sotto l'altra per la stampa. */
(function () {
  "use strict";
  var body = document.body;
  var slides = [].slice.call(document.querySelectorAll("section.slide"));
  var title = document.title.replace(/\s*·\s*Novaula$/, "");
  var exFile = body.getAttribute("data-esercizi"), lessonFile = body.getAttribute("data-lezione");
  var isEx = !!lessonFile;
  var printMode = /[?&](pdf|print)\b/.test(location.search);
  if (/[?&]bozza\b/.test(location.search)) body.classList.add("bozza");
  var keep = (function () { var m = /[?&]da=[^&#]+/.exec(location.search); return m ? "?" + m[0].slice(1) : ""; })();
  function link(file, n) { return file + keep + (n ? "#" + n : ""); }
  function el(tag, cls) { var e = document.createElement(tag); e.className = cls; return e; }

  // Piè di pagina, collegamenti tra lezione ed esercizi
  slides.forEach(function (s, i) {
    var f = el("div", "foot");
    f.innerHTML = "<span></span><span></span>";
    f.firstChild.textContent = title;
    f.lastChild.textContent = (isEx && i > 0 ? "Esercizio " + i + " / " + (slides.length - 1) : (i + 1) + " / " + slides.length);
    s.appendChild(f);
    var es = s.getAttribute("data-es"), rif = s.getAttribute("data-rif");
    if (exFile && es) {
      var a = el("a", "es-link"); a.href = link(exFile, String(es).split(/[,–-]/)[0].trim() * 1 + 1);
      a.textContent = (/[,–-]/.test(es) ? "✎ Esercizi " : "✎ Esercizio ") + es; a.title = "Esercizi su questo argomento";
      s.appendChild(a);
    }
    if (lessonFile && rif) {
      var b = el("a", "es-link"); b.href = link(lessonFile, rif);
      b.textContent = "↩ Spiegazione, slide " + rif;
      s.appendChild(b);
    }
  });
  // Ultima slide della lezione: una riga discreta verso gli esercizi
  if (exFile && slides.length) {
    var fin = el("a", "fine-esercizi"); fin.href = link(exFile);
    fin.innerHTML = "✎ <b>Esercizi della lezione</b> →";
    slides[slides.length - 1].appendChild(fin);
  }
  // Indice automatico degli esercizi: <ol class="indice-es" data-auto></ol> nella prima slide della scheda
  [].forEach.call(document.querySelectorAll(".indice-es[data-auto]"), function (ol) {
    slides.forEach(function (s, i) {
      if (i === 0) return;
      var h = s.querySelector("h2"), lv = s.querySelector(".liv");
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = "#" + (i + 1);
      a.innerHTML = '<span class="n"></span><span class="h"></span><span class="k"></span>';
      a.querySelector(".n").textContent = i;
      a.querySelector(".h").textContent = h ? h.textContent.replace(/\s+/g, " ").trim() : "Esercizio " + i;
      a.querySelector(".k").textContent = lv ? lv.textContent.replace(/\s+/g, " ").trim() : "";
      a.addEventListener("click", function (e) { e.preventDefault(); if (window.NovaulaDeck) window.NovaulaDeck.go(i); });
      li.appendChild(a); ol.appendChild(li);
    });
  });

  // Parti interattive (sondaggi, quiz, puzzle, domande): lo stesso interattivo.js delle lezioni classiche
  var ia = document.createElement("script");
  ia.src = "../lezioni/interattivo.js";
  ia.onload = function () { if (window.NovaulaIA) window.NovaulaIA.init({ print: printMode, slides: slides, title: title }); };
  document.head.appendChild(ia);
  if (printMode) { body.classList.add("print"); return; }

  var pdf = body.getAttribute("data-pdf") || location.pathname.split("/").pop().replace(/\.html?$/, ".pdf");
  var viewer = el("div", "viewer"), stage = el("div", "stage"), bar = el("div", "bar");
  slides.forEach(function (s) { stage.appendChild(s); });
  var other = exFile ? '<a class="es" href="' + link(exFile) + '" aria-label="Esercizi della lezione">✎ <span class="hide-s">Esercizi</span></a>'
    : lessonFile ? '<a class="es" href="' + link(lessonFile) + '" aria-label="Torna alla lezione">↩ <span class="hide-s">Lezione</span></a>' : "";
  bar.innerHTML =
    '<div class="prog"></div>' +
    '<button type="button" class="close" data-a="close" aria-label="Chiudi la lezione">✕ <span class="hide-s">Chiudi</span></button>' +
    '<button type="button" data-a="prev" aria-label="Slide precedente">←</button>' +
    '<span class="n"></span>' +
    '<button type="button" data-a="next" aria-label="Slide successiva">→</button>' +
    '<button type="button" class="mark" data-a="mark" aria-pressed="false" aria-label="Metti un segnalibro su questa slide">🔖<b class="mark-n" hidden></b></button>' +
    '<span class="t"></span>' + other +
    '<button type="button" class="rd" data-a="read" aria-label="Cambia tra lettura e slide">Aa</button>' +
    '<a class="pdf" download aria-label="Scarica il PDF">PDF</a>' +
    '<button type="button" class="hand" data-a="hand" hidden aria-label="Consegna l\'esercizio di questa slide">📎 Consegna</button>' +
    '<button type="button" class="ask" data-a="ask" aria-label="Domande su questa slide">? <span class="hide-s">Domande</span><b class="badge" hidden></b></button>' +
    '<button type="button" data-a="full" aria-label="Schermo intero">⛶</button>';
  bar.querySelector(".t").textContent = title;
  bar.querySelector("a.pdf").href = pdf;
  viewer.appendChild(stage); viewer.appendChild(bar);
  body.appendChild(viewer);

  var cur = Math.min(Math.max(parseInt(location.hash.slice(1), 10) || 1, 1), slides.length) - 1;
  var fromHash = /^#\d+$/.test(location.hash);

  // Lettura sul telefono
  var readKey = "novaula-lettura";
  function wantReader() {
    if (/[?&]slide\b/.test(location.search)) return false; // aperta dalla piattaforma: sempre le slide (Aa per la pagina)
    var v = null; try { v = localStorage.getItem(readKey); } catch (e) {}
    if (v === "1") return true; if (v === "0") return false;
    return window.matchMedia("(max-width:700px) and (orientation:portrait)").matches;
  }
  var reader = false;
  function setReader(on, remember) {
    reader = on; body.classList.toggle("reader", on);
    bar.querySelector(".rd").title = on ? "Torna alle slide" : "Leggi come una pagina";
    if (remember) try { localStorage.setItem(readKey, on ? "1" : "0"); } catch (e) {}
    if (on) { slides.forEach(function (s) { s.classList.add("on"); }); slides[cur].scrollIntoView(); }
    else { window.scrollTo(0, 0); fit(); show(cur); }
  }

  // Segnalibro: una slide per file, salvata su questo dispositivo (tasto B o 🔖 nella barra)
  var markKey = "novaula-segnalibro:" + location.pathname;
  var mark = readMark();
  function readMark() {
    var v = null;
    try { v = parseInt(localStorage.getItem(markKey), 10); } catch (e) {}
    return v >= 1 && v <= slides.length ? v - 1 : null;
  }
  function setMark(i) {
    mark = i;
    try { if (i === null) localStorage.removeItem(markKey); else localStorage.setItem(markKey, String(i + 1)); } catch (e) {}
    drawMark();
  }
  function toggleMark() {
    if (mark === cur) { setMark(null); toast("Segnalibro tolto"); }
    else { setMark(cur); toast("🔖 Segnalibro sulla slide " + (cur + 1) + ": la prossima volta riparti da qui"); }
  }
  function drawMark() {
    var b = bar.querySelector(".mark"), n = b.querySelector(".mark-n"), here = mark === cur;
    b.classList.toggle("on", here);
    b.setAttribute("aria-pressed", here ? "true" : "false");
    n.hidden = mark === null || here;
    n.textContent = mark === null ? "" : String(mark + 1);
    slides.forEach(function (s, j) { s.classList.toggle("marked", j === mark); });
  }
  function toast(text, actions) {
    var old = document.querySelector(".mark-toast");
    if (old) old.remove();
    var t = el("div", "mark-toast");
    t.setAttribute("role", "status");
    var p = el("span", ""); p.textContent = text; t.appendChild(p);
    (actions || []).forEach(function (a) {
      var b = el("button", a.cls || ""); b.type = "button"; b.textContent = a.label;
      b.addEventListener("click", function (e) { e.stopPropagation(); t.remove(); if (a.fn) a.fn(); });
      t.appendChild(b);
    });
    viewer.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, actions ? 10000 : 2500);
  }
  function fit() {
    if (reader) return;
    var w = stage.clientWidth, h = stage.clientHeight, k = Math.min(w / 1920, h / 1080) * (w > 700 ? 0.97 : 1);
    slides.forEach(function (s) { s.style.transform = "translate(-50%,-50%) scale(" + k + ")"; });
  }
  function show(i) {
    // Studio in autonomia (../../studio.js): ritmo di lettura e tappe possono fermare il passo avanti
    if (gate && i > cur && !gate(cur, Math.min(i, slides.length - 1))) return;
    cur = Math.min(Math.max(i, 0), slides.length - 1);
    if (reader) { slides[cur].scrollIntoView({ behavior: "smooth" }); }
    else slides.forEach(function (s, j) { s.classList.toggle("on", j === cur); });
    bar.querySelector(".n").textContent = (cur + 1) + " / " + slides.length;
    bar.querySelector(".prog").style.width = ((cur + 1) / slides.length * 100) + "%";
    history.replaceState(null, "", location.search + "#" + (cur + 1));
    drawMark();
    var hand = canHandIn(slides[cur]);
    bar.querySelector(".hand").hidden = !hand; bar.classList.toggle("can-hand", hand);
    document.dispatchEvent(new CustomEvent("slide", { detail: { index: cur, slide: slides[cur] } }));
  }
  // In lettura la slide «corrente» è quella più in alto sullo schermo
  window.addEventListener("scroll", function () {
    if (!reader) return;
    var best = cur;
    for (var j = 0; j < slides.length; j++) { if (slides[j].getBoundingClientRect().top < window.innerHeight * 0.35) best = j; else break; }
    if (best !== cur) { cur = best; bar.querySelector(".n").textContent = (cur + 1) + " / " + slides.length; drawMark(); document.dispatchEvent(new CustomEvent("slide", { detail: { index: cur, slide: slides[cur] } })); }
  }, { passive: true });
  // Consegna: solo sulle slide con data-consegna (gli esercizi al computer); data-consegna="no" la toglie
  function canHandIn(s) { var d = s.getAttribute("data-consegna"); return d === "no" ? false : d !== null || s.classList.contains("lab"); }
  var gate = null;
  window.NovaulaDeck = { current: function () { return cur; }, go: function (i) { show(i); }, bar: bar, canHandIn: canHandIn, mark: function () { return mark; },
    setGate: function (fn) { gate = fn; } };
  function close() {
    var d = document, m = /[?&]da=([^&#]+)/.exec(location.search);
    var back = "../../" + (m ? "#/" + decodeURIComponent(m[1]).replace(/[^a-z0-9/]/gi, "") : "");
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    try { window.close(); } catch (e) {}
    setTimeout(function () {
      var sameSite = d.referrer && d.referrer.indexOf(location.origin) === 0;
      if (sameSite && history.length > 1 && !/(-esercizi)?\.html/.test(d.referrer.split("/").pop())) history.back(); else location.href = back;
    }, 150);
  }
  function full() {
    var d = document, r = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else if (r.requestFullscreen || r.webkitRequestFullscreen) (r.requestFullscreen || r.webkitRequestFullscreen).call(r);
  }
  bar.addEventListener("click", function (e) {
    var t = e.target.closest("[data-a]"), a = t && t.getAttribute("data-a");
    if (a === "prev") show(cur - 1);
    if (a === "next") show(cur + 1);
    if (a === "full") full();
    if (a === "close") close();
    if (a === "mark") toggleMark();
    if (a === "read") setReader(!reader, true);
    if (a === "ask") document.dispatchEvent(new CustomEvent("ask"));
    if (a === "hand") document.dispatchEvent(new CustomEvent("hand"));
  });
  stage.addEventListener("click", function (e) {
    if (reader || e.target.closest("a,button,input,textarea,select,label,summary,details,.ia")) return;
    show(e.clientX > stage.clientWidth / 3 ? cur + 1 : cur - 1);
  });
  document.addEventListener("keydown", function (e) {
    var k = e.key;
    if (e.target.closest && e.target.closest("input,textarea,select,[contenteditable],.ia-panel")) return;
    if (reader) return;
    if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") { show(cur + 1); e.preventDefault(); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { show(cur - 1); e.preventDefault(); }
    else if (k === "Home") show(0);
    else if (k === "End") show(slides.length - 1);
    else if (k === "f" || k === "F") full();
    else if (k === "b" || k === "B") toggleMark();
    else if ((k === "e" || k === "E") && (exFile || lessonFile)) location.href = link(exFile || lessonFile);
    else if (k === "Escape" && !(document.fullscreenElement || document.webkitFullscreenElement)) close();
  });
  var x0 = null, y0 = 0;
  stage.addEventListener("touchstart", function (e) { if (reader || e.target.closest(".ia")) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { show(dx < 0 ? cur + 1 : cur - 1); e.preventDefault(); }
    x0 = null;
  });
  window.addEventListener("resize", fit);
  fit(); show(cur);
  // Studio in autonomia: progressi, tappe (domande/<slug>.json), «Fatto» sugli esercizi, «Ci sei?»
  var st = document.createElement("script");
  st.src = "../../studio.js";
  st.onload = function () {
    if (!window.NovaulaStudio) return;
    var nome = location.pathname.split("/").pop().replace(/\.html?$/, "");
    window.NovaulaStudio.deck({ slides: slides, slug: nome, title: title, isEx: isEx, lessonSlug: (lessonFile || "").replace(/\.html?$/, ""),
      current: function () { return cur; }, go: function (i) { gate && i > cur ? (function () { var g = gate; gate = null; show(i); gate = g; })() : show(i); },
      setGate: function (fn) { gate = fn; }, reader: function () { return reader; } });
  };
  document.head.appendChild(st);
  if (wantReader()) setReader(true, false);
  if (!fromHash && mark !== null && mark !== cur) {
    toast("🔖 Segnalibro alla slide " + (mark + 1), [
      { label: "Riprendi da lì", cls: "go", fn: function () { show(mark); } },
      { label: "Dall'inizio" }
    ]);
  }
})();
