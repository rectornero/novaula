## Gli enigmi del capitolo 4 (lezione «I sistemi di numerazione»). Ogni giocatore ha numeri suoi (seme nel salvataggio),
## il metodo è lo stesso dell'eserciziario della lezione.
class_name DatiPuzzle

const N := preload("res://scripts/numeri.gd")
const BIN := "01"
const OTT := "01234567"
const DEC := "0123456789"
const HEX := "0123456789ABCDEF"

static func f(risposta, tasti := DEC, extra := {}) -> Dictionary:
	var d := {"tipo": "num", "risposta": risposta, "tasti": tasti}
	d.merge(extra)
	return d

static func crea(id: String, rng: RandomNumberGenerator) -> Dictionary:
	var d: Dictionary = Callable(DatiPuzzle, id).call(rng)
	d.id = id
	return d

# ---------------- Bancarella di Ottavio ----------------
static func ripasso(rng: RandomNumberGenerator) -> Dictionary:
	var n := rng.randi_range(21, 199)
	var b := N.pad(N.in_base(n, 2), 8)
	return {"livello": "Base · Ripasso delle lezioni precedenti", "titolo": "Tre domande veloci sui numeri binari",
		"voce": {"chi": "OTTAVIO", "testo": "Prima di toccare qualsiasi cosa, ragazzi: tre domandine. Se sbagliate queste, stasera non vi do nemmeno un cacciavite."},
		"consegna": "Ottavio indica un'etichetta sul retro di un vecchio modem: c'è scritto un byte.", "taccuino": "binario",
		"righe": [["%s₂ in decimale vale" % b, f(str(n), DEC, {"trappole": {str(N.somma_cifre(b)): "Hai contato gli 1, non i pesi. Sopra ogni cifra scrivi 128, 64, 32, 16, 8, 4, 2, 1 e somma solo dove c'è 1."}, "aiuto": "Somma i pesi dove c'è un 1: da destra 1, 2, 4, 8, 16, 32, 64, 128."})],
			["Con 8 bit si scrivono", f("256", DEC, {"trappole": {"255": "255 è il numero più grande, ma i valori sono uno in più: c'è anche lo 0.", "8": "8 sono i bit. I valori sono 2 alla 8."}, "aiuto": "Con n bit i valori sono 2ⁿ."}), "valori diversi"],
			["In Calc, il resto di una divisione lo dà la funzione", {"tipo": "scelta", "opzioni": ["QUOZIENTE", "RESTO", "SOMMA", "POTENZA"], "risposta": 1, "aiuto": "QUOZIENTE dà il risultato intero; il resto è un'altra funzione."}]],
		"soluzione": "%s₂ = %d. Con 8 bit i valori sono 2⁸ = 256, da 0 a 255. =RESTO(45;2) dà 1, =QUOZIENTE(45;2) dà 22." % [b, n],
		"esempio": "00101101: sopra le cifre scrivo 128 64 32 16 8 4 2 1. Gli 1 stanno sotto 32, 8, 4 e 1: 32 + 8 + 4 + 1 = 45."}

static func analogico(_rng: RandomNumberGenerator) -> Dictionary:
	var el := [["Le lancette del vecchio orologio di Ottavio", 0], ["Il termometro a mercurio", 0], ["Il solco di un disco in vinile", 0], ["L'onda sonora nell'aria", 0],
		["L'orologio a cifre della piazza", 1], ["Un file MP3", 1], ["La foto sul telefono di Giada", 1], ["Il contapassi dello smartwatch", 1]]
	el.shuffle()
	return {"livello": "Base · Dividi in categorie", "titolo": "Analogico o digitale?", "tipo": "categorie", "categorie": ["Analogico", "Digitale"], "elementi": el,
		"voce": {"chi": "OTTAVIO", "testo": "Sulla mia bancarella c'è roba di quarant'anni fa e roba di ieri. Ditemi cosa è analogico e cosa è digitale."},
		"taccuino": "analogico", "aiuto": "Analogico: cambia con continuità, come una rampa. Digitale: a gradini, scritto in cifre.",
		"soluzione": "Analogico varia con continuità; digitale è misurato a gradini e scritto in cifre. Il contapassi conta numeri interi: è digitale.",
		"esempio": "Una lancetta passa per TUTTE le posizioni tra il 3 e il 4: è analogica. L'orologio a cifre salta da 15:03 a 15:04: è digitale."}

