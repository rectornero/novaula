## Il Confronto: battaglia a turni fatta di esercizi. Ogni mossa è un esercizio; il turno del Groviglio è un «trova il falso».
class_name Confronto
extends Control

signal vinto
signal ritirata

const MOSSE := {
	"leo": [["Leo", "Conversione lampo", "hex_dec", 1, "Base"], ["Leo", "Divisioni a raffica", "dec_hex", 2, "Intermedio"], ["Leo", "Tre basi in un colpo", "tre_basi", 3, "Avanzato"]],
	"samir": [["Samir", "Taglio a gruppi", "bin_ott", 2, "Intermedio"], ["Samir", "Taglio a gruppi da 4", "bin_hex", 2, "Intermedio"]],
	"giada": [["Giada", "Lettura del colore", "colore", 2, "Intermedio"], ["Giada", "Conto dei byte", "pixel", 1, "Base"]],
	"bea": [["Bea", "Serratura dei permessi", "permessi", 1, "Base"]],
}

var rng: RandomNumberGenerator
var fiducia: Dictionary
var vita := 10
var vita_max := 10
var calma := 3
var barra: ProgressBar
var pips: Label
var cronaca: RichTextLabel
var carte: HBoxContainer
var nemico: Label
var puzzle: Puzzle
var ultima_mossa := 0
var groviglio: Groviglio

func _init(r: RandomNumberGenerator, fid: Dictionary) -> void:
	rng = r
	fiducia = fid

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var fondo := ColorRect.new(); fondo.color = Color("#0a0612"); fondo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); add_child(fondo)
	var griglia := Sfondo.new(); griglia.tinta = Color("#b06cff"); griglia.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); add_child(griglia)
	var v := VBoxContainer.new()
	v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	v.offset_left = 40; v.offset_right = -40; v.offset_top = 26; v.offset_bottom = -26
	v.add_theme_constant_override("separation", 14)
	add_child(v)
	var t := Label.new(); t.text = "CONFRONTO"; t.theme_type_variation = "Etichetta"; v.add_child(t)
	nemico = Label.new(); nemico.text = "Il Groviglio del Ponte"; nemico.theme_type_variation = "Titolo"
	nemico.add_theme_color_override("font_color", Color("#d9b3ff")); v.add_child(nemico)
	barra = ProgressBar.new(); barra.max_value = vita_max; barra.value = vita; barra.show_percentage = false
	barra.custom_minimum_size = Vector2(0, 26); barra.theme_type_variation = "BarraNemico"; v.add_child(barra)
	pips = Label.new(); pips.add_theme_font_size_override("font_size", 24); v.add_child(pips)
	var mezzo := HBoxContainer.new(); mezzo.size_flags_vertical = Control.SIZE_EXPAND_FILL
	mezzo.add_theme_constant_override("separation", 20)
	v.add_child(mezzo)
	cronaca = RichTextLabel.new(); cronaca.bbcode_enabled = true; cronaca.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cronaca.size_flags_horizontal = Control.SIZE_EXPAND_FILL; cronaca.size_flags_stretch_ratio = 1.6
	cronaca.scroll_following = true
	cronaca.add_theme_font_size_override("normal_font_size", 24); cronaca.add_theme_font_size_override("bold_font_size", 24)
	mezzo.add_child(cronaca)
	groviglio = Groviglio.new(); groviglio.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	groviglio.custom_minimum_size = Vector2(320, 0)
	mezzo.add_child(groviglio)
	var l := Label.new(); l.text = "Scegli la mossa della squadra:"; l.theme_type_variation = "Etichetta"; v.add_child(l)
	carte = HBoxContainer.new(); carte.add_theme_constant_override("separation", 16); v.add_child(carte)
	_dici("[color=#d9b3ff]Il quadro del ponte si accende di viola. Una voce sintetica: «Integrità al cento per cento. Provate a contare, bambini.»[/color]")
	_dici("Ogni mossa è un esercizio: se è giusto, colpisce. Se sbagli, il Groviglio prende l'iniziativa. Non c'è fretta.")
	_aggiorna()
	_turno()

func _dici(t: String) -> void:
	cronaca.append_text(t + "\n")

func _aggiorna() -> void:
	barra.value = vita
	if groviglio: groviglio.forza = float(vita) / vita_max
	pips.text = "Integrità del Groviglio: %d/%d      Concentrazione della squadra:  %s" % [vita, vita_max, "●".repeat(calma) + "○".repeat(3 - calma)]

