/* Perché è giusta: spiegazioni per lo studente della verifica online 3E (dicembre 2026), usate da verifica-online.js.
   Una per domanda a scelta (so) e per spazio di codice (web), nell'ordine di strumenti/verifiche-online/3e-dati.js.
   Non vanno mai nel sito: restano qui con le soluzioni. */
(function (root) {
  var S = {
  A: {
    so: [
      "Il kernel è il nucleo del sistema operativo: resta sempre in memoria ed è l'unica parte che comanda direttamente l'hardware. La finestra dei comandi è la shell, il desktop è l'interfaccia grafica.",
      "In user mode un programma non può toccare il disco: chiede al kernel con una chiamata di sistema (per esempio write). È il kernel, in kernel mode, che fa scrivere il file.",
      "Linux ha un kernel monolitico: scheduler, file system e driver stanno tutti dentro il kernel. QNX e Minix 3 sono microkernel; Windows è un kernel ibrido.",
      "Il doppio >> aggiunge in fondo al file senza cancellare quello che c'era. Il singolo > invece sovrascrive.",
      "Quando scade il quanto, lo scheduler toglie la CPU al processo, che però ha ancora tutto per continuare: torna Pronto, in coda.",
      "Il PCB è la «carta d'identità» del processo: PID, stato, program counter e registri salvati, così il processo può ripartire da dove si era fermato.",
      "Real time vuol dire rispettare una scadenza sempre, anche nel caso peggiore (airbag, freni). Non vuol dire essere il più veloce in media.",
      "Un file occupa blocchi interi: 5000 byte non stanno in un blocco da 4096, ne servono 2, cioè 8192 byte sul disco."
    ],
    web: [
      "La pagina sta nella cartella squadre: per arrivare a css/stile.css bisogna prima salire di un livello con ../, quindi ../css/stile.css.",
      "alt è il testo alternativo: lo legge lo screen reader e compare se l'immagine non si carica.",
      "Erano aperti prima <p> e poi <strong>: si chiudono al contrario, prima </strong> poi </p>.",
      "colspan=\"2\" fa occupare alla cella due colonne, per stare sopra le due celle della riga sotto.",
      "Il punto sceglie per classe: .avviso prende gli elementi con class=\"avviso\" (va bene anche p.avviso).",
      "rgb(255, 136, 0) in esadecimale: 255 = FF, 136 = 88, 0 = 00, quindi #ff8800 (forma breve #f80).",
      "Con due valori il primo vale per sopra e sotto, il secondo per destra e sinistra: 10px 20px.",
      "Con content-box la larghezza visibile è width + 2 × padding + 2 × bordo = 200 + 20 + 10 = 230 px."
    ]
  },
  B: {
    so: [
      "La shell è l'interfaccia da cui si danno ordini al sistema: grafica (Esplora risorse) o a riga di comando (cmd, PowerShell). Chi comanda l'hardware è il kernel.",
      "In kernel mode la CPU può eseguire le istruzioni privilegiate e accedere a tutta la memoria: è la modalità in cui lavora il kernel.",
      "Un'app gira in user mode: se sbaglia, il kernel chiude solo lei e gli altri programmi continuano.",
      "La pipe | collega due comandi: l'uscita di tasklist diventa l'ingresso di find, che tiene solo le righe con «chrome».",
      "Quando arrivano i dati, il processo ha di nuovo tutto tranne la CPU: va in Pronto e aspetta il suo turno. Non torna subito in Esecuzione.",
      "Il programma è un file fermo sul disco; il processo è quel programma mentre gira, con la sua memoria e il suo stato.",
      "Con la multiprogrammazione, mentre un programma aspetta l'I/O la CPU passa a un altro: così non resta ferma.",
      "Sui processori x86 il kernel usa il ring 0 (tutti i permessi) e le applicazioni il ring 3 (il più limitato)."
    ],
    web: [
      "src dice al browser dove si trova il file dell'immagine.",
      "La pagina sta nella cartella calendario: per arrivare alla home si sale di un livello, ../index.html.",
      "Erano aperti prima <li> e poi <a>: si chiudono al contrario, prima </a> poi </li>.",
      "rowspan=\"2\" fa occupare alla cella due righe; colspan invece unisce colonne.",
      "Il cancelletto sceglie per id: #menu prende l'elemento con id=\"menu\" (va bene anche ul#menu).",
      "rgb(0, 128, 255) in esadecimale: 0 = 00, 128 = 80, 255 = FF, quindi #0080ff (forma breve #08f).",
      "Con quattro valori l'ordine è in senso orario da sopra: sopra, destra, sotto, sinistra, quindi 5px 10px 15px 20px.",
      "Con border-box padding e bordo stanno dentro i 300 px: 300 − 2 × 20 − 2 × 5 = 250 px per il testo."
    ]
  }
};
  if (typeof module !== "undefined" && module.exports) module.exports = S;
  else (root.NovaulaSpiegazioni = root.NovaulaSpiegazioni || {})["3e"] = S;
})(this);
