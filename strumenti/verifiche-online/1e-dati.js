/* Verifica online 1E Informatica (dicembre 2026): numeri, logica e sistema operativo.
   Nero, 2026-12-15: «a test for each class based on the same items: interactables, hints, sheet, two copies».
   Motore «a sezioni» (sito/contenuti/verifiche/online/sezioni.js). Fonte unica di domande E soluzioni (vedi 1d-dati.js).
   Teoria dalle slide della 1E: tecnologia-informazione, numeri-binari, ottale-ed-esadecimale, la-logica,
   sistema-operativo, ruolo-sistema-operativo. Livello medio-facile.
   Nelle domande a scelta la risposta giusta è sempre la prima: la pagina mescola le opzioni per ogni studente.
   Bilanciamento A/B: le stesse otto conversioni per tipo (2 binario, 2 ottale, 4 esadecimale), un'espressione
   con 2 variabili e una con 3, sei passi da ordinare. Totale 40 punti, voto = punti ÷ 4. */

function sc(q) { return { q: q, opzioni: [].slice.call(arguments, 1), ok: 0 }; }
function cv(x, da, a) { return { x: String(x), da: da, a: a }; }
function card(t, ok) { return { t: t, ok: ok }; }
function ap(q, spunto, guida) { return { q: q, spunto: spunto, guida: guida }; }

function conversioni(numeri) {
  return { tipo: "conversioni", titolo: "Conversioni tra basi", punti: 8, numeri: numeri,
    testo: "Converti ogni numero. Da base 10: divisioni successive per la base. Verso base 10: pesi delle posizioni (potenze della base). In esadecimale A = 10, B = 11, C = 12, D = 13, E = 14, F = 15." };
}
function verita(e1, f1, e2, f2) {
  return { tipo: "verita", titolo: "Tabelle di verità", punti: 8, variabili: ["A", "B", "C"],
    espressioni: [{ e: e1, f: f1 }, { e: e2, f: f2 }],
    testo: "Le variabili valgono 0 (falso) o 1 (vero). Calcola prima quello che sta tra parentesi e il NOT, poi AND e OR." };
}
function scelta(domande) { return { tipo: "scelta", titolo: "Domande a scelta", punti: 6, domande: domande }; }
function software(carte) {
  return { tipo: "categorie", titolo: "Hardware, software di base, software applicativo", punti: 6,
    gruppi: ["Software di base", "Software applicativo", "Hardware"], carte: carte,
    testo: "Software di base: fa funzionare la macchina e permette agli altri programmi di girare. Software applicativo: serve all'utente per un compito preciso. Hardware: la parte che puoi toccare." };
}
function ordina(titolo, passi) { return { tipo: "ordina", titolo: titolo, punti: 6, passi: passi }; }
function aperte(domande) { return { tipo: "aperte", titolo: "Domande aperte", punti: 6, domande: domande }; }

var DOPPIO_CLIC = ["Il mouse invia il doppio clic al computer", "La shell capisce su quale icona hai cliccato", "Il sistema operativo trova il file del programma sul disco",
  "Il programma viene copiato dal disco nella RAM", "Il kernel crea un nuovo processo e gli dà la CPU", "La finestra del programma compare sullo schermo"];
var TASTO = ["Premi il tasto A sulla tastiera", "La tastiera invia un codice al computer", "Il sistema operativo passa il codice al programma aperto",
  "La CPU esegue le istruzioni del programma", "La scheda video disegna la lettera", "La A compare sullo schermo"];

