## Un enigma = un esercizio vero. Quattro forme: campi da riempire, categorie, scelta, ordine.
class_name Puzzle
extends Control

signal risolto(id: String)
signal apri_taccuino(pagina: String)

var dati: Dictionary
var campi: Array[Campo] = []
var scelte: Array = []          # OptionButton dei campi «scelta»
var colori_da: Array = []       # [ColorRect, Campo]
var gruppi_cat: Array = []      # per «categorie»: [ButtonGroup, giusta]
var gruppo_scelta: ButtonGroup
var sequenza: Array = []        # per «ordine»
var errori := 0
var fatto := false
var battaglia := false   # nel Confronto: una sola prova
var riuscito := false

var corpo: VBoxContainer
var scorri: ScrollContainer
var messaggio: RichTextLabel
var b_controlla: Button
var b_aiuto: Button
var tastierino: Tastierino
var riga_seq: HFlowContainer
var riga_disp: HFlowContainer

func _init(d: Dictionary) -> void:
	dati = d

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var fondo := ColorRect.new()
	fondo.color = Color("#050a14e6")
	fondo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(fondo)
	var pannello := PanelContainer.new()
	pannello.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	pannello.offset_left = 24; pannello.offset_top = 16; pannello.offset_right = -24; pannello.offset_bottom = -16
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#101b2e")
	sb.border_color = Color("#3d5a80"); sb.set_border_width_all(2)
	sb.set_corner_radius_all(18); sb.set_content_margin_all(22)
	pannello.add_theme_stylebox_override("panel", sb)
	add_child(pannello)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	pannello.add_child(v)

	var testa := HBoxContainer.new()
	var liv := Label.new()
	liv.text = dati.get("livello", "").to_upper()
	liv.add_theme_color_override("font_color", Color("#8fb3d9"))
	liv.add_theme_font_size_override("font_size", 18)
	testa.add_child(liv)
	var sp := Control.new(); sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL; testa.add_child(sp)
	var bt := Button.new(); bt.text = "Taccuino"; bt.focus_mode = Control.FOCUS_NONE
	bt.pressed.connect(func(): apri_taccuino.emit(dati.get("taccuino", "")))
	testa.add_child(bt)
	v.add_child(testa)
	var tit := Label.new()
	tit.text = dati.get("titolo", "")
	tit.add_theme_font_size_override("font_size", 32)
	tit.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(tit)

	scorri = ScrollContainer.new()
	scorri.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scorri.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	v.add_child(scorri)
	corpo = VBoxContainer.new()
	corpo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	corpo.add_theme_constant_override("separation", 14)
	scorri.add_child(corpo)

	if dati.has("voce"):
		corpo.add_child(_testo("[color=#ffcf4a][b]%s[/b][/color]  %s" % [dati.voce.chi, dati.voce.testo], 22))
	if dati.has("consegna"):
		corpo.add_child(_testo(dati.consegna, 24))
	match dati.get("tipo", "campi"):
		"campi": _crea_campi()
		"categorie": _crea_categorie()
		"scelta": _crea_scelta()
		"ordine": _crea_ordine()
	var spazio := Control.new(); spazio.custom_minimum_size = Vector2(0, 300); corpo.add_child(spazio)

	messaggio = RichTextLabel.new()
	messaggio.bbcode_enabled = true
	messaggio.fit_content = true
	messaggio.scroll_active = false
	messaggio.add_theme_font_size_override("normal_font_size", 22)
	messaggio.add_theme_font_size_override("bold_font_size", 22)
	messaggio.custom_minimum_size = Vector2(0, 30)
	v.add_child(messaggio)
	var piede := HBoxContainer.new()
	piede.add_theme_constant_override("separation", 12)
	b_aiuto = Button.new(); b_aiuto.text = "Ottavio, fammi vedere un esempio"; b_aiuto.visible = false
	b_aiuto.focus_mode = Control.FOCUS_NONE
	b_aiuto.pressed.connect(_mostra_esempio)
	piede.add_child(b_aiuto)
	var sp2 := Control.new(); sp2.size_flags_horizontal = Control.SIZE_EXPAND_FILL; piede.add_child(sp2)
	b_controlla = Button.new(); b_controlla.text = "Controlla"
	b_controlla.custom_minimum_size = Vector2(220, 60)
	b_controlla.focus_mode = Control.FOCUS_NONE
	b_controlla.add_theme_font_size_override("font_size", 26)
	b_controlla.pressed.connect(_controlla)
	piede.add_child(b_controlla)
	v.add_child(piede)

	tastierino = Tastierino.new()
	add_child(tastierino)
	tastierino.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	tastierino.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	tastierino.grow_vertical = Control.GROW_DIRECTION_BEGIN
	tastierino.offset_right = -40; tastierino.offset_bottom = -100
	if campi.size() > 0:
		tastierino.apri.call_deferred(campi[0])

