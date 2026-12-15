/* Verifica online 5G TPSI (dicembre 2026): sicurezza informatica.
   Nero, 2026-12-15: «a test for each class based on the same items: interactables, hints, sheet, two copies».
   Motore «a sezioni» (sito/contenuti/verifiche/online/sezioni.js). Fonte unica di domande E soluzioni (vedi 1d-dati.js).
   Teoria dalle slide della 5G: attacchi-informatici, principi-sicurezza, difese-informatiche, big-data, cyberdefender.
   Livello medio. Nelle domande a scelta la risposta giusta è sempre la prima: la pagina mescola le opzioni.
   Bilanciamento A/B: stesse sezioni; attacchi e principi con scenari nuovi ma dello stesso tipo; due conti N^L
   per versione; lo stesso codice Python da mettere in sicurezza (query parametrizzata + escaping) con dati diversi.
   Totale 40 punti, voto = punti ÷ 4. */

function sc(q) { return { q: q, opzioni: [].slice.call(arguments, 1), ok: 0 }; }
function card(t, ok) { return { t: t, ok: ok }; }
function ap(q, spunto, guida) { return { q: q, spunto: spunto, guida: guida }; }

function attacchi(carte) {
  return { tipo: "categorie", titolo: "Riconosci l'attacco", punti: 8,
    gruppi: ["Malware", "Ingegneria sociale (phishing)", "Attacchi alle password", "Man-in-the-middle", "DoS e DDoS"], carte: carte,
    testo: "Ogni carta racconta un attacco. Mettila nella famiglia giusta." };
}
function principi(carte) {
  return { tipo: "categorie", titolo: "Quale principio si protegge?", punti: 6,
    gruppi: ["Riservatezza", "Integrità", "Disponibilità", "Autenticazione", "Autorizzazione", "Non ripudio"], carte: carte,
    testo: "Ogni carta descrive una situazione in cui la sicurezza funziona. Quale dei sei principi sta proteggendo?" };
}
function scelta(domande) { return { tipo: "scelta", titolo: "Domande a scelta", punti: 8, domande: domande }; }
function numeri(domande) {
  return { tipo: "numeri", titolo: "Forza bruta: fai i conti", punti: 4, domande: domande,
    testo: "Se ogni carattere può essere uno tra N simboli e i caratteri sono L, le combinazioni sono N elevato alla L. Usa la calcolatrice." };
}
function nl(q, n, l, aiuto) { return { q: q, ok: Math.pow(n, l), unita: "combinazioni", aiuto: aiuto || ("N = " + n + " simboli, L = " + l + " caratteri: calcola " + n + " elevato alla " + l + ".") }; }
function codice(intro, testo, aiuti, accetta, frase, aiuti2, accetta2) {
  return { tipo: "spazi", titolo: "Metti in sicurezza il codice", punti: 6, blocchi: [
    { intro: intro, testo: testo, codice: true, aiuti: aiuti, accetta: accetta, suggerimenti: [
      "Nella query parametrizzata il dato non si scrive mai: al suo posto va lo stesso simbolo di un solo carattere, uguale in tutte le query.",
      /\(\w+,\)/.test(accetta[1][0]) ? "Tra parentesi tonde, con una virgola dopo il nome della variabile: è così che Python scrive una tupla di un solo elemento." : "Guarda la query: dopo la classe c'è un secondo segnaposto. Quale variabile ci va?",
      "La funzione si chiama come l'operazione che fa: in inglese «fare l'escaping»."] },
    { intro: "Ora completa la spiegazione.", testo: frase, aiuti: aiuti2, accetta: accetta2 }] };
}
function ordina(titolo, passi) { return { tipo: "ordina", titolo: titolo, punti: 4, passi: passi }; }
function aperte(domande) { return { tipo: "aperte", titolo: "Domande aperte", punti: 4, domande: domande }; }

