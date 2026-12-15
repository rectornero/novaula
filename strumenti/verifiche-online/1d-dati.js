/* Verifica online 1D Informatica (dicembre 2026): il computer, i numeri binari e Calc.
   Nero, 2026-12-15: «a test for each class based on the same items: interactables, hints, sheet, two copies».
   Motore «a sezioni» (sito/contenuti/verifiche/online/sezioni.js). Fonte unica di domande E soluzioni:
   build-sezioni.js ne ricava la simulazione (con soluzioni), la verifica vera (senza), la chiave per il database
   e le chiavi di correzione. Teoria dalle slide della 1D: componenti-del-computer, numeri-binari,
   conversioni-con-calc, calc-primi-passi, calc-formule. Livello medio-facile.
   Nelle domande a scelta la risposta giusta è sempre la prima: la pagina mescola le opzioni per ogni studente.
   Bilanciamento A/B: stesse sezioni, conversioni con lo stesso numero di cifre, formule di Calc dello stesso tipo.
   Totale 40 punti, voto = punti ÷ 4. */

function sc(q) { return { q: q, opzioni: [].slice.call(arguments, 1), ok: 0 }; }
function cv(x, da, a) { return { x: String(x), da: da, a: a }; }
function card(t, ok) { return { t: t, ok: ok }; }
function ap(q, spunto, guida) { return { q: q, spunto: spunto, guida: guida }; }

var GRUPPI = ["Input", "Output", "Elaborazione", "Memoria di massa", "Software"];
function parti(carte) {
  return { tipo: "categorie", titolo: "Le parti del computer", punti: 8, gruppi: GRUPPI, carte: carte,
    testo: "Metti ogni voce nel gruppo giusto. Input: i dati entrano. Output: i risultati escono. Elaborazione: dove si lavora sui dati. Memoria di massa: conserva i file anche a computer spento. Software: i programmi." };
}
function scelta(domande) { return { tipo: "scelta", titolo: "Domande a scelta", punti: 8, domande: domande }; }
function conversioni(numeri) {
  return { tipo: "conversioni", titolo: "Conversioni tra decimale e binario", punti: 8, numeri: numeri,
    testo: "Converti ogni numero. Usa lo schema: divisioni successive per passare a binario, pesi delle posizioni per tornare a decimale." };
}
function calc(intro, testo, aiuti, accetta) {
  return { tipo: "spazi", titolo: "Formule di Calc", punti: 8, blocchi: [{ intro: intro, testo: testo, codice: true, aiuti: aiuti, accetta: accetta }] };
}
function aperte(domande) { return { tipo: "aperte", titolo: "Domande aperte", punti: 8, domande: domande }; }

