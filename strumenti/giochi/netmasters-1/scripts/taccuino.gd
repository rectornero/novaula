## Il Taccuino di Leo: ogni concetto spiegato da zero, da rileggere quando serve.
class_name Taccuino
extends Control

signal chiuso

const PAGINE := {
	"binario": ["Il binario (ripasso)", "Il computer usa solo due cifre, [b]0[/b] e [b]1[/b]: acceso o spento. Ogni cifra si chiama [b]bit[/b]; 8 bit fanno un [b]byte[/b].\n\nOgni posto ha un [b]peso[/b], da destra: 1, 2, 4, 8, 16, 32, 64, 128 (ogni volta il doppio).\n\n[b]Binario → decimale:[/b] sommi i pesi dove c'è un 1.\n[code]00101101 = 32 + 8 + 4 + 1 = 45[/code]\n\n[b]Quanti valori?[/b] Con n bit si scrivono 2ⁿ valori. Con 8 bit: 2⁸ = 256 valori, da 0 a 255 (c'è anche lo 0)."],
	"analogico": ["Analogico e digitale", "[b]Analogico[/b]: la grandezza cambia con continuità, come una rampa, e può avere infiniti valori. Le lancette di un orologio passano per tutte le posizioni.\n\n[b]Digitale[/b]: la grandezza è misurata a gradini, come una scala, con un numero finito di valori scritti in cifre. L'orologio a cifre salta da 15:03 a 15:04.\n\n[b]Il confine è sempre analogico.[/b] Microfono, fotocamera e touchscreen misurano grandezze continue. Un [b]convertitore analogico-digitale[/b] (ADC) le trasforma in numeri; all'uscita (altoparlante, schermo) succede il contrario."],
	"suono": ["Dal suono ai numeri", "1. Il [b]microfono[/b] trasforma l'onda sonora in una tensione elettrica che varia con continuità.\n2. [b]Campionamento[/b]: si misura la tensione a intervalli regolari. Nel CD: 44 100 misure al secondo, per ogni canale.\n3. [b]Quantizzazione[/b]: ogni misura diventa un numero intero con un numero fisso di bit. Nel CD 16 bit = 2 byte, cioè 2¹⁶ = 65 536 livelli.\n\n[b]Quanto spazio?[/b] campioni al secondo × byte per campione × canali × secondi.\n[code]1 minuto stereo: 44 100 × 2 × 2 × 60 = 10 584 000 byte[/code]\nStereo = 2 canali (destra e sinistra); mono = 1."],
	"tutto": ["Tutto è numero", "Dentro il computer testo, immagini, suoni e video sono [b]numeri[/b]. Il significato lo dà il programma che li legge.\n\n[b]Testo[/b]: ogni carattere ha un codice. In ASCII la A è 65 (01000001), la a è 97. Unicode contiene tutti gli alfabeti e le emoji: la faccina sorridente è U+1F600.\n[b]Immagini[/b]: una griglia di pixel; ogni pixel sono 3 numeri da 0 a 255 (rosso, verde, blu).\n[b]Suoni[/b]: una lista di campioni, 44 100 al secondo per canale nel CD.\n[b]Video[/b]: tante immagini al secondo (per esempio 30) più l'audio."],
	"posizionale": ["I sistemi posizionali", "La [b]base[/b] dice quante cifre si usano e quanto pesa ogni posto. Le cifre vanno da [b]0 a base − 1[/b]. Ogni posto, andando a sinistra, pesa [b]base volte[/b] il precedente.\n\n[code]Decimale    base 10  cifre 0-9        pesi 1·10·100·1000\nBinario     base 2   cifre 0 1        pesi 1·2·4·8·16\nOttale      base 8   cifre 0-7        pesi 1·8·64·512\nEsadecimale base 16  cifre 0-9 A-F    pesi 1·16·256·4096[/code]\n\n[b]Attenzione[/b]: «10» vale sempre la base: 10₂ = 2, 10₈ = 8, 10₁₆ = 16. Per questo si scrive sempre la base in piccolo, in basso (il [i]pedice[/i])."],
	"ottale_hex": ["Ottale ed esadecimale", "8 = 2³ e 16 = 2⁴: una cifra [b]ottale[/b] vale esattamente [b]3 bit[/b], una cifra [b]esadecimale[/b] vale [b]4 bit[/b]. Sono due modi corti di scrivere i bit.\n\nDopo il 9 l'esadecimale prende in prestito le lettere:\n[code]A = 10  B = 11  C = 12  D = 13  E = 14  F = 15[/code]\nDentro un gruppo di 4 bit i pesi sono 8 4 2 1: 1011 = 8 + 2 + 1 = 11 = B.\nDentro un gruppo di 3 bit i pesi sono 4 2 1: 110 = 4 + 2 = 6.\n\nDopo l'ultima cifra si riparte da 0 e si aggiunge 1 a sinistra: 16 = 10₁₆ = 20₈ = 10000₂."],
	"verso_decimale": ["Da qualsiasi base al decimale", "Il metodo è sempre lo stesso: [b]ogni cifra per il suo peso, poi si somma[/b].\n\n1. Scrivi i pesi sopra le cifre, partendo da destra (1, base, base², …).\n2. Trasforma le lettere in numeri (A = 10 … F = 15).\n3. Moltiplica e somma.\n[code]1A3₁₆:  1·256 + 10·16 + 3·1 = 419\n157₈:   1·64 + 5·8 + 7·1  = 111\n101101₂: 32 + 8 + 4 + 1   = 45[/code]\nErrore tipico: sommare le cifre senza pesi (1 + 10 + 3 = 14 è sbagliato)."],
	"dal_decimale": ["Dal decimale a un'altra base", "[b]Dividi per la base[/b], scrivi quoziente e resto, e continua con il quoziente finché arriva a 0. Poi [b]leggi i resti dal basso verso l'alto[/b].\n[code]470 : 16 = 29  resto 6   → 6\n 29 : 16 =  1  resto 13  → D\n  1 : 16 =  0  resto 1   → 1\n470 = 1D6₁₆[/code]\nOgni resto è [b]una cifra sola[/b]: 13 si scrive D.\n[b]Strada veloce per ottale ed esadecimale[/b]: prima il binario, poi i gruppi di bit (vedi «La scorciatoia»).\n[b]Controllo[/b]: torna sempre al decimale. 1·256 + 13·16 + 6 = 470 ✓"],
	"scorciatoia": ["La scorciatoia: gruppi di bit", "Tra binario, ottale ed esadecimale non serve passare dal decimale.\n\n[b]Binario → esadecimale[/b]: gruppi da 4 bit [b]partendo da destra[/b]; se l'ultimo gruppo è corto, zeri a sinistra.\n[code]1011011 → 101 · 1011 → 0101 · 1011 → 5 B → 5B₁₆[/code]\n[b]Binario → ottale[/b]: gruppi da 3 bit, sempre da destra.\n[code]1011011 → 1 · 011 · 011 → 001 · 011 · 011 → 133₈[/code]\n[b]Al contrario[/b]: ogni cifra diventa il suo gruppo di bit (C = 1100, 7 = 111).\nErrore tipico: raggruppare da sinistra (1011 · 011 → B3, sbagliato)."],
	"colori": ["I colori #RRGGBB", "Lo schermo mescola [b]luce[/b], non pittura. Ogni pixel ha tre luci: rosso, verde, blu, ognuna da 0 (spenta) a 255 (al massimo): un byte ciascuna.\n\nIl codice [b]#RRGGBB[/b] scrive i tre byte in esadecimale, due cifre ciascuno:\n[code]#FF8000 → FF = 255 rosso, 80 = 128 verde, 00 = 0 blu → arancione[/code]\nrosso + verde = giallo · verde + blu = ciano · rosso + blu = magenta · tutte = bianco. Se R = G = B è un grigio.\nColori possibili: 256 × 256 × 256 = 16 777 216.\n\n[b]Quanto pesa un'immagine?[/b] pixel × 3 byte (non compressa). 100 × 100 px = 30 000 byte."],
	"permessi": ["L'ottale nei permessi dei file", "Per ogni file il sistema decide tre cose: si può [b]leggere[/b] (r)? [b]scrivere[/b] (w)? [b]avviare[/b] (x)? Sì = 1, no = 0: tre bit, cioè [b]una cifra ottale[/b], con pesi r = 4, w = 2, x = 1.\n\nLo decide tre volte: per il [b]proprietario[/b], per il suo [b]gruppo[/b], per [b]tutti gli altri[/b].\n[code]rwx r-x r--\n111 101 100\n 7   5   4   → permessi 754[/code]\n6 = rw- (leggere e scrivere), 5 = r-x, 0 = niente."],
	"errori": ["Gli errori più comuni", "• «10 vale sempre dieci»: no, dipende dalla base. Scrivi sempre la base.\n• Cifre fuori base: 158₈ non esiste, in base 8 le cifre arrivano a 7.\n• Raggruppare i bit da sinistra: si parte sempre da destra.\n• Resto 13 scritto «13»: ogni resto è una cifra, 13 = D.\n• Leggere i resti dall'alto: si leggono dal basso.\n• Sommare le cifre senza pesi.\n\n[b]Regola d'oro[/b]: dopo ogni conversione, [b]torna al decimale[/b] e controlla."],
}

