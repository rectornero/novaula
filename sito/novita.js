/* Novaula · Novità: le note di versione pubbliche, per studenti e docente, in italiano semplice.
   Scritte dall'ufficio Press a partire da CHANGELOG.md (che resta il registro tecnico, in inglese).
   Le versioni più nuove di VERSION non si vedono, così una nota può arrivare su main prima del rilascio.
   app.js chiama:
     window.NovaulaNovita.page(contenitore, { h: h, version: VERSION })   pagina #/novita, senza accesso */
(function () {
  "use strict";

  // Dalla più nuova. nome e motto solo per le versioni che hanno un nome.
  var NOVITA = [
    { v: "3.28.1", data: "2 gennaio 2027", punti: [
        "Le domande di controllo delle lezioni si vedono anche a casa: compaiono da sole dopo la slide giusta, oppure tocca «⛳ Domande» nella barra. A casa non bloccano la lezione."
      ] },
    { v: "3.28.0", data: "2 gennaio 2027", punti: [
        "Un solo bottone «▶ Continua» in Lezioni: ti riporta alla slide o alla relazione dove eri rimasto (vale su questo dispositivo).",
        "Sul telefono il cielo in alto è più basso e c'è un solo «indietro»: il logo Novaula porta al Porto."
      ] },
    { v: "3.27.0", data: "2 gennaio 2027", punti: [
        "Obiettivo del giorno: scegli cosa studi e cosa ricerchi. Se l'ultima volta non l'hai finito, riparti da lì. A fine ora tre righe di chiusura finiscono nella relazione, e puoi salvare il file per continuarla su un altro PC.",
        "Il prof segna le lezioni della prossima verifica: per ognuna dici se la sai spiegare o non ancora.",
        "Aiuto tra banchi: se hai finito una lezione puoi offrirti di aiutare. Chi chiede aiuto scrive prima cosa ha provato, poi può chiamare un compagno e solo dopo il prof. Chi aiuta riceve punti che valgono solo per il giorno e non sono voti."
      ] },
    { v: "3.26.0", data: "2 gennaio 2027", punti: [
        "Nuova scheda Lezioni, al posto di Orizzonte: dentro ci sono le lezioni della classe, come prima. Per aprirle scrivi il codice del tuo banco e tocca «Inizio a studiare». Ogni lezione ha tre traguardi da sbloccare (📘 Conoscenze, 🛠️ Abilità, 🧭 Competenze), insieme ai traguardi di percorso.",
        "Nelle lezioni con le tappe si legge al ritmo giusto: ogni tanto arrivano domande facili, con la spiegazione di ogni risposta. Negli esercizi segni «Fatto» quando hai controllato la soluzione.",
        "Se resti fermo qualche minuto Novaula ti chiede «Ci sei?». Se ti blocchi, tocca «✋ Aiuto»: il prof vede solo il codice del banco e passa da te. Gli avvisi durano un giorno e non servono per i voti.",
        "Diari: arriva la relazione del giorno, con testo formattato, codice colorato e screenshot. Nella «Ricerca di oggi» salvi i link che trovi in rete: si raccolgono nel tuo «Materiale extra». Resta sul tuo dispositivo e si scarica in PDF o in HTML per Classroom.",
        "Le regole del gioco dell'imparare sono in un PDF, nella scheda Lezioni."
      ] },
    { v: "3.25.1", data: "30 dicembre 2026", punti: [
        "Informativa sulla privacy, versione 7: le risposte aperte delle verifiche online, solo con il codice e senza nomi, possono ricevere una prima lettura da un assistente IA che propone un commento. Il voto lo decide sempre il docente, e chi preferisce di no lo dice al docente."
      ] },
    { v: "3.18.0", data: "15 dicembre 2026", punti: [
        "1D, 1E e 5G: arriva la verifica online, come quella della 3E e della 5F. Nella pagina della classe trovi la simulazione con le soluzioni e il ripasso in PDF con gli esercizi «Controlla».",
        "Esercizi nuovi: carte da trascinare nei gruppi, tabelle di verità, passi da mettere in ordine, formule e codice da completare. Gli aiuti costano metà dei punti della domanda."
      ] },
    { v: "3.17.1", data: "15 dicembre 2026", punti: [
        "3E e 5G: le presentazioni del primo giorno spiegano sulle slide le parole tecniche (Linux, server, browser, bit, servizi web)."
      ] },
    { v: "3.17.0", data: "15 dicembre 2026", punti: [
        "In tutte le classi nasce il gioco dell'imparare. Nella scheda Orizzonte ci sono le regole in parole semplici e la pagina «Il mio orizzonte» da stampare e incollare sul quaderno.",
        "Diari: ognuno tiene il diario del proprio progetto, senza nome. Per scriverci serve la chiave che Novaula ti dà: scrivila sul quaderno.",
        "Biblioteca: lezioni, libro, materiali e verifiche di sempre in un posto solo, con la ricerca, più le pagine scritte dalla classe, che tutti possono migliorare.",
        "Sulla LIM ci sono i Cerchi di idee: gruppi a caso per numero del registro, per scambiarsi idee sui propri progetti.",
        "In 3E, 5F e 5G la scheda Orizzonte e la pagina da stampare mostrano la tabella del credito scolastico, così ognuno sceglie il proprio obiettivo sapendo quanto conta.",
        "In ogni classe, tra i Materiali, la presentazione del primo giorno: come si gioca, il tuo orizzonte e il 6 come scelta coraggiosa."
      ] },
    { v: "3.16.0", data: "15 dicembre 2026", punti: [
        "5F, simulazione della verifica online: dal Project Charter e dalle attività si costruiscono WBS (trascinando le attività nei pacchetti), PERT (durata stimata e reticolo da disegnare), calcolo CPM e Gantt (con le barre da trascinare).",
        "Come per la 3E: calcolatrice, un aiuto «💡» per domanda che costa metà dei suoi punti, e il ripasso in PDF con gli esercizi «Controlla»."
      ] },
    { v: "3.15.1", data: "14 dicembre 2026", punti: [
        "3E, verifica online e simulazione: tra le conversioni ora ce n'è anche una in base 8 e una in base 16."
      ] },
    { v: "3.15.0", data: "14 dicembre 2026", punti: [
        "3E, verifica online e simulazione: c'è una calcolatrice, e sotto ogni conversione lo schema da riempire (le divisioni con i resti, o la tabella con potenze, pesi e cifre).",
        "Ogni domanda ha un aiuto «💡»: si usa una volta e costa metà dei punti di quella domanda.",
        "Nella simulazione c'è il ripasso in PDF, con gli esercizi «Controlla» e le soluzioni."
      ] },
    { v: "3.14.0", data: "14 dicembre 2026", punti: [
        "5G: in Materiali c'è «La mia prima app Kotlin, senza Android Studio», il diario di uno studente che arriva a un'app vera sul telefono partendo da un PC di laboratorio senza strumenti: tutte le ricerche su Google, comprese quelle a vuoto, e il codice completo, anche in PDF."
      ] },
    { v: "3.13.0", data: "10 dicembre 2026", punti: [
        "Le verifiche online si consegnano dal browser con il codice anonimo che ti dà il professore su un foglietto: niente nome e cognome. Solo il professore legge le risposte, e dopo la correzione vengono cancellate.",
        "Nelle domande aperte non scrivere nomi, né il tuo né quelli dei compagni."
      ] },
    { v: "3.12.0", data: "10 dicembre 2026", punti: [
        "3E: in Verifiche c'è la simulazione online della verifica su numeri, sistema operativo, HTML e CSS e processi. Il diagramma di Gantt si disegna con il dito o con il mouse, e alla fine «Correggi» mostra le soluzioni.",
        "La simulazione non invia niente: le risposte restano sul tuo dispositivo."
      ] },
    { v: "3.10.0", data: "8 dicembre 2026", punti: [
        "Le lezioni di GPOI (5F) si possono ripassare dal telefono: nel Programma, accanto alle slide, tocca «Ripasso». La lezione è divisa in tappe brevi, con piccoli grafici, esempi svolti e domande per controllarti.",
        "Ogni lezione da telefono ha anche i suoi esercizi da fare con un tocco, con le soluzioni. Le risposte restano solo sul tuo telefono."
      ] },
    { v: "3.9.3", data: "7 dicembre 2026", punti: [
        "Altri 28 capitoli dei libri di classe riscritti (5F, 5G, 3E, 1D/1E), ognuno con un caso che si segue dall'inizio alla fine, più esempi svolti ed esercizi nuovi.",
        "Nei libri sono entrate anche le correzioni fatte oggi alle slide: numeri ricalcolati, termini spiegati la prima volta che compaiono."
      ] },
    { v: "3.9.1", data: "7 dicembre 2026", punti: [
        "Altri 13 capitoli dei libri di 5F, 5G e 3E riscritti, ognuno con un caso che si segue dall'inizio alla fine, più esempi svolti ed esercizi nuovi.",
        "Esercizi delle slide più ariosi: nei quiz affiancati le risposte stanno una sotto l'altra e non escono più dalla slide."
      ] },
    { v: "3.9.0", data: "5 dicembre 2026", punti: [
        "Novaula è più semplice: la scheda «Compiti» non c'è più (gli esercizi sono nel libro della classe e si consegna su Classroom), e «La tua settimana» mostra solo la prossima lezione, le date della scuola e il pulsante di Classroom.",
        "Nella scheda «Verifiche» trovate simulazioni, testi e soluzioni; la data compare quando la verifica è svolta."
      ] },
    { v: "3.8.3", data: "5 dicembre 2026", punti: [
        "Altri 13 capitoli dei libri riscritti, tra cui le Officine della 5F (sempre con la stessa squadra e la stessa startup) e i capitoli della 5G su SOAP e REST, che ora costruiscono passo passo un unico servizio per la biblioteca della scuola."
      ] },
    { v: "3.8.2", data: "4 dicembre 2026", punti: [
        "Altri 17 capitoli dei libri di classe sono riscritti con esempi svolti, definizioni ed errori comuni. I PDF ora pesano circa un terzo in meno e si scaricano prima anche dal telefono; nel libro della 5G il testo è più grande e si legge meglio."
      ] },
    { v: "3.8.1", data: "4 dicembre 2026", punti: [
        "I libri di classe passano alla versione 1.2: i capitoli più difficili sono riscritti con un esempio che accompagna tutto il capitolo, più esempi svolti passo passo, le definizioni in un riquadro, gli errori più comuni con la versione giusta e nuovi esercizi con le soluzioni."
      ] },
    { v: "3.8.0", data: "4 dicembre 2026", punti: [
        "Ogni classe ha il suo libro in PDF, fatto da Artache a partire dalle slide: spiegazioni più distese, esempi, riassunti, domande per ripassare, e alla fine l'eserciziario con le soluzioni. Lo trovi nella scheda «Programma», alla voce «Il libro della classe»: «Scarica il PDF»."
      ] },
    { v: "3.1.0", data: "10 novembre 2026", punti: [
        "5G: arriva il blocco «Cybersecurity avanzata», otto lezioni subito dopo la CTF: CVE e CVSS, XSS e CSRF, password e hash, TLS, OAuth e passkey, SPF e DMARC, Wireshark e informatica forense, ognuna con il suo compito, più una verifica con la simulazione.",
        "5F: GPOI ora ha due binari, Teoria e Officina. Nelle sei Officine il vostro gruppo costruisce una startup passo passo: Business Model Canvas, mercato e SWOT, WBS, Gantt, preventivo e pareggio, business plan e pitch.",
        "3E: il programma parte dal web. Si costruisce subito la prima pagina in HTML e CSS, e la teoria su numeri, immagini e suoni arriva quando serve."
      ] },
    { v: "3.0.0", data: "5 novembre 2026", punti: [
        "Novaula non raccoglie più dati personali: niente profili, PIN, nomi, consegne o voti. Restano lezioni, programma, materiali, compiti, verifiche, quiz e agenda.",
        "I compiti si consegnano su Google Classroom: sotto ogni compito e sulle slide «Al computer» c'è il pulsante «Consegna su Classroom ↗». I voti li trovi sul registro elettronico.",
        "Chat, sportello «Aiuto» e domande sulle slide sono anonimi: compari come «Studente», senza foto. Non scrivere nomi, voti o dati personali; i messaggi si cancellano da soli dopo 7 giorni.",
        "Alla LIM il sorteggio estrae un numero del registro, non più un nome.",
        "Gli avvisi del prof restano in cima alla pagina della classe; le notifiche sul telefono per gli studenti non ci sono più.",
        "L'«Informativa privacy» è aggiornata: spiega in breve che cosa resta su Novaula (contenuti didattici e messaggi anonimi) e come vengono cancellati i dati di prima."
      ] },
    { v: "2.19.1", data: "29 ottobre 2026", punti: [
        "Il prof rivede il percorso da un'aula all'altra proprio quando suona la campanella."
      ] },
    { v: "2.19.0", data: "29 ottobre 2026", nome: "Definitely not EoS",
      motto: "EoS = End of Service, quando un gioco spegne i server per sempre. Qui no: si fanno le patch che chiedete voi, e Novaula resta accesa, con agenda, classe e Classroom tutte unite.",
      punti: [
        "Nella scheda «Programma» di ogni classe c'è il nuovo riquadro «La tua settimana»: la prossima lezione con l'aula, le verifiche delle prossime 3 settimane e i compiti in scadenza entro una settimana.",
        "Per ogni verifica, un piano di ripasso: ogni sera un argomento recente con le sue slide, e alla fine la verifica di prova.",
        "Il conto alla rovescia per le prossime vacanze, dal calendario scolastico del Lazio 2026/27.",
        "Il pulsante «Classroom ↗» apre il Google Classroom della tua classe (appena il prof salva il link), senza accedere a Google da Novaula.",
        "Questa pagina, «Novità»: tutto quello che è cambiato in Novaula, versione per versione.",
        "La nuova «Informativa privacy» spiega quali tuoi dati usa Novaula, perché, per quanto tempo e quali diritti avete tu e la tua famiglia. La trovi in fondo alla home e nella pagina del tuo profilo."
      ] },
    { v: "2.18.2", data: "28 ottobre 2026", punti: [
        "Il «Quiz ciclo di progetto» ora usa i caratteri di Novaula invece di caricarli da Google: aprendolo, nessun tuo dato va a Google.",
        "Dietro le quinte: controlli automatici sulle licenze di caratteri e librerie usati dal sito."
      ] },
    { v: "2.18.1", data: "27 ottobre 2026", punti: [
        "Sistemato un errore nel nuovo strumento del prof per pianificare le verifiche."
      ] },
    { v: "2.18.0", data: "27 ottobre 2026", punti: [
        "Le verifiche confermate dal prof compaiono nella scheda «Verifiche» della tua classe.",
        "Le verifiche stampate hanno in fondo una fascia con nome, classe e data: le scansioni arrivano al compito giusto."
      ] },
    { v: "2.17.0", data: "27 ottobre 2026", punti: [
        "Se hai attivato le notifiche, il prof può mandare un messaggio veloce sul telefono a tutta la classe o a tutte le classi."
      ] },
    { v: "2.16.1", data: "26 ottobre 2026", punti: [
        "Nuovo orario e nuovi orari della campanella: 8.00, 8.55, 9.50, 10.50, 11.50, 12.45, 13.35."
      ] },
    { v: "2.16.0", data: "26 ottobre 2026", punti: [
        "5F GPOI: tutto il programma del libro, 73 presentazioni interattive con il loro PDF.",
        "Nuovi esercizi a trascinamento in tutte le presentazioni: «Dividi in categorie» e «Trascina le parole». Funzionano con mouse, dito e penna della LIM."
      ] },
    { v: "2.15.1", data: "25 ottobre 2026", punti: [
        "Dietro le quinte: il sito consuma meno risorse. L'Aiuto si aggiorna comunque in tempo reale."
      ] },
    { v: "2.15.0", data: "23 ottobre 2026", punti: [
        "Dietro le quinte: un nuovo riquadro per il prof."
      ] },
    { v: "2.14.0", data: "23 ottobre 2026", punti: [
        "Il prof ha un'agenda delle riunioni (consigli di classe e GLO) con una sveglia prima di ognuna."
      ] },
    { v: "2.13.0", data: "23 ottobre 2026", punti: [
        "Avvisi di classe: un cartellino giallo in cima alla pagina della classe, visibile in ogni scheda, che sparisce da solo a fine giornata.",
        "Se hai attivato le notifiche, ogni nuovo avviso arriva anche sul telefono. In home, le classi con un avviso hanno l'etichetta «📌 Avviso»."
      ] },
    { v: "2.12.0", data: "22 ottobre 2026", punti: [
        "Il prof ha l'orario completo della settimana, giorno per giorno, con aule e spostamenti."
      ] },
    { v: "2.11.0", data: "22 ottobre 2026", punti: [
        "Segnalibro nelle presentazioni: premi «🔖» (o il tasto B) e la prossima volta riparti da quella slide. Utile anche per ripassare da casa.",
        "Nell'orario del prof l'aula è scritta in grande, con edificio e piano."
      ] },
    { v: "2.10.0", data: "21 ottobre 2026", punti: [
        "Sulle slide di laboratorio («Al computer») c'è il pulsante giallo «📎 Consegna»: carichi foto, PDF o codice direttamente dalla lezione, anche da telefono.",
        "Ritrovi tutto in «Le mie consegne» nel tuo profilo."
      ] },
    { v: "2.9.0", data: "21 ottobre 2026", punti: [
        "Notifica sul telefono all'inizio di ogni lezione (poi spenta in 2.15.1)."
      ] },
    { v: "2.8.0", data: "20 ottobre 2026", punti: [
        "Dietro le quinte: le novità di Novaula vengono annunciate in automatico allo studio che segue il progetto."
      ] },
    { v: "2.7.0", data: "20 ottobre 2026", punti: [
        "Le correzioni dei compiti consegnati possono partire in automatico. Il voto resta nascosto finché il prof non lo conferma."
      ] },
    { v: "2.6.0", data: "20 ottobre 2026", punti: [
        "Notifiche sul telefono: le attivi in «Il mio profilo» («🔔 Notifiche sul telefono»). Ti avvisano di un nuovo voto confermato, di un «Da rifare» o di nuovo materiale.",
        "Su iPhone funzionano dopo «Aggiungi alla schermata Home»: il profilo ti spiega come."
      ] },
    { v: "2.5.0", data: "20 ottobre 2026", punti: [
        "Strumenti per la LIM: sorteggio, timer a tutto schermo e mappa dei posti."
      ] },
    { v: "2.4.0", data: "20 ottobre 2026", punti: [
        "Il prof ha la pagella con le medie per tipo di voto. Contano solo i voti confermati."
      ] },
    { v: "2.3.0", data: "20 ottobre 2026", punti: [
        "Il prof ha un riepilogo della settimana: domande senza risposta, consegne mancanti, compiti in arrivo."
      ] },
    { v: "2.2.0", data: "19 ottobre 2026", punti: [
        "3E TPSI: tutto il programma del libro, 60 presentazioni interattive con laboratori online gratuiti e senza account, compiti e verifiche di prova."
      ] },
    { v: "2.1.0", data: "19 ottobre 2026", punti: [
        "5G TPSI: tutto il programma del libro, 42 presentazioni interattive con laboratori, compiti e verifiche di prova."
      ] },
    { v: "2.0.0", data: "19 ottobre 2026", punti: [
        "«Il mio profilo»: crei il tuo profilo nella classe, con un PIN facoltativo di 4 cifre che protegge la parte privata.",
        "Nel profilo trovi i tuoi voti con le medie, tutte le consegne e il materiale personale. Nei lavori di gruppo puoi aggiungere i compagni."
      ] },
    { v: "1.7.0", data: "19 ottobre 2026", punti: [
        "Claude aiuta il prof a correggere i PDF consegnati (verde = giusto, rosso = sbagliato). Il voto lo decide sempre il prof."
      ] },
    { v: "1.6.0", data: "19 ottobre 2026", punti: ["Il prof vede la lezione in corso e la prossima."] },
    { v: "1.5.0", data: "19 ottobre 2026", punti: [
        "Nuova scheda «Aiuto»: fai una domanda veloce in classe, anche con una foto o uno screenshot. I compagni possono commentare."
      ] },
    { v: "1.4.0", data: "19 ottobre 2026", punti: [
        "1D e 1E: 53 presentazioni interattive, compiti e la nuova scheda «Verifiche».",
        "Domande sulle slide e voto dal telefono durante la lezione."
      ] },
    { v: "1.3.0", data: "16 ottobre 2026", punti: ["Il «Programma» segue le unità del libro."] },
    { v: "1.2.0", data: "13 ottobre 2026", punti: ["I PDF si aprono dentro il sito, con un pulsante «Chiudi». Su Android ora funziona."] },
    { v: "1.1.0", data: "12 ottobre 2026", punti: ["Nuova scheda «Programma»: gli argomenti in ordine, con i materiali di ogni lezione e il pulsante «Scarica»."] },
    { v: "1.0.0", data: "12 ottobre 2026", nome: "Si parte",
      motto: "Il primo giorno di Novaula.",
      punti: ["Materiali della classe, consegna dei compiti senza account, chat di classe. Si installa sul telefono come un'app."] }
  ];

  function num(v) { return v.split(".").map(Number); }
  function newer(a, b) {
    var x = num(a), y = num(b);
    for (var i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
    return false;
  }

  function entry(h, n, current) {
    return h("article", { class: "card nv-entry" + (current ? " nv-current" : ""), id: "v" + n.v },
      h("div", { class: "card-top" },
        h("h2", { class: "nv-v" }, "Novaula " + n.v, n.nome ? h("span", { class: "nv-name", text: "«" + n.nome + "»" }) : null),
        current ? h("span", { class: "nv-badge", text: "Attuale" }) : null
      ),
      h("p", { class: "nv-date muted", text: n.data }),
      n.motto ? h("p", { class: "nv-motto", text: n.motto }) : null,
      h("ul", { class: "nv-list" }, n.punti.map(function (p) { return h("li", { text: p }); }))
    );
  }

  function page(app, ctx) {
    var h = ctx.h;
    var list = NOVITA.filter(function (n) { return !newer(n.v, ctx.version); });
    app.appendChild(h("section", { class: "hello" },
      h("p", { class: "eyebrow", text: "Note di versione" }),
      h("h1", null, h("span", { class: "mark", text: "Novità" }), " in Novaula"),
      h("p", { class: "lede", text: "Cosa è cambiato, versione per versione. In alto la più recente." })
    ));
    var box = h("div", { class: "list nv" });
    list.forEach(function (n, i) { box.appendChild(entry(h, n, i === 0)); });
    app.appendChild(box);
    app.appendChild(h("p", { class: "tip" }, h("a", { href: "#/", text: "← Torna alle classi" })));
  }

  window.NovaulaNovita = { page: page };
})();