func _testo(bb: String, size := 24) -> RichTextLabel:
	var r := RichTextLabel.new()
	r.bbcode_enabled = true
	r.fit_content = true
	r.scroll_active = false
	r.text = bb
	r.add_theme_font_size_override("normal_font_size", size)
	r.add_theme_font_size_override("bold_font_size", size)
	r.add_theme_font_size_override("italics_font_size", size)
	r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return r

# ---------- campi ----------
func _crea_campi() -> void:
	var per_id := {}
	for riga in dati.righe:
		var h := HFlowContainer.new()
		h.add_theme_constant_override("h_separation", 10)
		h.add_theme_constant_override("v_separation", 8)
		for parte in riga:
			if parte is String:
				var l := Label.new(); l.text = parte
				l.add_theme_font_size_override("font_size", 26)
				l.custom_minimum_size.y = 56
				l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
				h.add_child(l)
			elif parte.get("tipo", "num") == "num":
				var c := Campo.new(parte)
				c.add_theme_font_override("font", Tema.carica("res://arte/font/JetBrainsMono.woff2"))
				c.pressed.connect(_apri_campo.bind(c))
				c.add_theme_font_size_override("font_size", 28)
				campi.append(c)
				if parte.has("id"):
					per_id[parte.id] = c
				h.add_child(c)
			elif parte.tipo == "scelta":
				var o := OptionButton.new()
				o.focus_mode = Control.FOCUS_NONE
				o.add_theme_font_size_override("font_size", 24)
				o.get_popup().add_theme_font_size_override("font_size", 28)
				o.add_item("scegli…")
				for t in parte.opzioni:
					o.add_item(t)
				o.selected = 0
				o.custom_minimum_size = Vector2(parte.get("w", 220), 56)
				o.set_meta("risposta", parte.risposta + 1)
				o.set_meta("aiuto", parte.get("aiuto", ""))
				o.item_selected.connect(func(_i): o.remove_theme_stylebox_override("normal"))
				scelte.append(o)
				h.add_child(o)
			elif parte.tipo == "colore":
				var r := ColorRect.new()
				r.color = Color("#" + parte.hex)
				r.custom_minimum_size = Vector2(56, 56)
				h.add_child(r)
			elif parte.tipo == "colore_da":
				var r2 := ColorRect.new()
				r2.color = Color("#222")
				r2.custom_minimum_size = Vector2(56, 56)
				h.add_child(r2)
				colori_da.append([r2, parte.campo])
		corpo.add_child(h)
	for cd in colori_da:
		var c: Campo = per_id.get(cd[1])
		if c:
			cd[1] = c
			c.cambiato.connect(func(_x): _aggiorna_colori())

func _aggiorna_colori() -> void:
	for cd in colori_da:
		var c: Campo = cd[1]
		if c.valore.length() == 6:
			cd[0].color = Color("#" + c.valore)

func _apri_campo(c: Campo) -> void:
	if fatto:
		return
	tastierino.apri(c)
	scorri.ensure_control_visible(c)

func campo_successivo(c: Campo) -> void:
	var i := campi.find(c)
	if i >= 0 and i + 1 < campi.size():
		_apri_campo(campi[i + 1])
	else:
		tastierino.chiudi()

# ---------- categorie ----------
func _crea_categorie() -> void:
	for el in dati.elementi:
		var h := HBoxContainer.new()
		h.add_theme_constant_override("separation", 10)
		var l := Label.new(); l.text = el[0]
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.add_theme_font_size_override("font_size", 26)
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		h.add_child(l)
		var g := ButtonGroup.new()
		for i in dati.categorie.size():
			var b := Button.new()
			b.text = dati.categorie[i]
			b.toggle_mode = true
			b.button_group = g
			b.focus_mode = Control.FOCUS_NONE
			b.custom_minimum_size = Vector2(190, 56)
			h.add_child(b)
		gruppi_cat.append([g, el[1], l])
		corpo.add_child(h)

# ---------- scelta ----------
func _crea_scelta() -> void:
	gruppo_scelta = ButtonGroup.new()
	for i in dati.opzioni.size():
		var b := Button.new()
		b.text = dati.opzioni[i]
		b.toggle_mode = true
		b.button_group = gruppo_scelta
		b.focus_mode = Control.FOCUS_NONE
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.custom_minimum_size = Vector2(0, 64)
		b.set_meta("i", i)
		corpo.add_child(b)

# ---------- ordine ----------
func _crea_ordine() -> void:
	corpo.add_child(_testo("[color=#8fb3d9]Tocca i numeri nell'ordine giusto. Tocca di nuovo un numero in alto per toglierlo.[/color]", 20))
	riga_seq = HFlowContainer.new()
	riga_seq.custom_minimum_size = Vector2(0, 70)
	riga_seq.add_theme_constant_override("h_separation", 10)
	corpo.add_child(riga_seq)
	corpo.add_child(HSeparator.new())
	riga_disp = HFlowContainer.new()
	riga_disp.add_theme_constant_override("h_separation", 10)
	riga_disp.add_theme_constant_override("v_separation", 10)
	corpo.add_child(riga_disp)
	_ridisegna_ordine()