var sbloccate: Array = []
var elenco: VBoxContainer
var testo: RichTextLabel

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var fondo := ColorRect.new(); fondo.color = Color("#050a14ee"); fondo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); add_child(fondo)
	var p := PanelContainer.new()
	p.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	p.offset_left = 40; p.offset_top = 30; p.offset_right = -40; p.offset_bottom = -30
	p.theme_type_variation = "Scheda"
	add_child(p)
	var v := VBoxContainer.new(); p.add_child(v)
	var testa := HBoxContainer.new(); v.add_child(testa)
	var t := Label.new(); t.text = "Taccuino di Leo"; t.theme_type_variation = "Titolo"; testa.add_child(t)
	var sp := Control.new(); sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL; testa.add_child(sp)
	var b := Button.new(); b.text = "Chiudi  ✕"; b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(func(): visible = false; chiuso.emit()); testa.add_child(b)
	var h := HBoxContainer.new(); h.size_flags_vertical = Control.SIZE_EXPAND_FILL; h.add_theme_constant_override("separation", 24); v.add_child(h)
	var sc := ScrollContainer.new(); sc.custom_minimum_size = Vector2(330, 0); h.add_child(sc)
	elenco = VBoxContainer.new(); elenco.size_flags_horizontal = Control.SIZE_EXPAND_FILL; sc.add_child(elenco)
	testo = RichTextLabel.new(); testo.bbcode_enabled = true; testo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	testo.add_theme_font_size_override("normal_font_size", 25); testo.add_theme_font_size_override("bold_font_size", 25)
	testo.add_theme_font_size_override("mono_font_size", 22)
	h.add_child(testo)
	visible = false

func apri(pagina := "") -> void:
	for n in elenco.get_children(): n.queue_free()
	for id in PAGINE:
		if id in sbloccate:
			var b := Button.new(); b.text = PAGINE[id][0]; b.alignment = HORIZONTAL_ALIGNMENT_LEFT
			b.focus_mode = Control.FOCUS_NONE; b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			b.pressed.connect(_mostra.bind(id)); elenco.add_child(b)
	if sbloccate.is_empty():
		testo.text = "Ancora vuoto. Ottavio dice che un taccuino vuoto è un brutto segno."
	else:
		_mostra(pagina if pagina in sbloccate else sbloccate[-1])
	visible = true

func _mostra(id: String) -> void:
	testo.text = "[font_size=34][b]%s[/b][/font_size]\n\n%s" % [PAGINE[id][0], PAGINE[id][1]]