var VERIFICA = {
  A: { tipo: "sezioni", sezioni: [
    conversioni([cv(46, 10, 2), cv("110101", 2, 10), cv(83, 10, 8), cv("157", 8, 10), cv(175, 10, 16), cv("2C", 16, 10), cv(250, 10, 16), cv("7B", 16, 10)]),
    verita("NOT A OR B", "!A || B", "(A AND B) OR C", "(A && B) || C"),
    scelta([
      sc("Che cosa studia l'informatica?", "Il trattamento automatico dell'informazione", "Solo come si costruiscono i computer", "Solo i videogiochi", "La storia delle macchine da calcolo"),
      sc("Quale di questi è software di base?", "Il driver della stampante", "Il browser", "LibreOffice Calc", "Un videogioco"),
      sc("Che cos'è il kernel?", "Il nucleo del sistema operativo: l'unico che parla direttamente con l'hardware", "L'interfaccia con finestre e icone", "Un'applicazione per scrivere", "Il disco su cui si salvano i file"),
      sc("Che cos'è un processo?", "Un programma in esecuzione", "Un file salvato sul disco", "Una periferica di input", "Un tipo di cavo"),
      sc("Quale di queste è un'informazione e non solo un dato?", "Lunedì la verifica di informatica è alla seconda ora", "38,2", "9:05", "#FF0000"),
      sc("In esadecimale, quanto vale la cifra F?", "15", "16", "6", "F non è una cifra")
    ]),
    software([card("Il sistema operativo", 0), card("Il driver della stampante", 0), card("Il browser", 1), card("Scratch", 1), card("La CPU", 2), card("La tastiera", 2)]),
    ordina("Doppio clic su un'icona: che cosa succede, in ordine?", DOPPIO_CLIC),
    aperte([
      ap("Spiega la differenza tra kernel e shell e fai un esempio di che cosa fa ciascuno.",
        "Il sistema operativo è fatto a strati: chi sta vicino all'hardware e chi sta vicino a te?",
        ["Kernel: il nucleo del sistema operativo, gestisce processi, memoria, file e driver (1 punto).",
          "È l'unico che parla direttamente con l'hardware (1 punto).",
          "Shell: il guscio con cui l'utente dà ordini al kernel, grafica (finestre) o a riga di comando; un esempio giusto per tutti e due (1 punto)."]),
      ap("Che differenza c'è tra un dato e un'informazione? Fai un esempio che trasformi un dato in un'informazione.",
        "Un numero da solo dice qualcosa? Che cosa gli serve per diventare utile?",
        ["Il dato è un valore grezzo: da solo non dice niente (1 punto).",
          "Diventa informazione quando ha un contesto e un significato e permette di decidere qualcosa (1 punto).",
          "Esempio corretto, come 38,2 → temperatura corporea 38,2 °C → hai la febbre, resti a casa (1 punto)."])
    ])
  ] },
  B: { tipo: "sezioni", sezioni: [
    conversioni([cv(51, 10, 2), cv("101110", 2, 10), cv(75, 10, 8), cv("241", 8, 10), cv(190, 10, 16), cv("3A", 16, 10), cv(233, 10, 16), cv("9F", 16, 10)]),
    verita("A AND NOT B", "A && !B", "A AND (B OR C)", "A && (B || C)"),
    scelta([
      sc("Quali sono i quattro verbi dell'informatica?", "Raccogliere, conservare, elaborare, trasmettere", "Accendere, spegnere, salvare, stampare", "Leggere, scrivere, contare, disegnare", "Comprare, installare, aggiornare, buttare"),
      sc("Quale di questi è software applicativo?", "LibreOffice Calc", "Il sistema operativo", "Il driver della scheda video", "Il firmware UEFI"),
      sc("Che cos'è la shell?", "Il guscio che ti permette di dare ordini al kernel, con le finestre o con i comandi", "Il nucleo che parla con l'hardware", "La memoria di lavoro", "Un antivirus"),
      sc("Quale di questi lavori NON lo fa il sistema operativo?", "Scrivere i documenti al posto tuo", "Assegnare la RAM ai programmi", "Organizzare file e cartelle", "Gestire utenti e password"),
      sc("Un dato diventa informazione quando…", "Ha un contesto e un significato", "È scritto in binario", "È salvato sul disco", "È molto grande"),
      sc("Quali cifre usa il sistema ottale?", "Le otto cifre da 0 a 7", "Le otto cifre da 1 a 8", "Le cifre da 0 a 9 e le lettere da A a F", "Solo 0 e 1")
    ]),
    software([card("Il firmware UEFI", 0), card("Il kernel", 0), card("LibreOffice Calc", 1), card("Minecraft", 1), card("La RAM", 2), card("Il monitor", 2)]),
    ordina("Premi un tasto: che cosa succede, in ordine?", TASTO),
    aperte([
      ap("Elenca tre lavori del sistema operativo e per ognuno fai un esempio di quando lo vedi all'opera.",
        "Pensa a che cosa succede quando ascolti musica mentre scrivi, quando salvi un file, quando inserisci una chiavetta.",
        ["Primo lavoro con un esempio giusto (processi, memoria, file system, periferiche, interfaccia, sicurezza) (1 punto).",
          "Secondo lavoro con un esempio giusto (1 punto).",
          "Terzo lavoro con un esempio giusto (1 punto)."]),
      ap("Spiega con parole tue le regole di AND, OR e NOT, con un esempio di frase per ciascuna.",
        "Quando è vera una frase con «e»? E una con «o»? Che cosa fa il «non»?",
        ["AND: vero solo se sono vere tutte e due le parti, con un esempio giusto (1 punto).",
          "OR: vero se almeno una parte è vera, con un esempio giusto (1 punto).",
          "NOT: rovescia il valore, il vero diventa falso e viceversa, con un esempio giusto (1 punto)."])
    ])
  ] }
};

