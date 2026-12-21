/* Codice dal vivo: Python (Pyodide) in un Web Worker.
   Il codice gira solo nel browser dello studente; nessuna richiesta di rete oltre ai file di Pyodide su Novaula.
   Messaggi in arrivo:  { t: "run", code, input, sab }   (sab = SharedArrayBuffer per input() interattivo, se c'è)
   Messaggi in uscita:  { t: "ready" } { t: "out", s } { t: "err", s } { t: "ask", prompt } { t: "done", ok, ms } */
var base = new URL("../vendor/pyodide/", self.location.href).href;
importScripts(base + "pyodide.js");

var py = null, buffer = "", timer = null, enc = new TextDecoder(), sab = null, righe = [];

function flush() {
  timer = null;
  if (buffer) { self.postMessage({ t: "out", s: buffer }); buffer = ""; }
}
function scrivi(s) {
  buffer += s;
  if (buffer.length > 4096) flush();
  else if (!timer) timer = setTimeout(flush, 30);
}

self._disegna = function (s) { flush(); self.postMessage({ t: "disegno", cmds: JSON.parse(s) }); };
var pronto = Promise.all([
  loadPyodide({ indexURL: base, fullStdLib: false }),
  fetch(new URL("tartaruga.py", self.location.href).href).then(function (r) { return r.text(); })
]).then(function (v) {
  var p = v[0];
  py = p;
  // la grafica della tartaruga: lo stesso modulo come "turtle" e come "tartaruga"
  py.globals.set("_sorgente_tartaruga", v[1]);
  py.runPython([
    "import sys, types, js",
    "_t = types.ModuleType('turtle')",
    "_t.__file__ = 'turtle.py'",
    "exec(compile(_sorgente_tartaruga, 'turtle.py', 'exec'), _t.__dict__)",
    "_t._invia = js._disegna",
    "sys.modules['turtle'] = sys.modules['tartaruga'] = _t",
    "del _sorgente_tartaruga, _t"
  ].join("\n"));
  py.setStdout({ write: function (b) { scrivi(enc.decode(b, { stream: true })); return b.length; } });
  py.setStderr({ write: function (b) { flush(); self.postMessage({ t: "err", s: enc.decode(b) }); return b.length; } });
  py.setStdin({ stdin: leggiRiga, autoEOF: true });
  // input("domanda"): la domanda deve comparire prima che il programma si fermi ad aspettare
  py.runPython([
    "import builtins, sys",
    "_input_originale = builtins.input",
    "def _input(prompt=''):",
    "    sys.stdout.write(str(prompt))",
    "    sys.stdout.flush()",
    "    import js",
    "    js._ultimo_prompt = str(prompt)",
    "    try: sys.modules['turtle']._svuota()",
    "    except Exception: pass",
    "    return _input_originale()",
    "builtins.input = _input"
  ].join("\n"));
  neutralizza();
  self.postMessage({ t: "ready" });
}).catch(function (e) {
  self.postMessage({ t: "err", s: "Python non si è avviato: " + (e && e.message || e) + "\n" });
  self.postMessage({ t: "done", ok: false, ms: 0 });
});

// Sicurezza (Licensing, audit 2026-12-21-pr89-codice, S1): il codice Python degli studenti, anche quello ricevuto da un
// link, vede gli oggetti JavaScript di questo worker con `import js`. Il worker gira sull'origine di Novaula, quindi
// prima di eseguire qualsiasi codice dello studente togliamo tutto ciò che tocca la rete o lo spazio di Novaula
// (cache del service worker, IndexedDB, rete, altri worker), anche dai prototipi, in modo non ripristinabile.
// Pyodide è già caricato: da qui in poi non gli serve più niente di tutto questo (nessun pacchetto aggiuntivo).
var VIETATI = ["caches", "indexedDB", "fetch", "fetchLater", "XMLHttpRequest", "WebSocket", "WebSocketStream", "WebTransport",
  "EventSource", "BroadcastChannel", "importScripts", "Worker", "SharedWorker", "cookieStore", "MessageChannel",
  "RTCPeerConnection", "RTCDataChannel", "FileSystemHandle", "FileSystemDirectoryHandle", "FileSystemFileHandle", "FileSystemSyncAccessHandle"];
var VIETATI_NAV = ["storage", "serviceWorker", "locks", "sendBeacon", "permissions", "storageBuckets"];
function togli(obj, nomi) {
  nomi.forEach(function (n) {
    for (var o = obj; o; o = Object.getPrototypeOf(o)) {
      if (Object.prototype.hasOwnProperty.call(o, n)) {
        try { Object.defineProperty(o, n, { value: undefined, writable: false, configurable: false, enumerable: false }); }
        catch (e) { try { delete o[n]; } catch (e2) { /* già bloccato */ } }
      }
    }
  });
}
function neutralizza() {
  if (self.navigator) togli(self.navigator, VIETATI_NAV);
  togli(self, VIETATI);
}