static func microfono(_rng: RandomNumberGenerator) -> Dictionary:
	return {"livello": "Base · Quiz a trabocchetto", "titolo": "Il microfono del telefono di Leo produce un segnale…", "tipo": "scelta",
		"voce": {"chi": "SAMIR", "testo": "Leo dice che il suo telefono è «digitale dentro e fuori». Io dico che si sbaglia. Tu?"},
		"opzioni": ["Digitale, perché il telefono è un dispositivo digitale", "Analogico: poi un convertitore lo trasforma in numeri", "Fatto di 0 e 1 già dentro la membrana", "Digitale, ma solo se registri in alta qualità"],
		"risposta": 1, "taccuino": "analogico", "aiuto": "Il suono è un'onda che varia con continuità. Che cosa fa la membrana del microfono?",
		"soluzione": "La membrana vibra con continuità: il segnale è analogico. Un convertitore analogico-digitale (ADC) lo misura e lo scrive in numeri. Il confine con il mondo è sempre analogico."}

static func cd_audio(rng: RandomNumberGenerator) -> Dictionary:
	var s: int = [10, 20, 30, 60][rng.randi_range(0, 3)]
	var ch := rng.randi_range(1, 2)
	var tot := 44100 * 2 * ch * s
	var nome_ch := "stereo (2 canali)" if ch == 2 else "mono (1 canale)"
	return {"livello": "Intermedio · Problema", "titolo": "Quanto pesa il jingle della Festa delle Luci?",
		"voce": {"chi": "OTTAVIO", "testo": "Il jingle della festa sta su un vecchio CD. Ombra l'ha copiato sul Faro. Quanto spazio occupa, non compresso?"},
		"consegna": "Il jingle dura %d secondi, è %s, qualità CD: 44 100 campioni al secondo per canale, 16 bit per campione." % [s, nome_ch], "taccuino": "suono",
		"righe": [["Un campione da 16 bit occupa", f("2", DEC, {"trappole": {"16": "16 sono i bit. Un byte sono 8 bit."}}), "byte"],
			["In un secondo:", f("44100", DEC), "campioni × 2 byte ×", f(str(ch), DEC), "canali"],
			["In tutto:", f(str(tot), DEC, {"w": 220, "trappole": {str(44100 * 2 * s): "Hai dimenticato i canali.", str(44100 * 16 * ch * s): "Hai moltiplicato per i bit (16), non per i byte (2).", str(44100 * 2 * ch): "Questo è un secondo solo."}, "aiuto": "campioni al secondo × byte per campione × canali × secondi."}), "byte"]],
		"soluzione": "44 100 × 2 byte × %d × %d s = %s byte. Un minuto stereo di CD sono 10 584 000 byte, circa 10 MB." % [ch, s, N.migliaia(tot)],
		"esempio": "Un minuto stereo: 44 100 × 2 byte × 2 canali = 176 400 byte al secondo; × 60 = 10 584 000 byte."}

# ---------------- Radio della Capitaneria ----------------
static func tutto_numero(rng: RandomNumberGenerator) -> Dictionary:
	var sig := ["La lettera A", "Un pixel rosso", "Un'emoji che sorride", "I campioni misurati ogni secondo in un CD", "Il colore bianco"]
	var num := ["01000001 in un file di testo", "255, 0, 0 in una foto", "U+1F600 in un messaggio", "44 100 in un CD audio", "#FFFFFF in una pagina web"]
	var ordine := [0, 1, 2, 3, 4]
	ordine.shuffle()
	var righe := []
	for i in ordine:
		righe.append([num[i], " → ", {"tipo": "scelta", "opzioni": sig, "risposta": i, "w": 470}])
	return {"livello": "Base · Abbina", "titolo": "Che cosa si nasconde dietro questi numeri?", "righe": righe,
		"voce": {"chi": "RADIO", "testo": "…zzz… 01000001… 255, 0, 0… U+1F600… zzz…"}, "taccuino": "tutto",
		"consegna": "La radio ripete numeri. Bea li scrive sul quaderno: per capire il messaggio di Ombra bisogna sapere che cosa significa ognuno.",
		"soluzione": "01000001 = 64 + 1 = 65, il codice ASCII della A. (255, 0, 0) è rosso pieno. U+1F600 è un'emoji in Unicode. #FFFFFF: tutte le luci al massimo, bianco. Il significato lo dà il programma che legge i numeri."}

static func posizionale(rng: RandomNumberGenerator) -> Dictionary:
	var a := rng.randi_range(1, 9); var b := rng.randi_range(0, 9); var c := rng.randi_range(0, 9); var e := rng.randi_range(1, 9)
	var n := "%d%d%d%d" % [a, b, c, e]
	return {"livello": "Base · Completa", "titolo": "Quanto vale ogni posto", "taccuino": "posizionale",
		"voce": {"chi": "GIADA", "testo": "Ombra firma i messaggi con «10». Dieci? Due? Sedici? Dipende dalla base, giusto? Mettiamo ordine."},
		"righe": [[n + " = ", f(str(a)), "·1000 + ", f(str(b)), "·100 + ", f(str(c)), "·10 + ", f(str(e)), "·1"],
			["Pesi in base 8, da destra: 1 · 8 ·", f("64"), "·", f("512")],
			["Pesi in base 16, da destra: 1 · 16 ·", f("256"), "·", f("4096", DEC, {"w": 160})],
			["10₂ vale", f("2"), "  10₈ vale", f("8"), "  10₁₆ vale", f("16")]],
		"soluzione": "Ogni posto pesa una potenza della base: in base 8 1, 8, 64, 512; in base 16 1, 16, 256, 4096. «10» vale sempre la base stessa: per questo la base si scrive sempre.",
		"esempio": "In base 10: 2026 = 2·1000 + 0·100 + 2·10 + 6·1. Il peso si moltiplica per la base ogni volta che ti sposti a sinistra."}

