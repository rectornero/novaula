/* Verifica online 5F GPOI (dicembre 2026): dal Project Charter e dalle attività a WBS, PERT, CPM e Gantt.
   Nero, 2026-12-15: «with deliverables, starting from the Project Charter and activities… Gantt, PERT, CPM, WBS, to be built on that».
   Fonte unica di casi E soluzioni. build-5f.js ne ricava la simulazione (con soluzioni), la verifica vera (senza),
   la chiave per il database e le chiavi di correzione in PDF.
   Teoria dalle slide del Nuovo percorso 5F (Charter, WBS, stime PERT, reticolo, CPM, Gantt). Livello medio.
   Bilanciamento: ogni caso ha 8 attività A–H in ordine (i predecessori vengono prima), una sola con tre stime PERT
   (durata attesa intera), due o tre attività con più predecessori, un'ultima attività che chiude il progetto,
   4 pacchetti di lavoro che sono i deliverable del Charter (wbs: indice del pacchetto, o un elenco se due pacchetti sono
   entrambi ragionevoli), 12–13 frecce nel reticolo, durata 9–10 giorni.
   Totale 40 punti, voto = punti ÷ 4. */

var PUNTI = { wbs: 8, pert: 8, cpm: 10, gantt: 8, aperte: 6 };

function att(id, nome, durata, pred) {
  var a = { id: id, nome: nome, pred: pred ? pred.split(",") : [] };
  if (typeof durata === "object") a.stime = durata; else a.durata = durata;
  return a;
}
function pert(o, m, p) { return { o: o, m: m, p: p }; }

