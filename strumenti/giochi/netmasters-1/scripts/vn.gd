## Modalità romanzo visivo: sfondo, figure dei personaggi, battute, scelte a tre opzioni.
class_name VN
extends Control

signal richiesta(cmd: String, arg: String)   # puzzle, confronto, fine, flag, taccuino, fiducia
signal finito

const PERSONAGGI := {
	"LEO": ["Leo", "#4aa3ff"], "GIADA": ["Giada", "#ff9f43"], "SAMIR": ["Samir", "#2ed573"],
	"BEA": ["Bea", "#ff6b9a"], "OTTAVIO": ["Ottavio", "#d1b27a"], "OMBRA": ["Ombra", "#b06cff"],
	"NARRATORE": ["", "#cccccc"], "TUTTI": ["Tutti", "#ffffff"], "RADIO": ["Radio della Capitaneria", "#9ad0ff"],
	"VOCE": ["???", "#b06cff"], "SINDACA": ["La sindaca", "#e0e0e0"],
}

var storia: Storia
var pila: Array = []   # [[righe, indice], ...]
var in_attesa := false
var fondo: ColorRect
var etichetta_fondo: Label
var figura: PanelContainer
var figura_nome: Label
var riquadro: PanelContainer
var nome: Label
var testo: RichTextLabel
var scelte: VBoxContainer
var titolo: VBoxContainer
var tween: Tween
var sfondo_attivo := false
var chi_parla := ""
var _ultimi := 0
var freccia: Control

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	fondo = ColorRect.new()
	fondo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fondo.color = Color("#00000080")
	add_child(fondo)
	etichetta_fondo = Label.new()
	etichetta_fondo.position = Vector2(24, 18)
	etichetta_fondo.add_theme_color_override("font_color", Color("#ffffff55"))
	etichetta_fondo.add_theme_font_size_override("font_size", 16)
	add_child(etichetta_fondo)

	figura = PanelContainer.new()
	figura.position = Vector2(70, 60)
	figura.size = Vector2(300, 420)
	var fv := VBoxContainer.new(); fv.alignment = BoxContainer.ALIGNMENT_CENTER
	figura.add_child(fv)
	figura_nome = Label.new()
	figura_nome.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	figura_nome.add_theme_font_size_override("font_size", 150)
	figura_nome.theme_type_variation = "Titolo"
	fv.add_child(figura_nome)
	var prov := Label.new(); prov.text = "ritratto provvisorio"; prov.theme_type_variation = "Nota"
	prov.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	fv.add_child(prov)
	add_child(figura)

	riquadro = PanelContainer.new()
	riquadro.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	riquadro.offset_left = 30; riquadro.offset_right = -30; riquadro.offset_top = -230; riquadro.offset_bottom = -20
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#0b1220ee"); sb.set_corner_radius_all(18); sb.set_content_margin_all(22)
	sb.border_color = Color("#3d5a80"); sb.set_border_width_all(2)
	riquadro.add_theme_stylebox_override("panel", sb)
	var v := VBoxContainer.new()
	riquadro.add_child(v)
	nome = Label.new()
	nome.theme_type_variation = "Titolo"
	nome.add_theme_font_size_override("font_size", 28)
	v.add_child(nome)
	testo = RichTextLabel.new()
	testo.bbcode_enabled = true
	testo.size_flags_vertical = Control.SIZE_EXPAND_FILL
	testo.add_theme_font_size_override("normal_font_size", 28)
	testo.add_theme_font_size_override("bold_font_size", 28)
	testo.add_theme_font_size_override("italics_font_size", 28)
	testo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(testo)
	add_child(riquadro)
	freccia = Control.new()
	freccia.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	freccia.offset_left = -84; freccia.offset_top = -66; freccia.offset_right = -54; freccia.offset_bottom = -46
	freccia.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var punta := Polygon2D.new()
	punta.polygon = PackedVector2Array([Vector2(0, 0), Vector2(26, 0), Vector2(13, 16)])
	punta.color = Color("#ffcf4a")
	freccia.add_child(punta)
	add_child(freccia)

	scelte = VBoxContainer.new()
	scelte.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	scelte.custom_minimum_size = Vector2(900, 0)
	scelte.position = Vector2(190, 110)
	scelte.add_theme_constant_override("separation", 12)
	add_child(scelte)

	titolo = VBoxContainer.new()
	titolo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	titolo.alignment = BoxContainer.ALIGNMENT_CENTER
	titolo.visible = false
	add_child(titolo)
	_lascia_passare(self)
	visible = false

func esegui(sezione: String) -> void:
	if not storia.sezioni.has(sezione):
		push_warning("sezione mancante: " + sezione)
		finito.emit()
		return
	visible = true
	in_attesa = false
	pila.push_back([storia.sezioni[sezione], 0])
	_avanti()

func prosegui() -> void:
	in_attesa = false
	visible = true
	_avanti()