# ---------------- Tastierino ----------------
static func non_ottale(rng: RandomNumberGenerator) -> Dictionary:
	var buoni := []
	while buoni.size() < 3:
		var x := N.in_base(rng.randi_range(20, 511), 8)
		if not (x in buoni): buoni.append(x)
	var cattivo := N.in_base(rng.randi_range(9, 60), 8)
	var pos := rng.randi_range(0, cattivo.length() - 1)
	cattivo = cattivo.substr(0, pos) + ["8", "9"][rng.randi_range(0, 1)] + cattivo.substr(pos + 1)
	var opz: Array = buoni.duplicate()
	var r := rng.randi_range(0, 3)
	opz.insert(r, cattivo)
	return {"livello": "Base · Quiz a trabocchetto", "titolo": "Il tastierino accetta solo codici in base 8. Quale NON può essere un codice?", "tipo": "scelta",
		"voce": {"chi": "BEA", "testo": "Il tastierino ha solo i tasti da 0 a 7. Uno dei codici che Ombra ha lasciato sul muro è falso."},
		"opzioni": opz, "risposta": r, "taccuino": "posizionale", "aiuto": "In base 8 le cifre vanno da 0 a 7. Guarda le cifre una per una, non la grandezza.",
		"soluzione": "%s contiene una cifra che in base 8 non esiste. In ogni base le cifre vanno da 0 a base − 1. Rilancio: in base 2 quali cifre ci sono? Solo 0 e 1." % cattivo}

static func cifre_hex(rng: RandomNumberGenerator) -> Dictionary:
	var g1 := rng.randi_range(10, 15); var g2 := rng.randi_range(10, 15)
	var nove := rng.randi_range(5, 9); var sei := rng.randi_range(3, 7); var dodici := rng.randi_range(9, 15)
	return {"livello": "Base · Completa", "titolo": "Le cifre dell'esadecimale e i gruppi di bit", "taccuino": "ottale_hex",
		"voce": {"chi": "SAMIR", "testo": "Il pannello dietro il tastierino parla esadecimale. Dopo il 9 si prendono in prestito le lettere."},
		"righe": [["A vale", f("10"), " C vale", f("12"), " F vale", f("15")],
			["Il gruppo %s si scrive con la cifra" % N.pad(N.in_base(g1, 2), 4), f(N.in_base(g1, 16), HEX, {"aiuto": "Pesi 8 4 2 1 dentro il gruppo, poi 10 = A … 15 = F."}), ";  il gruppo %s con" % N.pad(N.in_base(g2, 2), 4), f(N.in_base(g2, 16), HEX)],
			["%d scritto con 4 bit è" % nove, f(N.pad(N.in_base(nove, 2), 4), BIN, {"zeri": true, "aiuto": "4 bit vuol dire 4 cifre: zeri a sinistra se servono."})],
			["La cifra ottale %d scritta con 3 bit è" % sei, f(N.pad(N.in_base(sei, 2), 3), BIN, {"zeri": true})],
			["%d in decimale si scrive in ottale" % dodici, f(N.in_base(dodici, 8), OTT, {"trappole": {str(dodici): "In ottale le cifre arrivano a 7: dopo il 7 si riparte da 10."}})]],
		"soluzione": "Dentro un gruppo di 4 bit i pesi sono 8 4 2 1; in un gruppo di 3 bit 4 2 1. Dopo il 9: A = 10 … F = 15.",
		"esempio": "1011: 8 + 0 + 2 + 1 = 11 = B. 12 in ottale: 12 = 1·8 + 4, quindi 14₈."}