var VERIFICA = {
  A: {
    tipo: "progetto",
    caso: {
      nome: "Torneo di videogiochi solidale",
      intro: "Il consiglio d'istituto affida alla 5F un torneo di videogiochi in palestra: le quote d'iscrizione e le donazioni vanno alla Croce Rossa locale. Questo è il Project Charter firmato.",
      charter: [
        ["Progetto", "«Torneo solidale 2027», un pomeriggio di torneo con squadre di 3 giocatori"],
        ["Committente (sponsor)", "La dirigente scolastica: approva il budget e firma il Charter"],
        ["Project manager", "Il docente di Informatica della 5F"],
        ["Obiettivo", "16 squadre iscritte e almeno 800 € raccolti per la Croce Rossa, con il torneo giocato venerdì 19 febbraio 2027 dalle 14 alle 19"],
        ["Deliverable principali", "Regolamento e iscrizioni; 8 postazioni di gioco collaudate con rete e streaming; campagna di comunicazione e raccolta fondi; la giornata del torneo con la premiazione"],
        ["Vincoli", "Budget 400 €; palestra libera solo il venerdì pomeriggio; giochi con classificazione PEGI 12 al massimo; 9 giorni lavorativi in tutto"],
        ["Fuori ambito", "Tornei di altre scuole, vendita di cibo, acquisto di nuove console"],
        ["Rischi principali", "Rete Wi-Fi che non regge lo streaming; poche squadre iscritte"],
        ["Stakeholder", "Studenti dell'istituto, la Croce Rossa, i tecnici di laboratorio, le famiglie che guardano lo streaming"]
      ]
    },
    attivita: [
      att("A", "Scrivere il regolamento del torneo", 2),
      att("B", "Aprire il modulo di iscrizione delle squadre", 1, "A"),
      att("C", "Allestire e collaudare le 8 postazioni", pert(2, 4, 6), "A"),
      att("D", "Chiudere le iscrizioni e sorteggiare i gironi", 2, "B"),
      att("E", "Creare locandine e post per i social", 3, "A"),
      att("F", "Prova tecnica di rete e streaming", 2, "C"),
      att("G", "Aprire e lanciare la raccolta fondi online", 2, "B,E"),
      att("H", "Giornata del torneo e premiazione", 1, "D,F,G")
    ],
    pacchetti: ["Regolamento e iscrizioni", "Postazioni, rete e streaming", "Comunicazione e raccolta fondi", "Giornata del torneo"],
    wbs: { A: 0, B: 0, C: 1, D: 0, E: 2, F: 1, G: 2, H: 3 },
    aperte: [
      { q: "La campagna sui social (E) slitta di 2 giorni. La data del torneo cambia? E se invece slitta di 2 giorni l'allestimento delle postazioni (C)? Spiega usando lo slack.",
        spunto: "Guarda lo slack di E e quello di C nella tua tabella CPM: che cosa succede se un'attività ritarda più del suo slack? E se ritarda un'attività critica?",
        guida: ["E ha slack 1: un ritardo di 2 giorni supera lo slack di 1 giorno, quindi il progetto finisce 1 giorno dopo (1 punto).",
          "C è critica (slack 0): ogni giorno di ritardo sposta la fine del progetto, quindi 2 giorni in più (1 punto).",
          "Spiegazione: lo slack è quanto un'attività può ritardare senza spostare la fine del progetto; sul percorso critico non c'è margine (1 punto)."] },
      { q: "Perché i pacchetti di lavoro della WBS si ricavano dai deliverable del Charter? Che cosa succede a un lavoro che non compare nella WBS?",
        spunto: "Il Charter dice che cosa il progetto deve consegnare. La WBS scompone proprio quei risultati in pezzi più piccoli. Un lavoro che non è nella WBS entra nel reticolo, nel Gantt e nel budget?",
        guida: ["Il Charter fissa che cosa si consegna; la WBS scompone quei deliverable in pacchetti e attività, così tutto il lavoro serve a un risultato (1 punto).",
          "Regola del 100%: la WBS contiene tutto il lavoro del progetto e niente di fuori ambito (1 punto).",
          "Un lavoro fuori dalla WBS non ha durata, responsabile né costo: non entra nel reticolo, nel Gantt e nel budget, quindi rischia di non essere fatto o di sforare (1 punto)."] }
    ]
  },
  B: {
    tipo: "progetto",
    caso: {
      nome: "Giornalino digitale della scuola",
      intro: "La redazione della scuola chiede alla 5F di mettere online il primo numero del giornalino digitale. Questo è il Project Charter firmato.",
      charter: [
        ["Progetto", "«La Voce dell'Istituto», primo numero online"],
        ["Committente (sponsor)", "La dirigente scolastica: approva il progetto e firma il Charter"],
        ["Project manager", "La docente di Lettere che coordina la redazione"],
        ["Obiettivo", "Pubblicare entro venerdì 26 febbraio 2027 un sito con almeno 10 articoli, letto da almeno 300 persone nella prima settimana"],
        ["Deliverable principali", "Linea editoriale; sito del giornalino; articoli e immagini del primo numero; pubblicazione e presentazione alle classi"],
        ["Vincoli", "Budget 0 €: solo piattaforme gratuite; niente foto di studenti senza il consenso firmato; 10 giorni lavorativi in tutto"],
        ["Fuori ambito", "La versione stampata, la pubblicità a pagamento, i numeri successivi al primo"],
        ["Rischi principali", "Articoli consegnati in ritardo; immagini senza licenza d'uso"],
        ["Stakeholder", "Studenti e docenti lettori, la redazione, le famiglie, il referente privacy della scuola"]
      ]
    },
    attivita: [
      att("A", "Decidere linea editoriale e rubriche", 2),
      att("B", "Scegliere la piattaforma e creare il sito", 2, "A"),
      att("C", "Scrivere gli articoli del primo numero", pert(3, 4, 11), "A"),
      att("D", "Fotografie e illustrazioni con licenza", 3, "A"),
      att("E", "Impaginare articoli e immagini nel sito", 2, "B,C,D"),
      att("F", "Rileggere e correggere le bozze", 1, "C"),
      att("G", "Pagina «Chi siamo» e informativa privacy", 1, "B"),
      att("H", "Pubblicazione e presentazione alle classi", 1, "E,F,G")
    ],
    pacchetti: ["Linea editoriale", "Sito del giornalino", "Articoli e immagini", "Pubblicazione"],
    wbs: { A: 0, B: 1, C: 2, D: 2, E: [1, 2], F: 2, G: 1, H: 3 },
    aperte: [
      { q: "La pagina «Chi siamo» (G) slitta di 3 giorni. La data di pubblicazione cambia? E se invece gli articoli (C) arrivano con 1 giorno di ritardo? Spiega usando lo slack.",
        spunto: "Guarda lo slack di G e quello di C nella tua tabella CPM: un ritardo più piccolo dello slack sposta la fine? E un ritardo su un'attività critica?",
        guida: ["G ha slack 4: un ritardo di 3 giorni sta dentro lo slack, quindi la pubblicazione non cambia (1 punto).",
          "C è critica (slack 0): 1 giorno di ritardo sposta di 1 giorno la fine del progetto (1 punto).",
          "Spiegazione: lo slack è quanto un'attività può ritardare senza spostare la fine del progetto; sul percorso critico non c'è margine (1 punto)."] },
      { q: "Per gli articoli (C) la redazione ha dato tre stime. Perché il PERT usa tre stime invece di una? Perché la stima più probabile pesa 4 volte?",
        spunto: "Pensa a quanto è incerto il tempo per scrivere dieci articoli. La formula fa una media pesata: quale stima succede più spesso?",
        guida: ["Una sola stima nasconde l'incertezza; tre stime (ottimistica, più probabile, pessimistica) dicono quanto può variare la durata (1 punto).",
          "La durata attesa è una media pesata: la più probabile pesa 4 perché è il caso che succede più spesso, gli estremi pesano 1 (1 punto).",
          "Così un caso pessimistico lontano (11 giorni) sposta un po' la stima senza dominarla: 5 giorni invece di 4 (1 punto)."] }
    ]
  }
};