func _avanti() -> void:
	scelte.visible = false
	titolo.visible = false
	while pila.size() > 0:
		var cima: Array = pila[-1]
		if cima[1] >= cima[0].size():
			pila.pop_back()
			continue
		var r: Dictionary = cima[0][cima[1]]
		cima[1] += 1
		if r.has("chi"):
			_battuta(r.chi, r.testo)
			return
		match r.cmd:
			"sfondo":
				sfondo_attivo = r.arg != "via"
				fondo.color = _colore_sfondo(r.arg)
				etichetta_fondo.text = "" if r.arg in ["via", "nero"] else "[immagine provvisoria · sfondo «%s»]" % r.arg
			"titolo":
				_titolo(r.arg)
				return
			"scelta":
				_scelta(r)
				return
			"puzzle", "confronto", "fine":
				in_attesa = true
				visible = false
				richiesta.emit(r.cmd, r.arg)
				return
			_:
				richiesta.emit(r.cmd, r.arg)
	visible = false
	sfondo_attivo = false
	fondo.color = Color("#00000080")
	etichetta_fondo.text = ""
	finito.emit()

func _colore_sfondo(n: String) -> Color:
	var c := {"piazza": "#1b2440", "lab": "#2a2236", "capitaneria": "#1f2c2c", "ponte": "#14243a", "faro": "#2b1f33", "nero": "#000000", "via": "#00000080"}
	return Color(c.get(n, "#1b2440"))

func _battuta(chi: String, t: String) -> void:
	riquadro.visible = true
	var p: Array = PERSONAGGI.get(chi, [chi.capitalize(), "#ffffff"])
	nome.text = p[0]
	nome.add_theme_color_override("font_color", Color(p[1]))
	figura.visible = chi != "NARRATORE" and chi != "TUTTI"
	if figura.visible:
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(p[1]).darkened(0.62)
		sb.border_color = Color(p[1]); sb.set_border_width_all(3); sb.set_corner_radius_all(26)
		sb.shadow_color = Color(Color(p[1]), 0.35); sb.shadow_size = 24
		figura.add_theme_stylebox_override("panel", sb)
		figura_nome.text = p[0].substr(0, 1) if p[0] != "???" else "?"
		figura_nome.add_theme_color_override("font_color", Color(p[1]))
		var dx := 70.0 if chi in ["LEO", "OTTAVIO", "BEA", "RADIO"] else size.x - 370.0
		figura.position = Vector2(dx, 50)
		figura.tooltip_text = "immagine provvisoria"
	testo.text = ("[i]%s[/i]" % t) if chi == "NARRATORE" else t
	testo.visible_ratio = 0.0
	chi_parla = chi
	_ultimi = 0
	if tween: tween.kill()
	tween = create_tween()
	tween.tween_property(testo, "visible_ratio", 1.0, clampf(t.length() / 70.0, 0.25, 2.5))

func _process(_d: float) -> void:
	if not visible or not riquadro.visible:
		return
	var n := testo.visible_characters if testo.visible_ratio < 1.0 else -1
	if n > _ultimi + 2:
		_ultimi = n
		Suoni.voce(chi_parla)
	freccia.visible = testo.visible_ratio >= 1.0 and (Time.get_ticks_msec() / 400) % 2 == 0

func _titolo(arg: String) -> void:
	riquadro.visible = false
	figura.visible = false
	for n in titolo.get_children(): n.queue_free()
	var parti := arg.split("|")
	for i in parti.size():
		var l := Label.new()
		l.text = parti[i]
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l.add_theme_font_size_override("font_size", 30 if i == 0 else 56)
		l.add_theme_color_override("font_color", Color("#8fb3d9") if i == 0 else Color("#ffe48a"))
		titolo.add_child(l)
	titolo.visible = true

func _scelta(r: Dictionary) -> void:
	for n in scelte.get_children(): n.queue_free()
	var opz: Array = r.opzioni.duplicate()
	opz.shuffle()
	for o in opz:
		var b := Button.new()
		b.text = o.testo
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.custom_minimum_size = Vector2(900, 70)
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_size_override("font_size", 26)
		b.pressed.connect(_scelto.bind(r.arg, o))
		scelte.add_child(b)
	scelte.visible = true

func _scelto(chi: String, o: Dictionary) -> void:
	scelte.visible = false
	if o.giusta:
		richiesta.emit("fiducia", chi)
	if o.va != "" and storia.sezioni.has(o.va):
		pila.push_back([storia.sezioni[o.va], 0])
	_avanti()

## Tutto ciò che non è un bottone lascia arrivare il tocco al riquadro (prima lo fermavano sfondo e pannello).
func _lascia_passare(n: Node) -> void:
	for c in n.get_children():
		if c is BaseButton or c == scelte:
			continue
		if c is Control:
			(c as Control).mouse_filter = Control.MOUSE_FILTER_IGNORE
		_lascia_passare(c)

func _gui_input(ev: InputEvent) -> void:
	if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
		_tocco()
		accept_event()

func _unhandled_key_input(ev: InputEvent) -> void:
	if visible and ev.pressed and (ev.is_action("ui_accept") or (ev as InputEventKey).keycode == KEY_E):
		_tocco()
		get_viewport().set_input_as_handled()

func _tocco() -> void:
	if in_attesa or scelte.visible:
		return
	if titolo.visible:
		_avanti()
		return
	if testo.visible_ratio < 1.0:
		if tween: tween.kill()
		testo.visible_ratio = 1.0
	else:
		_avanti()
