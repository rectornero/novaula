/* Verifica online 3E TPSI (dicembre 2026): numeri, sistema operativo, HTML e CSS, processi.
   Fonte unica di domande E soluzioni. build.js ne ricava:
   - sito/contenuti/verifiche/online/3e-simulazione.html (simulazione: con le soluzioni, si corregge da sola)
   - sito/contenuti/verifiche/online/3e-verifica-<codice>.html (verifica vera: SENZA soluzioni)
   - le chiavi di correzione in PDF (cartella condivisa, mai nel sito).
   Tutta la teoria viene dalle slide del Nuovo percorso 3E: tpsi-numerazione, tpsi-html, tpsi-css, tpsi-box-model,
   tpsi-sistema-operativo, tpsi-so-tipi, tpsi-processi. Livello: medio-facile.
   Bilanciamento: ogni verifica ha 6 conversioni (4 in base 2, una da/verso base 8 e una da/verso base 16; Nero 2026-12-14), 8 domande sul sistema operativo, 8 spazi di HTML e CSS,
   due Gantt (uno senza prelazione, uno con), due domande aperte. Versione A: FCFS + SJF con prelazione;
   versione B: SJF senza prelazione + Round Robin. Totale 40 punti, voto = punti ÷ 4. */

// Spazi da completare nel codice: ⟦n⟧. "accetta" = risposte giuste (si confrontano senza spazi e senza maiuscole).

var PUNTI = { conversioni: 6, so: 8, web: 8, processi: 10, aperte: 8 };

var REGOLE = {
  fcfs: "FCFS (First Come, First Served), senza prelazione: la CPU va a chi è arrivato per primo, e il processo la tiene finché finisce.",
  sjf: "SJF (Shortest Job First) senza prelazione: quando la CPU si libera, va al processo più corto tra quelli già arrivati, che poi la tiene finché finisce.",
  srtf: "SJF con prelazione: a ogni istante lavora il processo con la durata residua (il tempo che gli manca) più corta tra quelli arrivati. Se arriva un processo più corto del residuo di chi lavora, gli toglie la CPU. A parità di residuo continua chi sta già lavorando.",
  rr: "Round Robin con quanto q = 2: ogni processo usa la CPU per al massimo 2 unità, poi, se non ha finito, torna in fondo alla coda. Chi arriva nello stesso istante in cui scade il quanto entra in coda prima del processo interrotto."
};

function conv(x, da, a) { return { x: String(x), da: da, a: a }; }
function so(q, opzioni, ok) { return { q: q, opzioni: opzioni, ok: ok }; }

