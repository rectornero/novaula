/* Il quartiere delle reti (Laboratorio Novaula). Nessuna rete vera, nessun salvataggio: solo conti sui bit. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  var classe = new URLSearchParams(location.search).get("classe");
  if (classe && /^[a-z0-9]{1,4}$/.test(classe)) $("indietro").href = "./?classe=" + classe;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function fmt(n) { return Number(n).toLocaleString("it-IT"); }

  /* ---------- Bit e indirizzi (interi senza segno a 32 bit) ---------- */
  function maschera(p) { return p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0; }
  function testo(x) { return [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join("."); }
  function bin8(n) { var s = n.toString(2); while (s.length < 8) s = "0" + s; return s; }
  function binario(x) { return [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].map(bin8).join("."); }
  function leggiIP(t) {
    t = t.trim();
    var m = t.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!m) return { err: "Un indirizzo IPv4 sono quattro numeri separati da punti, per esempio 192.168.1.10." };
    var v = 0;
    for (var i = 1; i <= 4; i++) {
      var n = Number(m[i]);
      if (n > 255) return { err: "Ogni numero va da 0 a 255, perché è un byte (8 bit): " + n + " non ci sta." };
      v = v * 256 + n;
    }
    return { v: v };
  }
  function leggiMaschera(t) {
    t = t.trim();
    var c = t.match(/^\/?(\d{1,2})$/);
    if (c) { var p = Number(c[1]); return p <= 32 ? { p: p } : { err: "Il prefisso va da /0 a /32: i bit sono 32." }; }
    var r = leggiIP(t);
    if (r.err) return { err: "La maschera si scrive come un indirizzo (255.255.255.0) oppure come prefisso (/24)." };
    var inv = (~r.v) >>> 0;
    if ((inv & (inv + 1)) !== 0) return { err: "Questa non è una maschera valida: in binario è " + binario(r.v) + ". Una maschera ha tutti gli 1 a sinistra e tutti gli 0 a destra, senza buchi, perché la rete è un pezzo unico all'inizio dell'indirizzo." };
    var p2 = 0; for (var i = 31; i >= 0; i--) { if ((r.v >>> i) & 1) p2++; else break; }
    return { p: p2 };
  }
  function host(p) { return p === 32 ? 1 : p === 31 ? 2 : Math.pow(2, 32 - p) - 2; }

  var SPECIALI = [
    ["0.0.0.0", 8, "«Questa rete»", "Usati da un computer che non ha ancora un indirizzo, per esempio mentre lo chiede al DHCP (il servizio che assegna gli indirizzi). 0.0.0.0 vuol dire «nessun indirizzo» o «tutti gli indirizzi»."],
    ["10.0.0.0", 8, "Privato", "Uno dei tre blocchi privati (RFC 1918): si usano solo dentro le reti locali e si ripetono in milioni di case, scuole e aziende. Su Internet non viaggiano: il router li scambia con il suo indirizzo pubblico (NAT)."],
    ["100.64.0.0", 10, "Condiviso dai provider (CGNAT)", "Il provider li usa tra il tuo router e Internet quando non ha abbastanza indirizzi pubblici: così molti clienti escono con lo stesso indirizzo pubblico. Succede spesso con 4G e 5G."],
    ["127.0.0.0", 8, "Loopback", "Il computer stesso: un pacchetto mandato a 127.0.0.1 (localhost) non esce mai dalla scheda di rete. Si usa per provare i programmi sul proprio PC."],
    ["169.254.0.0", 16, "Link-local", "Un computer se lo dà da solo quando il DHCP non risponde. Se vedi 169.254.x.x in ipconfig, di solito la rete non funziona come dovrebbe."],
    ["172.16.0.0", 12, "Privato", "Il secondo blocco privato: da 172.16.0.0 a 172.31.255.255. Attenzione: 172.32.0.1 è già pubblico."],
    ["192.0.2.0", 24, "Documentazione", "Riservati agli esempi nei libri e nei manuali (TEST-NET-1): su Internet non portano a nessuno."],
    ["192.168.0.0", 16, "Privato", "Il blocco privato più usato nelle case: il router di solito è 192.168.0.1 o 192.168.1.1. Attenzione: 192.169.1.1 è pubblico."],
    ["198.51.100.0", 24, "Documentazione", "Riservati agli esempi (TEST-NET-2): su Internet non portano a nessuno."],
    ["203.0.113.0", 24, "Documentazione", "Riservati agli esempi (TEST-NET-3): su Internet non portano a nessuno."],
    ["224.0.0.0", 4, "Multicast", "Indirizzi di gruppo: un pacchetto mandato qui arriva a tutti i dispositivi iscritti al gruppo (per esempio un flusso video in una rete aziendale). La vecchia «classe D»."],
    ["240.0.0.0", 4, "Riservato", "Tenuti da parte «per il futuro» fin dagli anni '80 e mai usati su Internet. La vecchia «classe E»."],
    ["255.255.255.255", 32, "Broadcast limitato", "Arriva a tutti i dispositivi della rete locale, senza passare dal router. Lo usa per esempio chi chiede un indirizzo al DHCP."]
  ].map(function (s) { return { net: leggiIP(s[0]).v, p: s[1], nome: s[2], spiega: s[3], testo: s[0] + "/" + s[1] }; });
  function tipo(ip) {
    var best = null;
    SPECIALI.forEach(function (s) { if (((ip & maschera(s.p)) >>> 0) === s.net && (!best || s.p > best.p)) best = s; });
    return best;
  }

  /* ---------- Stato ---------- */
  var S = { ip: leggiIP("192.168.1.10").v, p: 24 };
  function say(t, warn) { $("msg").textContent = t || ""; $("msg").className = "msg" + (warn ? " warn" : ""); }

  function disegnaBit() {
    var box = $("bits"); box.textContent = "";
    var m = maschera(S.p), net = (S.ip & m) >>> 0;
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", "Indirizzo " + binario(S.ip) + ", maschera " + binario(m) + ", rete " + binario(net) + ". I primi " + S.p + " bit sono di rete.");
    for (var h = 0; h < 2; h++) {
      var half = el("div", { class: "half" });
      half.appendChild(el("div", { class: "labs", "aria-hidden": "true" }, [el("span"), el("span", { text: "IP" }), el("span", { text: "mask" }), el("span", { text: "AND" }), el("span", { text: "rete" })]));
      for (var o = h * 2; o < h * 2 + 2; o++) {
        var sh = 24 - 8 * o, ob = (S.ip >>> sh) & 255, mb = (m >>> sh) & 255, nb = (net >>> sh) & 255;
        var oc = el("div", { class: "oct" });
        oc.appendChild(el("div", { class: "dec", text: String(ob) }));
        var rows = [[ob, true], [mb, false], [nb, false]];
        rows.forEach(function (r, ri) {
          for (var j = 0; j < 8; j++) {
            var i = o * 8 + j, bit = (r[0] >>> (7 - j)) & 1, cls = "b " + (i < S.p ? "net" : "host");
            if (r[1]) {
              var b = el("button", { type: "button", class: cls, tabindex: "-1", "aria-hidden": "true", text: String(bit) });
              b.onclick = (function (pos) { return function () { S.ip = (S.ip ^ (1 << (31 - pos))) >>> 0; say("Hai cambiato il bit numero " + (pos + 1) + " da sinistra: è nella parte " + (pos < S.p ? "di rete, quindi ora sei in un'altra rete." : "host, quindi sei ancora nella stessa rete ma su un altro dispositivo.")); disegna(); }; })(i);
              oc.appendChild(b);
            } else oc.appendChild(el("span", { class: cls, text: String(bit) }));
          }
        });
        oc.appendChild(el("div", { class: "dec", text: String(nb) }));
        half.appendChild(oc);
      }
      box.appendChild(half);
    }
  }

  function val(k, v, w) { return el("div", { class: "val" }, [el("div", { class: "k", text: k }), el("div", { class: "v", text: v }), w ? el("div", { class: "w", text: w }) : null]); }

  function disegnaRisultati() {
    var box = $("risultati"); box.textContent = "";
    var p = S.p, m = maschera(p), net = (S.ip & m) >>> 0, bc = (net | (~m >>> 0)) >>> 0, hb = 32 - p;
    var tot = Math.pow(2, hb), primo, ultimo;
    if (p <= 30) { primo = net + 1; ultimo = bc - 1; } else { primo = net; ultimo = bc; }
    box.appendChild(val("Indirizzo di rete (AND)", testo(net) + "/" + p, p === 32 ? "Con /32 la «rete» è un solo indirizzo." : "Tutti i bit host a 0: è il nome della rete e non si dà a nessun dispositivo."));
    box.appendChild(val("Broadcast", testo(bc), p >= 31 ? "Con /" + p + " non c'è un indirizzo di broadcast." : "Tutti i bit host a 1: un pacchetto mandato qui arriva a tutti gli host della rete."));
    box.appendChild(val("Primo host", testo(primo), p === 31 ? "Con /31 si usano tutti e due gli indirizzi: è il caso dei collegamenti punto-punto tra due router." : null));
    box.appendChild(val("Ultimo host", testo(ultimo)));
    box.appendChild(val("Host utilizzabili", fmt(host(p)), p <= 30 ? "2" + supN(hb) + " = " + fmt(tot) + " indirizzi, meno 2 (rete e broadcast)." : p === 31 ? "2 indirizzi, nessuno tolto." : "Un solo indirizzo: indica un singolo host."));
    box.appendChild(val("Maschera", testo(m), binario(m)));
    if (p % 8 && p < 32) {
      var o = Math.floor(p / 8), mo = (m >>> (24 - 8 * o)) & 255;
      box.appendChild(val("Regola pratica: il blocco", String(256 - mo), "256 − " + mo + " = " + (256 - mo) + ": nel " + (o + 1) + "° ottetto le reti partono da multipli di " + (256 - mo) + " (0, " + (256 - mo) + ", " + 2 * (256 - mo) + "…)."));
    }
    var f = S.ip >>> 24, cl = f < 128 ? ["A", "/8"] : f < 192 ? ["B", "/16"] : f < 224 ? ["C", "/24"] : f < 240 ? ["D", "multicast"] : ["E", "riservata"];
    box.appendChild(val("Classe storica", cl[0] + " (" + cl[1] + ")", "Fino al 1993 la maschera dipendeva dal primo numero: classe A, B o C. Oggi si sceglie il prefisso libero (CIDR), ma i nomi si sentono ancora."));
    var dove = $("dove");
    if (p >= 31) dove.textContent = "Con /" + p + " ogni indirizzo è un host.";
    else if (S.ip === net) dove.textContent = "Attenzione: " + testo(S.ip) + " è proprio l'indirizzo di rete, non si può dare a un computer. Gli host vanno da " + testo(primo) + " a " + testo(ultimo) + ".";
    else if (S.ip === bc) dove.textContent = "Attenzione: " + testo(S.ip) + " è il broadcast di questa rete, non si può dare a un computer.";
    else dove.textContent = testo(S.ip) + " è l'host numero " + fmt(S.ip - net) + " della rete " + testo(net) + "/" + p + ": nella parte host c'è " + fmt(S.ip - net) + " in binario.";
  }
  function supN(n) { var M = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" }; return String(n).split("").map(function (c) { return M[c]; }).join(""); }

  function disegnaTipo() {
    var t = tipo(S.ip), box = $("tipo"); box.textContent = "";
    if (t) box.appendChild(el("div", null, [el("b", { text: t.nome }), el("span", { class: "small muted", text: " · blocco " + t.testo }), el("p", { style: "margin:4px 0 0", text: t.spiega })]));
    else box.appendChild(el("div", null, [el("b", { text: "Pubblico" }), el("p", { style: "margin:4px 0 0", text: "Non sta in nessun blocco speciale: è un indirizzo di Internet, unico al mondo, assegnato a un provider o a un'azienda. I router di Internet sanno come raggiungerlo." })]));
    var tb = $("speciali"); tb.textContent = "";
    tb.appendChild(el("tr", null, [el("th", { text: "blocco" }), el("th", { text: "tipo" }), el("th", { text: "a che cosa serve" })]));
    SPECIALI.forEach(function (s) { tb.appendChild(el("tr", { class: s === t ? "hi" : "" }, [el("td", { text: s.testo }), el("td", { text: s.nome }), el("td", { class: "txt", text: s.spiega })])); });
  }

  function disegnaSottoreti() {
    var tb = $("sottoreti"), msg = $("div-msg"); tb.textContent = "";
    var N = Math.floor(Number($("quante").value));
    var cc = $("quante-c"); cc.textContent = "";
    [2, 3, 4, 8, 16].forEach(function (v) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(N === v), text: String(v) });
      b.onclick = function () { $("quante").value = String(v); disegnaSottoreti(); };
      cc.appendChild(b);
    });
    if (!(N >= 1 && N <= 1024)) { msg.textContent = "Scrivi un numero da 1 a 1024."; return; }
    var p = S.p, net = (S.ip & maschera(p)) >>> 0, k = 0;
    while (Math.pow(2, k) < N) k++;
    var np = p + k, M = Math.pow(2, k);
    if (np > 32) { msg.textContent = "Non ci stanno: la rete " + testo(net) + "/" + p + " ha solo " + (32 - p) + " bit host, e per " + N + " sottoreti ne servirebbero " + k + ". Prova un prefisso più corto (una rete più grande)."; return; }
    var t = "Rete di partenza " + testo(net) + "/" + p + ". ";
    t += k === 0 ? "Con una sola sottorete non si prende in prestito nessun bit." : "Servono " + k + (k === 1 ? " bit preso" : " bit presi") + " in prestito, perché 2" + supN(k) + " = " + M + (M > N ? " è la prima potenza di 2 che arriva ad almeno " + N + ": ne avanzano " + (M - N) + ", libere per il futuro." : ".");
    t += " Nuovo prefisso /" + np + " (maschera " + testo(maschera(np)) + "): ogni sottorete ha " + fmt(Math.pow(2, 32 - np)) + " indirizzi e " + fmt(host(np)) + (host(np) === 1 ? " host." : " host.");
    if (np >= 31 && k > 0) t += " Sottoreti così piccole servono solo per collegamenti speciali.";
    msg.textContent = t;
    tb.appendChild(el("tr", null, [el("th", { text: "#" }), el("th", { text: "rete" }), el("th", { text: "primo host" }), el("th", { text: "ultimo host" }), el("th", { text: "broadcast" }), el("th", { text: "host" })]));
    var passo = Math.pow(2, 32 - np), most = Math.min(M, 64);
    for (var i = 0; i < most; i++) {
      var a = net + i * passo, b = a + passo - 1, mine = S.ip >= a && S.ip <= b;
      tb.appendChild(el("tr", { class: mine ? "hi" : "" }, [el("td", { text: String(i + 1) }), el("td", { text: testo(a) + "/" + np }),
        el("td", { text: testo(np <= 30 ? a + 1 : a) }), el("td", { text: testo(np <= 30 ? b - 1 : b) }), el("td", { text: np <= 30 ? testo(b) : "—" }), el("td", { text: fmt(host(np)) })]));
    }
    if (M > most) tb.appendChild(el("tr", null, [el("td", { colspan: "6", text: "… e altre " + fmt(M - most) + " sottoreti, tutte uguali, una ogni " + fmt(passo) + " indirizzi." })]));
  }

  function disegnaStessa() {
    var A = leggiIP($("a1").value), B = leggiIP($("a2").value), p = Math.floor(Number($("ap").value));
    $("a1").classList.toggle("bad", !!A.err); $("a2").classList.toggle("bad", !!B.err);
    var okp = $("ap").value !== "" && p >= 0 && p <= 32; $("ap").classList.toggle("bad", !okp);
    var e = $("esito"), box = $("and");
    if (A.err || B.err || !okp) { box.textContent = ""; e.textContent = A.err || B.err || "Il prefisso va da 0 a 32."; return; }
    var m = maschera(p), na = (A.v & m) >>> 0, nb = (B.v & m) >>> 0;
    var w = function (lab, x) { return lab + " = " + testo(x) + "\n" + binario(x); };
    box.textContent = [w("A", A.v), w("maschera", m), w("A AND maschera", na), "", w("B", B.v), w("maschera", m), w("B AND maschera", nb)].join("\n");
    e.textContent = na === nb
      ? "Gli AND sono uguali (" + testo(na) + "/" + p + "): A e B sono nella stessa rete. Il pacchetto va direttamente da A a B, attraverso lo switch."
      : "Gli AND sono diversi (" + testo(na) + " e " + testo(nb) + "): A e B sono in reti diverse. A consegna il pacchetto al suo gateway, il router, che lo inoltra verso la rete di B.";
  }

  function disegna(skip) {
    if (skip !== "ip") { $("ip").value = testo(S.ip); $("ip").classList.remove("bad"); }
    if (skip !== "mask") { $("mask").value = testo(maschera(S.p)); $("mask").classList.remove("bad"); }
    $("pre").value = String(S.p); $("pre-v").textContent = "/" + S.p;
    var cc = $("comuni"); cc.textContent = "";
    [8, 16, 24, 26, 28, 30].forEach(function (v) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(S.p === v), text: "/" + v });
      b.onclick = function () { S.p = v; say(""); disegna(); };
      cc.appendChild(b);
    });
    disegnaBit(); disegnaRisultati(); disegnaTipo(); disegnaSottoreti();
  }

  $("ip").addEventListener("input", function () {
    var t = $("ip").value, pz = t.split("/"), r = leggiIP(pz[0]);
    if (r.err) { $("ip").classList.add("bad"); say(r.err, true); return; }
    if (pz.length === 2) {
      var mm = leggiMaschera(pz[1]);
      if (mm.err || pz[1] === "") { $("ip").classList.add("bad"); say(mm.err || "Dopo la barra scrivi il prefisso, da 0 a 32.", true); return; }
      S.p = mm.p;
    }
    $("ip").classList.remove("bad"); say(""); S.ip = r.v; disegna("ip");
  });
  $("ip").addEventListener("blur", function () { $("ip").value = testo(S.ip); $("ip").classList.remove("bad"); });
  $("mask").addEventListener("input", function () {
    var r = leggiMaschera($("mask").value);
    if (r.err) { $("mask").classList.add("bad"); say(r.err, true); return; }
    $("mask").classList.remove("bad"); say(""); S.p = r.p; disegna("mask");
  });
  $("mask").addEventListener("blur", function () { $("mask").value = testo(maschera(S.p)); $("mask").classList.remove("bad"); });
  $("pre").addEventListener("input", function () { S.p = Number($("pre").value); say(""); disegna(); });
  $("quante").addEventListener("input", disegnaSottoreti);
  ["a1", "a2", "ap"].forEach(function (id) { $(id).addEventListener("input", disegnaStessa); });

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Con 192.168.1.10 sposta il prefisso da /24 a /26. Che cosa cambia nella rete, nel broadcast e negli host?",
      "La rete resta 192.168.1.0, ma il broadcast scende a 192.168.1.63 e gli host passano da 254 a 62. Con /26 la parte host ha 6 bit: 2⁶ = 64 indirizzi, meno rete e broadcast. Due bit sono passati dalla parte host a quella di rete."],
    ["Scrivi 192.168.10.0/24 nella casella dell'indirizzo e dividi la rete in 4 sottoreti.",
      "Servono 2 bit presi in prestito (2² = 4): il nuovo prefisso è /26 e le sottoreti partono da .0, .64, .128 e .192, ognuna con 62 host. È l'esempio dei quattro laboratori della scuola. Il broadcast di ogni sottorete è il numero prima della rete successiva."],
    ["Chiedi 3 sottoreti invece di 4. Perché la tabella ne mostra comunque 4?",
      "I bit vanno a coppie di potenze: 1 bit dà 2 sottoreti (poche), 2 bit ne danno 4. Non esiste «un bit e mezzo». La quarta sottorete resta libera, utile se un giorno arriva un nuovo laboratorio."],
    ["Confronta 172.16.5.4 e 172.32.0.1 nella scheda «Che tipo di indirizzo è».",
      "Il primo è privato, il secondo è pubblico. Il blocco privato 172.16.0.0/12 va da 172.16 a 172.31: il /12 vuol dire che solo i primi 4 bit del secondo numero sono fissi (0001), quindi 16–31 sì, 32 no. È un tranello classico, come 192.169.1.1, che è pubblico."],
    ["Nella scheda «Stessa rete?» confronta 192.168.1.10 e 192.168.1.200 con /24, poi cambia il prefisso in 25.",
      "Con /24 gli AND sono uguali (192.168.1.0): stessa rete. Con /25 il bit di peso 128 dell'ultimo numero entra nella parte di rete: 10 ha quel bit a 0, 200 ce l'ha a 1. Gli AND diventano 192.168.1.0 e 192.168.1.128: reti diverse, serve il router."],
    ["Scrivi come maschera 255.255.0.255. Perché non la accetta?",
      "In binario ha degli 1, poi degli 0, poi di nuovo degli 1. Una maschera deve avere tutti gli 1 a sinistra: la rete è un pezzo unico all'inizio dell'indirizzo, come il nome della via che viene prima del numero civico. Per questo la si può scrivere anche solo contando gli 1, cioè con il prefisso."],
    ["Porta il prefisso a /31 e poi a /32. Che cosa succede a broadcast e host?",
      "Con /32 la rete è un solo indirizzo: indica un singolo computer, e si usa per esempio nelle regole dei firewall. Con /31 ci sono due indirizzi e non si sprecano per rete e broadcast: si usano tutti e due nei collegamenti tra due soli router (punto-punto)."],
    ["Tocca il primo bit (il più a sinistra) dell'indirizzo, poi l'ultimo. Che cosa cambia nei due casi?",
      "Il primo bit vale 128 nel primo numero: lo cambi e sei in tutt'altra rete, magari di un'altra classe o di un altro tipo. L'ultimo vale 1 nell'ultimo numero ed è nella parte host: resti nella stessa rete, su un altro dispositivo. È la differenza tra cambiare via e cambiare numero civico."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  disegna(); disegnaStessa();
})();