var VERIFICA = {
  A: { tipo: "sezioni", sezioni: [
    attacchi([
      card("Un allegato, una volta aperto, infetta gli altri documenti del PC", 0),
      card("I file del server diventano illeggibili e compare una richiesta di riscatto", 0),
      card("Un SMS del «corriere» chiede di pagare 1,99 € con un link per sbloccare il pacco", 1),
      card("Un finto tecnico telefona e chiede di installare un programma per «sistemare il PC»", 1),
      card("Un programma prova uno dopo l'altro tutti i PIN di 6 cifre", 2),
      card("Le password rubate a un sito di videogiochi vengono provate sul registro elettronico", 2),
      card("Al bar ti colleghi a «WiFi_Gratis»: chi gestisce la rete legge quello che invii", 3),
      card("Migliaia di telecamere infette mandano richieste al sito della scuola, che non risponde più", 4)]),
    principi([
      card("I voti di uno studente li vedono solo lui, la famiglia e i docenti", 0),
      card("Un bonifico di 50 € arriva come 50 €, allo stesso destinatario", 1),
      card("Il registro elettronico funziona proprio durante gli scrutini", 2),
      card("Al login il sistema chiede la password e un codice dall'app del telefono", 3),
      card("Nel registro lo studente legge i voti, il docente li inserisce", 4),
      card("Con la PEC chi ha spedito un messaggio non può dire di non averlo mandato", 5)]),
    scelta([
      sc("Che cos'è una vulnerabilità?", "Una debolezza: un bug, una configurazione sbagliata, una password debole", "L'azione concreta che causa un danno", "Chi o che cosa può causare un danno", "Quanto è probabile un attacco"),
      sc("Che cosa dice la regola del backup 3-2-1?", "3 copie dei dati, su 2 supporti diversi, 1 fuori sede", "3 backup al giorno, 2 alla settimana, 1 al mese", "3 password, 2 fattori, 1 utente", "3 dischi nel PC, 2 in ufficio, 1 nel cloud"),
      sc("Che cosa garantisce il lucchetto di HTTPS?", "Che la connessione con quel sito è cifrata", "Che il sito è onesto", "Che il sito non contiene virus", "Che la tua password è robusta"),
      sc("Che cosa vuol dire minimo privilegio?", "Ogni utente e ogni programma ha solo i permessi indispensabili", "Gli amministratori hanno meno permessi degli utenti", "Nessuno può installare programmi", "Tutti usano la stessa password"),
      sc("Quale V dei big data riguarda quanto i dati sono corretti e affidabili?", "Veridicità", "Volume", "Velocità", "Varietà"),
      sc("Un file di log scritto in JSON è un dato…", "Semi-strutturato", "Strutturato", "Non strutturato", "Cifrato"),
      sc("Che cosa fa il blue team?", "Difende: sorveglia i sistemi e risponde agli attacchi", "Attacca per trovare le falle", "Scrive le leggi sulla privacy", "Vende antivirus"),
      sc("Per la MFA, quale secondo fattore è il più sicuro?", "Un'app di autenticazione o una chiavetta di sicurezza", "Un SMS", "Una seconda password", "La data di nascita")
    ]),
    numeri([
      nl("Un PIN di 5 cifre, ognuna da 0 a 9: quante combinazioni ci sono?", 10, 5),
      nl("Una password di 4 lettere minuscole (26 lettere): quante combinazioni ci sono?", 26, 4)]),
    codice("Il programma cerca uno studente per cognome e lo mostra in una pagina web. Mettilo in sicurezza contro la SQL injection e l'XSS.",
      "import html\n\nsql = \"SELECT nome, classe FROM studenti WHERE cognome = ⟦0⟧\"\ndb.execute(sql, ⟦1⟧)\nriga = db.fetchone()\npagina = \"<p>\" + html.⟦2⟧(riga[0]) + \"</p>\"",
      ["Il segnaposto della query, al posto del dato", "Il dato che viaggia a parte, come tupla con un solo elemento", "La funzione di html che trasforma < e > prima di metterli nella pagina"],
      [["?"], ["(cognome,)", "[cognome]"], ["escape"]],
      "Il ? nella query si chiama ⟦3⟧: il dato non diventa parte del comando. Prima di metterlo nella pagina, < diventa ⟦4⟧. Controllare tipo, lunghezza e formato del dato si chiama ⟦5⟧ dell'input.",
      ["Il nome del simbolo ? nella query", "Come si scrive < dopo l'escaping", "Il nome di questo controllo"],
      [["segnaposto"], ["&lt;"], ["validazione"]]),
    ordina("Come lavora un ransomware: metti in ordine le fasi", [
      "Entra: allegato di phishing, password debole o programma non aggiornato",
      "Si diffonde ad altri PC e server e cerca i backup collegati",
      "Cifra i file e fa comparire la richiesta di riscatto",
      "Ricatta, spesso minacciando anche di pubblicare i dati rubati"]),
    aperte([
      ap("Che cos'è la difesa in profondità? Fai un esempio con due strati diversi.",
        "Un muro solo basta? Che cosa succede se il primo strato cede?",
        ["Più strati di protezione, non un muro solo: se uno cede, il successivo limita il danno (1 punto).",
          "Due strati giusti con una contromisura ciascuno, per esempio accessi con la MFA e dati con il backup 3-2-1 (1 punto)."]),
      ap("Perché il credential stuffing funziona? Quali due contromisure lo fermano?",
        "Da dove arrivano le password che l'attaccante prova? Che cosa fanno molte persone con le loro password?",
        ["Funziona perché tante persone usano la stessa password su più siti (1 punto).",
          "Contromisure: password diverse per ogni sito con un password manager, e la MFA (1 punto)."])
    ])
  ] },
  B: { tipo: "sezioni", sezioni: [
    attacchi([
      card("Un programma si copia da solo da un computer all'altro della rete, senza nessun clic", 0),
      card("Un'app «torcia» registra in segreto quello che scrivi e lo invia a uno sconosciuto", 0),
      card("Una mail «della banca» dice che il conto sarà bloccato entro 24 ore se non inserisci la password", 1),
      card("Un messaggio scritto apposta per la segretaria, con il nome della dirigente, chiede un bonifico urgente", 1),
      card("Si provano parole come juventus1 e Marco2008 finché una funziona", 2),
      card("Un programma prova tutte le password di 8 lettere minuscole", 2),
      card("Qualcuno tra te e il sito cambia in transito il numero di conto di un bonifico", 3),
      card("Un solo computer sommerge di richieste il server di un gioco online, che va in crash", 4)]),
    principi([
      card("Il portatile rubato ha il disco cifrato: il ladro non riesce a leggere i file", 0),
      card("L'hash del file scaricato è uguale a quello pubblicato: nessuno l'ha modificato", 1),
      card("Dopo il guasto di un disco, il server riparte dal backup in un'ora", 2),
      card("Per accedere appoggi il dito sul lettore di impronte", 3),
      card("Il biglietto per la sala 3 ti fa entrare solo nella sala 3", 4),
      card("Il contratto ha la firma digitale: chi l'ha firmato non può negarlo", 5)]),
    scelta([
      sc("Che cos'è il rischio?", "Quanto è probabile un attacco e quanto danno farebbe", "Una debolezza del sistema", "Un programma malevolo", "Chi attacca"),
      sc("Contro il ransomware, almeno una copia di backup deve essere…", "Scollegata o non modificabile", "Sullo stesso disco dell'originale", "Senza password", "Su una chiavetta sempre inserita"),
      sc("Che cosa fa una VPN?", "Crea un tunnel cifrato verso una rete fidata", "Blocca tutti i virus", "Rende il computer più veloce", "Cancella i cookie"),
      sc("A che cosa serve un firewall?", "Decide quale traffico passa, guardando direzione, indirizzi, porte e programmi", "Cifra il disco", "Fa il backup dei file", "Riconosce e blocca tutte le mail di phishing"),
      sc("Quale V dei big data riguarda formati e fonti diversi da mettere insieme?", "Varietà", "Valore", "Volume", "Veridicità"),
      sc("Le registrazioni di una telecamera sono dati…", "Non strutturati", "Strutturati", "Semi-strutturati", "Cifrati"),
      sc("Che cosa fa il red team?", "Attacca con il permesso dell'azienda per trovare le falle prima dei criminali", "Difende la rete giorno e notte", "Gestisce i backup", "Scrive il regolamento d'istituto"),
      sc("Che cos'è un SOC?", "Il centro che sorveglia la sicurezza e risponde agli incidenti", "Un tipo di malware", "Un protocollo cifrato", "Una password usa e getta")
    ]),
    numeri([
      nl("Un lucchetto con 6 rotelle, ognuna da 0 a 9: quante combinazioni ci sono?", 10, 6),
      nl("Una password di 3 caratteri scelti tra 62 simboli (maiuscole, minuscole e cifre): quante combinazioni ci sono?", 62, 3)]),
    codice("Il programma elenca gli studenti di una classe e di un anno in una pagina web. Mettilo in sicurezza contro la SQL injection e l'XSS.",
      "import html\n\nsql = \"SELECT nome FROM studenti WHERE classe = ⟦0⟧ AND anno = ?\"\ndb.execute(sql, (classe, ⟦1⟧))\nfor riga in db.fetchall():\n    print(\"<li>\" + html.⟦2⟧(riga[0]) + \"</li>\")",
      ["Il segnaposto della query, al posto della classe", "Il secondo dato che viaggia a parte (guarda la query)", "La funzione di html che trasforma < e > prima di metterli nella pagina"],
      [["?"], ["anno"], ["escape"]],
      "Questa difesa contro la SQL injection si chiama query ⟦3⟧. Prima di mettere un testo nella pagina, > diventa ⟦4⟧: così si evita l'attacco chiamato ⟦5⟧.",
      ["Il nome di questo tipo di query", "Come si scrive > dopo l'escaping", "La sigla dell'attacco che l'escaping ferma"],
      [["parametrizzata", "parametrizzate"], ["&gt;"], ["XSS", "cross-site scripting"]]),
    ordina("Dal dato grezzo alla decisione: metti in ordine le fasi", [
      "Raccolta: sensori, app, siti, log",
      "Archiviazione: data lake, database, cloud",
      "Elaborazione: pulizia, unione, aggregazione",
      "Analisi: statistiche, modelli, machine learning",
      "Visualizzazione: grafici e dashboard per chi decide"]),
    aperte([
      ap("Che differenza c'è tra autenticazione e autorizzazione? Usa l'esempio del cinema o del registro elettronico.",
        "Al cinema: che cosa controllano all'ingresso? E che cosa dice il biglietto?",
        ["Autenticazione: il sistema verifica che tu sia davvero chi dici di essere (1 punto).",
          "Autorizzazione: decide che cosa puoi fare, con un esempio giusto (il documento all'ingresso contro il biglietto per la sala 3; il docente inserisce i voti, lo studente li legge) (1 punto)."]),
      ap("Perché un backup «vale solo se hai provato a ripristinarlo»? E perché contro il ransomware una copia deve essere scollegata?",
        "Che cosa scopri solo il giorno in cui ti serve davvero? Che cosa cerca un ransomware quando si diffonde?",
        ["Se non provi il ripristino non sai se la copia è completa e funziona quando serve (1 punto).",
          "Il ransomware cerca e cifra anche i backup collegati: una copia scollegata o non modificabile resta salva (1 punto)."])
    ])
  ] }
};