var SIMULAZIONE = {
  A: {
    tipo: "progetto",
    caso: {
      nome: "Mercatino di Natale solidale",
      intro: "La 5F organizza un mercatino nell'atrio della scuola: il ricavato va a una mensa per persone in difficoltà. Questo è il Project Charter firmato.",
      charter: [
        ["Progetto", "«Mercatino solidale 2026», una mattina di vendita nell'atrio"],
        ["Committente (sponsor)", "La dirigente scolastica: dà il permesso e firma il Charter"],
        ["Project manager", "La docente coordinatrice della 5F"],
        ["Obiettivo", "Vendere almeno 150 prodotti fatti a mano e raccogliere 600 € sabato 19 dicembre 2026, dalle 9 alle 12"],
        ["Deliverable principali", "Catalogo dei prodotti e permessi; prodotti pronti ed etichettati; comunicazione alle famiglie; la giornata del mercatino con il rendiconto"],
        ["Vincoli", "Budget 150 € per i materiali; atrio libero solo il sabato mattina; 10 giorni lavorativi in tutto"],
        ["Fuori ambito", "Vendita online, consegne a domicilio, prodotti alimentari"],
        ["Rischi principali", "Materiali che arrivano in ritardo; pochi visitatori per il maltempo"],
        ["Stakeholder", "Famiglie e studenti, la mensa solidale, il personale ATA, la 5F"]
      ]
    },
    attivita: [
      att("A", "Definire prodotti e prezzi", 1),
      att("B", "Chiedere il permesso e lo spazio", 1, "A"),
      att("C", "Realizzare i prodotti", pert(4, 6, 8), "A"),
      att("D", "Foglio di calcolo per cassa e magazzino", 2, "A"),
      att("E", "Locandine e avvisi alle famiglie", 2, "B"),
      att("F", "Confezionare ed etichettare i prodotti", 2, "C,D"),
      att("G", "Turni dei venditori", 1, "B"),
      att("H", "Giornata del mercatino e rendiconto", 1, "E,F,G")
    ],
    pacchetti: ["Catalogo e permessi", "Prodotti", "Comunicazione", "Giornata del mercatino"],
    wbs: { A: 0, B: 0, C: 1, D: [0, 3], E: 2, F: 1, G: 3, H: 3 },
    aperte: [
      { q: "Le locandine (E) slittano di 3 giorni. La data del mercatino cambia? E se invece la realizzazione dei prodotti (C) slitta di 1 giorno? Spiega usando lo slack.",
        spunto: "Guarda lo slack di E e quello di C nella tua tabella CPM: un ritardo più piccolo dello slack sposta la fine? E uno su un'attività critica?",
        guida: ["E ha slack 5: un ritardo di 3 giorni sta dentro lo slack, il mercatino non cambia data (1 punto).",
          "C è critica (slack 0): 1 giorno di ritardo sposta di 1 giorno la fine del progetto (1 punto).",
          "Spiegazione: lo slack è quanto un'attività può ritardare senza spostare la fine del progetto; sul percorso critico non c'è margine (1 punto)."] },
      { q: "Che differenza c'è tra un vincolo e un rischio nel Charter? Fai un esempio di ciascuno dal Charter del mercatino.",
        spunto: "Uno dei due è già certo e limita le scelte, l'altro forse succederà e forse no. Cerca le due righe del Charter.",
        guida: ["Vincolo: un limite certo che il progetto deve rispettare (1 punto).",
          "Rischio: un evento incerto che, se succede, danneggia il progetto; si prepara una risposta (1 punto).",
          "Esempi giusti dal Charter: budget 150 € o atrio solo il sabato (vincolo); materiali in ritardo o maltempo (rischio) (1 punto)."] }
    ]
  },
  B: {
    tipo: "progetto",
    caso: {
      nome: "Hackathon di un giorno",
      intro: "Il dipartimento di Informatica chiede alla 5F di organizzare un hackathon di un giorno per le classi quarte. Questo è il Project Charter firmato.",
      charter: [
        ["Progetto", "«Hack the School 2027», una giornata di sfide di programmazione a squadre"],
        ["Committente (sponsor)", "Il dipartimento di Informatica, che firma il Charter con la dirigente"],
        ["Project manager", "Il docente di GPOI della 5F"],
        ["Obiettivo", "Almeno 10 squadre in gara e 10 prototipi consegnati mercoledì 20 gennaio 2027, dalle 8 alle 14"],
        ["Deliverable principali", "Regole e iscrizioni; spazi e rete pronti; giuria e materiali di partenza; la giornata dell'hackathon con la premiazione"],
        ["Vincoli", "Budget 200 € per i premi; aula magna libera solo il mercoledì; 8 giorni lavorativi in tutto"],
        ["Fuori ambito", "Il pranzo, il trasporto, le squadre di altre scuole"],
        ["Rischi principali", "La rete cade durante la gara; un giurato non si presenta"],
        ["Stakeholder", "Le classi quarte, i giurati esterni, i tecnici, i docenti di Informatica"]
      ]
    },
    attivita: [
      att("A", "Scegliere tema e regole della gara", 2),
      att("B", "Prenotare aula magna e Wi-Fi", 1, "A"),
      att("C", "Trovare mentor e giuria", pert(1, 3, 5), "A"),
      att("D", "Modulo di iscrizione delle squadre", 2, "A"),
      att("E", "Kit di partenza: dati ed esempi di codice", 4, "A"),
      att("F", "Scaletta della giornata", 1, "B,C"),
      att("G", "Prova generale della giornata con una squadra", 1, "D,E"),
      att("H", "Hackathon e premiazione", 1, "F,G")
    ],
    pacchetti: ["Regole e iscrizioni", "Spazi e rete", "Giuria e materiali", "Giornata dell'hackathon"],
    wbs: { A: 0, B: 1, C: 2, D: 0, E: 2, F: 3, G: 3, H: 3 },
    aperte: [
      { q: "La ricerca di mentor e giuria (C) slitta di 2 giorni. La data dell'hackathon cambia? E se invece il kit di partenza (E) slitta di 1 giorno? Spiega usando lo slack.",
        spunto: "Guarda lo slack di C e quello di E nella tua tabella CPM: un ritardo più piccolo dello slack sposta la fine? E uno su un'attività critica?",
        guida: ["C ha slack 1: 2 giorni di ritardo superano lo slack di 1, quindi la fine slitta di 1 giorno (1 punto).",
          "E è critica (slack 0): 1 giorno di ritardo sposta di 1 giorno la fine del progetto (1 punto).",
          "Spiegazione: lo slack è quanto un'attività può ritardare senza spostare la fine del progetto; sul percorso critico non c'è margine (1 punto)."] },
      { q: "A che cosa servono il reticolo (con il calcolo CPM) e il diagramma di Gantt? Che cosa mostra bene ciascuno dei due?",
        spunto: "Uno dei due mostra i legami tra le attività e trova il percorso critico; l'altro mette le attività sul calendario. Chi li legge di solito?",
        guida: ["Reticolo + CPM: mostra le dipendenze tra le attività e calcola durata, slack e percorso critico (1 punto).",
          "Gantt: mostra ogni attività come barra sul calendario, quando inizia e quando finisce, e si aggiorna con l'avanzamento (1 punto).",
          "Si usano insieme: il CPM dà le date al più presto e i margini, il Gantt le comunica al gruppo e al committente (1 punto)."] }
    ]
  }
};

if (typeof module !== "undefined") module.exports = { PUNTI: PUNTI, VERIFICA: VERIFICA, SIMULAZIONE: SIMULAZIONE };
