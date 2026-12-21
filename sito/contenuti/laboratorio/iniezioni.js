/* Il laboratorio delle iniezioni (Laboratorio Novaula). Nessuna rete, nessun salvataggio.
   Tutto è SIMULATO: il testo dello studente non diventa mai SQL vero né HTML vero. Un piccolo
   interprete scritto qui legge la query e il commento e descrive che cosa succederebbe.
   Il testo dello studente entra nella pagina solo con textContent / createTextNode. */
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
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function chips(box, list, get, set) {
    box.textContent = "";
    list.forEach(function (o) {
      var b = el("button", { class: "chip", type: "button", "aria-pressed": String(get() === o[0]), text: o[1] });
      b.onclick = function () { set(o[0]); };
      box.appendChild(b);
    });
  }

  /* =====================================================================
     PARTE 1 · Un database finto con un interprete SQL giocattolo
     Capisce solo: SELECT * FROM utenti WHERE <condizione> [; altro]
     con =, <>, !=, <, >, <=, >=, LIKE, AND, OR, NOT, parentesi, testi '…', numeri,
     commenti -- e quelli tra barra-asterisco e asterisco-barra.
     ===================================================================== */
  var UTENTI = [
    { id: 1, nome: "admin", password: "Zq9!rT4p#k", ruolo: "amministratore" },
    { id: 2, nome: "luca", password: "gatto77", ruolo: "studente" },
    { id: 3, nome: "sara", password: "Mare#2026", ruolo: "studente" },
    { id: 4, nome: "d'amico", password: "Sole2026", ruolo: "docente" }
  ];
  var COLONNE = ["id", "nome", "password", "ruolo"];
  var KW = ["SELECT", "FROM", "WHERE", "AND", "OR", "NOT", "UNION", "DROP", "TABLE", "DELETE", "INSERT", "UPDATE", "INTO",
    "VALUES", "SET", "LIKE", "NULL", "TRUE", "FALSE", "ORDER", "BY", "LIMIT", "IS"];

  function Errore(msg) { this.msg = msg; }
  function tokenizza(q) {
    var toks = [], commenti = [], i = 0, n = q.length;
    while (i < n) {
      var c = q[i];
      if (/\s/.test(c)) { i++; continue; }
      if (q.substr(i, 2) === "--") { var j = q.indexOf("\n", i); var e = j < 0 ? n : j; commenti.push([i, e]); i = e; continue; }
      if (q.substr(i, 2) === "/*") { var k = q.indexOf("*/", i + 2); var e2 = k < 0 ? n : k + 2; commenti.push([i, e2]); i = e2; continue; }
      if (c === "'") {
        var p = i + 1, v = "";
        for (;;) {
          if (p >= n) throw new Errore("stringa non chiusa: l'apostrofo apre un testo che non finisce più (vicino a «" + q.slice(i, i + 25) + (n - i > 25 ? "…" : "") + "»)");
          if (q[p] === "'") { if (q[p + 1] === "'") { v += "'"; p += 2; continue; } break; }
          v += q[p++];
        }
        toks.push({ t: "str", v: v, s: i, e: p + 1 }); i = p + 1; continue;
      }
      var m;
      if ((m = /^\d+(\.\d+)?/.exec(q.slice(i)))) { toks.push({ t: "num", v: Number(m[0]), s: i, e: i + m[0].length, raw: m[0] }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(q.slice(i)))) {
        var up = m[0].toUpperCase();
        toks.push(KW.indexOf(up) >= 0 ? { t: "kw", v: up, s: i, e: i + m[0].length, raw: m[0] } : { t: "id", v: m[0], s: i, e: i + m[0].length, raw: m[0] });
        i += m[0].length; continue;
      }
      var two = q.substr(i, 2);
      if (["<>", "!=", "<=", ">="].indexOf(two) >= 0) { toks.push({ t: "op", v: two, s: i, e: i + 2, raw: two }); i += 2; continue; }
      if ("=<>()*,;".indexOf(c) >= 0) { toks.push({ t: "op", v: c, s: i, e: i + 1, raw: c }); i++; continue; }
      if (c === "#") throw new Errore("il carattere # qui non significa niente (in MySQL apre un commento; questo database finto usa -- come lo standard SQL)");
      if (c === '"') throw new Errore("le virgolette doppie \" non delimitano un testo: in SQL i testi stanno tra apostrofi '");
      throw new Errore("carattere «" + c + "» che questo SQL non conosce");
    }
    return { toks: toks, commenti: commenti };
  }
  function crudo(t) { return t.t === "str" ? "'" + t.v.replace(/'/g, "''") + "'" : t.raw !== undefined ? t.raw : String(t.v); }

  function analizza(toks) {
    var p = 0;
    function guarda() { return toks[p]; }
    function vicino() { return guarda() ? "vicino a «" + toks.slice(p, p + 4).map(crudo).join(" ") + "»" : "alla fine della query"; }
    function kw(v) { var t = guarda(); if (t && t.t === "kw" && t.v === v) { p++; return true; } return false; }
    function op(v) { var t = guarda(); if (t && t.t === "op" && t.v === v) { p++; return true; } return false; }
    function serve(ok, cosa) { if (!ok) throw new Errore("errore di sintassi " + vicino() + ": mi aspettavo " + cosa); }
    serve(kw("SELECT"), "SELECT"); serve(op("*"), "*"); serve(kw("FROM"), "FROM");
    var tab = guarda(); serve(tab && tab.t === "id", "il nome di una tabella"); p++;
    if (tab.v.toLowerCase() !== "utenti") throw new Errore("la tabella «" + tab.v + "» non esiste");
    serve(kw("WHERE"), "WHERE");
    var cond = or();
    var altro = null, t = guarda();
    if (t && t.t === "op" && t.v === ";") {
      p++;
      var resto = toks.slice(p).map(crudo).join(" ").replace(/\s*;\s*$/, "");
      if (resto) altro = resto;
    } else if (t) {
      if (t.t === "kw" && t.v === "UNION") throw new Errore("UNION unisce i risultati di un'altra SELECT: un attacco vero per leggere altre tabelle, ma questo database finto non lo esegue");
      throw new Errore("errore di sintassi " + vicino() + ": la condizione è finita e non mi aspettavo altro");
    }
    return { cond: cond, altro: altro };

    function or() { var l = and(); while (kw("OR")) l = { op: "OR", l: l, r: and() }; return l; }
    function and() { var l = not(); while (kw("AND")) l = { op: "AND", l: l, r: not() }; return l; }
    function not() { if (kw("NOT")) return { op: "NOT", x: not() }; return cmp(); }
    function cmp() {
      var a = atomo(), t = guarda();
      if (t && t.t === "op" && ["=", "<>", "!=", "<", ">", "<=", ">="].indexOf(t.v) >= 0) { p++; return { op: t.v, l: a, r: atomo() }; }
      if (kw("LIKE")) return { op: "LIKE", l: a, r: atomo() };
      return a;
    }
    function atomo() {
      var t = guarda();
      if (!t) throw new Errore("la query finisce a metà: mi aspettavo un valore (un testo tra apostrofi, un numero o una colonna)");
      if (t.t === "str" || t.t === "num") { p++; return { lit: t.v }; }
      if (t.t === "kw" && (t.v === "TRUE" || t.v === "FALSE")) { p++; return { lit: t.v === "TRUE" ? 1 : 0 }; }
      if (t.t === "kw" && t.v === "NULL") { p++; return { lit: null }; }
      if (t.t === "id") {
        if (COLONNE.indexOf(t.v.toLowerCase()) < 0) throw new Errore("la colonna «" + t.v + "» non esiste (ci sono: " + COLONNE.join(", ") + ")");
        p++; return { col: t.v.toLowerCase() };
      }
      if (op("(")) { var e = or(); serve(op(")"), "una parentesi chiusa )"); return { par: e }; }
      throw new Errore("errore di sintassi " + vicino() + ": mi aspettavo un valore (un testo tra apostrofi, un numero o una colonna)");
    }
  }

  function num(v) { return typeof v === "number" ? v : /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? Number(v) : NaN; }
  function vero(v) { if (v === null) return false; if (typeof v === "number") return v !== 0; var x = num(v); return !isNaN(x) && x !== 0; }
  function valuta(n, riga) {
    if ("lit" in n) return n.lit;
    if (n.col) return riga[n.col];
    if (n.par) return valuta(n.par, riga);
    if (n.op === "OR") return vero(valuta(n.l, riga)) || vero(valuta(n.r, riga)) ? 1 : 0;
    if (n.op === "AND") return vero(valuta(n.l, riga)) && vero(valuta(n.r, riga)) ? 1 : 0;
    if (n.op === "NOT") return vero(valuta(n.x, riga)) ? 0 : 1;
    var a = valuta(n.l, riga), b = valuta(n.r, riga);
    if (a === null || b === null) return 0;
    if (n.op === "LIKE") {
      var re = new RegExp("^" + String(b).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, "[\\s\\S]*").replace(/_/g, "[\\s\\S]") + "$");
      return re.test(String(a)) ? 1 : 0;
    }
    if (typeof a !== typeof b) { a = num(a); b = num(b); if (isNaN(a) || isNaN(b)) return 0; }
    switch (n.op) {
      case "=": return a === b ? 1 : 0;
      case "<>": case "!=": return a !== b ? 1 : 0;
      case "<": return a < b ? 1 : 0;
      case ">": return a > b ? 1 : 0;
      case "<=": return a <= b ? 1 : 0;
      default: return a >= b ? 1 : 0;
    }
  }
  // Scrive la condizione con tutte le parentesi, per far vedere che AND lega più forte di OR.
  function scrivi(n, top) {
    if ("lit" in n) return n.lit === null ? "NULL" : typeof n.lit === "number" ? String(n.lit) : "'" + n.lit.replace(/'/g, "''") + "'";
    if (n.col) return n.col;
    if (n.par) return scrivi(n.par, top);
    if (n.op === "NOT") return "NOT " + scrivi(n.x);
    if (n.op === "AND" || n.op === "OR") { var s = scrivi(n.l) + " " + n.op + " " + scrivi(n.r); return top ? s : "(" + s + ")"; }
    return scrivi(n.l) + " " + n.op + " " + scrivi(n.r);
  }
  function haOr(n) { return !!n && (n.op === "OR" || (n.par && haOr(n.par)) || (n.l && haOr(n.l)) || (n.r && haOr(n.r)) || (n.x && haOr(n.x))); }

  window.__sql = function (nome, pw) { // per le prove automatiche
    var q = PRE + nome + MID + pw + POST;
    try { var a = analizza(tokenizza(q).toks); return UTENTI.filter(function (r) { return vero(valuta(a.cond, r)); }).map(function (r) { return r.nome; }); }
    catch (e) { if (e instanceof Errore) return "ERRORE: " + e.msg; throw e; }
  };

  /* ---------- Disegno della parte SQL ---------- */
  var PRE = "SELECT * FROM utenti WHERE nome = '", MID = "' AND password = '", POST = "'";
  var S = { modo: "conc", dove: "server" };

  function disegnaQuery(q, origine, commenti) {
    var box = $("query"); box.textContent = "";
    var cm = new Array(q.length);
    commenti.forEach(function (r) { for (var i = r[0]; i < r[1]; i++) cm[i] = true; });
    var i = 0;
    while (i < q.length) {
      var o = origine[i], c = !!cm[i], j = i;
      while (j < q.length && origine[j] === o && !!cm[j] === c) j++;
      var cls = (o ? "u" + o : "") + (c ? " cm" : "");
      box.appendChild(cls ? el("span", { class: cls.trim(), text: q.slice(i, j) }) : document.createTextNode(q.slice(i, j)));
      i = j;
    }
  }
  function legenda(conCommento) {
    var l = $("legenda"); l.textContent = "";
    l.appendChild(el("span", { class: "u1" }, [el("b", { style: "color:var(--c)", text: "▮" }), " scritto da te nel nome"]));
    l.appendChild(el("span", { class: "u2" }, [el("b", { style: "color:var(--c)", text: "▮" }), " scritto da te nella password"]));
    l.appendChild(el("span", { text: "▮ nero: scritto dal programmatore" }));
    if (conCommento) l.appendChild(el("span", {}, [el("b", { style: "text-decoration:line-through", text: "barrato" }), ": commento, il database lo ignora"]));
  }
  function tabella(esiti) {
    var t = $("righe"); t.textContent = "";
    var hr = el("tr"); COLONNE.concat(["la condizione è…"]).forEach(function (c) { hr.appendChild(el("th", { text: c })); });
    t.appendChild(el("thead", {}, [hr]));
    var tb = el("tbody");
    UTENTI.forEach(function (r, i) {
      var e = esiti ? esiti[i] : null;
      var tr = el("tr", e ? { class: "hi" } : {});
      COLONNE.forEach(function (c) { tr.appendChild(el("td", { text: String(r[c]) })); });
      tr.appendChild(el("td", {}, [esiti ? el("span", { class: "vf " + (e ? "v" : "f"), text: e ? "VERA → restituita" : "falsa" }) : el("span", { class: "muted", text: "—" })]));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
  }
  function esito(cls, titolo, righe) {
    var b = $("esito"); b.className = "esito" + (cls ? " " + cls : ""); b.textContent = "";
    b.appendChild(document.createTextNode(titolo));
    (righe || []).forEach(function (r) { if (r) b.appendChild(el("div", { class: "w", text: r })); });
  }
  function spiega(righe) {
    var s = $("spiega"); s.textContent = "";
    righe.forEach(function (r) { s.appendChild(typeof r === "string" ? el("p", { class: "small", style: "margin:6px 0 0", text: r }) : r); });
  }

  function sql() {
    var nome = $("nome").value, pw = $("pw").value;
    chips($("modo"), [["conc", "Incollando il testo (vulnerabile)"], ["param", "Query parametrizzata"]], function () { return S.modo; }, function (v) { S.modo = v; sql(); });
    $("param").textContent = "";
    if (S.modo === "param") return sqlParam(nome, pw);

    var q = PRE + nome + MID + pw + POST, origine = [];
    var add = function (s, o) { for (var i = 0; i < s.length; i++) origine.push(o); };
    add(PRE, 0); add(nome, 1); add(MID, 0); add(pw, 2); add(POST, 0);
    var tk = null, an = null, err = null;
    try { tk = tokenizza(q); an = analizza(tk.toks); } catch (e) { if (e instanceof Errore) err = e.msg; else throw e; }
    disegnaQuery(q, origine, tk ? tk.commenti : []);
    legenda(tk && tk.commenti.length);
    if (err) {
      esito("err", "💥 Errore 500: il database risponde «" + err + "».", [
        "Il login non si completa. Un sito fatto bene mostrerebbe solo «Qualcosa è andato storto» e scriverebbe i dettagli nei suoi registri (log): un messaggio così regala all'attaccante la forma della query.",
        /'/.test(nome + pw) ? "E l'errore stesso è un indizio: se un apostrofo rompe la query, vuol dire che il sito incolla il testo dentro l'SQL." : ""]);
      spiega(["Il database non riesce nemmeno a leggere la frase, quindi non controlla nessuna riga."]);
      tabella(null);
      return;
    }
    var esiti = UTENTI.map(function (r) { return vero(valuta(an.cond, r)); });
    var trovati = UTENTI.filter(function (r, i) { return esiti[i]; });
    tabella(esiti);
    var altro = an.altro ? "Dopo il punto e virgola c'è un secondo comando: «" + an.altro + "». Qui non viene eseguito. Su un sito vero dipende dal database e dalla funzione usata: alcune accettano più comandi in una volta sola, e allora la tabella sparirebbe davvero." : "";
    if (!trovati.length) esito("no", "🔒 Nome o password sbagliati: il database non ha restituito nessuna riga.", [altro]);
    else {
      var r0 = trovati[0], onesto = trovati.length === 1 && r0.nome === nome && r0.password === pw;
      if (onesto) esito("", "✅ Benvenuto, " + r0.nome + " (" + r0.ruolo + ").", [altro]);
      else esito("att", "🔓 Entrato come «" + r0.nome + "» (" + r0.ruolo + ")" + (r0.password !== pw ? " senza conoscere la sua password." : "."), [
        trovati.length > 1 ? "Il database ha restituito " + trovati.length + " righe; il sito, come molti, prende la prima. Nella tabella la prima riga è quasi sempre l'amministratore, creato per primo." : "", altro]);
    }
    // Che cosa ha fatto sparire il commento?
    var tagliato = tk.commenti.some(function (c) { return c[0] < PRE.length + nome.length + MID.length; });
    var tutte = esiti.every(Boolean);
    var cond = el("div", { class: "cond", text: "WHERE " + scrivi(an.cond, true) });
    spiega([
      cond,
      tagliato ? "Il -- apre un commento: tutto quello che segue (barrato nella query) il database lo ignora. Il controllo della password è sparito dalla frase." : "",
      haOr(an.cond) ? "C'è un OR: basta che uno dei due lati sia vero. AND lega più forte di OR, come × e + in matematica: le parentesi qui sopra mostrano chi sta con chi." : "",
      tutte ? "Questa condizione è vera per ogni riga, qualunque cosa ci sia scritta: il database restituisce tutta la tabella." :
        !trovati.length ? "Nessuna riga rende vera la condizione." : "Righe che rendono vera la condizione: " + trovati.length + " su " + UTENTI.length + "."
    ].filter(Boolean));
  }

  function sqlParam(nome, pw) {
    var box = $("query"); box.textContent = "";
    box.appendChild(document.createTextNode("SELECT * FROM utenti WHERE nome = "));
    box.appendChild(el("span", { class: "q", text: "?" }));
    box.appendChild(document.createTextNode(" AND password = "));
    box.appendChild(el("span", { class: "q", text: "?" }));
    var l = $("legenda"); l.textContent = "";
    l.appendChild(el("span", { text: "La frase SQL è fissa: i ? sono segnaposto. I dati arrivano dopo, a parte:" }));
    var p = el("div", { class: "param" }, [
      el("span", { class: "muted", text: "1° ? (nome) =" }), el("span", { class: "val u1", text: "«" + nome + "»" }),
      el("span", { class: "muted", text: "2° ? (password) =" }), el("span", { class: "val u2", text: "«" + pw + "»" })]);
    $("param").appendChild(p);
    $("param").appendChild(el("pre", { class: "query", style: "font-size:.82rem;font-weight:600", text: "// In Java (JDBC):\nPreparedStatement ps = conn.prepareStatement(\n  \"SELECT * FROM utenti WHERE nome = ? AND password = ?\");\nps.setString(1, nome);\nps.setString(2, password);" }));
    var esiti = UTENTI.map(function (r) { return r.nome === nome && r.password === pw; });
    var trovati = UTENTI.filter(function (r, i) { return esiti[i]; });
    tabella(esiti);
    if (trovati.length) esito("", "✅ Benvenuto, " + trovati[0].nome + " (" + trovati[0].ruolo + ").", []);
    else esito("no", "🔒 Nome o password sbagliati: il database non ha restituito nessuna riga.", [
      /['-]/.test(nome + pw) ? "Apostrofi, trattini e parole come OR restano caratteri del nome o della password: non c'è nessun utente che si chiama così, e nessun errore." : ""]);
    spiega([el("div", { class: "cond", text: "WHERE nome = (il 1° dato) AND password = (il 2° dato)" }),
      "Il database ha già capito la frase prima di vedere i dati: qualunque cosa contengano, li confronta e basta. Non c'è nessun apostrofo da chiudere, nessun commento da aprire."]);
  }

  var ESEMPI = [
    ["Login onesto", "luca", "gatto77"],
    ["Password sbagliata", "luca", "gatto78"],
    ["Un apostrofo", "luca'", "x"],
    ["' OR '1'='1' --", "' OR '1'='1' --", "x"],
    ["Lo stesso, senza --", "' OR '1'='1", "x"],
    ["admin' --", "admin' --", "x"],
    ["Nella password", "luca", "x' OR '1'='1"],
    ["Un cognome vero: d'amico", "d'amico", "Sole2026"],
    ["Secondo comando", "'; DROP TABLE utenti; --", "x"]
  ];
  ESEMPI.forEach(function (e) {
    var b = el("button", { class: "chip", type: "button", text: e[0] });
    b.onclick = function () { $("nome").value = e[1]; $("pw").value = e[2]; sql(); };
    $("esempi").appendChild(b);
  });
  $("nome").addEventListener("input", sql);
  $("pw").addEventListener("input", sql);

  /* =====================================================================
     PARTE 2 · XSS simulato. Il commento NON viene mai inserito come HTML:
     un piccolo lettore scritto qui lo divide in pezzi (testo, tag, attributi)
     e la pagina finta si costruisce solo con elementi scelti da una lista fissa
     e con testo puro.
     ===================================================================== */
  function leggiHtml(s) {
    var out = [], i = 0, n = s.length, testo = "";
    function spingiTesto() { if (testo) { out.push({ t: "testo", v: testo }); testo = ""; } }
    while (i < n) {
      var c = s[i];
      if (c !== "<") { testo += c; i++; continue; }
      if (s.substr(i, 4) === "<!--") {
        spingiTesto();
        var f = s.indexOf("-->", i + 4), e = f < 0 ? n : f + 3;
        out.push({ t: "commento", src: s.slice(i, e) }); i = e; continue;
      }
      var chiude = s[i + 1] === "/", j = i + (chiude ? 2 : 1);
      if (!/[A-Za-z]/.test(s[j] || "")) { testo += c; i++; continue; } // "<" non seguito da una lettera è solo testo
      spingiTesto();
      var m = /^[A-Za-z][A-Za-z0-9-]*/.exec(s.slice(j)), nome = m[0].toLowerCase();
      j += m[0].length;
      if (chiude) {
        var g = s.indexOf(">", j);
        if (g < 0) { out.push({ t: "incompleto", src: s.slice(i) }); i = n; break; }
        out.push({ t: "chiude", nome: nome, src: s.slice(i, g + 1) }); i = g + 1; continue;
      }
      var attr = [], finito = false;
      while (j < n) {
        while (j < n && /[\s\/]/.test(s[j])) j++;
        if (s[j] === ">") { j++; finito = true; break; }
        if (j >= n) break;
        var a = /^[^\s\/>=]+/.exec(s.slice(j)), an;
        if (!a) { j++; continue; }
        an = a[0].toLowerCase(); j += a[0].length;
        var k = j; while (k < n && /\s/.test(s[k])) k++;
        var val = "";
        if (s[k] === "=") {
          k++; while (k < n && /\s/.test(s[k])) k++;
          if (s[k] === '"' || s[k] === "'") {
            var q = s.indexOf(s[k], k + 1);
            if (q < 0) { j = n; break; }
            val = s.slice(k + 1, q); j = q + 1;
          } else { var u = /^[^\s>]*/.exec(s.slice(k))[0]; val = u; j = k + u.length; }
        }
        attr.push([an, val]);
      }
      if (!finito) { out.push({ t: "incompleto", src: s.slice(i) }); i = n; break; }
      var tag = { t: "apre", nome: nome, attr: attr, src: s.slice(i, j) };
      if (nome === "script" || nome === "style") { // il contenuto è testo grezzo fino al tag di chiusura
        var low = s.toLowerCase(), fine = low.indexOf("</" + nome, j);
        tag.codice = s.slice(j, fine < 0 ? n : fine);
        tag.chiuso = fine >= 0;
        if (fine >= 0) { var gg = s.indexOf(">", fine); fine = gg < 0 ? n : gg + 1; } else fine = n;
        tag.src = s.slice(i, fine); j = fine;
      }
      out.push(tag); i = j;
    }
    spingiTesto();
    return out;
  }
  var FORMATO = { b: "grassetto", strong: "grassetto", i: "corsivo", em: "corsivo", u: "sottolineato", s: "barrato", del: "barrato",
    mark: "evidenziato", small: "più piccolo", sub: "pedice", sup: "apice", code: "carattere da codice", h1: "titolo grande",
    h2: "titolo", h3: "titoletto", p: "paragrafo", div: "blocco", span: "pezzo di testo", br: "a capo", hr: "linea orizzontale", q: "citazione" };
  var VUOTI = ["img", "input", "br", "hr", "meta", "link", "base", "embed", "source", "wbr", "col", "area", "param", "track", "keygen"];
  var ALTRI = { img: "un'immagine", a: "un link", iframe: "una finestra con un altro sito dentro la pagina", form: "un modulo: potrebbe essere un login finto che spedisce la password all'attaccante",
    input: "un campo da compilare", button: "un pulsante", textarea: "una casella di testo", svg: "un disegno vettoriale", body: "il corpo della pagina (già esiste: il browser ne copia gli attributi)",
    meta: "un'informazione per il browser (con http-equiv=\"refresh\" può portare via la pagina su un altro sito)", link: "un collegamento a un file esterno, per esempio uno stile",
    base: "l'indirizzo di base: cambierebbe dove puntano tutti i link della pagina", object: "un contenuto esterno incorporato", embed: "un contenuto esterno incorporato",
    video: "un video", audio: "un audio", details: "un riquadro apribile", marquee: "una scritta che scorre", table: "una tabella", ul: "un elenco", ol: "un elenco numerato", li: "una voce di elenco" };
  // [parte davvero?, spiegazione, etichetta breve per la finestra simulata]
  function quando(ev, tag, attr) {
    var src = attr.src;
    if (ev === "onerror") {
      if (tag === "img" && src === undefined) return [false, "ma senza src il browser non prova nemmeno a caricare l'immagine, quindi l'errore non scatta"];
      if (tag === "img" && !/^https?:\/\//i.test(src)) return [true, "l'immagine «" + src + "» non esiste, il caricamento fallisce subito e scatta onerror", "subito"];
      return [true, "se il caricamento fallisce", "se il caricamento fallisce"];
    }
    if (ev === "onload") return [true, tag === "svg" || tag === "body" ? "appena l'elemento è pronto, cioè subito" : "appena l'elemento ha finito di caricarsi", "al caricamento"];
    if (ev === "onmouseover" || ev === "onmouseenter") return [true, "quando qualcuno ci passa sopra con il mouse", "al passaggio del mouse"];
    if (ev === "onclick") return [true, "quando qualcuno ci clicca sopra", "dopo un clic"];
    if (ev === "onfocus") return attr.autofocus !== undefined ? [true, "subito, perché autofocus gli dà il focus appena la pagina si apre", "subito"] : [true, "quando l'elemento riceve il focus", "al focus"];
    if (ev === "ontoggle") return attr.open !== undefined ? [true, "subito, perché open lo fa aprire da solo", "subito"] : [true, "quando qualcuno lo apre", "all'apertura"];
    return [true, "quando succede l'evento «" + ev.slice(2) + "»", "all'evento " + ev.slice(2)];
  }
  function cosaFa(codice) {
    var r = [];
    if (/document\s*\.\s*cookie/i.test(codice)) r.push("legge i cookie del sito: se non sono HttpOnly, dentro c'è la sessione di chi guarda");
    if (/fetch|XMLHttpRequest|sendBeacon|new\s+Image|location/i.test(codice)) r.push("manda dati a un altro indirizzo o porta via la pagina");
    if (/alert\s*\(/i.test(codice)) r.push("apre un avviso: innocuo, è la prova classica che il codice gira");
    return r;
  }
  function argAlert(codice) {
    var m = /alert\s*\(\s*([\s\S]*?)\s*\)\s*;?\s*$/i.exec(codice) || /alert\s*\(\s*([^)]*)\)/i.exec(codice);
    if (!m) return null;
    var a = m[1].trim();
    if (/^(['"`])[\s\S]*\1$/.test(a)) return a.slice(1, -1);
    if (/document\s*\.\s*cookie/i.test(a)) return "sessione=8f3a…c2e1 (i cookie di chi guarda)";
    if (/document\s*\.\s*domain/i.test(a)) return "bacheca-finta.test";
    return a;
  }
  var ENT = { lt: "<", gt: ">", amp: "&", quot: "\"", apos: "'", nbsp: "\u00a0" };
  function decodifica(t) {
    return t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, x) {
      if (x[0] === "#") { var cp = x[1] === "x" || x[1] === "X" ? parseInt(x.slice(2), 16) : parseInt(x.slice(1), 10); return cp > 0 && cp < 0x110000 ? String.fromCodePoint(cp) : m; }
      return has(ENT, x.toLowerCase()) ? ENT[x.toLowerCase()] : m;
    });
  }
  function attrMap(a) { var o = {}; a.forEach(function (x) { if (!has(o, x[0])) o[x[0]] = x[1]; }); return o; }

  function xss() {
    chips($("dove"), [["server", "Pagina costruita dal server"], ["inner", "innerHTML nel browser"]], function () { return S.dove; }, function (v) { S.dove = v; xss(); });
    var s = $("commento").value, pezzi = leggiHtml(s), inner = S.dove === "inner";
    var corpo = $("vuln"); corpo.textContent = "";
    corpo.appendChild(el("div", { class: "msg-b" }, [el("div", { class: "chi", text: "luca · ieri" }), el("div", { text: "Ci vediamo alle 8 davanti alla scuola!" })]));
    var mio = el("div"), avvisi = [];
    corpo.appendChild(el("div", { class: "msg-b", style: "border-bottom:0" }, [el("div", { class: "chi", text: "tu · adesso" }), mio]));
    var pila = [{ nome: "#", nodo: mio }], segni = $("segni"), elementi = 0, codici = 0;
    segni.textContent = "";
    function cima() { return pila[pila.length - 1].nodo; }
    function segno(cls, src, testo) {
      var li = el("li", { class: cls }, [src !== null ? el("span", { class: cls === "testo" ? "txt" : "src", text: src }) : null, testo ? el("span", { text: testo }) : null]);
      segni.appendChild(li);
    }
    function esegue(codice, breve) {
      codici++;
      var a = argAlert(codice), fa = cosaFa(codice), pre = breve ? breve + " · " : "";
      avvisi.push(a !== null ? { k: pre + "bacheca-finta.test dice:", x: a } : { k: pre + "qui partirebbe il codice dell'attaccante:", x: codice });
      return " → partirebbe il codice «" + codice + "»." + (fa.length ? " Questo codice " + fa.join("; ") + "." : "");
    }
    pezzi.forEach(function (p) {
      if (p.t === "testo") {
        cima().appendChild(document.createTextNode(decodifica(p.v)));
        segno("testo", p.v.length > 80 ? p.v.slice(0, 80) + "…" : p.v, " Testo: il browser lo mostra così com'è" + (/&[#a-z0-9]+;/i.test(p.v) ? " (le entità come &lt; diventano il carattere che indicano)." : "."));
        return;
      }
      if (p.t === "commento") { segno("tag", p.src, "Commento HTML: il browser non lo mostra, ma chi guarda il codice della pagina sì."); return; }
      if (p.t === "incompleto") { segno("tag", p.src, "Tag non finito (manca >): il browser aspetta la fine del tag e non mostra questo pezzo."); return; }
      if (p.t === "chiude") {
        for (var k = pila.length - 1; k > 0; k--) if (pila[k].nome === p.nome) { pila.length = k; break; }
        segno("tag", p.src, "Chiude «" + p.nome + "»: da qui il testo torna normale.");
        return;
      }
      // tag che apre
      elementi++;
      var a = attrMap(p.attr), descr = [], pericolo = false;
      if (p.nome === "script") {
        if (a.src !== undefined && !inner) { pericolo = true; descr.push("Uno script: il browser scaricherebbe ed eseguirebbe il programma che sta all'indirizzo «" + a.src + "», con tutti i permessi del sito."); codici++; avvisi.push({ k: "Qui partirebbe il programma scaricato da:", x: a.src }); }
        else if (!inner) { pericolo = true; descr.push("Uno script: il browser lo esegue appena lo incontra" + esegue(p.codice.trim(), "subito") + (p.chiuso ? "" : " (manca </script>: il browser considera codice tutto quello che segue)")); }
        else descr.push("Uno script, ma inserito con innerHTML: per una regola dei browser gli <script> aggiunti così non partono. Non è una difesa: gli attributi come onerror partono lo stesso.");
        segno(pericolo ? "pericolo" : "tag", p.src, descr.join(" "));
        return;
      }
      if (p.nome === "style") { segno("pericolo", p.src, "Un foglio di stile: cambierebbe l'aspetto di tutta la pagina, per esempio nascondendo i messaggi veri o coprendoli con un avviso finto."); return; }
      descr.push(has(FORMATO, p.nome) ? "Tag «" + p.nome + "»: " + FORMATO[p.nome] + (VUOTI.indexOf(p.nome) < 0 ? " per il testo che segue." : ".") : has(ALTRI, p.nome) ? "Tag «" + p.nome + "»: " + ALTRI[p.nome] + "." : "Tag «" + p.nome + "» che il browser non conosce: crea un contenitore e mostra solo il testo dentro.");
      if (p.nome === "img") descr.push(a.src === undefined ? "Non ha src: non c'è niente da caricare." : /^https?:\/\//i.test(a.src) ? "Il browser scaricherebbe l'immagine da «" + a.src + "»: chi gestisce quel sito vedrebbe chi apre la bacheca." : "Il browser prova a caricare «" + a.src + "».");
      p.attr.forEach(function (x) {
        if (/^on/.test(x[0])) { var w = quando(x[0], p.nome, a); pericolo = true; descr.push("Attributo " + x[0] + ": " + (w[0] ? w[1] + esegue(x[1], w[2]) : w[1] + ".")); }
        else if ((x[0] === "href" || x[0] === "src" || x[0] === "action" || x[0] === "formaction") && /^\s*javascript:/i.test(x[1])) { pericolo = true; descr.push("L'indirizzo comincia con javascript:" + (p.nome === "a" ? " chi clicca il link" : "") + esegue(x[1].replace(/^\s*javascript:/i, ""), p.nome === "a" ? "dopo un clic" : "")); }
        else if (x[0] === "style") { pericolo = true; descr.push("Attributo style: cambia l'aspetto (colori, dimensioni, posizione); con position:fixed potrebbe coprire tutta la pagina."); }
      });
      segno(pericolo ? "pericolo" : "tag", p.src, descr.join(" "));
      // Nella pagina finta: solo elementi presi da questa lista, mai attributi dello studente.
      var nodo;
      if (has(FORMATO, p.nome)) nodo = document.createElement(p.nome);
      else if (p.nome === "img") nodo = el("span", { class: "rotta", text: a.src === undefined ? "🖼 immagine vuota" : /^https?:\/\//i.test(a.src) ? "🖼 immagine da un altro sito" : "🖼✗ immagine rotta" });
      else if (p.nome === "a") nodo = el("span", { style: "text-decoration:underline;color:var(--sea2);cursor:default" });
      else if (p.nome === "input" || p.nome === "textarea") nodo = el("span", { class: "rotta", style: "border-color:var(--line);color:var(--muted)", text: "[campo da compilare]" });
      else if (p.nome === "button") nodo = el("span", { class: "rotta", style: "border-style:solid;border-color:var(--line);color:var(--ink)" });
      else if (p.nome === "iframe") nodo = el("span", { class: "rotta", text: "[finestra con un altro sito]" });
      else nodo = el("span", { class: "sconosciuto" });
      cima().appendChild(nodo);
      if (VUOTI.indexOf(p.nome) < 0 && p.nome !== "iframe" && !(p.nome === "input" || p.nome === "textarea")) pila.push({ nome: p.nome, nodo: nodo });
    });
    if (!s) mio.appendChild(el("span", { class: "muted", text: "(commento vuoto)" }));
    avvisi.forEach(function (a) {
      corpo.appendChild(el("div", { class: "finto-alert", role: "img", "aria-label": "Finestra simulata" }, [el("div", { class: "k", text: "⚠ Simulato · " + a.k }), el("div", { class: "x", text: a.x }), el("span", { class: "ok", "aria-hidden": "true", text: "OK" })]));
    });
    if (!pezzi.length) segno("testo", null, "Niente da leggere: scrivi un commento.");
    $("conta").textContent = !elementi ? "Solo testo: nessun elemento HTML, nessun codice. Il commento è innocuo anche nella pagina vulnerabile."
      : "Il browser creerebbe " + (elementi === 1 ? "1 elemento HTML" : elementi + " elementi HTML") + " dal tuo testo" + (codici ? "; il codice dell'attaccante partirebbe in " + (codici === 1 ? "1 punto." : codici + " punti.") : ", ma nessun codice partirebbe.");
    // Versione con l'escaping
    var esc = $("esc"); esc.textContent = "";
    var MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#x27;" }, buf = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (has(MAP, ch)) { if (buf) { esc.appendChild(document.createTextNode(buf)); buf = ""; } esc.appendChild(el("span", { class: "ent", text: MAP[ch] })); }
      else buf += ch;
    }
    if (buf) esc.appendChild(document.createTextNode(buf));
    if (!s) esc.appendChild(el("span", { class: "muted", text: "(vuoto)" }));
    var sano = $("sano"); sano.textContent = "";
    sano.appendChild(el("div", { class: "msg-b" }, [el("div", { class: "chi", text: "luca · ieri" }), el("div", { text: "Ci vediamo alle 8 davanti alla scuola!" })]));
    sano.appendChild(el("div", { class: "msg-b", style: "border-bottom:0" }, [el("div", { class: "chi", text: "tu · adesso" }), el("div", { style: "white-space:pre-wrap", text: s || "(commento vuoto)" })]));
  }
  window.__xss = function (t, dove) { S.dove = dove || "server"; $("commento").value = t; xss(); return { conta: $("conta").textContent, avvisi: $("vuln").querySelectorAll(".finto-alert").length }; };

  var ESEMPI_X = [
    ["Un saluto", "Ciao a tutti! Domani porto le slide."],
    ["Grassetto", "<b>Importante</b>: domani niente laboratorio"],
    ["<script>", "<script>alert(1)</script>"],
    ["<img onerror>", "<img src=x onerror=alert(1)>"],
    ["I cookie", "<img src=x onerror=alert(document.cookie)>"],
    ["Link javascript:", "<a href=\"javascript:alert('ciao')\">clicca qui</a>"],
    ["Titolo che grida", "<h1 style=\"color:red\">SITO CHIUSO</h1>"],
    ["Matematica", "Lo sanno tutti: 3 < 5 e 7 > 2"]
  ];
  ESEMPI_X.forEach(function (e) {
    var b = el("button", { class: "chip", type: "button", text: e[0] });
    b.onclick = function () { $("commento").value = e[1]; xss(); };
    $("esempi-x").appendChild(b);
  });
  $("commento").addEventListener("input", xss);

  /* ---------- Cose da provare ---------- */
  var PROVE = [
    ["Carica «' OR '1'='1' --». Come chi entri, e perché proprio lui?",
      "Il tuo apostrofo chiude subito il testo del nome (vuoto), OR '1'='1' è sempre vero, e -- trasforma in commento il resto, compreso il controllo della password. La condizione vale per tutte le righe, il database le restituisce tutte e il sito prende la prima: l'amministratore."],
    ["Ora carica «Lo stesso, senza --». Perché questa volta non entri?",
      "Senza commento il controllo della password resta. AND lega più forte di OR, quindi la condizione è nome = '' OR ('1' = '1' AND password = 'x'): serve comunque una password giusta. Guarda le parentesi nella scheda della condizione. Prova poi «Nella password»: lì l'OR arriva per ultimo e vince."],
    ["Scrivi nel nome solo luca' (con l'apostrofo). Che cosa risponde il sito?",
      "Un errore 500 con il messaggio del database: l'apostrofo ha chiuso il testo e quello che resta non è più SQL valido. Per un attaccante è il primo segnale che la query è costruita incollando il testo, e il messaggio dettagliato gli racconta anche com'è fatta."],
    ["Carica «Un cognome vero: d'amico». Che cosa succede a un utente onesto?",
      "Si rompe anche lui: l'apostrofo del cognome chiude il testo. L'iniezione non è solo un problema di attaccanti, è un errore che fa fallire persone normali. Passa a «Query parametrizzata»: d'amico entra senza problemi."],
    ["Con un attacco caricato, passa a «Query parametrizzata». Che cosa cambia nella query e nel risultato?",
      "La frase SQL non contiene più il tuo testo: ha due ? e i dati arrivano a parte. Il database li tratta solo come valori da confrontare, quindi cerca un utente che si chiama davvero «' OR '1'='1' --». Non c'è: zero righe, nessun errore. Il dato resta un dato."],
    ["Nella bacheca carica «<script>», poi cambia «Dove finisce il commento» in «innerHTML nel browser». E con «<img onerror>»?",
      "Con innerHTML lo script non parte: è una regola dei browser. Ma l'immagine con onerror parte in tutti e due i casi: l'immagine x non esiste, l'errore scatta e il codice gira. Per questo la difesa non è «togliere la parola script», ma non far mai diventare HTML un testo dell'utente (textContent al posto di innerHTML)."],
    ["Scrivi <img src=x onerror=alert(1)> e poi togli src=x. Il codice parte ancora?",
      "No: senza src il browser non prova a caricare niente, quindi non c'è nessun errore e onerror non scatta. È un buon esempio di come il browser segue regole precise: l'attaccante sceglie apposta un'immagine che sicuramente non esiste."],
    ["Carica «Matematica» e guarda le due pagine. Perché qui le parentesi angolari non fanno niente?",
      "Un < seguito da uno spazio non apre un tag: il browser lo mostra come testo. Nella versione con l'escaping diventa comunque &lt;, e il risultato a schermo è identico. L'escaping non toglie niente a chi scrive normalmente: cambia solo come il carattere viaggia dentro l'HTML."]
  ];
  PROVE.forEach(function (p) {
    $("prove").appendChild(el("details", { class: "prova" }, [el("summary", { text: p[0] }), el("p", { text: p[1] })]));
  });

  $("nome").value = "luca"; $("pw").value = "gatto77";
  $("commento").value = "<img src=x onerror=alert(1)>";
  sql();
  xss();
})();