var VERIFICA = {
  A: {
    conversioni: [conv("13", 10, 2), conv("45", 10, 2), conv("87", 10, 8), conv("1011", 2, 10), conv("110101", 2, 10), conv("3C", 16, 10)],
    so: [
      so("Che cos'è il kernel?", ["Il nucleo del sistema operativo: sempre in memoria, è l'unico che parla direttamente con l'hardware", "La finestra nera in cui si scrivono i comandi", "Il programma che disegna il desktop e le finestre", "Un componente della CPU che esegue i calcoli"], 0),
      so("Un programma Java, in user mode, deve scrivere in un file. Come fa?", ["Scrive direttamente sui blocchi del disco", "Chiede al kernel con una chiamata di sistema", "Passa da solo in ring 0 e scrive", "Chiede la password dell'amministratore"], 1),
      so("Quale di questi sistemi usa un kernel monolitico?", ["QNX", "Minix 3", "Linux", "Windows 11"], 2),
      so("Che cosa fa il comando echo ciao >> nota.txt?", ["Sovrascrive nota.txt con la parola ciao", "Mostra il contenuto di nota.txt", "Cancella nota.txt", "Aggiunge la riga ciao in fondo a nota.txt"], 3),
      so("Un processo è in Esecuzione e scade il suo quanto di tempo. In quale stato va?", ["Pronto", "Attesa", "Terminato", "Nuovo"], 0),
      so("Che cosa contiene il PCB (Process Control Block) di un processo?", ["Il codice sorgente del programma", "PID, stato, program counter e registri salvati", "L'elenco di tutti i file del disco", "Le password degli utenti"], 1),
      so("Che cosa garantisce un sistema real time?", ["Di essere il più veloce in media", "Di non andare mai in crash", "Una risposta entro una scadenza, anche nel caso peggiore", "Di usare poca batteria"], 2),
      so("Il disco usa blocchi da 4096 byte. Quanto spazio occupa sul disco un file di 5000 byte?", ["5000 byte", "4096 byte", "904 byte", "8192 byte"], 3)
    ],
    web: [
      { intro: "Il sito del torneo ha questi file: index.html, css/stile.css, img/logo.png e la cartella squadre con la pagina squadre/3e.html. Completa la pagina squadre/3e.html.",
        codice: '<!DOCTYPE html>\n<html lang="it">\n<head>\n  <meta charset="utf-8">\n  <title>La squadra della 3E</title>\n  <link rel="stylesheet" href="⟦0⟧">\n</head>\n<body>\n  <img src="../img/logo.png" ⟦1⟧="Logo del torneo">\n  <p>Si gioca <strong>venerdì alle 10⟦2⟧\n  <table>\n    <tr><th ⟦3⟧="2">Risultati</th></tr>\n    <tr><td>Partita 1</td><td>3-2</td></tr>\n  </table>\n</body>\n</html>',
        aiuti: ["il foglio di stile è css/stile.css, ma questa pagina sta nella cartella squadre", "l'attributo con il testo che legge lo screen reader se l'immagine non si vede", "chiudi gli elementi ancora aperti, nell'ordine giusto", "la cella di intestazione deve occupare due colonne"],
        accetta: [["../css/stile.css"], ["alt"], ["</strong></p>"], ["colspan"]] },
      { intro: "Nella pagina ci sono paragrafi <p class=\"avviso\"> e una <div class=\"card\">. Completa stile.css.",
        codice: '⟦4⟧ {\n  color: ⟦5⟧;\n  margin: ⟦6⟧;\n}\n.card {\n  box-sizing: content-box;\n  width: 200px;\n  padding: 10px;\n  border: 5px solid #11845f;\n}\n/* la card, sullo schermo, è larga ⟦7⟧ px */',
        aiuti: ["il selettore che sceglie solo gli elementi con class=\"avviso\"", "arancione, cioè rgb(255, 136, 0), scritto in esadecimale #RRGGBB", "10px sopra e sotto, 20px a destra e a sinistra, nella forma breve con due valori", "fai il conto: content-box, larghezza visibile = width + 2 × padding + 2 × border"],
        accetta: [[".avviso", "p.avviso"], ["#ff8800", "#f80"], ["10px 20px", "10px 20px 10px 20px"], ["230", "230px"]] }
    ],
    processi: { tabella: [[0, 6], [1, 3], [3, 6], [4, 2]], gantt: ["fcfs", "srtf"], celle: 20 },
    aperte: [
      { q: "Un programma Java scrive «ciao» in un file. Spiega che cosa sono user mode e kernel mode, e descrivi il percorso dalla riga di Java fino al disco.",
        spunto: "Parla di quattro cose: che cosa non può fare un'app in user mode, che cosa può fare il kernel in kernel mode, la chiamata di sistema che fa passare dall'uno all'altro, e chi scrive davvero sul disco prima del ritorno in user mode.",
        guida: ["User mode: la modalità limitata delle applicazioni; vedono solo la propria memoria, niente istruzioni privilegiate (1 punto).", "Kernel mode: la modalità con tutti i permessi, in cui gira il kernel; può parlare con le periferiche (1 punto).", "Il programma non tocca il disco: fa una chiamata di sistema (write, WriteFile) e la CPU passa in kernel mode a un ingresso fissato dal kernel (1 punto).", "Il kernel controlla i permessi, il file system e il driver scrivono sul disco, poi la CPU torna in user mode con il risultato o un errore (1 punto)."] },
      { q: "Spiega la differenza tra un selettore di classe e un selettore id in CSS: come si scrivono nell'HTML e nel CSS, quante volte si possono usare in una pagina. Fai un esempio per ciascuno.",
        spunto: "Confronta class=\"…\" con id=\"…\" nell'HTML e il punto con il cancelletto nel CSS; poi chiediti: la stessa classe può stare su tre paragrafi? E lo stesso id?",
        guida: ["Classe: attributo class=\"nome\" nell'HTML, selettore .nome nel CSS (1 punto).", "Id: attributo id=\"nome\" nell'HTML, selettore #nome nel CSS (1 punto).", "La stessa classe si usa su tanti elementi; un id è unico nella pagina (1 punto).", "Un esempio corretto per ciascuno, con regola CSS ed elemento HTML (1 punto)."] }
    ]
  },
  B: {
    conversioni: [conv("11", 10, 2), conv("52", 10, 2), conv("94", 10, 16), conv("1101", 2, 10), conv("101011", 2, 10), conv("146", 8, 10)],
    so: [
      so("Che cos'è la shell?", ["Il nucleo che comanda l'hardware", "L'interfaccia con cui si danno ordini al sistema, grafica o a riga di comando", "Una parte della RAM riservata al sistema", "Il driver della scheda video"], 1),
      so("Che cosa può fare la CPU in kernel mode?", ["Solo leggere la memoria del programma che sta eseguendo", "Eseguire istruzioni privilegiate e accedere a tutta la memoria", "Solo aprire le finestre", "Niente: è la modalità di risparmio energetico"], 1),
      so("Un'applicazione in user mode va in crash. Che cosa succede di solito?", ["Si ferma tutto il computer", "Compare la schermata di errore e il PC si riavvia", "Il kernel chiude quell'applicazione e gli altri programmi continuano", "Si cancellano i file aperti"], 2),
      so("Nel comando tasklist | find \"chrome\", che cosa fa il simbolo |?", ["Salva l'uscita in un file chiamato find", "Manda l'uscita di tasklist come ingresso a find", "Esegue i due comandi uno dopo l'altro senza collegarli", "Cancella i processi di chrome"], 1),
      so("Un processo è in Attesa e arrivano i dati che aspettava dal disco. In quale stato va?", ["Esecuzione", "Terminato", "Nuovo", "Pronto"], 3),
      so("Che differenza c'è tra programma e processo?", ["Nessuna: sono sinonimi", "Il programma è un file fermo sul disco, il processo è quel programma in esecuzione", "Il processo è il file sul disco, il programma è in esecuzione", "Il programma sta nella RAM, il processo nel disco"], 1),
      so("A che cosa serve la multiprogrammazione?", ["A non lasciare la CPU ferma mentre un programma aspetta l'I/O", "A usare più monitor insieme", "A scrivere programmi in più linguaggi", "A spegnere la CPU quando non serve"], 0),
      so("Nei processori x86 Windows e Linux usano due anelli (ring). Quali?", ["Ring 1 per il kernel, ring 2 per le applicazioni", "Ring 3 per il kernel, ring 0 per le applicazioni", "Ring 0 per il kernel, ring 3 per le applicazioni", "Tutti e quattro, uno per tipo di programma"], 2)
    ],
    web: [
      { intro: "Il sito del torneo ha questi file: index.html, css/stile.css, img/campo.jpg e la cartella calendario con la pagina calendario/giornata1.html. Completa la pagina calendario/giornata1.html.",
        codice: '<body>\n  <h1>Prima giornata</h1>\n  <img ⟦0⟧="../img/campo.jpg" alt="Il campo della palestra">\n  <ul>\n    <li><a href="⟦1⟧">Torna alla home</a></li>\n    <li><a href="regole.html">Regole⟦2⟧\n  </ul>\n  <table>\n    <tr><td ⟦3⟧="2">Girone A</td><td>Squadra Rossa</td></tr>\n    <tr><td>Squadra Blu</td></tr>\n  </table>\n</body>',
        aiuti: ["l'attributo che dice al browser dove si trova il file dell'immagine", "la home è index.html, nella cartella principale; questa pagina sta nella cartella calendario", "chiudi gli elementi ancora aperti, nell'ordine giusto", "la cella «Girone A» deve occupare due righe"],
        accetta: [["src"], ["../index.html"], ["</a></li>"], ["rowspan"]] },
      { intro: "Nella pagina c'è un elenco <ul id=\"menu\"> e una <div class=\"box\">. Completa stile.css.",
        codice: '⟦4⟧ {\n  background: ⟦5⟧;\n  padding: ⟦6⟧;\n}\n.box {\n  box-sizing: border-box;\n  width: 300px;\n  padding: 20px;\n  border: 5px solid navy;\n}\n/* lo spazio per il testo dentro .box è largo ⟦7⟧ px */',
        aiuti: ["il selettore che sceglie solo l'elemento con id=\"menu\"", "azzurro, cioè rgb(0, 128, 255), scritto in esadecimale #RRGGBB", "5px sopra, 10px a destra, 15px sotto, 20px a sinistra, nella forma breve con quattro valori", "fai il conto: con border-box padding e bordo stanno dentro i 300px"],
        accetta: [["#menu", "ul#menu"], ["#0080ff", "#08f"], ["5px 10px 15px 20px"], ["250", "250px"]] }
    ],
    processi: { tabella: [[0, 4], [1, 6], [2, 3], [5, 2]], gantt: ["sjf", "rr"], celle: 18 },
    aperte: [
      { q: "Spiega che cosa sono il kernel e la shell, con un esempio di ciascuno in Windows. Poi spiega perché, se va in crash un'app, si chiude solo lei, mentre un errore in un driver può fermare tutto il computer.",
        spunto: "Pensa a chi comanda l'hardware e a da dove dai i comandi (cmd, PowerShell, Esplora risorse). Per il crash: in quale modalità gira un'app e in quale un driver?",
        guida: ["Kernel: il nucleo, sempre in memoria, l'unico che comanda l'hardware; in Windows ntoskrnl.exe o semplicemente «il kernel di Windows» (1 punto).", "Shell: l'interfaccia per dare ordini, grafica (Esplora risorse) o testuale (cmd, PowerShell) (1 punto).", "L'app gira in user mode: se sbaglia, la CPU genera un'eccezione e il kernel chiude solo quel processo (1 punto).", "Il driver gira in kernel mode: nessuno sopra lo può fermare, il sistema si blocca (schermata di errore, kernel panic; esempio CrowdStrike facoltativo) (1 punto)."] },
      { q: "Spiega i quattro strati del box model, dall'interno verso l'esterno, e la differenza tra box-sizing: content-box e border-box, con un esempio di calcolo.",
        spunto: "Dall'interno: contenuto, poi lo spazio interno, poi la cornice, poi lo spazio esterno. Per il calcolo prova width 300, padding 20, bordo 5 con le due regole.",
        guida: ["Gli strati in ordine: contenuto, padding, bordo, margine (1 punto).", "Che cosa è ciascuno: padding spazio interno, bordo la cornice, margine spazio esterno trasparente (1 punto).", "content-box: width misura solo il contenuto, padding e bordo si aggiungono; border-box: width comprende padding e bordo (1 punto).", "Un esempio numerico corretto, per esempio width 300, padding 20, bordo 5: 350 con content-box, 300 con border-box (1 punto)."] }
    ]
  }
};