function leggiRiga() {
  flush();
  if (sab) {
    // input() interattivo: chiede la riga alla pagina e aspetta (Atomics.wait blocca solo questo worker)
    var ctl = new Int32Array(sab, 0, 2), dati = new Uint8Array(sab, 8);
    Atomics.store(ctl, 0, 0);
    self.postMessage({ t: "ask", prompt: self._ultimo_prompt || "" });
    self._ultimo_prompt = "";
    Atomics.wait(ctl, 0, 0);
    if (Atomics.load(ctl, 0) === 2) return null; // Ferma durante l'attesa
    var n = Atomics.load(ctl, 1);
    var s = new TextDecoder().decode(dati.slice(0, n));
    scrivi(s + "\n"); // l'eco della risposta nella console
    return s + "\n";
  }
  // senza input interattivo: una riga alla volta dal riquadro «Dati in ingresso»
  if (!righe.length) return null;
  var r = righe.shift();
  scrivi(r + "\n");
  return r + "\n";
}

self.onmessage = function (e) {
  var m = e.data;
  if (m.t !== "run") return;
  pronto.then(function () {
    if (!py) return;
    sab = m.sab || null;
    righe = m.input ? String(m.input).replace(/\r/g, "").split("\n") : [];
    if (righe.length && righe[righe.length - 1] === "") righe.pop();
    var t0 = performance.now(), ok = true;
    var ambiente = py.globals.get("dict")();
    ambiente.set("__name__", "__main__");
    try {
      py.runPython("import sys\ntry: sys.modules['turtle']._azzera()\nexcept Exception: pass");
      py.runPython(m.code, { globals: ambiente, filename: "programma.py" });
    } catch (err) {
      ok = false;
      flush();
      self.postMessage({ t: "err", s: pulisciErrore(String(err && err.message || err)) });
    } finally {
      ambiente.destroy();
      try { py.runPython("import sys; sys.modules['turtle']._svuota()"); } catch (e2) { /* niente da disegnare */ }
      flush();
      self.postMessage({ t: "done", ok: ok, ms: Math.round(performance.now() - t0) });
    }
  });
};

// Toglie dal traceback le righe interne di Pyodide e aggiunge una spiegazione in italiano.
function pulisciErrore(msg) {
  var righe = msg.split("\n"), out = [], salta = false;
  for (var i = 0; i < righe.length; i++) {
    var r = righe[i];
    if (/^\s*File "\/lib\/python/.test(r) || /^\s*File "<exec>"/.test(r)) { salta = true; continue; }
    if (salta && /^\s{4,}/.test(r)) continue;
    salta = false;
    out.push(r);
  }
  var testo = out.join("\n").trim();
  var ultima = out.filter(Boolean).pop() || "";
  var aiuto = spiega(ultima);
  return testo + "\n" + (aiuto ? "\n💡 " + aiuto + "\n" : "");
}

function spiega(r) {
  var m;
  if (/^EOFError/.test(r)) return "Il programma chiede un dato con input(), ma non ne ha ricevuti. Scrivili nel riquadro «Dati in ingresso», uno per riga.";
  if (/^IndentationError/.test(r) || /^TabError/.test(r)) return "Errore di rientro: in Python gli spazi a inizio riga contano. Le righe dentro if, for, while e def vanno spostate a destra tutte della stessa quantità (4 spazi).";
  if (/^SyntaxError/.test(r)) {
    if (/never closed|was never closed/.test(r)) return "Hai aperto una parentesi o delle virgolette e non le hai chiuse.";
    if (/expected ':'/.test(r)) return "Mancano i due punti «:» alla fine della riga di if, elif, else, for, while o def.";
    if (/unterminated string/.test(r)) return "Una stringa non è chiusa: controlla le virgolette.";
    return "Errore di sintassi: Python non riesce a leggere quella riga. Controlla parentesi, virgolette, due punti e parole scritte male.";
  }
  if ((m = /^NameError: name '([^']+)' is not defined/.exec(r))) return "Python non conosce «" + m[1] + "». Forse è scritto male (maiuscole comprese), non gli hai ancora dato un valore, oppure mancano le virgolette se era un testo.";
  if (/^ZeroDivisionError/.test(r)) return "Divisione per zero: controlla il valore del divisore prima di dividere.";
  if (/^ValueError: invalid literal for int/.test(r)) return "int() ha ricevuto qualcosa che non è un numero intero (per esempio una parola o un numero con la virgola).";
  if (/^ValueError: could not convert string to float/.test(r)) return "float() ha ricevuto qualcosa che non è un numero. Ricorda: in Python i decimali si scrivono con il punto, 3.5 e non 3,5.";
  if (/^TypeError: can only concatenate str/.test(r) || /^TypeError: unsupported operand type\(s\) for \+: 'int' and 'str'/.test(r)) return "Stai sommando un testo e un numero. Trasforma il numero in testo con str(...), oppure il testo in numero con int(...).";
  if (/^TypeError/.test(r)) return "Errore di tipo: un'operazione ha ricevuto un valore del tipo sbagliato (testo, numero, lista…).";
  if (/^IndexError/.test(r)) return "Indice fuori dalla lista: le posizioni partono da 0 e arrivano a len(lista) - 1.";
  if (/^KeyError/.test(r)) return "Quella chiave non c'è nel dizionario.";
  if (/^AttributeError/.test(r)) return "Quel valore non ha il metodo o l'attributo che hai scritto: controlla il nome.";
  if (/^ModuleNotFoundError/.test(r)) return "Questo modulo non è disponibile qui. Ci sono la libreria standard di Python (math, random, datetime, ecc.) e turtle per disegnare.";
  if (/^RecursionError/.test(r)) return "Una funzione richiama se stessa senza fermarsi: manca il caso base.";
  if (/^KeyboardInterrupt/.test(r)) return "Programma fermato.";
  return "";
}
