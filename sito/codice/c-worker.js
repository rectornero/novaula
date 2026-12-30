/* Codice dal vivo: C/C++ con JSCPP (interprete didattico in JavaScript) in un Web Worker.
   Messaggi in arrivo:  { t: "run", code, input }
   Messaggi in uscita:  { t: "ready" } { t: "out", s } { t: "err", s } { t: "done", ok, ms } */
importScripts(new URL("../vendor/jscpp.js", self.location.href).href);

var buffer = "", ultimo = 0;
function flush() { if (buffer) { self.postMessage({ t: "out", s: buffer }); buffer = ""; } ultimo = Date.now(); }
function scrivi(s) {
  buffer += s;
  if (buffer.length > 4096 || Date.now() - ultimo > 50) flush();
}

self.postMessage({ t: "ready" });

self.onmessage = function (e) {
  var m = e.data;
  if (m.t !== "run") return;
  var t0 = performance.now(), ok = true, codice = 0;
  // char più largo di 8 bit: così "perché" e 'è' funzionano come gli studenti si aspettano (i caratteri restano Unicode)
  var conf = { stdio: { write: scrivi }, unsigned_overflow: "warn", limits: { "char": { max: 65535, min: -128, bytes: 1 } } };
  var J = self.JSCPP.default || self.JSCPP;
  try {
    codice = J.run(adatta(m.code), m.input || "", conf);
  } catch (err) {
    ok = false;
    flush();
    self.postMessage({ t: "err", s: spiega(String(err && err.message || err), m.code, m.input || "") });
  }
  flush();
  if (ok && codice !== 0 && codice !== undefined) self.postMessage({ t: "err", s: "\nIl programma è terminato con il codice " + codice + ".\n" });
  self.postMessage({ t: "done", ok: ok, ms: Math.round(performance.now() - t0) });
};

// L'interprete non conosce i modificatori di lunghezza di printf/scanf (%ld, %lld, %lf, %hd…): li togliamo
// solo dentro le stringhe, senza cambiare il numero di righe, così %lf e %ld funzionano come in aula.
function adatta(c) {
  return c.replace(/"(?:[^"\\\n]|\\.)*"/g, function (lit) {
    return lit.replace(/%([-+ #0]*\d*(?:\.\d+)?)(?:ll|l|hh|h|L)([diouxXfeEgGc])/g, "%$1$2");
  });
}

function spiega(msg, codice, input) {
  var aiuto = "", m;
  if (/Parsing Failure/.test(msg) && (m = /line (\d+) \(column (\d+)\)/.exec(msg))) {
    var n = +m[1], col = +m[2], righe = codice.split("\n"), r = righe[n - 1] || "";
    var prima = n > 1 ? (n - 1) + " | " + (righe[n - 2] || "") + "\n" : "";
    msg = "Errore di sintassi alla riga " + n + ":\n\n" + prima + n + " | " + r + "\n" + " ".repeat(String(n).length + 3 + Math.max(0, col - 1)) + "^";
    aiuto = "Il programma non si riesce a leggere nel punto indicato da ^ (o subito prima). Spesso manca il punto e virgola alla fine della riga precedente; controlla anche le parentesi ( ) e { } e le virgolette.";
  } else if (/Parsing Failure/.test(msg)) aiuto = "Errore di sintassi: controlla il punto e virgola alla fine delle istruzioni, le parentesi ( ) e { } e le virgolette.";
  else if (/type struct/.test(msg)) aiuto = "Le struct non sono supportate dall'interprete del laboratorio. Per esercitarti con le struct usa il compilatore in aula; qui puoi usare array separati.";
  else if (!input.trim() && /scanf|cin\s*>>|getchar|gets/.test(codice)) aiuto = "Il programma legge dei dati (scanf o cin) ma il riquadro «Dati in ingresso» è vuoto. Scrivi lì i dati, uno per riga, poi premi di nuovo ▶ Esegui.";
  else if (/EOF/.test(msg)) aiuto = "Il programma legge un dato (scanf o cin) ma non ne ha più. Scrivili nel riquadro «Dati in ingresso», uno per riga, prima di premere Esegui.";
  else if (/not defined|undefined|is not declared|does not exist|cannot find/i.test(msg)) aiuto = "Una variabile o una funzione non è dichiarata (o è scritta in modo diverso, attenzione alle maiuscole). In C ogni variabile va dichiarata con il suo tipo prima di usarla.";
  else if (/main/.test(msg) && /not/.test(msg)) aiuto = "Ogni programma C ha bisogno della funzione int main() { ... }.";
  else if (/index out of bound|out of bound|access/i.test(msg)) aiuto = "Accesso fuori dall'array: le posizioni vanno da 0 a dimensione - 1.";
  else if (/divi.*zero|by zero/i.test(msg)) aiuto = "Divisione per zero.";
  else if (/include|not found|unsupported|not supported|not implemented/i.test(msg)) aiuto = "Questa parte del C/C++ non è supportata dall'interprete del laboratorio. Le librerie disponibili sono stdio.h, math.h, string.h, stdlib.h, ctype.h, time.h e iostream. Per il resto usa il compilatore in aula.";
  return msg.replace(/^Error:\s*/, "").replace(/^(\d+):(\d+) /, "Riga $1, colonna $2: ") + "\n" + (aiuto ? "\n💡 " + aiuto + "\n" : "");
}