# ---------------- Centralina dei lampioni ----------------
static func ordine(rng: RandomNumberGenerator) -> Dictionary:
	var n := rng.randi_range(14, 40)
	var basi := [2, 8, 16, 2, 8, 16]
	basi.shuffle()
	var el := []
	for i in 6:
		el.append(N.in_base(n + i, basi[i]) + N.pedice(basi[i]))
	var idx := [0, 1, 2, 3, 4, 5]
	idx.shuffle()
	var mostrati := []
	var giusto := []
	for i in idx: mostrati.append(el[i])
	for k in 6: giusto.append(idx.find(k))
	return {"livello": "Base · Metti in ordine", "titolo": "Accendi i lampioni, dal più piccolo al più grande", "tipo": "ordine", "elementi": mostrati, "ordine_giusto": giusto,
		"voce": {"chi": "GIADA", "testo": "Sei lampioni, sei numeri, tre basi diverse. Ombra li ha mischiati: si riaccendono solo in ordine crescente."},
		"taccuino": "verso_decimale", "aiuto": "Converti tutto in decimale sul quaderno, poi ordina.",
		"soluzione": "In decimale sono %d, %d, %d, %d, %d, %d: sei numeri consecutivi, scritti in basi diverse." % [n, n + 1, n + 2, n + 3, n + 4, n + 5]}

static func verso_decimale(rng: RandomNumberGenerator) -> Dictionary:
	var righe := []
	var sol := []
	var lettere := "ABCDEF"
	for i in 3:
		var h := N.CIFRE[rng.randi_range(1, 9)] + lettere[rng.randi_range(0, 5)]
		if i == 1: h = lettere[rng.randi_range(0, 5)] + N.CIFRE[rng.randi_range(0, 9)]
		var v := N.da_base(h, 16)
		righe.append(["%s₁₆ =" % h, f(str(v), DEC, {"trappole": {str(N.somma_cifre(h)): "Hai sommato le cifre senza i pesi: la cifra a sinistra vale 16 volte di più."}, "aiuto": "Cifra × peso (16 e 1), le lettere in numeri: A = 10 … F = 15."})])
		sol.append("%s₁₆ = %d" % [h, v])
	for i in 2:
		var o := N.in_base(rng.randi_range(9, 63) if i == 0 else rng.randi_range(64, 300), 8)
		var v2 := N.da_base(o, 8)
		righe.append(["%s₈ =" % o, f(str(v2), DEC, {"trappole": {str(N.somma_cifre(o)): "Le cifre vanno moltiplicate per i pesi 1, 8, 64.", o: "Quello è ancora il numero in base 8: va trasformato con i pesi 1, 8, 64."}})])
		sol.append("%s₈ = %d" % [o, v2])
	var b := N.in_base(rng.randi_range(33, 63), 2)
	righe.append(["%s₂ =" % b, f(str(N.da_base(b, 2)))])
	sol.append("%s₂ = %d" % [b, N.da_base(b, 2)])
	return {"livello": "Intermedio · Completa", "titolo": "Converti in decimale: cifra per peso, poi somma", "righe": righe, "taccuino": "verso_decimale",
		"voce": {"chi": "GIADA", "testo": "Le luci sono accese, ma la centralina vuole la conferma: tutti i valori del registro in decimale."},
		"soluzione": "; ".join(sol) + ".", "esempio": "1A₁₆: pesi 16 e 1, A = 10: 1·16 + 10·1 = 26."}

# ---------------- Il portatile di Samir: il registro di Ombra ----------------
static func scorciatoia(rng: RandomNumberGenerator) -> Dictionary:
	var v := rng.randi_range(65, 127)
	while v % 16 == v / 16: v += 1
	var b := N.in_base(v, 2)
	return {"livello": "Intermedio · Completa", "titolo": "La scorciatoia: raggruppa i bit", "taccuino": "scorciatoia",
		"voce": {"chi": "SAMIR", "testo": "Il registro di Ombra è tutto in binario. Non serve passare dal decimale: si raggruppano i bit. Da destra. Sempre da destra."},
		"righe": [["%s₂ in esadecimale:" % b, f(N.in_base(v, 16), HEX, {"trappole": {N.gruppi_da_sinistra(b, 4): "Hai raggruppato da sinistra. Si parte da destra e si aggiungono zeri a sinistra."}})],
			["%s₂ in ottale:" % b, f(N.in_base(v, 8), OTT, {"trappole": {N.gruppi_da_sinistra(b, 3): "Gruppi da 3, ma partendo da destra."}})],
			["Controllo in decimale:", f(str(v))]],
		"soluzione": "Gruppi da 4 da destra → %s₁₆; gruppi da 3 da destra → %s₈; tutti valgono %d." % [N.in_base(v, 16), N.in_base(v, 8), v],
		"esempio": "1011011: da destra 1011 = B, poi 101 → 0101 = 5: 5B. A gruppi di 3: 011 = 3, 011 = 3, 1 → 001 = 1: 133₈."}