var SIMULAZIONE = {
  A: { tipo: "sezioni", sezioni: [
    conversioni([cv(38, 10, 2), cv("1101011", 2, 10), cv(60, 10, 8), cv("132", 8, 10), cv(171, 10, 16), cv("4D", 16, 10), cv(222, 10, 16), cv("A5", 16, 10)]),
    verita("NOT (A AND B)", "!(A && B)", "(A OR B) AND NOT C", "(A || B) && !C"),
    scelta([
      sc("Da quali parole nasce «informatica»?", "Informazione e automatica", "Informazione e matematica", "Informare e tecnica", "Informazione e telematica"),
      sc("Che cos'è il firmware (UEFI o BIOS)?", "Il programma scritto nella scheda madre che parte per primo all'accensione", "Il programma per scrivere testi", "Un tipo di virus", "La memoria di lavoro"),
      sc("Chi decide quale processo usa la CPU e per quanto tempo?", "Il sistema operativo", "L'utente, con il mouse", "La stampante", "Il monitor"),
      sc("Che cos'è un driver?", "Un programma che insegna al sistema operativo a usare una periferica", "Un tipo di processore", "Il cavo della stampante", "Un file di testo"),
      sc("Ogni computer fa sempre tre cose. Quali?", "Input, elaborazione, output", "Accendere, lavorare, spegnere", "Scrivere, salvare, stampare", "Leggere, contare, disegnare"),
      sc("In esadecimale, quale cifra viene dopo il 9?", "A", "10", "G", "0")
    ]),
    software([card("Windows", 0), card("Il driver della scheda video", 0), card("WhatsApp", 1), card("LibreOffice Writer", 1), card("Il disco SSD", 2), card("Il mouse", 2)]),
    ordina("Metti in ordine queste tappe, dalla più antica", ["Charles Babbage progetta la macchina analitica, un calcolatore meccanico", "Negli USA entra in funzione l'ENIAC, un grande computer elettronico",
      "Nei Bell Labs nasce il transistor, un minuscolo interruttore elettronico", "Intel mette in vendita il primo microprocessore, il 4004", "Tim Berners-Lee inventa il World Wide Web", "Esce il primo iPhone"]),
    aperte([
      ap("Che differenza c'è tra software di base e software applicativo? Fai due esempi per tipo.",
        "Che cosa succede al computer se disinstalli un videogioco? E se togli il sistema operativo?",
        ["Software di base: fa funzionare la macchina e permette agli altri programmi di girare (1 punto).",
          "Software applicativo: serve all'utente per un compito preciso (1 punto).",
          "Due esempi giusti per tipo (per esempio sistema operativo e driver; browser e Calc) (1 punto)."]),
      ap("Ogni computer fa sempre tre cose: input, elaborazione, output. Spiegale con l'esempio di quando premi un tasto.",
        "Segui la lettera: da dove entra, chi la lavora, dove la vedi.",
        ["Input: il tasto premuto entra come codice dalla tastiera (1 punto).",
          "Elaborazione: la CPU esegue le istruzioni del programma su quel dato (1 punto).",
          "Output: la lettera compare sullo schermo (1 punto)."])
    ])
  ] },
  B: { tipo: "sezioni", sezioni: [
    conversioni([cv(57, 10, 2), cv("100110", 2, 10), cv(99, 10, 8), cv("216", 8, 10), cv(202, 10, 16), cv("1F", 16, 10), cv(140, 10, 16), cv("C3", 16, 10)]),
    verita("A OR NOT B", "A || !B", "NOT A AND (B OR C)", "!A && (B || C)"),
    scelta([
      sc("Che cos'è un dato?", "Un valore grezzo, senza contesto", "Un'informazione completa", "Un programma", "Una periferica"),
      sc("Quale di questi è software di base?", "Il sistema operativo", "WhatsApp", "Minecraft", "Scratch"),
      sc("Di che cosa si occupa il file system?", "Di organizzare file e cartelle sul disco e ricordare dove sono", "Della velocità della CPU", "Del volume delle casse", "Delle password del Wi-Fi"),
      sc("Quando usi finestre e icone, con quale parte del sistema operativo parli?", "La shell", "Il kernel", "Il firmware", "Il driver"),
      sc("Che cosa fa la RAM?", "Tiene i dati mentre si lavora", "Conserva i file a computer spento", "Stampa i documenti", "Esegue le istruzioni"),
      sc("Quanto vale 10 in esadecimale, scritto in decimale?", "16", "10", "2", "8")
    ]),
    software([card("Il kernel", 0), card("Il driver del mouse", 0), card("Google Chrome", 1), card("Scratch", 1), card("La scheda madre", 2), card("La stampante", 2)]),
    ordina("Da decimale a binario: metti in ordine i passi", ["Dividi il numero per 2", "Scrivi il resto, 0 oppure 1", "Dividi il quoziente di nuovo per 2",
      "Continua finché il quoziente arriva a 0", "Leggi i resti dal basso verso l'alto", "Scrivi il numero binario e controllalo con i pesi"]),
    aperte([
      ap("Che cos'è un processo? Che cosa fa il sistema operativo con i processi?",
        "Apri Gestione attività: che cosa vedi nella scheda Processi?",
        ["Un processo è un programma in esecuzione (1 punto).",
          "Il sistema operativo decide quale processo usa la CPU e per quanto tempo (1 punto).",
          "Esempio giusto: aprendo un programma il kernel crea un processo; da Gestione attività lo puoi chiudere con Termina attività (1 punto)."]),
      ap("Spiega come si converte un numero da decimale a esadecimale, con l'esempio di 30.",
        "È come per il binario, ma si divide per 16. Che cifra scrivi per il resto 14?",
        ["Si divide per 16 e si scrivono i resti, finché il quoziente arriva a 0 (1 punto).",
          "I resti da 10 a 15 si scrivono con le lettere A–F e si leggono dal basso verso l'alto (1 punto).",
          "30 : 16 = 1 resto 14 (E); 1 : 16 = 0 resto 1, quindi 30 = 1E (1 punto)."])
    ])
  ] }
};

var INFO = {
  classe: "1E · Informatica", id: "1e", titolo: "Numeri, logica e sistema operativo", esercizi: "Sei",
  voto: "Totale 40 punti, voto = punti ÷ 4."
};
if (typeof module !== "undefined") module.exports = { INFO: INFO, VERIFICA: VERIFICA, SIMULAZIONE: SIMULAZIONE };