var VERIFICA = {
  A: { tipo: "sezioni", sezioni: [
    parti([card("Tastiera", 0), card("Microfono", 0), card("Stampante", 1), card("Casse", 1),
      card("RAM (memoria di lavoro)", 2), card("SSD", 3), card("Windows", 4), card("Google Chrome", 4)]),
    scelta([
      sc("Che cos'è un bit?", "Una cifra binaria: vale 0 oppure 1", "Un gruppo di 8 cifre binarie", "Un programma che converte i numeri", "La memoria di lavoro del computer"),
      sc("Quanti bit ci sono in un byte?", "8", "2", "10", "1024"),
      sc("Perché il computer lavora in binario?", "Perché i suoi circuiti hanno due stati facili da distinguere: corrente sì, corrente no", "Perché il binario occupa meno spazio sul disco", "Perché con il binario si scrivono solo i numeri pari", "Perché i programmi sono scritti in inglese"),
      sc("Nel numero 2026, quanto vale il 2 più a sinistra?", "2000", "2", "20", "200"),
      sc("Che cosa succede alla RAM quando spegni il computer?", "Si svuota: è una memoria volatile", "Conserva tutto fino alla prossima accensione", "Copia da sola i file sul disco", "Diventa più veloce"),
      sc("In Calc, che cosa indica l'indirizzo C3?", "La cella della colonna C e della riga 3", "La cella della riga C e della colonna 3", "Il terzo foglio del file", "Tre celle della colonna C"),
      sc("In Calc, quante celle ci sono nell'intervallo B2:C4?", "6", "3", "4", "8"),
      sc("In una cella di Calc compare ###. Che cosa vuol dire?", "La colonna è troppo stretta per mostrare il numero", "La formula divide per zero", "Il file è danneggiato", "Il numero è stato cancellato")
    ]),
    conversioni([cv(25, 10, 2), cv(44, 10, 2), cv(77, 10, 2), cv(150, 10, 2), cv("1110", 2, 10), cv("110110", 2, 10), cv("1010101", 2, 10), cv("10011100", 2, 10)]),
    calc("Il foglio dei voti: in B2:B6 ci sono 5 voti, in D2 c'è la soglia della sufficienza (6).",
      "B7   =⟦0⟧(B2:B6)\nB8   =MEDIA(⟦1⟧)\nB9   =⟦2⟧(B2:B6)\nB10  =⟦3⟧(B2:B6)\nC2   =SE(B2>=⟦4⟧;\"Sufficiente\";\"Insufficiente\")\nB11  =ARROTONDA(B8;⟦5⟧)\nB12  =(2+3)⟦6⟧4\nB13  =2⟦7⟧3",
      ["B7: la somma dei voti (scrivi il nome della funzione)", "B8: l'intervallo dei voti", "B9: il voto più alto", "B10: quante celle dell'intervallo contengono un numero",
        "C2 si trascina fino a C6: la soglia deve restare sempre D2", "B11: la media con un solo decimale", "B12: l'operatore che fa dare 20", "B13: l'operatore della potenza, che fa dare 8"],
      [["SOMMA"], ["B2:B6"], ["MAX"], ["CONTA.NUMERI"], ["$D$2", "D$2"], ["1"], ["*"], ["^"]]),
    aperte([
      ap("Spiega perché il computer lavora in binario e che cosa sono il bit e il byte. Fai l'esempio di un numero scritto con un byte.",
        "Pensa a un interruttore: quanti stati ha? Poi ricorda quante cifre binarie formano un byte e qual è il numero più grande che ci sta.",
        ["I circuiti hanno due stati facili da distinguere (corrente sì, corrente no): spento = 0, acceso = 1 (1 punto).",
          "Il bit è una cifra binaria: vale 0 oppure 1 (1 punto).",
          "Il byte è un gruppo di 8 bit (1 punto).",
          "Esempio corretto: un numero da 0 a 255 scritto con 8 bit, per esempio 5 = 00000101 (1 punto)."]),
      ap("Premi il tasto A, la lettera compare sullo schermo, poi salvi il file. Racconta che cosa succede usando le parole input, elaborazione, output e memoria di massa.",
        "Segui il dato: da dove entra, chi ci lavora, da dove esce, dove resta quando spegni.",
        ["Input: la tastiera manda il dato al computer (1 punto).",
          "Elaborazione: la CPU esegue le istruzioni, con la RAM come memoria di lavoro (1 punto).",
          "Output: la lettera compare sullo schermo (1 punto).",
          "Memoria di massa: salvando, il file va sul disco (HDD o SSD) e resta anche a computer spento (1 punto)."])
    ])
  ] },
  B: { tipo: "sezioni", sezioni: [
    parti([card("Mouse", 0), card("Scanner", 0), card("Monitor", 1), card("Cuffie", 1),
      card("CPU (il processore)", 2), card("Disco rigido (HDD)", 3), card("Chiavetta USB", 3), card("LibreOffice Calc", 4)]),
    scelta([
      sc("Che cos'è un byte?", "Un gruppo di 8 bit", "Una sola cifra binaria", "Un numero decimale da 0 a 9", "Un tipo di processore"),
      sc("Qual è il numero più grande che si scrive con 8 bit?", "255", "8", "128", "256"),
      sc("In binario, quanto vale ogni posizione rispetto a quella alla sua destra?", "Il doppio", "Dieci volte tanto", "La metà", "Lo stesso"),
      sc("Nel numero 3507, quanto vale il 5?", "500", "5", "50", "5000"),
      sc("Che differenza c'è tra RAM e disco?", "La RAM tiene i file aperti adesso e si svuota allo spegnimento; il disco conserva i file anche a computer spento", "La RAM conserva i file per sempre; il disco si svuota allo spegnimento", "Sono la stessa cosa con due nomi diversi", "La RAM è un programma, il disco è hardware"),
      sc("Rispetto a un HDD, un SSD è…", "Più veloce e senza parti in movimento", "Più lento e con piatti magnetici che girano", "Un tipo di RAM", "Un dispositivo di input"),
      sc("In Calc, quante celle ci sono nell'intervallo A1:B5?", "10", "2", "5", "7"),
      sc("In Calc scrivi 3.5 e il numero si allinea a sinistra. Perché?", "Calc l'ha preso per testo: i decimali si scrivono con la virgola", "È un numero troppo grande", "La colonna è troppo stretta", "È un numero negativo")
    ]),
    conversioni([cv(22, 10, 2), cv(39, 10, 2), cv(90, 10, 2), cv(201, 10, 2), cv("1101", 2, 10), cv("101011", 2, 10), cv("1100110", 2, 10), cv("10110111", 2, 10)]),
    calc("Il listino del negozio: in D2:D9 ci sono 8 prezzi, in H2 c'è lo sconto (10%).",
      "D10  =⟦0⟧(D2:D9)\nD11  =⟦1⟧(D2:D9)\nD12  =MIN(⟦2⟧)\nD13  =⟦3⟧(D2:D9)\nE2   =D2*(1-⟦4⟧)\nE10  =ARROTONDA(D11;⟦5⟧)\nF2   =SE(D2⟦6⟧5;\"Caro\";\"Economico\")\nG1   =7⟦7⟧2",
      ["D10: il totale dei prezzi (scrivi il nome della funzione)", "D11: il prezzo medio", "D12: l'intervallo dei prezzi", "D13: il prezzo più alto",
        "E2 si trascina fino a E9: lo sconto deve restare sempre H2", "E10: il prezzo medio con due decimali", "F2: «Caro» se il prezzo è maggiore di 5", "G1: l'operatore che fa dare 3,5"],
      [["SOMMA"], ["MEDIA"], ["D2:D9"], ["MAX"], ["$H$2", "H$2"], ["2"], [">"], ["/"]]),
    aperte([
      ap("Che differenza c'è tra hardware e software? Spiega perché servono tutti e due, con due esempi per ciascuno.",
        "Ricorda l'immagine del pianoforte e dello spartito.",
        ["Hardware: la parte fisica, tutto ciò che puoi toccare (1 punto).",
          "Software: i programmi, istruzioni che dicono all'hardware che cosa fare (1 punto).",
          "Due esempi giusti per ciascuno (per esempio tastiera e CPU; Windows e Calc) (1 punto).",
          "Servono tutti e due: senza programmi l'hardware non sa che cosa fare, senza hardware i programmi non hanno dove funzionare, come pianoforte e spartito (1 punto)."]),
      ap("Che differenza c'è tra RAM e disco? Perché un computer con poca RAM rallenta quando apri tanti programmi?",
        "Ricorda l'immagine della scrivania e dell'armadio.",
        ["La RAM tiene i programmi e i file aperti adesso: è velocissima ma più piccola (1 punto).",
          "La RAM è volatile e si svuota quando spegni; il disco è permanente (1 punto).",
          "Il disco conserva sistema, programmi e file salvati: è più grande ma più lento (1 punto).",
          "Con poca RAM la «scrivania» è piccola: i programmi aperti non ci stanno tutti e il computer rallenta (1 punto)."])
    ])
  ] }
};

