/* Il banco della logica (Laboratorio Novaula). Nessuna rete, nessun salvataggio. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var NOMI = ["A", "B", "C"];
  var PORTE = ["AND", "OR", "NOT", "XOR", "NAND", "NOR"];
  var S = { modo: 1, v: { A: 0, B: 0, C: 0 }, inv: { A: false, B: false, C: false }, g1: "AND", g2: "OR", es: null, nomi: null, pin: null };

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); draw(); };
      box.appendChild(b);
    });
  }

  /* ---------- Le regole delle porte ---------- */
  function porta(g, a, b) {
    switch (g) {
      case "AND": return a & b;
      case "OR": return a | b;
      case "XOR": return a ^ b;
      case "NAND": return 1 - (a & b);
      case "NOR": return 1 - (a | b);
      case "NOT": return 1 - a;
    }
  }
  // Quali interruttori contano davvero nel circuito di adesso.
  function usati() {
    if (S.modo === 1) return S.g1 === "NOT" ? ["A"] : ["A", "B"];
    var u = ["A"];
    if (S.g1 !== "NOT") u.push("B");
    if (S.g2 !== "NOT") u.push("C");
    return u;
  }
  function calcola(v) {
    var r = { A: v.A ^ +S.inv.A, B: v.B ^ +S.inv.B, C: v.C ^ +S.inv.C };
    r.x = S.g1 === "NOT" ? porta("NOT", r.A) : porta(S.g1, r.A, r.B);
    r.y = S.modo === 1 ? r.x : (S.g2 === "NOT" ? porta("NOT", r.x) : porta(S.g2, r.x, r.C));
    return r;
  }

  /* ---------- Scrivere le espressioni ---------- */
  function ing(n) { return (S.inv[n] ? "NOT " : "") + n; }
  function expr1() {
    if (S.g1 === "NOT") return S.inv.A ? "NOT (NOT A)" : "NOT A";
    return ing("A") + " " + S.g1 + " " + ing("B");
  }
  function exprTot() {
    if (S.modo === 1) return expr1();
    if (S.g2 === "NOT") return "NOT (" + expr1() + ")";
    return "(" + expr1() + ") " + S.g2 + " " + ing("C");
  }
  function conNomi(t) {
    if (!S.nomi) return t;
    return t.replace(/\b([ABC])\b/g, function (m) { return S.nomi[m] ? "«" + S.nomi[m] + "»" : m; });
  }

  /* ---------- Analogie ---------- */
  var ANALOGIA = {
    AND: "AND (in italiano «e»): l'uscita è 1 solo se tutti e due gli ingressi sono 1. È come due interruttori in serie, uno dopo l'altro sullo stesso filo: la corrente passa solo se sono chiusi tutti e due.",
    OR: "OR («o»): l'uscita è 1 se almeno un ingresso è 1, anche se lo sono tutti e due. È come due interruttori in parallelo, su due fili affiancati: alla corrente basta una strada aperta.",
    NOT: "NOT («non»): ha un solo ingresso e lo capovolge. È come la luce del frigorifero: è accesa quando la porta NON è chiusa. Per questo la porta NOT guarda solo A.",
    XOR: "XOR («o esclusivo», «o l'uno o l'altro ma non tutti e due»): l'uscita è 1 quando i due ingressi sono diversi. È la luce delle scale con un interruttore in basso e uno in alto: cambiando uno qualsiasi dei due, la luce cambia.",
    NAND: "NAND vuol dire NOT AND: prima fa AND, poi capovolge. L'uscita è 0 solo quando tutti e due gli ingressi sono 1. Con sole porte NAND si può costruire qualunque altro circuito: per questo si chiama porta universale.",
    NOR: "NOR vuol dire NOT OR: prima fa OR, poi capovolge. L'uscita è 1 solo quando tutti e due gli ingressi sono 0, cioè «né A né B». Come la spia «tutto chiuso» dell'auto, accesa solo se nessuna portiera è aperta."
  };

  /* ---------- Esempi dalla vita ---------- */
  var ESEMPI = [
    { id: "serie", t: "Due interruttori in serie", s: "La lampadina con due interruttori sullo stesso filo.", modo: 1, g1: "AND", nomi: { A: "interruttore 1 chiuso", B: "interruttore 2 chiuso" },
      d: "Due interruttori uno dopo l'altro sullo stesso filo. La corrente deve attraversarli tutti e due: la lampadina si accende in un caso solo su quattro. È una porta AND." },
    { id: "parallelo", t: "Due interruttori in parallelo", s: "Due fili affiancati, ognuno con il suo interruttore.", modo: 1, g1: "OR", nomi: { A: "interruttore 1 chiuso", B: "interruttore 2 chiuso" },
      d: "Due fili affiancati, ognuno con un interruttore. Alla corrente basta una strada: la lampadina resta spenta solo se sono aperti tutti e due. È una porta OR." },
    { id: "scale", t: "La luce delle scale", s: "Un interruttore in basso, uno in alto.", modo: 1, g1: "XOR", nomi: { A: "interruttore in basso su", B: "interruttore in alto su" },
      d: "Sali le scale: accendi dal basso, spegni dall'alto. Ogni volta che giri uno dei due interruttori la luce cambia. La luce è accesa quando i due sono in posizione diversa: è una porta XOR." },
    { id: "frigo", t: "La luce del frigorifero", s: "Si accende quando apri la porta.", modo: 1, g1: "NOT", nomi: { A: "porta chiusa" },
      d: "Un pulsante, premuto dalla porta chiusa, apre il circuito invece di chiuderlo. Luce = NOT «porta chiusa». È una porta NOT." },
    { id: "cancello", t: "Il cancello del parco", s: "Aperto, tranne quando piove di domenica.", modo: 1, g1: "NAND", nomi: { A: "piove", B: "è domenica" },
      d: "Il cancello si apre se NOT (piove AND è domenica). Resta chiuso in un solo caso: quando piove ed è domenica. È una porta NAND." },
    { id: "somma", t: "Sommare due bit", s: "Come il processore fa 1 + 1.", modo: 1, g1: "XOR", nomi: { A: "primo bit", B: "secondo bit" },
      d: "La porta XOR dà la cifra della somma: 0+0=0, 0+1=1, 1+1=0 (con riporto). Ora scegli AND: dà proprio il riporto, che vale 1 solo per 1+1. Con XOR e AND insieme il processore somma due bit: 1 + 1 = 10 in binario, cioè 2." },
    { id: "auto", t: "L'allarme dell'auto", s: "Suona se si apre qualcosa, ma solo se è inserito.", modo: 2, g1: "OR", g2: "AND", nomi: { A: "portiera aperta", B: "finestrino rotto", C: "allarme inserito" },
      d: "L'allarme suona se (la portiera è aperta OR il finestrino è rotto) AND l'allarme è inserito. Prima la parentesi: basta uno dei due guai. Poi l'AND: senza allarme inserito non suona niente." },
    { id: "tel", t: "Lo sblocco del telefono", s: "Impronta o PIN, ma non se è bloccato.", modo: 2, g1: "OR", g2: "AND", invC: true, nomi: { A: "impronta riconosciuta", B: "PIN giusto", C: "telefono bloccato" },
      d: "Il telefono si sblocca se (impronta OR PIN giusto) AND NOT bloccato. Il NOT davanti a C è importante: senza, il telefono si aprirebbe solo quando è bloccato." }
  ];
  function applica(e) {
    S.modo = e.modo; S.g1 = e.g1; if (e.g2) S.g2 = e.g2;
    S.inv = { A: false, B: false, C: !!e.invC };
    S.nomi = e.nomi; S.es = e.id;
    draw();
  }
  function manuale() { S.es = null; S.nomi = null; }

  /* ---------- Disegno ---------- */
  function drawSwitches() {
    var box = $("sws"); box.textContent = "";
    var u = usati(), n = S.modo === 1 ? 2 : 3;
    NOMI.slice(0, n).forEach(function (k) {
      var on = !!S.v[k], uso = u.indexOf(k) >= 0;
      var kids = [el("span", { class: "knob" }), el("span", null, [
        el("span", { class: "nm", text: k + " " }), el("span", { class: "val", text: "= " + S.v[k] }),
        el("span", { class: "sig", text: !uso ? "non usato dalla porta NOT" : (S.nomi && S.nomi[k] ? S.nomi[k] : (on ? "acceso, vero" : "spento, falso")) })
      ])];
      var b = el("button", { class: "sw", type: "button", "aria-pressed": String(on), "aria-label": "Interruttore " + k + (S.nomi && S.nomi[k] ? " (" + S.nomi[k] + ")" : "") + ", " + (on ? "acceso, 1" : "spento, 0") }, kids);
      if (!uso) b.setAttribute("disabled", "");
      b.onclick = function () { S.v[k] = 1 - S.v[k]; draw(); };
      box.appendChild(b);
    });
  }

  function gateChooser(lab, get, set, list) {
    var w = el("div", { class: "gsel" }, [el("div", { class: "lab", text: lab })]);
    var g = el("div", { class: "gates", role: "group", "aria-label": lab });
    list.forEach(function (p) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === p), text: p });
      b.onclick = function () { set(p); manuale(); draw(); };
      g.appendChild(b);
    });
    w.appendChild(g);
    return w;
  }
  function invChooser(names) {
    var g = el("div", { class: "invs", role: "group", "aria-label": "Inverti un ingresso con NOT" });
    g.appendChild(el("span", { class: "lab2", text: "Inverti:" }));
    names.forEach(function (n) {
      var b = el("button", { class: "chip inv", type: "button", "aria-pressed": String(S.inv[n]), text: "NOT su " + n });
      b.onclick = function () { S.inv[n] = !S.inv[n]; manuale(); draw(); };
      g.appendChild(b);
    });
    return g;
  }
  function drawSel() {
    var box = $("sel"); box.textContent = "";
    var p1 = gateChooser(S.modo === 1 ? "Porta:" : "Porta 1 (ingressi A e B, uscita X):", function () { return S.g1; }, function (p) { S.g1 = p; }, PORTE);
    p1.appendChild(invChooser(S.g1 === "NOT" ? ["A"] : ["A", "B"]));
    box.appendChild(p1);
    if (S.modo === 2) {
      var p2 = gateChooser("Porta 2 (ingressi X e C, uscita alla lampadina):", function () { return S.g2; }, function (p) { S.g2 = p; }, PORTE);
      if (S.g2 !== "NOT") p2.appendChild(invChooser(["C"]));
      box.appendChild(p2);
    }
  }

  function wire(label, val, neg) {
    // Il colore è quello del valore che entra davvero nella porta (dopo l'eventuale NOT).
    var entra = neg === undefined ? val : neg;
    var w = el("span", { class: "wire" + (entra ? " on" : "") }, [label + " = " + val]);
    if (neg !== undefined) w.appendChild(el("span", { class: "neg", text: " → NOT → " + neg }));
    return w;
  }
  function drawCirc(r) {
    var box = $("circ"); box.textContent = "";
    var u = usati();
    var ins1 = el("div", { class: "ins" });
    ["A", "B"].forEach(function (n) {
      if (u.indexOf(n) < 0) return;
      ins1.appendChild(wire(n, S.v[n], S.inv[n] ? r[n] : undefined));
    });
    var st1 = el("div", { class: "stage" }, [ins1, el("span", { class: "arr", text: "→" }), el("div", { class: "gbox", text: S.g1 })]);
    box.appendChild(st1);
    if (S.modo === 2) {
      box.appendChild(el("span", { class: "arr", text: "→" }));
      var ins2 = el("div", { class: "ins" }, [wire("X", r.x)]);
      if (S.g2 !== "NOT") ins2.appendChild(wire("C", S.v.C, S.inv.C ? r.C : undefined));
      box.appendChild(el("div", { class: "stage" }, [ins2, el("span", { class: "arr", text: "→" }), el("div", { class: "gbox", text: S.g2 })]));
    }
    box.appendChild(el("span", { class: "arr", text: "→" }));
    box.appendChild(el("div", { class: "lampwrap" }, [el("div", { class: "lamp" + (r.y ? " on" : ""), text: String(r.y) }), el("span", { class: "small muted", text: r.y ? "accesa" : "spenta" })]));
  }

  function drawExpr(r) {
    var e = $("expr"); e.textContent = "";
    e.appendChild(document.createTextNode((S.modo === 1 ? "Uscita = " : "Lampadina = ") + exprTot() + " = "));
    e.appendChild(el("b", { text: String(r.y) }));
    var n = $("analogia"); n.textContent = "";
    var es = ESEMPI.filter(function (x) { return x.id === S.es; })[0];
    if (es) {
      n.appendChild(el("b", { text: es.t + ". " })); n.appendChild(document.createTextNode(es.d));
      n.appendChild(el("p", { class: "small", style: "margin:6px 0 0", text: "In parole: lampadina = " + conNomi(exprTot()) }));
      return;
    }
    n.appendChild(el("p", { style: "margin:0", text: ANALOGIA[S.g1] }));
    if (S.modo === 2 && S.g2 !== S.g1) n.appendChild(el("p", { style: "margin:6px 0 0", text: ANALOGIA[S.g2] }));
    if (S.modo === 2) n.appendChild(el("p", { class: "small", style: "margin:6px 0 0", text: "Le parentesi dicono l'ordine: prima la porta 1 calcola X = " + expr1() + ", poi la porta 2 usa X." }));
  }

  /* ---------- Tabella di verità ---------- */
  function righe() {
    var u = usati(), n = u.length, out = [];
    for (var i = 0; i < Math.pow(2, n); i++) {
      var v = { A: S.v.A, B: S.v.B, C: S.v.C };
      u.forEach(function (k, j) { v[k] = (i >> (n - 1 - j)) & 1; });
      out.push({ v: v, r: calcola(v) });
    }
    return out;
  }
  function rigaAdesso() {
    var u = usati(), i = 0;
    u.forEach(function (k) { i = i * 2 + S.v[k]; });
    return i;
  }
  function firma() { return S.modo + ":" + usati().join(""); }

  function drawTab() {
    var tb = $("tab"); tb.textContent = "";
    var u = usati(), R = righe(), cur = rigaAdesso();
    var inv = u.filter(function (k) { return S.inv[k]; });
    var pin = S.pin && S.pin.firma === firma() ? S.pin : null;
    var head = el("tr", null, [el("th", { text: "" })]);
    u.forEach(function (k) { head.appendChild(el("th", { text: k })); });
    inv.forEach(function (k, j) { head.appendChild(el("th", { class: j === 0 ? "sep" : "", text: "NOT " + k })); });
    if (S.modo === 2) head.appendChild(el("th", { class: "sep", text: "X = " + expr1() }));
    head.appendChild(el("th", { class: "sep", text: (S.modo === 1 ? "" : "uscita: ") + exprTot() }));
    if (pin) head.appendChild(el("th", { class: "sep", text: "📌 " + pin.label }));
    tb.appendChild(el("thead", null, [head]));
    var body = el("tbody"), uni = 0, diff = 0;
    R.forEach(function (row, i) {
      var tr = el("tr", { class: i === cur ? "cur" : "" });
      var go = el("button", { class: "go", type: "button", "aria-label": "Metti sul banco la riga " + u.map(function (k) { return k + " = " + row.v[k]; }).join(", "), text: "▶" });
      go.onclick = function () { u.forEach(function (k) { S.v[k] = row.v[k]; }); draw(); };
      tr.appendChild(el("td", null, [go]));
      u.forEach(function (k) { tr.appendChild(el("td", { text: String(row.v[k]) })); });
      inv.forEach(function (k, j) { tr.appendChild(el("td", { class: j === 0 ? "sep" : "", text: String(row.r[k]) })); });
      if (S.modo === 2) tr.appendChild(el("td", { class: "sep", text: String(row.r.x) }));
      var d = pin && pin.col[i] !== row.r.y;
      if (d) diff++;
      tr.appendChild(el("td", { class: "sep o" + (row.r.y ? " one" : "") + (d ? " diff" : ""), text: String(row.r.y) }));
      if (pin) tr.appendChild(el("td", { class: "sep o pin" + (d ? " diff" : ""), text: String(pin.col[i]) }));
      if (row.r.y) uni++;
      body.appendChild(tr);
    });
    tb.appendChild(body);
    $("conta").textContent = "La lampadina è accesa in " + uni + (uni === 1 ? " riga" : " righe") + " su " + R.length + ". Con " + u.length + (u.length === 1 ? " ingresso" : " ingressi") + " i casi sono 2" + ["⁰", "¹", "²", "³"][u.length] + " = " + R.length + ".";
    var pm = $("pinmsg");
    $("togli").hidden = !S.pin;
    if (!S.pin) pm.textContent = "";
    else if (!pin) pm.textContent = "La colonna tenuta (" + S.pin.label + ") usa altri ingressi: torna a un circuito con gli stessi ingressi per vederla.";
    else pm.textContent = diff === 0 ? "Le due colonne sono uguali in tutte le righe: le due espressioni sono equivalenti, cioè danno sempre lo stesso risultato." : "Le due colonne sono diverse in " + diff + (diff === 1 ? " riga" : " righe") + " (bordo tratteggiato).";
  }

  function drawEsempi() {
    var box = $("esempi"); box.textContent = "";
    ESEMPI.forEach(function (e) {
      var b = el("button", { class: "es", type: "button", "aria-pressed": String(S.es === e.id) }, [el("b", { text: e.t }), el("span", { text: e.s })]);
      b.onclick = function () { applica(e); };
      box.appendChild(b);
    });
  }

  function draw() {
    chips($("modo"), [[1, "Una porta"], [2, "Catena di due porte"]], function () { return S.modo; }, function (m) { if (m !== S.modo) { S.modo = m; manuale(); } });
    var r = calcola(S.v);
    drawSwitches(); drawSel(); drawCirc(r); drawExpr(r); drawTab(); drawEsempi();
  }

  $("fissa").onclick = function () {
    S.pin = { firma: firma(), label: exprTot(), col: righe().map(function (x) { return x.r.y; }) };
    draw();
  };
  $("togli").onclick = function () { S.pin = null; draw(); };

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con la porta AND, in quante righe la lampadina è accesa? E con OR?",
      "Con AND in una sola riga, l'ultima (1 e 1): servono tutti e due. Con OR in tre righe: è spenta solo nella prima (0 e 0). Trucco per ricordarlo: AND ha un solo 1, OR ha un solo 0."],
    ["Confronta OR e XOR. In quale riga sono diversi?",
      "Solo nell'ultima, quando A e B sono tutti e due 1: OR dà 1 (è «o inclusivo», va bene anche tutti e due), XOR dà 0 (vuole che siano diversi). Al ristorante «primo o secondo» è uno XOR; in informatica, OR vuol dire sempre la versione inclusiva."],
    ["Trova una porta che dà sempre l'opposto di AND, riga per riga. Ce n'è anche una opposta a OR?",
      "NAND è l'opposto di AND in ogni riga, e NOR è l'opposto di OR: la N iniziale vuol dire NOT, «capovolgi il risultato»."],
    ["Scegli NAND e premi 📌 per tenere la colonna. Poi scegli OR e accendi «NOT su A» e «NOT su B». Cosa noti?",
      "Le due colonne sono uguali: NOT (A AND B) dà sempre lo stesso risultato di NOT A OR NOT B. È una delle leggi di De Morgan: per negare una AND si nega ogni pezzo e AND diventa OR. «Non è vero che piove ed è domenica» = «non piove o non è domenica». Prova anche l'altra: tieni NOR e cerca la porta, con gli ingressi invertiti, che dà la stessa colonna (è AND)."],
    ["Con XOR, tieni B acceso e muovi solo A. Poi tieni B spento.",
      "Con B = 1 l'uscita è sempre l'opposto di A: XOR fa da NOT. Con B = 0 l'uscita copia A. Lo XOR è un «inverti sì o no» comandato da B: per questo si usa anche nei cifrari, per mescolare i bit di un messaggio con quelli di una chiave."],
    ["Apri «Sommare due bit», poi passa da XOR ad AND guardando la riga 1 e 1.",
      "1 + 1 in binario fa 10: la cifra è 0 (è lo XOR) e il riporto è 1 (è l'AND). Un circuito con una XOR e una AND si chiama semisommatore. Mettendone tanti in fila il processore somma numeri di 64 bit."],
    ["Passa a «Catena di due porte» con XOR e poi ancora XOR. Quando si accende la lampadina?",
      "Quando gli interruttori accesi sono in numero dispari: uno o tutti e tre. Questo si chiama parità, e serve davvero: un bit di parità aggiunto ai dati permette di accorgersi se, viaggiando, un bit si è rovinato."],
    ["Apri «Lo sblocco del telefono» e togli il NOT su C. Che cosa cambia nella tabella?",
      "Senza NOT il telefono si apre solo nelle righe con C = 1, cioè proprio quando è bloccato: l'esatto contrario di quello che si voleva. Un solo NOT dimenticato e il programma funziona, ma decide in modo sbagliato: è un errore di logica, non di battitura."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  draw();
})();