func _turno() -> void:
	for c in carte.get_children(): c.queue_free()
	var chi := ["leo", "samir", "giada", "bea"]
	chi.shuffle()
	for k in 3:
		var amico: String = chi[k]
		var lista: Array = MOSSE[amico]
		var livello := 0 if fiducia.get(amico, 0) < 1 else lista.size() - 1
		if amico == "leo": livello = clampi(fiducia.get("leo", 0) + rng.randi_range(0, 1), 0, 2)
		var m: Array = lista[clampi(livello, 0, lista.size() - 1)] if amico != "samir" and amico != "giada" else lista[rng.randi_range(0, lista.size() - 1)]
		var b := Button.new()
		b.text = "%s\n%s\n%s · %d %s" % [m[0].to_upper(), m[1], m[4], m[3], "danno" if m[3] == 1 else "danni"]
		b.custom_minimum_size = Vector2(0, 130)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.focus_mode = Control.FOCUS_NONE
		b.theme_type_variation = "Carta"
		b.pressed.connect(_mossa.bind(m))
		carte.add_child(b)

func _mossa(m: Array) -> void:
	ultima_mossa = m[3]
	var d := DatiPuzzle.mossa(m[2], rng)
	d.livello = "%s · mossa di %s" % [m[4], m[0]]
	d.titolo = m[1] + ": " + d.titolo
	_apri(d, _dopo_mossa)

func _apri(d: Dictionary, poi: Callable) -> void:
	puzzle = Puzzle.new(d)
	puzzle.battaglia = true
	add_child(puzzle)
	puzzle.risolto.connect(func(_id): var ok: bool = puzzle.riuscito; puzzle.queue_free(); poi.call(ok))

func _dopo_mossa(ok: bool) -> void:
	if ok:
		vita = maxi(vita - ultima_mossa, 0)
		groviglio.colpo()
		Suoni.effetto("colpo")
		_dici("[color=#5fd38d]Colpito! −%d all'integrità del Groviglio.[/color]" % ultima_mossa)
	else:
		_dici("[color=#ff8a8a]La mossa non va a segno.[/color]")
	_aggiorna()
	if vita <= 0:
		_dici("[color=#ffe48a][b]Il Groviglio si scioglie in una pioggia di bit. Il quadro torna verde.[/b][/color]")
		for c in carte.get_children(): c.queue_free()
		var b := Button.new(); b.text = "Avanti"; b.custom_minimum_size = Vector2(240, 64); b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(func(): vinto.emit()); carte.add_child(b)
		return
	_dici("[color=#d9b3ff]Il Groviglio contrattacca: falsifica un valore nel registro![/color]")
	_apri(DatiPuzzle.difesa(rng), _dopo_difesa)

func _dopo_difesa(ok: bool) -> void:
	if ok:
		_dici("[color=#5fd38d]Bloccato: avete trovato il valore falso.[/color]")
	else:
		calma -= 1
		_dici("[color=#ff8a8a]Il falso passa. La squadra perde concentrazione.[/color]")
	_aggiorna()
	if calma <= 0:
		_dici("[color=#ffcf4a]Ottavio: «Fermi. Respirate. Ricominciamo con calma, numeri nuovi.»[/color]")
		for c in carte.get_children(): c.queue_free()
		var b := Button.new(); b.text = "Riprova"; b.custom_minimum_size = Vector2(240, 64); b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(func(): ritirata.emit()); carte.add_child(b)
		return
	_turno()


## Il Groviglio: un nodo di linee che si muove (effetto astratto, nessuna illustrazione). Più è forte, più è aggrovigliato.
class Groviglio extends Control:
	var forza := 1.0
	var scossa := 0.0
	func colpo() -> void:
		scossa = 1.0
	func _process(d: float) -> void:
		scossa = maxf(scossa - d * 2.5, 0.0)
		queue_redraw()
	func _draw() -> void:
		var c := size / 2.0
		var t := Time.get_ticks_msec() / 1000.0
		var r := minf(size.x, size.y) * 0.38
		var giri := 3 + int(forza * 9)
		for k in giri:
			var pts := PackedVector2Array()
			for i in 64:
				var a := TAU * i / 63.0
				var rr := r * (0.55 + 0.45 * sin(a * (2 + k % 3) + t * (0.6 + k * 0.13) + k))
				pts.append(c + Vector2(cos(a + k), sin(a * (1 + k % 2) + t * 0.4)) * rr + Vector2(randf_range(-1, 1), randf_range(-1, 1)) * scossa * 14.0)
			draw_polyline(pts, Color(0.69, 0.42, 1.0, 0.25 + 0.5 * forza), 2.0, true)
		draw_circle(c, 10 + 8 * sin(t * 3.0), Color(0.85, 0.7, 1.0, 0.9))