static func trova_errore(rng: RandomNumberGenerator) -> Dictionary:
	var motivi := ["È giusta", "Gruppi presi da sinistra", "Resti letti dall'alto", "Cifre sommate senza pesi"]
	var righe := []
	# a) gruppi da sinistra
	var v := rng.randi_range(65, 127)
	while N.gruppi_da_sinistra(N.in_base(v, 2), 4) == N.in_base(v, 16): v += 1
	var b := N.in_base(v, 2)
	var casi := [["%s₂ = %s₁₆" % [b, N.gruppi_da_sinistra(b, 4)], 1, N.in_base(v, 16), HEX]]
	# b) resti dall'alto
	var m := rng.randi_range(300, 900)
	while N.in_base(m, 16) == N.al_contrario(N.in_base(m, 16)): m += 1
	casi.append(["%d = %s₁₆" % [m, N.al_contrario(N.in_base(m, 16))], 2, N.in_base(m, 16), HEX])
	# c) cifre senza pesi
	var h := N.CIFRE[rng.randi_range(2, 9)] + "ABCDEF"[rng.randi_range(0, 5)]
	casi.append(["%s₁₆ = %d" % [h, N.somma_cifre(h)], 3, str(N.da_base(h, 16)), DEC])
	# d) giusta
	var g := rng.randi_range(40, 500)
	casi.append(["%d = %s₈" % [g, N.in_base(g, 8)], 0, N.in_base(g, 8), OTT])
	casi.shuffle()
	var lett := ["a", "b", "c", "d"]
	for i in 4:
		righe.append(["%s)  %s" % [lett[i], casi[i][0]], {"tipo": "scelta", "opzioni": motivi, "risposta": casi[i][1], "w": 330, "aiuto": "Rifai ogni conversione tornando al decimale: l'errore salta fuori."},
			"giusto:", f(casi[i][2], casi[i][3], {"w": 130})])
	return {"livello": "Intermedio · Trova l'errore", "titolo": "Il registro di Ombra: tre conversioni sono false", "righe": righe, "taccuino": "errori",
		"voce": {"chi": "OMBRA", "testo": "«Vi lascio un regalo. Tre bugie e una verità. Chi sa contare, capirà.»"},
		"consegna": "Per ogni riga scegli che cosa c'è che non va e scrivi il risultato giusto (anche per quella giusta). Controlla anche quella che ti sembra giusta.",
		"soluzione": "Gli errori sono i tre classici: raggruppare da sinistra, leggere i resti dall'alto, sommare le cifre senza pesi. La verifica in decimale fa parte dell'esercizio.",
		"esempio": "470 → 6D1? Le divisioni danno resti 6, 13 (D), 1: si leggono dal basso, 1D6. Controllo: 1·256 + 13·16 + 6 = 470."}

# ---------------- Il quadro di rete: i permessi ----------------
static func permessi(rng: RandomNumberGenerator) -> Dictionary:
	var set := [["rwxr-xr--", "754"], ["rwxr-x---", "750"], ["rw-r--r--", "644"], ["rwx--x--x", "711"]]
	var s: Array = set[rng.randi_range(0, set.size() - 1)]
	return {"livello": "Intermedio · Completa", "titolo": "I permessi del file di Ombra", "taccuino": "permessi",
		"voce": {"chi": "BEA", "testo": "Ombra ha lasciato un file sul server della piazza. Ogni file dice chi può leggerlo, scriverlo, avviarlo. Tre sì o no: tre bit. Una cifra ottale."},
		"consegna": "r = leggere (4), w = scrivere (2), x = avviare (1). Tre gruppi: proprietario, gruppo, tutti gli altri.",
		"righe": [["Il file ha i permessi %s. In ottale:" % s[0], f(s[1], OTT, {"max": 3, "aiuto": "Ogni gruppo di 3 lettere è una cifra: r=4, w=2, x=1, - = 0."})],
			["Vogliamo che solo il proprietario legga, scriva e avvii (rwx------):", f("700", OTT, {"max": 3})],
			["Il 6 di 640 significa per il proprietario", {"tipo": "scelta", "opzioni": ["leggere e scrivere", "leggere e avviare", "solo scrivere"], "risposta": 0}],
			["7 in binario è", f("111", BIN, {"zeri": true}), ": tutti e tre i permessi."]],
		"soluzione": "%s = %s. Un gruppo di 3 bit è una cifra ottale: per questo i permessi dei file si scrivono in base 8." % [s[0], s[1]]}

