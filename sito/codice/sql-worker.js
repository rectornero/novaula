/* Codice dal vivo: SQL con sql.js (SQLite in WebAssembly) in un Web Worker.
   A ogni esecuzione il database di esempio «Biblioteca» riparte da capo, poi gira lo script dello studente.
   Messaggi in arrivo:  { t: "run", code, vuoto }   (vuoto = true: database vuoto, senza tabelle di esempio)
   Messaggi in uscita:  { t: "ready" } { t: "out", s } { t: "err", s, riga } { t: "table", sql, cols, rows, tot } { t: "done", ok, ms } */
var base = new URL("../vendor/sqljs/", self.location.href).href;
importScripts(base + "sql-wasm.js");
importScripts(new URL("biblioteca.js", self.location.href).href);

var SQL = null, MAX_RIGHE = 500;
var pronto = initSqlJs({ locateFile: function (f) { return base + f; } }).then(function (s) {
  SQL = s;
  self.postMessage({ t: "ready" });
}).catch(function (e) {
  self.postMessage({ t: "err", s: "SQLite non si è avviato: " + (e && e.message || e) + "\n" });
  self.postMessage({ t: "done", ok: false, ms: 0 });
});

self.onmessage = function (e) {
  var m = e.data;
  if (m.t !== "run") return;
  pronto.then(function () {
    if (!SQL) return;
    var t0 = performance.now(), ok = true, db = new SQL.Database(), n = 0;
    try {
      if (!m.vuoto) db.exec(self.BIBLIOTECA_SQL);
      var codice = m.code;
      for (var it = db.iterateStatements(codice), r = it.next(); !r.done; r = it.next()) {
        var st = r.value, testo = st.getSQL().trim();
        n++;
        var cols = st.getColumnNames(), righe = [], tot = 0;
        while (st.step()) { tot++; if (righe.length < MAX_RIGHE) righe.push(st.get().map(cella)); }
        st.free();
        if (cols.length) self.postMessage({ t: "table", sql: testo, cols: cols, rows: righe, tot: tot });
        else {
          var mod = db.getRowsModified(), verbo = (/^\s*(\w+)/.exec(testo) || ["", ""])[1].toUpperCase();
          var cosa = { INSERT: "righe inserite", UPDATE: "righe modificate", DELETE: "righe cancellate" }[verbo];
          self.postMessage({ t: "out", s: "✓ " + breve(testo) + (cosa ? "  →  " + mod + " " + cosa : "") + "\n" });
        }
      }
      if (!n) self.postMessage({ t: "out", s: "Nessuna istruzione SQL da eseguire.\n" });
    } catch (err) {
      ok = false;
      self.postMessage({ t: "err", s: spiega(String(err && err.message || err)) });
    }
    db.close();
    self.postMessage({ t: "done", ok: ok, ms: Math.round(performance.now() - t0) });
  });
};

function cella(v) {
  if (v === null) return null;
  if (v instanceof Uint8Array) return "[dati binari, " + v.length + " byte]";
  return v;
}
function breve(s) { s = s.replace(/\s+/g, " "); return s.length > 70 ? s.slice(0, 67) + "…" : s; }

function spiega(msg) {
  var m, aiuto = "";
  if ((m = /no such table: (\S+)/.exec(msg))) aiuto = "La tabella «" + m[1] + "» non esiste. Le tabelle di esempio sono Libri, Autori e Copie (l'esempio «Le tabelle del database» le mostra tutte). Attenzione alle maiuscole e alle lettere sbagliate.";
  else if ((m = /no such column: (\S+)/.exec(msg))) aiuto = "La colonna «" + m[1] + "» non esiste in quella tabella. Se era un testo, scrivilo tra apici: 'Fantasy'.";
  else if (/syntax error/.test(msg)) aiuto = "Errore di sintassi vicino alla parola indicata. Controlla l'ordine SELECT … FROM … WHERE … ORDER BY, le virgole tra le colonne, gli apici dei testi e il punto e virgola tra un'istruzione e l'altra.";
  else if (/incomplete input/.test(msg)) aiuto = "L'istruzione non è finita: manca un pezzo, una parentesi o un apice di chiusura.";
  else if (/UNIQUE constraint failed/.test(msg)) aiuto = "Stai inserendo un valore che esiste già in una colonna che deve essere unica (per esempio lo stesso id).";
  else if (/NOT NULL constraint failed/.test(msg)) aiuto = "Una colonna obbligatoria è rimasta vuota.";
  else if (/FOREIGN KEY constraint failed/.test(msg)) aiuto = "Il valore della chiave esterna non corrisponde a nessuna riga dell'altra tabella.";
  else if (/already exists/.test(msg)) aiuto = "Esiste già una tabella con quel nome. Scegli un altro nome, oppure usa DROP TABLE prima.";
  else if (/misuse of aggregate|GROUP BY/.test(msg)) aiuto = "Le funzioni COUNT, SUM, AVG, MIN e MAX vanno nel SELECT o nell'HAVING, non nel WHERE. Le altre colonne del SELECT vanno messe nel GROUP BY.";
  else if (/ambiguous column name/.test(msg)) aiuto = "Quella colonna c'è in più tabelle del JOIN: scrivi anche la tabella, per esempio Libri.id.";
  return "Errore: " + msg + "\n" + (aiuto ? "\n💡 " + aiuto + "\n" : "");
}
