# Verifiche OCR · Artache

Dalla calligrafia al testo, senza che nulla lasci il computer.

Carichi la verifica in bianco e le foto dei compiti. Lo strumento:

1. raddrizza ogni foto e riconosce di quale pagina si tratta;
2. divide la pila per studente (ogni prima pagina, quella col nome, apre un nuovo compito);
3. legge il nome **solo in memoria**, ti propone il codice dal tuo elenco e oscura la zona del nome;
4. trova le parti scritte a mano e le trascrive; dove non riesce a leggere scrive `[lost in translation]`;
5. crea un PDF per compito: le pagine della verifica **così come le hai stampate**, con le risposte battute al posto
   della scrittura a mano e il codice in alto a destra. La calligrafia nel PDF non c'è.

Tu controlli e correggi ogni zona accanto al ritaglio della foto. Il voto è sempre tuo: lo strumento non corregge e
non dà voti.

## Installare e aprire

**Windows**

1. Serve Python 3.10 o più recente: <https://www.python.org/downloads/> (durante l'installazione spunta
   «Add python.exe to PATH»).
2. Copia questa cartella sul computer, in una cartella **non** sincronizzata (non OneDrive, Google Drive, Dropbox o
   iCloud).
3. Doppio clic su **«Avvia Verifiche OCR.bat»**. La prima volta prepara il programma (serve Internet per qualche
   minuto). Poi si apre il browser.
4. Facoltativo, per la lettura automatica della scrittura a mano: doppio clic su **«Installa lettura
   automatica.bat»** (circa 2 GB, una volta sola). Senza, lo strumento funziona lo stesso e trascrivi tu.

**macOS / Linux**: `sh avvia.sh` (la lettura automatica: `.venv/bin/pip install -r requirements-ocr.txt` e
`.venv/bin/python scarica_modello.py _modello`).

I dati stanno in `Verifiche OCR` nella tua cartella utente (`C:\Users\<nome>\Verifiche OCR`). Per sceglierne
un'altra: `python -m verifiche_ocr --cartella "PERCORSO"`. Lo strumento rifiuta le cartelle sincronizzate.

Per chiudere, chiudi la finestra nera (o premi Ctrl+C).

## Come fare le foto

- **Niente cloud.** Spegni il backup automatico delle foto (Google Foto, iCloud) o scatta in una cartella non
  sincronizzata. Passa le foto al computer con il cavo, poi cancellale dal telefono.
- **Il foglio intero**, dall'alto, con un po' di bordo intorno, su un piano più scuro del foglio.
- **In ordine**: tutta la pila, pagina dopo pagina, compito dopo compito. L'ordine lo decide il nome del file.

## L'elenco nomi → codici

Un file CSV con una riga per studente, solo **nome e cognome; codice** (per esempio `Mario Rossi;K7Q2`). Niente
classe, date di nascita, numero del registro o note: lo strumento rifiuta i file che li hanno. I codici devono essere
casuali (lettere e cifre); se non hai ancora l'elenco, lo strumento lo crea per te dal passo 2.

Tienilo in una cartella non sincronizzata. Lo strumento lo legge solo in memoria, non lo copia e lo dimentica alla
chiusura. Il nome letto sulla foto serve solo a proporre il codice: confermi sempre tu, e se la lettura è incerta
scegli tu dalla lista.

## Privacy, in breve

- La rete esterna è bloccata dal programma stesso (prova: `python -m verifiche_ocr --controlla-rete`). L'unico
  momento con Internet è l'installazione.
- Le foto si tengono solo già raddrizzate, senza metadati (data, telefono, posizione) e con la zona del nome nera.
- I nomi non finiscono mai su disco, nel registro o nei PDF.
- I PDF restano dati personali (le parti stampate sono immagini e un segno a mano sfuggito resta visibile): tienili
  sul computer, non caricarli online.
- Il `registro.csv` annota solo data, verifica, azione e quante risposte: nessun contenuto.
- **«Cancella verifica»**, quando i voti sono sul registro e il tempo per i ricorsi è passato: foto, testi e PDF
  spariscono insieme.

## Se sei un altro docente

La tua scuola è titolare del trattamento: prima di usarlo con compiti veri, parlane con la scuola e con il suo
Responsabile della protezione dei dati (DPO). Lo strumento non invia nulla, ma le foto dei compiti restano dati
personali sul tuo computer.

Il modello per la lettura automatica (TrOCR, licenza MIT) è stato addestrato su una raccolta di scritture a mano
riservata a usi non commerciali: a scuola va bene; non va ridistribuito né venduto. Ogni installazione lo scarica da
sé con «Installa lettura automatica».

## Per chi sviluppa

```
pip install -r requirements.txt
python -m unittest discover -s tests      # solo scrittura sintetica, nomi inventati
python -m verifiche_ocr --cartella /tmp/prova --no-browser
```

- `template.py`: allineamento alla verifica in bianco (angoli del foglio + prospettiva; se il foglio non si vede intero,
  ricerca di rotazione, scala e posizione), copertura della stampa, maschera della scrittura, righe e zone.
- `lotto.py`: la pila in memoria, divisione per studente, conferma, trascrizione, PDF trascritto.
- `names.py`: l'elenco in memoria e l'abbinamento nome → codice. `render.py`: il PDF trascritto.
- `engines.py`: «trascrivo io» oppure TrOCR (MIT) offline, con `[lost in translation]` sulle parole incerte.
- `server.py` + `ui.html`: solo 127.0.0.1, gettone casuale a ogni avvio, CSP che non permette connessioni esterne.

Licenze delle dipendenze: `requirements.txt` e `requirements-ocr.txt`. Il marchio Artache in `verifiche_ocr/static/`
viene dal repository di Artache.