var SIMULAZIONE = {
  A: { tipo: "sezioni", sezioni: [
    attacchi([
      card("Un videogioco scaricato gratis da un sito strano apre di nascosto un accesso all'attaccante", 0),
      card("Un programma cifra tutte le foto del PC e chiede 300 € in criptovaluta", 0),
      card("Un messaggio «hai vinto un telefono» chiede nome utente e password per ritirare il premio", 1),
      card("Una telefonata finge di essere la banca e chiede il codice arrivato per SMS", 1),
      card("Un attaccante prova l'elenco delle 10.000 password più usate", 2),
      card("La stessa e-mail e password, rubate a un negozio online, funzionano anche sulla posta", 2),
      card("Su una rete Wi-Fi aperta qualcuno si mette in mezzo e legge le pagine che visiti", 3),
      card("Una botnet di router infetti blocca il sito delle iscrizioni il giorno di apertura", 4)]),
    principi([
      card("La cartella delle verifiche è condivisa solo con i docenti del consiglio di classe", 0),
      card("La firma digitale permette di accorgersi se qualcuno ha cambiato un documento", 1),
      card("Il gruppo di continuità tiene acceso il server durante un blackout", 2),
      card("Per entrare in Classroom inserisci la password del tuo account", 3),
      card("Con un account standard non puoi installare programmi: serve l'amministratore", 4),
      card("Una ricevuta firmata prova chi ha consegnato il documento", 5)]),
    scelta([
      sc("Che cos'è una minaccia?", "Chi o che cosa può causare un danno: un criminale, un malware, un guasto", "Una debolezza del sistema", "Una contromisura", "Il backup dei dati"),
      sc("Che cosa fa un worm?", "Si copia da solo su altri computer attraverso la rete", "Cifra i file e chiede un riscatto", "Finge di essere un programma utile", "Registra quello che scrivi"),
      sc("Che cosa sono gli aggiornamenti (patch)?", "Correzioni che chiudono vulnerabilità già note anche agli attaccanti", "Nuovi giochi", "Copie di backup", "Programmi che rallentano il PC"),
      sc("Che cosa fa un EDR?", "Sorveglia quello che succede sul PC, dà l'allarme e può isolarlo dalla rete", "Cifra le password", "Stampa i report", "Sostituisce il firewall di rete"),
      sc("Quale V dei big data riguarda il ritmo con cui arrivano i dati?", "Velocità", "Volume", "Valore", "Veridicità"),
      sc("Gli ordini di un negozio online, con cliente, prodotto, prezzo e data, sono dati…", "Strutturati", "Non strutturati", "Semi-strutturati", "Casuali"),
      sc("Che cos'è la MFA?", "L'autenticazione con almeno due fattori di tipo diverso", "Una password molto lunga", "Un antivirus", "Una rete privata"),
      sc("Su quale cosa si basa lo spear phishing?", "Un messaggio scritto su misura per una persona precisa", "Mail di massa a milioni di indirizzi", "Un virus su chiavetta", "Una rete Wi-Fi falsa")
    ]),
    numeri([
      nl("Un PIN di 3 cifre, ognuna da 0 a 9: quante combinazioni ci sono?", 10, 3),
      nl("Un codice di 2 lettere minuscole (26 lettere): quante combinazioni ci sono?", 26, 2)]),
    codice("Il programma cerca un libro per titolo e lo mostra in una pagina web. Mettilo in sicurezza contro la SQL injection e l'XSS.",
      "import html\n\nsql = \"SELECT titolo, autore FROM libri WHERE titolo = ⟦0⟧\"\ndb.execute(sql, ⟦1⟧)\nriga = db.fetchone()\npagina = \"<h2>\" + html.⟦2⟧(riga[0]) + \"</h2>\"",
      ["Il segnaposto della query, al posto del dato", "Il dato che viaggia a parte, come tupla con un solo elemento", "La funzione di html che trasforma < e > prima di metterli nella pagina"],
      [["?"], ["(titolo,)", "[titolo]"], ["escape"]],
      "Con la query parametrizzata il dato viaggia ⟦3⟧ dal comando. Dopo l'escaping, < diventa ⟦4⟧ e > diventa ⟦5⟧.",
      ["Una parola: come viaggia il dato rispetto al comando", "Come si scrive < dopo l'escaping", "Come si scrive > dopo l'escaping"],
      [["separato", "a parte", "separatamente"], ["&lt;"], ["&gt;"]]),
    ordina("Attiva la verifica in due passaggi: metti in ordine i passi", [
      "Accedi al tuo account della scuola e apri le impostazioni dell'account",
      "Cerca «Verifica in due passaggi» e aprila",
      "Scegli il secondo passaggio: notifica sul telefono o app di autenticazione",
      "Genera i codici di backup e conservali in un posto sicuro"]),
    aperte([
      ap("Che cos'è il phishing? Quali leve psicologiche usa? Fanne due esempi.",
        "Pensa ai messaggi che dicono «entro 24 ore» o «sono il dirigente».",
        ["Il phishing attacca la persona, non il computer: un messaggio che imita banche, corrieri o scuole per rubare le credenziali (1 punto).",
          "Due leve giuste con un esempio: urgenza, paura, autorità, curiosità o premi (1 punto)."]),
      ap("Perché una password di 12 caratteri con simboli è molto più robusta di una di 8 lettere minuscole? Usa la regola N elevato alla L.",
        "Che cosa cambia se aumenti N? E se aumenti L?",
        ["Le combinazioni sono N elevato alla L: più simboli (N) e più caratteri (L) le fanno crescere moltissimo (1 punto).",
          "Confronto: 26⁸ sono circa 209 miliardi, 95¹² sono milioni di volte di più; ogni carattere in più moltiplica per N i tentativi della forza bruta (1 punto)."])
    ])
  ] },
  B: { tipo: "sezioni", sezioni: [
    attacchi([
      card("Un programma nascosto in un'estensione del browser invia le pagine che visiti", 0),
      card("Un file .pdf.exe, aperto, installa un programma che apre un accesso nascosto", 0),
      card("Un falso supporto tecnico compare sullo schermo e chiede di chiamare un numero", 1),
      card("Una mail «URGENTE» dal registro elettronico chiede di inserire la password", 1),
      card("Un attaccante prova tutte le combinazioni del lucchetto digitale di 4 cifre", 2),
      card("Le coppie e-mail e password di un vecchio furto vengono provate su cento siti", 2),
      card("Un falso hotspot all'aeroporto modifica le pagine che scarichi", 3),
      card("Mille richieste finte al secondo bloccano il sito della pizzeria: i clienti veri non riescono a ordinare", 4)]),
    principi([
      card("Le comunicazioni tra il browser e il registro elettronico sono cifrate", 0),
      card("I permessi di sola lettura impediscono di cambiare il verbale", 1),
      card("Due server identici: se uno si guasta, il sito resta in linea", 2),
      card("Per entrare usi la chiavetta di sicurezza oltre alla password", 3),
      card("La segreteria gestisce le iscrizioni, ma non può inserire i voti", 4),
      card("Il registro tiene traccia di chi ha cambiato un voto e quando, con una prova valida", 5)]),
    scelta([
      sc("Che cos'è un attacco?", "L'azione concreta che sfrutta una vulnerabilità per causare un danno", "Una debolezza del sistema", "Un programma di difesa", "Una regola del firewall"),
      sc("Che cosa fa un trojan?", "Finge di essere un programma utile e apre un accesso nascosto all'attaccante", "Si copia da solo nella rete", "Blocca il sito con troppe richieste", "Cifra le comunicazioni"),
      sc("Con il disco cifrato (BitLocker, FileVault), se rubano il portatile…", "I dati restano illeggibili", "Il ladro legge tutto lo stesso", "Il portatile si autodistrugge", "I dati vanno automaticamente nel cloud"),
      sc("Su un PC si lavora con un account standard perché…", "Un malware ha solo i permessi di chi l'ha avviato", "È più veloce", "Gli account da amministratore costano", "Così non servono aggiornamenti"),
      sc("Quale V dei big data riguarda la quantità di dati?", "Volume", "Varietà", "Velocità", "Valore"),
      sc("Che cos'è un data lake?", "Un archivio di dati grezzi", "Un grafico per chi decide", "Un sensore", "Un tipo di malware"),
      sc("Che cosa raccoglie un SIEM?", "I log di molti sistemi, per trovare gli attacchi incrociandoli", "Le password degli utenti", "I backup dei dati", "Le mail di phishing da inoltrare"),
      sc("Il credential stuffing funziona perché…", "Tante persone usano la stessa password su più siti", "Le password lunghe sono deboli", "La MFA è sempre attiva", "I siti cifrano le password")
    ]),
    numeri([
      nl("Un codice di 4 cifre, ognuna da 0 a 9: quante combinazioni ci sono?", 10, 4),
      nl("Un codice di 3 lettere minuscole (26 lettere): quante combinazioni ci sono?", 26, 3)]),
    codice("Il programma cerca un prodotto per codice e lo mostra in una pagina web. Mettilo in sicurezza contro la SQL injection e l'XSS.",
      "import html\n\nsql = \"SELECT nome, prezzo FROM prodotti WHERE codice = ⟦0⟧\"\ndb.execute(sql, ⟦1⟧)\nriga = db.fetchone()\npagina = \"<p>\" + html.⟦2⟧(riga[0]) + \"</p>\"",
      ["Il segnaposto della query, al posto del dato", "Il dato che viaggia a parte, come tupla con un solo elemento", "La funzione di html che trasforma < e > prima di metterli nella pagina"],
      [["?"], ["(codice,)", "[codice]"], ["escape"]],
      "La difesa contro la SQL injection si chiama query ⟦3⟧. L'escaping ferma l'attacco ⟦4⟧. Controllare tipo, lunghezza e formato del dato si chiama ⟦5⟧ dell'input.",
      ["Il nome di questo tipo di query", "La sigla dell'attacco che l'escaping ferma", "Il nome di questo controllo"],
      [["parametrizzata", "parametrizzate"], ["XSS", "cross-site scripting"], ["validazione"]]),
    ordina("L'impronta di un file con SHA-256: metti in ordine i passi", [
      "Crea voto.txt con il Blocco note e salvalo",
      "Calcola l'hash con certutil -hashfile voto.txt SHA256",
      "Cambia un carattere nel file e salva",
      "Ricalcola l'hash e confrontalo con il primo"]),
    aperte([
      ap("Che cosa sono le 5 V dei big data? Spiegane due con un esempio ciascuna.",
        "Le prime tre V descrivono i dati, le ultime due dicono se ci si può fidare e se ne vale la pena.",
        ["Le 5 V: Volume, Velocità, Varietà, Veridicità, Valore (1 punto).",
          "Due V spiegate con un esempio giusto ciascuna, per esempio Velocità: un pagamento va controllato contro le frodi in pochi istanti (1 punto)."]),
      ap("Perché il lucchetto di HTTPS non dice che un sito è onesto?",
        "Che cosa cifra HTTPS? Un sito di phishing può avere il lucchetto?",
        ["HTTPS dice solo che la connessione con quel sito è cifrata (1 punto).",
          "Anche un sito di phishing può avere il lucchetto: bisogna controllare l'indirizzo e il mittente (1 punto)."])
    ])
  ] }
};

var INFO = {
  classe: "5G · TPSI", id: "5g", titolo: "Sicurezza informatica", esercizi: "Sette",
  voto: "Totale 40 punti, voto = punti ÷ 4."
};
if (typeof module !== "undefined") module.exports = { INFO: INFO, VERIFICA: VERIFICA, SIMULAZIONE: SIMULAZIONE };