# ---------------- Lanterna del molo: i colori ----------------
static func colori(rng: RandomNumberGenerator) -> Dictionary:
	var tavolozza := ["FF8000", "1E90FF", "8A2BE2", "20B2AA", "FFD700", "DC143C"]
	var hx: String = tavolozza[rng.randi_range(0, tavolozza.size() - 1)]
	var r := N.da_base(hx.substr(0, 2), 16); var g := N.da_base(hx.substr(2, 2), 16); var bl := N.da_base(hx.substr(4, 2), 16)
	var mete := [[[0, 255, 0], "00FF00"], [[128, 0, 128], "800080"], [[255, 255, 0], "FFFF00"], [[0, 128, 255], "0080FF"]]
	var m: Array = mete[rng.randi_range(0, mete.size() - 1)]
	var nomi := ["giallo", "ciano", "magenta", "bianco"]
	var cod := ["FFFF00", "00FFFF", "FF00FF", "FFFFFF"]
	var k := rng.randi_range(0, 3)
	return {"livello": "Intermedio · Completa", "titolo": "Il colore della lanterna, e ritorno", "taccuino": "colori",
		"voce": {"chi": "GIADA", "testo": "La lanterna del molo è il segnale per le barche: Ombra l'ha accesa del colore sbagliato. Prima capiamo il suo, poi rimettiamo il nostro."},
		"righe": [["#%s →" % hx, {"tipo": "colore", "hex": hx}, "R", f(str(r), DEC, {"w": 100}), "G", f(str(g), DEC, {"w": 100}), "B", f(str(bl), DEC, {"w": 100})],
			["(%d, %d, %d) → #" % m[0], f(m[1], HEX, {"id": "meta", "zeri": true, "max": 6, "w": 200, "aiuto": "Ogni valore diventa due cifre esadecimali: 0 = 00, 128 = 80, 255 = FF."}), {"tipo": "colore_da", "campo": "meta"}],
			["#%s è il colore" % cod[k], {"tipo": "scelta", "opzioni": nomi, "risposta": k, "aiuto": "Lo schermo mescola luce: rosso + verde = giallo, verde + blu = ciano, rosso + blu = magenta."}],
			["I colori possibili con #RRGGBB sono", f("16777216", DEC, {"w": 220, "trappole": {"765": "Non si sommano: ogni combinazione di R, G e B è un colore diverso. Si moltiplica.", "16581375": "255 × 255 × 255 dimentica lo 0: i livelli sono 256."}})]],
		"soluzione": "#%s = (%d, %d, %d). Ogni coppia è un byte, da 00 a FF. In tutto 256 × 256 × 256 = 16 777 216 colori." % [hx, r, g, bl]}

static func icona(rng: RandomNumberGenerator) -> Dictionary:
	var w: int = [32, 48, 64, 100, 120][rng.randi_range(0, 4)]
	var h: int = [32, 48, 64, 80, 100][rng.randi_range(0, 4)]
	var px := w * h
	return {"livello": "Intermedio · Problema", "titolo": "Quanto pesa l'icona di Ombra?", "taccuino": "colori",
		"voce": {"chi": "SAMIR", "testo": "Ombra ha messo la sua icona sulla lanterna: %d × %d pixel, colori RGB, non compressa." % [w, h]},
		"righe": [["Pixel:", f(str(px), DEC, {"w": 160})],
			["Byte:", f(str(px * 3), DEC, {"w": 180, "trappole": {str(px): "Ogni pixel ha tre byte: rosso, verde e blu.", str(px * 24): "Quelli sono i bit. Un pixel RGB = 3 byte = 24 bit."}})]],
		"soluzione": "%d × %d = %d pixel; × 3 byte = %d byte. Le foto vere pesano meno perché JPEG e PNG le comprimono." % [w, h, px, px * 3]}

# ---------------- Il quadro del ponte: il codice finale ----------------
static func dal_decimale(rng: RandomNumberGenerator) -> Dictionary:
	var righe := []
	var sol := []
	for i in 2:
		var n := rng.randi_range(100, 255)
		righe.append(["%d =" % n, f(N.in_base(n, 2), BIN, {"w": 200, "trappole": {N.al_contrario(N.in_base(n, 2)): "Hai letto i resti dall'alto: si leggono dal basso."}}), "₂ =",
			f(N.in_base(n, 8), OTT, {"w": 100, "trappole": {N.gruppi_da_sinistra(N.in_base(n, 2), 3): "Gruppi da 3 partendo da destra."}}), "₈ =",
			f(N.in_base(n, 16), HEX, {"w": 100, "trappole": {N.gruppi_da_sinistra(N.in_base(n, 2), 4): "Gruppi da 4 partendo da destra.", N.al_contrario(N.in_base(n, 16)): "Resti dal basso!"}}), "₁₆"])
		sol.append("%d = %s₂ = %s₈ = %s₁₆" % [n, N.in_base(n, 2), N.in_base(n, 8), N.in_base(n, 16)])
	return {"livello": "Intermedio · Completa", "titolo": "Converti dal decimale nelle altre basi", "righe": righe, "taccuino": "dal_decimale",
		"voce": {"chi": "LEO", "testo": "Il quadro chiede due chiavi in tre basi. Prima il binario, poi i gruppi. Ce la faccio. Credo."},
		"soluzione": "; ".join(sol) + ". Strada: prima il binario, poi gruppi da 3 e da 4 bit da destra, poi il controllo in decimale.",
		"esempio": "213 = 128 + 64 + 16 + 4 + 1 = 11010101; gruppi da 3: 11 · 010 · 101 → 325₈; gruppi da 4: 1101 · 0101 → D5₁₆."}