var SIMULAZIONE = {
  A: {
    conversioni: [conv("9", 10, 2), conv("37", 10, 2), conv("70", 10, 8), conv("1110", 2, 10), conv("100110", 2, 10), conv("2D", 16, 10)],
    so: [
      so("Il sistema operativo si può vedere in due modi. Quali?", ["Come macchina estesa e come gestore di risorse", "Come linguaggio di programmazione e come compilatore", "Come hardware e come firmware", "Come browser e come server"], 0),
      so("Quale parte del sistema operativo decide quale processo usa la CPU?", ["Il file system", "Lo scheduler", "Il driver della stampante", "La shell"], 1),
      so("In un microkernel un driver sbaglia. Che cosa succede di solito?", ["Si ferma tutto il computer", "Si cancella il kernel", "Si chiude e riparte solo quel driver, il resto continua", "Il computer passa in ring 3"], 2),
      so("Che cosa fa il simbolo > in echo ciao > nota.txt?", ["Aggiunge ciao in fondo al file", "Confronta due numeri", "Manda ciao a un altro comando", "Scrive ciao nel file, sovrascrivendo quello che c'era"], 3),
      so("Che cosa hanno in comune i thread di uno stesso processo?", ["La memoria del processo", "Il program counter", "Lo stack", "Niente: sono processi separati"], 0),
      so("Un processo in Esecuzione chiede un dato al disco. In quale stato va?", ["Pronto", "Attesa", "Terminato", "Resta in Esecuzione"], 1),
      so("L'airbag di un'auto deve aprirsi sempre entro pochi millisecondi. Che tipo di sistema serve?", ["Batch", "Time sharing", "Real time", "Distribuito"], 2),
      so("Linux a quale famiglia appartiene?", ["Windows NT", "MS-DOS", "Unix vero e proprio, con il codice di Unix", "Unix-like: idee di Unix, codice nuovo"], 3)
    ],
    web: [
      { intro: "Il sito ha questi file: index.html, stile.css (nella cartella principale), foto/coppa.jpg e la cartella news con la pagina news/finale.html. Completa la pagina news/finale.html.",
        codice: '<head>\n  <meta charset="utf-8">\n  <title>La finale</title>\n  <link rel="stylesheet" href="⟦0⟧">\n</head>\n<body>\n  <img src="⟦1⟧" alt="La coppa del torneo">\n  <h2>La finale <em>di venerdì⟦2⟧\n  <table>\n    <tr><td ⟦3⟧="3">Classifica</td></tr>\n    <tr><td>1ª</td><td>2ª</td><td>3ª</td></tr>\n  </table>\n</body>',
        aiuti: ["stile.css è nella cartella principale, questa pagina nella cartella news", "il percorso dell'immagine coppa.jpg, che è nella cartella foto", "chiudi gli elementi ancora aperti, nell'ordine giusto", "la cella deve occupare tre colonne"],
        accetta: [["../stile.css"], ["../foto/coppa.jpg"], ["</em></h2>"], ["colspan"]] },
      { intro: "Completa stile.css: tutti i titoli h2 gialli e centrati nella pagina, e una card.",
        codice: '⟦4⟧ {\n  color: ⟦5⟧;\n  margin: ⟦6⟧;\n}\n.card {\n  box-sizing: content-box;\n  width: 250px;\n  padding: 15px;\n  border: 2px solid black;\n}\n/* la card, sullo schermo, è larga ⟦7⟧ px */',
        aiuti: ["il selettore che sceglie tutti gli elementi h2", "giallo, cioè rgb(255, 255, 0), scritto in esadecimale #RRGGBB", "0 sopra e sotto, auto a destra e a sinistra, nella forma breve con due valori", "fai il conto: content-box, larghezza visibile = width + 2 × padding + 2 × border"],
        accetta: [["h2"], ["#ffff00", "#ff0"], ["0 auto", "0px auto", "0 auto 0 auto", "0px auto 0px auto"], ["284", "284px"]] }
    ],
    processi: { tabella: [[0, 5], [2, 4], [3, 1], [5, 3]], gantt: ["fcfs", "srtf"], celle: 16 },
    aperte: [
      { q: "Descrivi i cinque stati di un processo. Che cosa fa passare un processo da Esecuzione a Pronto? E da Esecuzione ad Attesa?",
        spunto: "Gli stati cominciano con N, P, E, A, T. Per i due passaggi pensa al quanto di tempo che scade e a un processo che aspetta dati dal disco.",
        guida: ["I cinque stati: Nuovo, Pronto, Esecuzione, Attesa, Terminato (1 punto).", "Che cosa vuol dire ciascuno, per esempio Pronto = ha tutto tranne la CPU (1 punto).", "Esecuzione → Pronto: scade il quanto, lo scheduler toglie la CPU (1 punto).", "Esecuzione → Attesa: il processo chiede I/O o aspetta un evento (un tasto, il disco) (1 punto)."] },
      { q: "Che differenza c'è tra head e body in una pagina HTML? Scrivi lo scheletro minimo di una pagina, con doctype, charset e title.",
        spunto: "Una delle due parti parla al browser e non si vede, l'altra è quello che vede il visitatore. Lo scheletro parte da <!DOCTYPE html> e ha meta charset e title dentro la head.",
        guida: ["head: informazioni sulla pagina per il browser, non si vedono nella pagina (1 punto).", "body: tutto ciò che il visitatore vede (1 punto).", "Scheletro con <!DOCTYPE html>, html lang, head, body nell'ordine giusto (1 punto).", "meta charset=\"utf-8\" e title dentro la head (1 punto)."] }
    ]
  },
  B: {
    conversioni: [conv("14", 10, 2), conv("41", 10, 2), conv("75", 10, 16), conv("1001", 2, 10), conv("110011", 2, 10), conv("132", 8, 10)],
    so: [
      so("Perché un file si chiama «astrazione»?", ["Perché è scritto in un linguaggio astratto", "Perché il programma vede una sequenza di byte con un nome, mentre il disco ha blocchi numerati", "Perché non occupa spazio", "Perché si può aprire solo dalla shell"], 1),
      so("Un utente amministratore apre la calcolatrice. In quale modalità gira la calcolatrice?", ["Kernel mode, perché l'utente è amministratore", "Ring 0", "User mode, come tutte le applicazioni", "Dipende dal disco"], 2),
      so("Quale kernel usa Android?", ["Il kernel Linux", "Il kernel di Windows", "QNX", "Nessun kernel"], 0),
      so("Che cosa fa un sistema time sharing?", ["Esegue i lavori uno alla volta, di notte", "Dà a ogni processo pronto un quanto di tempo a turno", "Fa lavorare tanti computer come uno solo", "Garantisce sempre una scadenza"], 1),
      so("Che cosa succede in un cambio di contesto?", ["Si cambia l'utente del computer", "Si riavvia il sistema operativo", "Si cambia la lingua della tastiera", "Si salva lo stato di un processo nel suo PCB e si carica quello di un altro"], 3),
      so("Che cos'è il PID?", ["Il numero con cui il sistema distingue un processo dagli altri", "La password del processo", "La priorità più alta", "Il nome del file del programma"], 0),
      so("Che cosa elenca il comando tasklist in cmd?", ["I file della cartella", "Le cartelle del disco", "I processi in esecuzione", "Gli utenti collegati"], 2),
      so("Il disco usa blocchi da 4096 byte. Quanto spazio occupa sul disco un file di 9000 byte?", ["9000 byte", "8192 byte", "4096 byte", "12 288 byte"], 3)
    ],
    web: [
      { intro: "Il sito ha questi file: index.html, css/tema.css, img/pallone.png e la cartella giocatori con la pagina giocatori/elenco.html. Completa la pagina index.html, che sta nella cartella principale.",
        codice: '<head>\n  <meta charset="utf-8">\n  <title>Torneo</title>\n  <link rel="stylesheet" href="⟦0⟧">\n</head>\n<body>\n  <a ⟦1⟧="giocatori/elenco.html">I giocatori</a>\n  <ul>\n    <li><strong>Portiere⟦2⟧\n  </ul>\n  <table>\n    <tr><td ⟦3⟧="3">Riserve</td><td>Ala</td></tr>\n    <tr><td>Difensore</td></tr>\n    <tr><td>Attaccante</td></tr>\n  </table>\n</body>',
        aiuti: ["il foglio di stile tema.css è nella cartella css; questa pagina è nella cartella principale", "l'attributo del link che dice dove porta", "chiudi gli elementi ancora aperti, nell'ordine giusto", "la cella «Riserve» deve occupare tre righe"],
        accetta: [["css/tema.css", "./css/tema.css"], ["href"], ["</strong></li>"], ["rowspan"]] },
      { intro: "Nella pagina ci sono paragrafi <p class=\"nota\"> e una <div class=\"box\">. Completa tema.css.",
        codice: '⟦4⟧ {\n  color: ⟦5⟧;\n  padding: ⟦6⟧;\n}\n.box {\n  box-sizing: border-box;\n  width: 400px;\n  padding: 30px;\n  border: 10px solid gray;\n}\n/* lo spazio per il testo dentro .box è largo ⟦7⟧ px */',
        aiuti: ["il selettore che sceglie solo gli elementi con class=\"nota\"", "viola, cioè rgb(128, 0, 128), scritto in esadecimale #RRGGBB", "8px su tutti e quattro i lati, nella forma più breve", "fai il conto: con border-box padding e bordo stanno dentro i 400px"],
        accetta: [[".nota", "p.nota"], ["#800080"], ["8px"], ["320", "320px"]] }
    ],
    processi: { tabella: [[0, 3], [1, 5], [3, 2], [4, 4]], gantt: ["sjf", "rr"], celle: 16 },
    aperte: [
      { q: "Confronta il kernel monolitico e il microkernel: che cosa gira dentro il kernel, che cosa succede se un driver sbaglia, un sistema vero per ciascuno.",
        spunto: "Chiediti dove stanno i driver e il file system nei due casi, e che cosa si ferma se un driver sbaglia. Esempi: Linux da una parte, QNX o Minix 3 dall'altra.",
        guida: ["Monolitico: scheduler, memoria, file system, driver e rete tutti dentro il kernel (1 punto).", "Microkernel: nel kernel solo il minimo (scheduler, memoria, messaggi); file system e driver sono processi fuori (1 punto).", "Driver che sbaglia: nel monolitico può cadere tutto; nel microkernel si riavvia solo il driver; il monolitico è più veloce (1 punto).", "Esempi: Linux (anche Android) monolitico; QNX o Minix 3 microkernel (1 punto)."] },
      { q: "Perché il contenuto (HTML) e l'aspetto (CSS) si tengono separati? Che vantaggio dà un foglio di stile esterno collegato da tutte le pagine del sito?",
        spunto: "Una parte dice che cosa è ogni pezzo, l'altra come appare. Pensa a cambiare il colore dei titoli in 30 pagine: con un solo file .css collegato da tutte, quanti file tocchi?",
        guida: ["HTML dice che cosa è ogni pezzo, CSS come appare (1 punto).", "Separati, si cambia l'aspetto senza toccare il contenuto (stampa, telefono, tema scuro) (1 punto).", "Un solo file .css collegato con <link> nella head da tutte le pagine (1 punto).", "Si cambia una riga e cambiano tutte le pagine; il file si scarica una volta e resta in cache (1 punto)."] }
    ]
  }
};

module.exports = { PUNTI: PUNTI, REGOLE: REGOLE, VERIFICA: VERIFICA, SIMULAZIONE: SIMULAZIONE };
