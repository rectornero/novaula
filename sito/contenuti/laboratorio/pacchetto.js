/* Il viaggio di un pacchetto (Laboratorio Novaula). Una rete finta dentro la pagina: nessun pacchetto vero
   esce dal dispositivo, nessun salvataggio. Il caso è un generatore con seme, così ogni prova si può ripetere. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var SVGNS = "http://www.w3.org/2000/svg";

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function sv(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); };
      box.appendChild(b);
    });
  }

  /* ---------- La rete ---------- */
  var IP_PC = "192.168.1.10", IP_CASA_LAN = "192.168.1.1", IP_CASA = "203.0.113.45", IP_SRV = "198.51.100.80";
  var NODI = {
    PC: { nome: "PC", ip: IP_PC, host: true, desc: "il PC di casa" },
    W: { nome: "Wi-Fi", ip: IP_CASA, router: true, desc: "il router Wi-Fi di casa" },
    A: { nome: "A", ip: "", router: true, desc: "il router A" },
    B: { nome: "B", ip: "", router: true, desc: "il router B" },
    C: { nome: "C", ip: "", router: true, desc: "il router C" },
    D: { nome: "D", ip: "", router: true, desc: "il router D" },
    E: { nome: "E", ip: "", router: true, desc: "il router E" },
    S: { nome: "Server", ip: IP_SRV, host: true, desc: "il server" }
  };
  var ROUTER = ["W", "A", "B", "C", "D", "E"];
  /* [nodo, nodo, tic per attraversarlo] */
  var LINK = [["PC", "W", 1], ["W", "A", 1], ["A", "B", 2], ["A", "C", 1], ["B", "D", 2], ["C", "D", 1], ["C", "E", 1], ["E", "D", 1], ["D", "S", 1]];
  var POS = {
    largo: { box: "0 0 800 390", PC: [55, 190], W: [170, 190], A: [295, 190], B: [450, 75], C: [450, 300], D: [625, 175], E: [620, 330], S: [748, 175] },
    stretto: { box: "0 0 360 665", PC: [180, 42], W: [180, 140], A: [180, 245], B: [65, 360], C: [290, 360], D: [120, 495], E: [295, 500], S: [120, 605] }
  };
  var rotti = {};
  function kl(u, v) { return u < v ? u + "-" + v : v + "-" + u; }
  function vicini(n) {
    var r = [];
    LINK.forEach(function (l) { if (rotti[kl(l[0], l[1])]) return; if (l[0] === n) r.push(l[1]); else if (l[1] === n) r.push(l[0]); });
    return r.sort();
  }
  function ritardo(u, v) { for (var i = 0; i < LINK.length; i++) { var l = LINK[i]; if ((l[0] === u && l[1] === v) || (l[0] === v && l[1] === u)) return l[2]; } return 0; }
  /* Distanza in salti verso una destinazione, sui collegamenti funzionanti (ricerca in ampiezza). */
  function distanze(dest) {
    var d = {}, coda = [dest]; d[dest] = 0;
    while (coda.length) {
      var n = coda.shift();
      if (n !== dest && NODI[n].host) continue; /* PC e server non fanno passare pacchetti altrui */
      vicini(n).forEach(function (m) { if (d[m] === undefined) { d[m] = d[n] + 1; coda.push(m); } });
    }
    return d;
  }
  /* Che cosa dice la tabella del router r per l'indirizzo ip: { verso, salti, scelte:[vicini], diretta } */
  function rotta(r, ip) {
    if (r === "W") {
      if (ip.indexOf("192.168.1.") === 0) return { scelte: vicini("W").indexOf("PC") >= 0 ? ["PC"] : [], diretta: true };
      return { scelte: vicini("W").indexOf("A") >= 0 ? ["A"] : [], predef: true };
    }
    var dest = ip.indexOf("198.51.100.") === 0 ? "S" : ip.indexOf("203.0.113.") === 0 ? "W" : null;
    if (!dest) return { scelte: [] };
    var d = distanze(dest);
    if (d[r] === undefined) return { scelte: [], dest: dest };
    return { scelte: vicini(r).filter(function (m) { return d[m] === d[r] - 1; }), salti: d[r], dest: dest };
  }

  /* ---------- Il caso, con seme (mulberry32) ---------- */
  var rnd;
  function semina(s) {
    var a = s >>> 0;
    rnd = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- Stato ---------- */
  var RTO = 16, TENTATIVI = 8;
  var S = { taglia: 8, perdita: 0, ttl: 64, vel: 650, seme: 7 };
  var sim;
  function pezzi() {
    var c = Array.from($("testo").value), out = [];
    for (var i = 0; i < c.length; i += S.taglia) out.push(c.slice(i, i + S.taglia).join(""));
    return out;
  }
  function nuova() {
    semina(S.seme);
    var p = pezzi();
    sim = {
      pezzi: p, n: p.length, t: 0, fatto: -1, va: false, mira: -1,
      volo: [], fx: [], prossimo: 0, partito: [], tentativi: [], confermato: [], arrivati: {}, ordine: [],
      rr: {}, id: 0, stat: { spediti: 0, rinvii: 0, persi: 0, scaduti: 0, doppi: 0, senzaStrada: 0 }, finito: false, resa: false, diario: []
    };
    for (var i = 0; i < sim.n; i++) { sim.partito.push(null); sim.tentativi.push(0); sim.confermato.push(false); }
  }

  function log(t, tipo) { sim.diario.unshift([sim.fatto, t, tipo || ""]); if (sim.diario.length > 80) sim.diario.length = 80; }
  function nomeLink(u, v) { return NODI[u].nome + "–" + NODI[v].nome; }
  function descr(p) { return (p.ack ? "la conferma ✓" + p.seq : "il pacchetto " + p.seq); }

  /* Mette il pacchetto sul collegamento u→v al tic k. */
  function parti(p, u, v, k) {
    var d = ritardo(u, v);
    p.da = u; p.a = v; p.dep = k; p.arr = k + d; p.perso = false;
    if (S.perdita > 0 && rnd() < S.perdita / 100) { p.perso = true; p.persoA = k + d / 2; p.motivo = "perso per strada tra " + nomeLink(u, v) + " (disturbo sulla linea)"; }
    sim.volo.push(p);
  }
  function fx(x, y, testo, k) { sim.fx.push({ x: x, y: y, s: testo, fino: k + 1.2 }); }

  /* Un router (o un host) inoltra p, che è appena arrivato al nodo n al tic k. */
  function inoltra(p, n, k) {
    var N = NODI[n];
    if (N.host) {
      var gw = n === "PC" ? "W" : "D";
      if (vicini(n).indexOf(gw) < 0) { scarta(p, n, k, NODI[n].nome + " non riesce a spedire " + descr(p) + ": il collegamento con " + NODI[gw].nome + " è interrotto"); return; }
      parti(p, n, gw, k); return;
    }
    p.ttl -= 1;
    if (p.ttl <= 0) { sim.stat.scaduti++; scarta(p, n, k, "Il router " + N.nome + " abbassa il TTL a 0: butta via " + descr(p) + ".", "⌛"); return; }
    var nota = "";
    if (n === "W") {
      if (p.src === IP_PC) { p.src = IP_CASA; nota = " · NAT: mittente 192.168.1.10 → 203.0.113.45"; }
      else if (p.dst === IP_CASA) { p.dst = IP_PC; nota = " · NAT: destinatario 203.0.113.45 → 192.168.1.10"; }
    }
    var r = rotta(n, p.dst);
    if (!r.scelte.length) { sim.stat.senzaStrada++; scarta(p, n, k, "Il router " + N.nome + " non ha nessuna strada verso " + p.dst + ": butta via " + descr(p)); return; }
    var chiave = n + ">" + (r.dest || p.dst), c = sim.rr[chiave] || 0, v = r.scelte[c % r.scelte.length];
    sim.rr[chiave] = c + 1;
    log(N.nome + ": " + descr(p) + " va a " + p.dst + ", TTL " + p.ttl + " → passa a " + NODI[v].nome + (r.scelte.length > 1 ? " (" + r.scelte.map(function (x) { return NODI[x].nome; }).join(" o ") + ", stessa distanza: li alterna)" : "") + nota);
    parti(p, n, v, k);
  }
  function scarta(p, n, k, testo, segno) {
    log(testo, "male");
    var q = posizione(n); fx(q[0], q[1], segno || "✕", k);
  }

  function arriva(p, n, k) {
    if (n === "S" && !p.ack) {
      var nuovo = !sim.arrivati.hasOwnProperty(p.seq);
      if (nuovo) { sim.arrivati[p.seq] = p.dati; sim.ordine.push(p.seq); log("Server: arriva il pacchetto " + p.seq + " (TTL rimasto " + p.ttl + "). Lo mette al posto " + p.seq + " e manda la conferma.", "bene"); }
      else { sim.stat.doppi++; log("Server: il pacchetto " + p.seq + " ce l'ha già, butta via il doppione. Rimanda però la conferma, perché forse la prima si è persa."); }
      var a = { id: ++sim.id, ack: true, seq: p.seq, src: IP_SRV, dst: IP_CASA, ttl: S.ttl, dati: "" };
      inoltra(a, "S", k);
      return;
    }
    if (n === "PC" && p.ack) {
      if (!sim.confermato[p.seq - 1]) { sim.confermato[p.seq - 1] = true; log("PC: arriva la conferma del pacchetto " + p.seq + ".", "bene"); }
      else log("PC: conferma doppia del pacchetto " + p.seq + ", la ignora.");
      if (sim.confermato.every(Boolean) && !sim.finito) {
        sim.finito = true; sim.va = false;
        log("Fatto: il server ha tutti i " + sim.n + " pezzi e il PC ha tutte le conferme.", "bene");
      }
      return;
    }
    inoltra(p, n, k);
  }

  function spedisci(seq, k) {
    var i = seq - 1, rinvio = sim.tentativi[i] > 0;
    sim.tentativi[i]++; sim.partito[i] = k; sim.stat.spediti++;
    if (rinvio) sim.stat.rinvii++;
    var p = { id: ++sim.id, ack: false, seq: seq, src: IP_PC, dst: IP_SRV, ttl: S.ttl, dati: sim.pezzi[i], rinvio: rinvio };
    log("PC: " + (rinvio ? "nessuna conferma entro " + RTO + " tic, rispedisce il pacchetto " + seq + " (tentativo " + sim.tentativi[i] + ")" : "spedisce il pacchetto " + seq + " di " + sim.n) + ", TTL " + S.ttl + ".", rinvio ? "male" : "");
    inoltra(p, "PC", k);
  }

  function tic(k) {
    sim.fatto = k;
    sim.fx = sim.fx.filter(function (f) { return f.fino > k; });
    var ora = sim.volo.filter(function (p) { return p.arr <= k; });
    sim.volo = sim.volo.filter(function (p) { return p.arr > k; });
    ora.forEach(function (p) {
      if (p.perso) { sim.stat.persi++; log(descr(p).charAt(0).toUpperCase() + descr(p).slice(1) + " è " + p.motivo + ".", "male"); return; }
      arriva(p, p.a, k);
    });
    if (sim.finito || sim.resa) return;
    /* Il PC spedisce un pacchetto per tic: prima i rinvii scaduti, poi i nuovi. */
    for (var i = 0; i < sim.n; i++) {
      if (!sim.confermato[i] && sim.partito[i] !== null && k - sim.partito[i] >= RTO) {
        if (sim.tentativi[i] >= TENTATIVI) {
          sim.resa = true; sim.va = false;
          log("PC: il pacchetto " + (i + 1) + " non è confermato dopo " + TENTATIVI + " tentativi. Il PC rinuncia: la connessione è «scaduta».", "male");
          return;
        }
        spedisci(i + 1, k); return;
      }
    }
    if (sim.prossimo < sim.n) { sim.prossimo++; spedisci(sim.prossimo, k); }
  }

  /* ---------- Disegno ---------- */
  var lay = "largo";
  function posizione(n) { return POS[lay][n]; }
  var strati = {};
  function costruisciMappa() {
    var w = $("mappa").getBoundingClientRect().width || 800;
    lay = w < 560 ? "stretto" : "largo";
    var m = $("mappa"); m.textContent = ""; m.setAttribute("viewBox", POS[lay].box);
    strati.link = sv("g"); strati.nodi = sv("g"); strati.pk = sv("g"); strati.fx = sv("g");
    [strati.link, strati.nodi, strati.pk, strati.fx].forEach(function (g) { m.appendChild(g); });
    LINK.forEach(function (l) {
      var a = posizione(l[0]), b = posizione(l[1]), key = kl(l[0], l[1]);
      var hit = sv("line", { class: "hit", x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
      hit.addEventListener("click", function () { rompi(key); });
      var t = sv("title", {}, (rotti[key] ? "Ripara " : "Interrompi ") + nomeLink(l[0], l[1])); hit.appendChild(t);
      strati.link.appendChild(hit);
      strati.link.appendChild(sv("line", { class: "lk" + (key === "PC-W" ? " wifi" : "") + (rotti[key] ? " rotto" : ""), x1: a[0], y1: a[1], x2: b[0], y2: b[1] }));
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      var ox = -dy / L * 16, oy = dx / L * 16;
      if (rotti[key]) strati.link.appendChild(sv("text", { class: "forbice", x: mx - 7, y: my + 6 }, "✂"));
      else strati.link.appendChild(sv("text", { class: "rit", x: mx + ox - 4, y: my + oy + 4 }, String(l[2])));
    });
    Object.keys(NODI).forEach(function (n) {
      var N = NODI[n], p = posizione(n), g = sv("g");
      if (N.host) g.appendChild(sv("rect", { class: "nodo host", x: p[0] - 38, y: p[1] - 20, width: 76, height: 40, rx: 10 }));
      else g.appendChild(sv("circle", { class: "nodo", cx: p[0], cy: p[1], r: n === "W" ? 30 : 24 }));
      g.appendChild(sv("text", { class: "nome", x: p[0], y: p[1], style: n === "W" ? "font-size:13px" : "" }, N.nome));
      var below = lay === "stretto" && (n === "PC" || n === "W" || n === "A") ? null : true;
      if (N.ip) {
        if (n === "W") {
          var y = p[1] + (lay === "stretto" ? 0 : 46), x = lay === "stretto" ? p[0] + 100 : p[0];
          g.appendChild(sv("text", { class: "ip", x: x, y: y - 7 }, "casa: " + IP_CASA_LAN));
          g.appendChild(sv("text", { class: "ip", x: x, y: y + 7 }, "fuori: " + IP_CASA));
        } else {
          var yy = below ? p[1] + 38 : p[1] + 4, xx = below ? p[0] : p[0] + 100;
          g.appendChild(sv("text", { class: "ip", x: xx, y: yy }, N.ip));
        }
      }
      strati.nodi.appendChild(g);
    });
  }
  function dove(p, t) {
    var a = posizione(p.da), b = posizione(p.a), f = Math.max(0, Math.min(1, (t - p.dep) / (p.arr - p.dep)));
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    var off = 11;
    return [a[0] + dx * f - dy / L * off, a[1] + dy * f + dx / L * off];
  }
  function disegnaPacchetti() {
    var t = sim.t, g = strati.pk, gf = strati.fx;
    g.textContent = ""; gf.textContent = "";
    sim.volo.forEach(function (p) {
      if (p.perso && t >= p.persoA) {
        var q = dove(p, p.persoA);
        gf.appendChild(sv("text", { class: "fx", x: q[0], y: q[1] }, "✕"));
        return;
      }
      var z = dove(p, t), lab = p.ack ? "✓" + p.seq : String(p.seq), w = 12 + lab.length * 8;
      var e = sv("g", { class: "pk" + (p.ack ? " ack" : "") + (p.rinvio ? " rinvio" : ""), transform: "translate(" + z[0].toFixed(1) + " " + z[1].toFixed(1) + ")" });
      e.appendChild(sv("rect", { x: -w / 2, y: -10, width: w, height: 20, rx: 5 }));
      e.appendChild(sv("text", { x: 0, y: 1 }, lab));
      g.appendChild(e);
    });
    sim.fx.forEach(function (f) { if (t < f.fino) gf.appendChild(sv("text", { class: "fx", x: f.x, y: f.y - 34 }, f.s)); });
  }

  function disegnaPannelli() {
    /* stato */
    var st = sim.stat;
    $("stato").textContent = "Tic " + Math.max(0, sim.fatto) + " · spediti " + st.spediti + " (rinvii " + st.rinvii + ") · persi per strada " + st.persi +
      " · TTL scaduto " + st.scaduti + " · senza strada " + st.senzaStrada + " · doppioni " + st.doppi +
      (sim.finito ? " · consegnato!" : sim.resa ? " · il PC ha rinunciato" : "");
    $("vai").textContent = sim.va ? "⏸ Pausa" : "▶ Avvia";
    var chiuso = sim.finito || sim.resa || !sim.n;
    $("vai").disabled = chiuso; $("passo").disabled = chiuso;
    /* server */
    var slot = $("slot"); slot.textContent = "";
    for (var i = 1; i <= sim.n; i++) {
      var ha = sim.arrivati.hasOwnProperty(i);
      slot.appendChild(el("li", { class: ha ? "ok" : "" }, [el("b", { text: String(i) }), ha ? "«" + sim.arrivati[i] + "»" : "…"]));
    }
    $("ordine").textContent = sim.ordine.length ? "Ordine in cui sono arrivati: " + sim.ordine.join(", ") + (sim.ordine.some(function (s, j) { return j > 0 && s < sim.ordine[j - 1]; }) ? " · non è l'ordine di partenza: il numero nell'intestazione serve proprio a rimetterli in fila." : "") : "Al server non è ancora arrivato niente.";
    var testo = "";
    for (var j = 1; j <= sim.n; j++) testo += sim.arrivati.hasOwnProperty(j) ? sim.arrivati[j] : "□".repeat(Array.from(sim.pezzi[j - 1]).length);
    $("ricomposto").textContent = testo;
    /* PC */
    var inv = $("inviati"); inv.textContent = "";
    for (var s = 0; s < sim.n; s++) {
      var c = sim.confermato[s] ? "ok" : sim.partito[s] === null ? "" : (sim.resa ? "ko" : "wait");
      var tx = (s + 1) + ": " + (sim.confermato[s] ? "confermato ✓" : sim.partito[s] === null ? "da spedire" : "aspetta conferma") + (sim.tentativi[s] > 1 ? " · " + sim.tentativi[s] + " tentativi" : "");
      inv.appendChild(el("li", { class: c, text: tx }));
    }
    /* in volo */
    var tb = $("volo"); tb.textContent = "";
    tb.appendChild(el("tr", {}, ["N°", "Tipo", "Da (IP)", "A (IP)", "TTL", "Dove", "Contenuto"].map(function (h) { return el("th", { scope: "col", text: h }); })));
    var vis = sim.volo.filter(function (p) { return !(p.perso && sim.fatto >= p.persoA); });
    if (!vis.length) tb.appendChild(el("tr", {}, [el("td", { colspan: "7", class: "muted", text: sim.fatto < 0 ? "Premi Avvia o Un passo per far partire il primo pacchetto." : "Nessun pacchetto in viaggio in questo momento." })]));
    vis.forEach(function (p) {
      tb.appendChild(el("tr", {}, [
        el("td", { class: "m", text: String(p.seq) }), el("td", { text: p.ack ? "conferma" : p.rinvio ? "dati (rinvio)" : "dati" }),
        el("td", { class: "m", text: p.src }), el("td", { class: "m", text: p.dst }), el("td", { class: "m", text: String(p.ttl) }),
        el("td", { text: nomeLink(p.da, p.a).replace("–", " → ") }), el("td", { class: "pre", text: p.ack ? "(nessuno)" : "«" + p.dati + "»" })
      ]));
    });
    /* diario */
    var di = $("diario"); di.textContent = "";
    if (!sim.diario.length) di.appendChild(el("li", { class: "muted", text: "Qui compare tutto quello che succede, dal più recente." }));
    sim.diario.forEach(function (d) { di.appendChild(el("li", { class: d[2] }, [el("span", { class: "tc", text: "tic " + d[0] }), d[1]])); });
  }

  function disegnaTabelle() {
    var box = $("tabelle"); box.textContent = "";
    ROUTER.forEach(function (r) {
      var righe = [];
      if (r === "W") {
        var a = rotta("W", IP_PC), b = rotta("W", IP_SRV);
        righe.push(["192.168.1.0/24 (la rete di casa)", a.scelte.length ? "consegna diretta al PC" : "nessuna strada", ""]);
        righe.push(["tutto il resto (0.0.0.0/0, la strada predefinita)", b.scelte.length ? "A" : "nessuna strada", b.scelte.length ? "" : ""]);
      } else {
        [[IP_SRV, "198.51.100.0/24 (il server)"], [IP_CASA, "203.0.113.0/24 (la casa)"]].forEach(function (x) {
          var q = rotta(r, x[0]);
          righe.push([x[1], q.scelte.length ? q.scelte.map(function (m) { return NODI[m].nome; }).join(" o ") : "nessuna strada", q.scelte.length ? String(q.salti) : "–"]);
        });
      }
      var t = el("table", {}, [el("tr", {}, [el("th", { text: "Destinazione" }), el("th", { text: "Prossimo salto" }), el("th", { text: "Salti" })])]);
      righe.forEach(function (x) { t.appendChild(el("tr", {}, [el("td", { text: x[0] }), el("td", { class: "m" + (x[1] === "nessuna strada" ? " no" : ""), text: x[1] }), el("td", { class: "m", text: x[2] })])); });
      box.appendChild(el("div", { class: "rt" }, [el("h3", { text: r === "W" ? "Router Wi-Fi di casa" : "Router " + r }), t]));
    });
    box.appendChild(el("p", { class: "small muted", style: "grid-column:1/-1;margin:0", text: "«Salti» = quanti collegamenti mancano alla destinazione per la strada più corta. Quando due vicini sono alla stessa distanza, qui il router li usa a turno." }));
  }

  function disegnaLink() {
    chips($("link"), LINK.map(function (l) { var k = kl(l[0], l[1]); return [k, (rotti[k] ? "✂ " : "") + nomeLink(l[0], l[1]) + (rotti[k] ? " interrotto" : "")]; }),
      function () { return null; }, rompi);
    Array.prototype.forEach.call($("link").children, function (b, i) { b.setAttribute("aria-pressed", String(!!rotti[kl(LINK[i][0], LINK[i][1])])); });
    if (Object.keys(rotti).length) {
      var r = el("button", { class: "chip", type: "button", text: "ripara tutto" });
      r.onclick = function () { rotti = {}; dopoLink(); log("Tutti i collegamenti riparati."); disegnaPannelli(); };
      $("link").appendChild(r);
    }
  }
  function rompi(key) {
    var p = key.split("-");
    if (rotti[key]) { delete rotti[key]; log("Collegamento " + nomeLink(p[0], p[1]) + " riparato: le tabelle si aggiornano.", "bene"); }
    else {
      rotti[key] = true;
      log("Collegamento " + nomeLink(p[0], p[1]) + " interrotto: le tabelle si aggiornano.", "male");
      sim.volo.forEach(function (q) {
        if (kl(q.da, q.a) === key && !(q.perso && sim.t >= q.persoA)) { q.perso = true; q.persoA = Math.max(q.dep, sim.t); q.motivo = "andato perso: il collegamento " + nomeLink(p[0], p[1]) + " si è interrotto mentre ci passava"; }
      });
    }
    dopoLink(); disegnaPannelli();
  }
  function dopoLink() { costruisciMappa(); disegnaPacchetti(); disegnaTabelle(); disegnaLink(); }

  /* ---------- Orologio ---------- */
  var ultimo = 0;
  function frame(ora) {
    var dt = ultimo ? Math.min(ora - ultimo, 100) : 0; ultimo = ora;
    var target = sim.va ? Infinity : sim.mira;
    if (sim.t < target) {
      var t2 = Math.min(target, sim.t + dt / S.vel), cambiato = false;
      while (sim.fatto < Math.floor(t2) && !sim.finito && !sim.resa) { tic(sim.fatto + 1); cambiato = true; }
      sim.t = (sim.finito || sim.resa) ? sim.fatto : t2;
      if (sim.finito || sim.resa) sim.mira = sim.fatto;
      disegnaPacchetti();
      if (cambiato) disegnaPannelli();
    }
    requestAnimationFrame(frame);
  }
  function avviaSeServe() { if (sim.fatto < 0) { tic(0); sim.t = 0; sim.mira = 0; disegnaPacchetti(); disegnaPannelli(); } }
  $("vai").onclick = function () {
    if (!sim.n) return;
    if (sim.va) { sim.va = false; sim.mira = sim.fatto + 1; }
    else { avviaSeServe(); sim.va = true; }
    disegnaPannelli();
  };
  $("passo").onclick = function () {
    if (!sim.n) return;
    sim.va = false;
    if (sim.fatto < 0) { avviaSeServe(); return; }
    sim.mira = Math.max(sim.mira, Math.floor(sim.t)) + 1;
    disegnaPannelli();
  };
  $("daccapo").onclick = function () { ricomincia(); };

  function ricomincia() { nuova(); disegnaPezzi(); disegnaPacchetti(); disegnaPannelli(); }

  function disegnaPezzi() {
    var p = sim.pezzi, box = $("pezzi"); box.textContent = "";
    var nc = Array.from($("testo").value).length;
    $("divisione").textContent = nc ? nc + " caratteri ÷ " + S.taglia + " per pacchetto = " + p.length + " pacchett" + (p.length === 1 ? "o" : "i") + (nc % S.taglia ? " (l'ultimo è più corto)" : "") + "." : "Scrivi un messaggio per cominciare.";
    p.forEach(function (x, i) { box.appendChild(el("li", {}, [el("b", { text: String(i + 1) }), "«" + x + "»"])); });
  }

  function disegnaScelte() {
    chips($("taglia"), [[4, "4"], [8, "8"], [16, "16"], [32, "32"]], function () { return S.taglia; }, function (v) { S.taglia = v; disegnaScelte(); ricomincia(); });
    chips($("velocita"), [[1200, "lenta"], [650, "normale"], [280, "veloce"]], function () { return S.vel; }, function (v) { S.vel = v; disegnaScelte(); });
    chips($("perdita"), [[0, "mai"], [2, "2%"], [5, "5%"], [10, "10%"]], function () { return S.perdita; }, function (v) { S.perdita = v; disegnaScelte(); });
    chips($("ttl"), [[64, "64"], [5, "5"], [4, "4"]], function () { return S.ttl; }, function (v) { S.ttl = v; disegnaScelte(); });
  }
  $("testo").addEventListener("input", ricomincia);
  $("seme").addEventListener("input", function () {
    var v = Math.floor(Number($("seme").value));
    if (v >= 1 && v <= 9999) { S.seme = v; ricomincia(); log("Nuovo seme del caso: " + v + ". Si riparte da capo."); disegnaPannelli(); }
  });

  var largo = null;
  window.addEventListener("resize", function () {
    var w = $("mappa").getBoundingClientRect().width, l = w < 560 ? "stretto" : "largo";
    if (l !== largo) { largo = l; costruisciMappa(); disegnaPacchetti(); }
  });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Premi «Un passo» più volte e segui il pacchetto 1 nella tabella «Pacchetti in viaggio». Che cosa succede al TTL e al mittente?",
      "Il TTL parte da 64 e scende di 1 a ogni router: Wi-Fi, A, poi B o C, poi D. Al server arriva con 60. Il mittente invece cambia una volta sola, nel router di casa: il NAT sostituisce l'indirizzo privato 192.168.1.10 con quello pubblico 203.0.113.45, perché gli indirizzi 192.168.x.x valgono solo dentro casa e su internet non saprebbero tornare indietro."],
    ["Guarda in che ordine arrivano i pacchetti al server. Perché non arrivano 1, 2, 3, 4?",
      "Il router A ha due strade lunghe uguale in salti (via B o via C) e le usa a turno. Ma i collegamenti via B sono più lenti (2 tic invece di 1): i pacchetti dispari, che vanno da B, arrivano dopo i pari. Il numero nell'intestazione permette al server di rimetterli in fila. I router veri di solito tengono sulla stessa strada i pacchetti di una stessa conversazione, proprio per non mescolarli; qui li alterniamo per farti vedere che ogni pacchetto viaggia da solo."],
    ["Mentre i pacchetti viaggiano, interrompi il collegamento A–C. Poi guarda la tabella del router A.",
      "Un pacchetto che era proprio su A–C si perde. Da quel momento A ha una sola strada verso il server, via B: le tabelle si aggiornano e i pacchetti nuovi non provano più la strada rotta. Il pacchetto perso non riceve conferma, quindi dopo 16 tic il PC lo rispedisce. È l'idea con cui è nata internet: una rete a maglia, con più strade, che continua a funzionare anche se un collegamento cade."],
    ["Interrompi A–B e C–D insieme. Che strada resta?",
      "Resta A → C → E → D: un salto in più, ma il messaggio arriva lo stesso. Guarda le tabelle: il router C ora manda verso il server attraverso E. Se poi interrompi anche E–D, il server diventa irraggiungibile: i router scrivono «nessuna strada», buttano via i pacchetti, e alla fine il PC rinuncia. Ripara un collegamento in tempo e il messaggio riparte."],
    ["Metti «Disturbo su ogni collegamento» al 5% e avvia. Poi ricomincia con lo stesso seme.",
      "Su ogni collegamento un pacchetto su 20, in media, si perde. Sembra poco, ma un pacchetto attraversa 5 collegamenti per andare e la conferma altri 5 per tornare: le occasioni di perdersi si sommano. Alcuni pacchetti (✕ rossa) spariscono per strada, come succede con un Wi-Fi disturbato. Il server non sa che esistevano, ma il PC sì: non riceve la conferma e dopo 16 tic li rispedisce. A volte si perde la conferma invece del pacchetto: allora il server riceve un doppione e lo butta via. Con lo stesso seme le perdite cadono sempre negli stessi punti, così puoi rivedere la stessa scena; cambia il seme per un'altra sequenza."],
    ["Porta il TTL di partenza a 4 e avvia.",
      "Ogni pacchetto deve attraversare 4 router (Wi-Fi, A, B o C, D). Il router D abbassa il TTL a 0 e lo butta via (⌛): non arriva niente, e alla fine il PC rinuncia. Con TTL 5 arriva con 1. Il TTL serve a eliminare i pacchetti che per un errore nelle tabelle girerebbero in tondo per sempre. Il comando ping mostra il TTL delle risposte: nell'esempio della lezione il gateway risponde con TTL=64, cioè la risposta è partita da 64 e non ha attraversato nessun altro router."],
    ["Cambia i caratteri per pacchetto da 4 a 32 con lo stesso messaggio.",
      "Pezzi piccoli: tanti pacchetti, e ognuno porta la sua intestazione (indirizzi, numero, TTL), che è spazio usato non per il messaggio. Pezzi grandi: pochi pacchetti, ma se se ne perde uno si rispedisce un pezzo grosso. Le reti via cavo usano pacchetti fino a circa 1500 byte di dati: una foto da 3 MB diventa circa 2000 pacchetti."],
    ["Interrompi il collegamento Wi-Fi tra il PC e il router di casa, poi avvia.",
      "Il PC non riesce nemmeno a far uscire i pacchetti: tutti gli altri router possono essere perfetti, ma il primo passo manca. Le tabelle del router di casa dicono «nessuna strada» verso la rete di casa. È il caso del «Wi-Fi c'è ma internet no» al contrario: qui internet funziona, ma tu non ci arrivi."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  nuova(); disegnaScelte(); disegnaPezzi(); costruisciMappa(); largo = lay; disegnaTabelle(); disegnaLink(); disegnaPacchetti(); disegnaPannelli();
  requestAnimationFrame(frame);
})();