static func codice_ponte(rng: RandomNumberGenerator) -> Dictionary:
	var n := rng.randi_range(260, 1000)
	while not N.in_base(n, 16).contains("A") and not N.in_base(n, 16).contains("B") and not N.in_base(n, 16).contains("C") and not N.in_base(n, 16).contains("D") and not N.in_base(n, 16).contains("E") and not N.in_base(n, 16).contains("F"):
		n += 1
	var q1 := n / 16; var r1 := n % 16; var q2 := q1 / 16; var r2 := q1 % 16
	var hx := N.in_base(n, 16)
	var righe := [["%d : 16 =" % n, f(str(q1)), "resto", f(str(r1)), "→ cifra", f(N.CIFRE[r1], HEX, {"w": 80, "trappole": {str(r1): "Ogni resto è UNA cifra: 10 = A … 15 = F."}})],
		["%s : 16 =" % "…", f(str(q2)), "resto", f(str(r2)), "→ cifra", f(N.CIFRE[r2], HEX, {"w": 80})]]
	if q2 > 0:
		righe.append(["… : 16 = 0  resto", f(str(q2)), "→ cifra", f(N.CIFRE[q2], HEX, {"w": 80})])
	righe.append(["Resti dal basso: %d =" % n, f(hx, HEX, {"w": 140, "trappole": {N.al_contrario(hx): "Dal basso verso l'alto!"}}), "₁₆"])
	righe.append(["In binario (ogni cifra in 4 bit):", f(N.in_base(n, 2), BIN, {"w": 260})])
	righe.append(["In ottale (gruppi di 3 da destra):", f(N.in_base(n, 8), OTT, {"w": 140, "trappole": {N.gruppi_da_sinistra(N.in_base(n, 2), 3): "Da destra!"}})])
	return {"livello": "Avanzato · Esempio da completare", "titolo": "Il codice del ponte: %d in quattro basi" % n, "righe": righe, "taccuino": "dal_decimale",
		"voce": {"chi": "OTTAVIO", "testo": "Il ponte si abbassa con un solo numero, scritto in tutte le basi. Gli stessi quattro passi dell'anno, 2026. Piano, Leo."},
		"soluzione": "%d = %s₁₆ = %s₂ = %s₈. Controllo: torna al decimale con i pesi." % [n, hx, N.in_base(n, 2), N.in_base(n, 8)],
		"esempio": "2026: 2026 : 16 = 126 resto 10 → A; 126 : 16 = 7 resto 14 → E; 7 : 16 = 0 resto 7. Dal basso: 7EA. Binario: 0111 1110 1010. Ottale a gruppi di 3: 3752."}

# ---------------- Biglietto d'uscita ----------------
static func biglietto(_rng: RandomNumberGenerator) -> Dictionary:
	return {"livello": "Base · Biglietto d'uscita", "titolo": "Prima di andare a dormire", "taccuino": "errori",
		"voce": {"chi": "BEA", "testo": "Lo scrivo nel registro del club. Me lo detti tu?"},
		"righe": [["Una grandezza che varia con continuità si dice", {"tipo": "scelta", "opzioni": ["analogica", "digitale", "binaria"], "risposta": 0}],
			["Misurare un segnale a intervalli regolari si chiama", {"tipo": "scelta", "opzioni": ["quantizzazione", "campionamento", "compressione"], "risposta": 1, "w": 280}],
			["Il sistema esadecimale ha base", f("16")],
			["Una cifra ottale vale", f("3"), "bit, una cifra esadecimale", f("4"), "bit"],
			["Nel codice #RRGGBB ogni coppia va da 00 a", f("FF", HEX, {"trappole": {"255": "Giusto il valore, ma qui si scrive in esadecimale."}})]],
		"soluzione": "Analogica; campionamento; base 16; 3 bit e 4 bit; da 00 a FF. Sfida: 255 = 11111111₂ = 377₈ = FF₁₆."}