var SIMULAZIONE = {
  A: { tipo: "sezioni", sezioni: [
    parti([card("Mouse", 0), card("Webcam", 0), card("Proiettore", 1), card("Cuffie", 1),
      card("CPU (il processore)", 2), card("RAM (memoria di lavoro)", 2), card("Chiavetta USB", 3), card("Minecraft", 4)]),
    scelta([
      sc("Quante cifre usa il sistema binario?", "2", "8", "10", "16"),
      sc("Quanto vale un byte?", "8 bit", "2 bit", "10 bit", "1000 bit"),
      sc("In binario i pesi delle posizioni, da destra, sono…", "1, 2, 4, 8, 16…", "1, 10, 100, 1000…", "1, 3, 9, 27…", "2, 4, 6, 8…"),
      sc("Nel numero 4812, quanto vale l'8?", "800", "8", "80", "8000"),
      sc("Dove finisce un file quando lo salvi?", "Sul disco, la memoria di massa", "Nella CPU", "Nella RAM, per sempre", "Nella tastiera"),
      sc("Che cosa fa la CPU?", "Esegue le istruzioni dei programmi", "Conserva i file a computer spento", "Mostra le immagini sullo schermo", "Trasforma la corrente di casa"),
      sc("In Calc, quante celle ci sono nell'intervallo A1:C2?", "6", "3", "5", "9"),
      sc("In Calc, con che cosa comincia sempre una formula?", "Con il segno =", "Con il segno +", "Con una lettera", "Con le virgolette")
    ]),
    conversioni([cv(19, 10, 2), cv(37, 10, 2), cv(66, 10, 2), cv(130, 10, 2), cv("1001", 2, 10), cv("100111", 2, 10), cv("1011011", 2, 10), cv("11000011", 2, 10)]),
    calc("Le spese della settimana: in B2:B8 la spesa di ogni giorno, in E1 il budget della settimana (50 €).",
      "B9   =⟦0⟧(B2:B8)\nB10  =⟦1⟧(B2:B8)\nB11  =MAX(⟦2⟧)\nB12  =⟦3⟧(B2:B8)\nC2   =B2/⟦4⟧\nB13  =ARROTONDA(B10;⟦5⟧)\nB14  =10⟦6⟧4\nB15  =(8+2)⟦7⟧5",
      ["B9: il totale delle spese (scrivi il nome della funzione)", "B10: la spesa media", "B11: l'intervallo delle spese", "B12: la spesa più bassa",
        "C2 si trascina fino a C8: il budget deve restare sempre E1", "B13: la spesa media con un decimale", "B14: l'operatore che fa dare 6", "B15: l'operatore che fa dare 2"],
      [["SOMMA"], ["MEDIA"], ["B2:B8"], ["MIN"], ["$E$1", "E$1"], ["1"], ["-"], ["/"]]),
    aperte([
      ap("Spiega come si converte un numero da decimale a binario con le divisioni successive, usando come esempio il numero 6.",
        "Dividi per 2 e guarda il resto. Quando ti fermi? In che ordine leggi i resti?",
        ["Si divide il numero per 2 e si scrive il resto, 0 o 1 (1 punto).",
          "Si continua a dividere il quoziente finché arriva a 0 (1 punto).",
          "I resti si leggono dal basso verso l'alto (1 punto).",
          "Esempio: 6 : 2 = 3 resto 0; 3 : 2 = 1 resto 1; 1 : 2 = 0 resto 1, quindi 6 = 110 (1 punto)."]),
      ap("HDD e SSD: come sono fatti? Quale sceglieresti per un portatile che porti ogni giorno a scuola, e perché?",
        "Uno ha parti che girano, l'altro no. Che cosa succede se il portatile prende un colpo nello zaino?",
        ["HDD: piatti magnetici che girano e una testina (1 punto).",
          "SSD: chip di memoria flash, senza parti in movimento (1 punto).",
          "L'SSD è più veloce e resiste meglio agli urti; l'HDD costa meno a parità di spazio (1 punto).",
          "Scelta motivata: per un portatile che si sposta, l'SSD regge meglio gli urti (1 punto)."])
    ])
  ] },
  B: { tipo: "sezioni", sezioni: [
    parti([card("Microfono", 0), card("Tastiera", 0), card("Monitor", 1), card("Stampante", 1),
      card("CPU (il processore)", 2), card("Disco rigido (HDD)", 3), card("SSD", 3), card("WhatsApp", 4)]),
    scelta([
      sc("Da dove viene la parola «bit»?", "Da binary digit, cifra binaria", "Da byte intero", "Da base italiana", "Da bus interno"),
      sc("Con 8 bit si scrivono i numeri da 0 a…", "255", "8", "100", "1000"),
      sc("Quanto conta uno 0 in un numero binario?", "Niente: vale zero volte il suo peso", "Sempre 1", "Il doppio del suo peso", "Quanto la cifra alla sua destra"),
      sc("Nel numero 1960, quanto vale il 9?", "900", "9", "90", "9000"),
      sc("Quale di questi è un dispositivo di output?", "La stampante", "La tastiera", "Il microfono", "Lo scanner"),
      sc("Che cos'è la scheda madre?", "Il circuito principale su cui si innestano CPU, RAM e schede", "Il programma che parte all'accensione", "Un tipo di stampante", "La memoria che si svuota allo spegnimento"),
      sc("In Calc, come si chiamano le colonne?", "Con le lettere: A, B, C…", "Con i numeri: 1, 2, 3…", "Con i nomi dei fogli", "Con i colori"),
      sc("In Calc, che cosa dà la formula =2+3*4?", "14", "20", "24", "9")
    ]),
    conversioni([cv(21, 10, 2), cv(50, 10, 2), cv(99, 10, 2), cv(170, 10, 2), cv("1100", 2, 10), cv("110001", 2, 10), cv("1001010", 2, 10), cv("11110000", 2, 10)]),
    calc("La classifica del torneo: in C2:C11 i punti di 10 squadre, in F1 i punti che servono per passare il turno (15).",
      "C12  =⟦0⟧(C2:C11)\nC13  =⟦1⟧(C2:C11)\nC14  =⟦2⟧(C2:C11)\nC15  =CONTA.NUMERI(⟦3⟧)\nD2   =SE(C2>=⟦4⟧;\"Passa\";\"Fuori\")\nC16  =ARROTONDA(C13;⟦5⟧)\nC17  =6⟦6⟧3\nC18  =3⟦7⟧2",
      ["C12: i punti totali (scrivi il nome della funzione)", "C13: la media dei punti", "C14: il punteggio più alto", "C15: l'intervallo dei punti",
        "D2 si trascina fino a D11: la soglia deve restare sempre F1", "C16: la media con due decimali", "C17: l'operatore che fa dare 18", "C18: l'operatore che fa dare 9"],
      [["SOMMA"], ["MEDIA"], ["MAX"], ["C2:C11"], ["$F$1", "F$1"], ["2"], ["*"], ["^"]]),
    aperte([
      ap("Spiega come si converte un numero da binario a decimale, usando come esempio 1011.",
        "Sopra ogni bit scrivi il suo peso, partendo da destra. Quali pesi sommi?",
        ["Sopra ogni bit si scrive il suo peso, le potenze di 2 da destra: 1, 2, 4, 8 (1 punto).",
          "Si sommano i pesi dove c'è un 1; gli 0 non contano (1 punto).",
          "1011 = 8 + 2 + 1 (1 punto).",
          "Risultato: 11 (1 punto)."]),
      ap("In Calc, a che cosa serve il $ in $H$2? Fai un esempio di quando serve.",
        "Pensa a che cosa succede all'indirizzo H2 quando trascini la formula verso il basso.",
        ["Il $ tiene ferma la cella quando trascini la formula (1 punto).",
          "Senza $, trascinando in basso H2 diventa H3, H4… (1 punto).",
          "Esempio: lo sconto è in una sola cella, H2; senza $ le righe sotto leggono celle vuote e lo sconto sparisce (1 punto).",
          "$H$2 resta sempre H2; $H2 blocca solo la colonna, H$2 solo la riga (1 punto)."])
    ])
  ] }
};

var INFO = {
  classe: "1D · Informatica", id: "1d", titolo: "Il computer, i numeri binari e Calc", esercizi: "Cinque",
  voto: "Totale 40 punti, voto = punti ÷ 4."
};
if (typeof module !== "undefined") module.exports = { INFO: INFO, VERIFICA: VERIFICA, SIMULAZIONE: SIMULAZIONE };