func _ridisegna_ordine() -> void:
	for n in riga_seq.get_children(): n.queue_free()
	for n in riga_disp.get_children(): n.queue_free()
	for i in sequenza:
		riga_seq.add_child(_chip(dati.elementi[i], func(): sequenza.erase(i); _ridisegna_ordine(), true))
	for i in dati.elementi.size():
		if not (i in sequenza):
			riga_disp.add_child(_chip(dati.elementi[i], func(): sequenza.append(i); _ridisegna_ordine(), false))

func _chip(t: String, f: Callable, scelto: bool) -> Button:
	var b := Button.new()
	b.text = t
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(150, 64)
	b.add_theme_font_size_override("font_size", 28)
	if scelto:
		b.add_theme_color_override("font_color", Color("#ffe48a"))
	b.pressed.connect(func(): if not fatto: f.call())
	return b

# ---------- controllo ----------
func _controlla() -> void:
	if fatto:
		risolto.emit(dati.id)
		return
	var esito := _verifica()
	if battaglia and not esito.ok:
		fatto = true
		tastierino.chiudi()
		messaggio.text = "[color=#ff8a8a][b]Mancato.[/b][/color] " + esito.msg + " " + dati.get("soluzione", "")
		b_controlla.text = "Avanti"
		Suoni.effetto("sbagliato")
		return
	if esito.ok:
		riuscito = true
		Suoni.effetto("giusto")
		fatto = true
		tastierino.chiudi()
		messaggio.text = "[color=#5fd38d][b]Giusto.[/b][/color] " + dati.get("soluzione", "")
		b_controlla.text = "Avanti"
		b_aiuto.visible = false
	else:
		errori += 1
		Suoni.effetto("sbagliato")
		messaggio.text = "[color=#ff8a8a][b]Non ancora.[/b][/color] " + esito.msg
		if errori >= 3 and dati.has("esempio"):
			b_aiuto.visible = true

func _verifica() -> Dictionary:
	match dati.get("tipo", "campi"):
		"campi":
			var primo := ""
			var giusti := 0
			for c in campi:
				var ok: bool = c.giusto()
				c.segna(ok)
				if ok: giusti += 1
				elif primo == "": primo = c.suggerimento()
			for o in scelte:
				var ok2: bool = o.selected == o.get_meta("risposta")
				var sb := StyleBoxFlat.new()
				sb.bg_color = Color("#12301f") if ok2 else Color("#3a1418")
				sb.set_corner_radius_all(8); sb.content_margin_left = 10
				o.add_theme_stylebox_override("normal", sb)
				if ok2: giusti += 1
				elif primo == "": primo = o.get_meta("aiuto") if o.get_meta("aiuto") != "" else "Controlla la scelta segnata in rosso."
			var tot := campi.size() + scelte.size()
			if giusti == tot:
				return {"ok": true}
			return {"ok": false, "msg": "%d su %d al posto giusto. %s" % [giusti, tot, primo]}
		"categorie":
			var sbagli := 0
			for g in gruppi_cat:
				var p: BaseButton = g[0].get_pressed_button()
				var ok: bool = p != null and p.get_index() - 1 == g[1]
				g[2].add_theme_color_override("font_color", Color("#f4f1e8") if ok else Color("#ff8a8a"))
				if not ok: sbagli += 1
			if sbagli == 0:
				return {"ok": true}
			return {"ok": false, "msg": "%d da sistemare (in rosso). %s" % [sbagli, dati.get("aiuto", "")]}
		"scelta":
			var p2: BaseButton = gruppo_scelta.get_pressed_button()
			if p2 == null:
				return {"ok": false, "msg": "Scegli una risposta."}
			var i: int = p2.get_meta("i")
			if i == dati.risposta:
				return {"ok": true}
			return {"ok": false, "msg": dati.get("perche", {}).get(i, dati.get("aiuto", ""))}
		"ordine":
			if sequenza.size() < dati.elementi.size():
				return {"ok": false, "msg": "Mettili tutti in fila, dal primo all'ultimo."}
			if sequenza == dati.ordine_giusto:
				return {"ok": true}
			var k := 0
			while k < sequenza.size() and sequenza[k] == dati.ordine_giusto[k]:
				k += 1
			return {"ok": false, "msg": "I primi %d sono a posto; dal %d° in poi no. %s" % [k, k + 1, dati.get("aiuto", "")]}
	return {"ok": false, "msg": ""}

func _mostra_esempio() -> void:
	messaggio.text = "[color=#ffcf4a][b]Ottavio:[/b][/color] " + dati.esempio