# ---------------- Mosse del Confronto (sempre numeri nuovi: è il ripasso che torna) ----------------
static func mossa(tipo: String, rng: RandomNumberGenerator) -> Dictionary:
	var d := {}
	match tipo:
		"hex_dec":
			var h := N.CIFRE[rng.randi_range(1, 15)] + N.CIFRE[rng.randi_range(0, 15)]
			d = {"titolo": "%s₁₆ in decimale" % h, "righe": [["%s₁₆ =" % h, f(str(N.da_base(h, 16)), DEC, {"trappole": {str(N.somma_cifre(h)): "Senza pesi non vale."}})]], "soluzione": "%s₁₆ = %d." % [h, N.da_base(h, 16)]}
		"dec_hex":
			var n := rng.randi_range(170, 999)
			d = {"titolo": "%d in esadecimale" % n, "righe": [["%d =" % n, f(N.in_base(n, 16), HEX, {"trappole": {N.al_contrario(N.in_base(n, 16)): "Resti dal basso!"}}), "₁₆"]], "soluzione": "%d = %s₁₆." % [n, N.in_base(n, 16)]}
		"tre_basi":
			var m := rng.randi_range(130, 511)
			d = {"titolo": "%d in tre basi" % m, "righe": [["%d =" % m, f(N.in_base(m, 2), BIN, {"w": 200}), "₂ =", f(N.in_base(m, 8), OTT), "₈ =", f(N.in_base(m, 16), HEX), "₁₆"]], "soluzione": "%d = %s₂ = %s₈ = %s₁₆." % [m, N.in_base(m, 2), N.in_base(m, 8), N.in_base(m, 16)]}
		"bin_ott":
			var v := rng.randi_range(64, 255)
			var b := N.in_base(v, 2)
			d = {"titolo": "Raggruppa i bit", "righe": [["%s₂ =" % b, f(N.in_base(v, 8), OTT, {"trappole": {N.gruppi_da_sinistra(b, 3): "Da destra!"}}), "₈"]], "soluzione": "Gruppi da 3 da destra: %s₈." % N.in_base(v, 8)}
		"bin_hex":
			var v2 := rng.randi_range(64, 255)
			var b2 := N.in_base(v2, 2)
			d = {"titolo": "Raggruppa i bit", "righe": [["%s₂ =" % b2, f(N.in_base(v2, 16), HEX, {"trappole": {N.gruppi_da_sinistra(b2, 4): "Da destra!"}}), "₁₆"]], "soluzione": "Gruppi da 4 da destra: %s₁₆." % N.in_base(v2, 16)}
		"colore":
			var c := [rng.randi_range(0, 255), rng.randi_range(0, 255), rng.randi_range(0, 255)]
			var hx := N.pad(N.in_base(c[0], 16), 2) + N.pad(N.in_base(c[1], 16), 2) + N.pad(N.in_base(c[2], 16), 2)
			d = {"titolo": "Leggi il colore", "righe": [["#%s →" % hx, {"tipo": "colore", "hex": hx}, "R", f(str(c[0]), DEC, {"w": 90}), "G", f(str(c[1]), DEC, {"w": 90}), "B", f(str(c[2]), DEC, {"w": 90})]], "soluzione": "#%s = (%d, %d, %d)." % [hx, c[0], c[1], c[2]]}
		"permessi":
			var o := "%d%d%d" % [rng.randi_range(4, 7), rng.randi_range(0, 7), rng.randi_range(0, 7)]
			var s := ""
			for ch in o:
				var k := int(ch)
				s += ("r" if k & 4 else "-") + ("w" if k & 2 else "-") + ("x" if k & 1 else "-")
			d = {"titolo": "Permessi in ottale", "righe": [["%s =" % s, f(o, OTT, {"max": 3, "zeri": true})]], "soluzione": "%s = %s." % [s, o]}
		"pixel":
			var w := rng.randi_range(2, 9) * 10; var h2 := rng.randi_range(2, 9) * 10
			d = {"titolo": "Quanti byte?", "righe": [["Immagine RGB %d × %d, non compressa:" % [w, h2], f(str(w * h2 * 3), DEC, {"w": 160, "trappole": {str(w * h2): "Tre byte per pixel!"}}), "byte"]], "soluzione": "%d × %d × 3 = %d byte." % [w, h2, w * h2 * 3]}
	d.tipo = "campi"
	d.id = "mossa_" + tipo
	return d

## Il turno del Groviglio: tre conversioni, una è falsa.
static func difesa(rng: RandomNumberGenerator) -> Dictionary:
	var opz := []
	for i in 3:
		var n := rng.randi_range(40, 700)
		opz.append("%d = %s₁₆" % [n, N.in_base(n, 16)] if i != 1 else "%d = %s₈" % [n, N.in_base(n, 8)])
	var r := rng.randi_range(0, 2)
	var n2 := rng.randi_range(300, 900)
	while N.in_base(n2, 16) == N.al_contrario(N.in_base(n2, 16)): n2 += 1
	var falso: String = ["%d = %s₁₆" % [n2, N.al_contrario(N.in_base(n2, 16))], "%s₁₆ = %d" % [N.in_base(n2 % 256, 16), N.somma_cifre(N.in_base(n2 % 256, 16))]][rng.randi_range(0, 1)]
	opz[r] = falso
	return {"id": "difesa", "tipo": "scelta", "titolo": "Il Groviglio falsifica un valore. Quale?", "opzioni": opz, "risposta": r,
		"aiuto": "Torna al decimale su ognuna.", "soluzione": "Quella falsa era «%s»." % falso}
