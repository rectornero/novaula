## Netmasters 1 · Il Faro — capitolo 4 «I numeri del Faro» (campione).
## Salvataggio solo nel browser (user:// = memoria del browser). Nessun dato esce dal dispositivo.
extends Node

const SALVA := "user://netmasters1_c4.json"
const OBIETTIVI := [
	["bancarella", "Parla con Ottavio alla sua bancarella"],
	["radio", "Ascolta la radio della Capitaneria"],
	["tastierino", "Apri il tastierino della Capitaneria"],
	["centralina", "Riaccendi i lampioni dalla centralina"],
	["portatile", "Leggi il registro di Ombra sul portatile di Samir"],
	["bea", "Bea ha trovato il file di Ombra: raggiungila sul molo"],
	["lanterna", "Rimetti il colore giusto alla lanterna del molo"],
	["quadro", "Abbassa il ponte dal quadro di comando"],
	["faro", "Attraversa il ponte e raggiungi il Faro"],
]

var stato := {"seme": 0, "fatti": [], "taccuino": [], "fiducia": {}, "pos": [16, 5], "codice": ""}
var rng := RandomNumberGenerator.new()
var storia := Storia.new()
var mappa: Mappa
var ui: CanvasLayer
var vn: VN
var taccuino: Taccuino
var hud: Control
var obiettivo: Label
var avviso: PanelContainer
var avviso_testo: Label
var titolo: Control
var aperto: Control = null
var usa: Button

func _ready() -> void:
	storia.carica("res://data/capitolo4.txt")
	_carica()
	mappa = Mappa.new()
	add_child(mappa)
	mappa.interagisci.connect(_interagisci)
	ui = CanvasLayer.new()
	add_child(ui)
	var radice := Control.new()
	radice.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	radice.mouse_filter = Control.MOUSE_FILTER_IGNORE
	radice.theme = Tema.crea()
	ui.add_child(radice)
	ui.set_meta("radice", radice)
	_crea_hud(radice)
	vn = VN.new(); vn.storia = storia
	radice.add_child(vn)
	vn.richiesta.connect(_richiesta)
	vn.finito.connect(_vn_finito)
	taccuino = Taccuino.new()
	radice.add_child(taccuino)
	taccuino.chiuso.connect(func(): mappa.attivo = not vn.visible and aperto == null)
	_crea_avviso(radice)
	_applica_stato()
	_mostra_titolo(radice)
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--bot="):
			var bot = load("res://prove/bot.gd").new()
			add_child(bot)
			bot.avvia(self, int(a.substr(6)))
		if a.begins_with("--foto="):
			var prova = load("res://prove/foto.gd").new()
			add_child(prova)
			prova.avvia(self, a.substr(7))

func radice() -> Control:
	return ui.get_meta("radice")

# ---------- salvataggio ----------
func _carica() -> void:
	if FileAccess.file_exists(SALVA):
		var d = JSON.parse_string(FileAccess.get_file_as_string(SALVA))
		if d is Dictionary:
			stato.merge(d, true)
	if int(stato.seme) == 0:
		stato.seme = randi() % 999983 + 1
	rng.seed = int(stato.seme)

func _salva() -> void:
	stato.pos = [mappa.pos.x, mappa.pos.y]
	var f := FileAccess.open(SALVA, FileAccess.WRITE)
	f.store_string(JSON.stringify(stato))

func _applica_stato() -> void:
	mappa.pos = Vector2i(int(stato.pos[0]), int(stato.pos[1]))
	if "centralina" in stato.fatti: mappa.lampioni_accesi = 6
	if "lanterna" in stato.fatti: mappa.colore_faro = Color("#ffd36b")
	elif "portatile" in stato.fatti: mappa.colore_faro = Color("#b06cff")
	if "quadro" in stato.fatti: mappa.ponte_giu = true
	taccuino.sbloccate = stato.taccuino
	_aggiorna_obiettivo()

func _prossimo() -> String:
	for o in OBIETTIVI:
		if not (o[0] in stato.fatti):
			return o[0]
	return ""

func _aggiorna_obiettivo() -> void:
	var p := _prossimo()
	mappa.prossimo = "" if p == "bea" else p
	for o in OBIETTIVI:
		if o[0] == p:
			obiettivo.text = o[1]
			return
	obiettivo.text = "Capitolo completato"

# ---------- titolo ----------
func _mostra_titolo(r: Control) -> void:
	mappa.attivo = false
	titolo = Control.new()
	titolo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	r.add_child(titolo)
	var fondo := ColorRect.new(); fondo.color = Color("#060b16"); fondo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); titolo.add_child(fondo)
	var anim := Sfondo.new(); anim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); titolo.add_child(anim)
	var v := VBoxContainer.new()
	v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 6)
	titolo.add_child(v)
	for riga in [["CONTRARY QUEST", "Sopratitolo"], ["NETMASTERS", "Marchio"], ["Il Faro  ·  Capitolo 4: I numeri del Faro", "Sottotitolo"]]:
		var l := Label.new(); l.text = riga[0]; l.theme_type_variation = riga[1]
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		v.add_child(l)
	var spazio := Control.new(); spazio.custom_minimum_size = Vector2(0, 30); v.add_child(spazio)
	var bottoni := VBoxContainer.new(); bottoni.alignment = BoxContainer.ALIGNMENT_CENTER
	bottoni.add_theme_constant_override("separation", 12)
	var centro := CenterContainer.new(); centro.add_child(bottoni); v.add_child(centro)
	var nuovo: bool = stato.fatti.is_empty()
	var gioca := Button.new(); gioca.text = "Gioca" if nuovo else "Continua"
	gioca.theme_type_variation = "Primario"; gioca.custom_minimum_size = Vector2(340, 68)
	gioca.pressed.connect(_inizia)
	bottoni.add_child(gioca)
	if not nuovo:
		var ric := Button.new(); ric.text = "Ricomincia il capitolo"; ric.custom_minimum_size = Vector2(340, 56)
		ric.pressed.connect(func(): DirAccess.remove_absolute(ProjectSettings.globalize_path(SALVA)); stato = {"seme": 0, "fatti": [], "taccuino": [], "fiducia": {}, "pos": [16, 5], "codice": ""}; _carica(); _applica_stato(); _inizia())
		bottoni.add_child(ric)
	var nota := Label.new()
	nota.text = "Campione di prova · grafica provvisoria · i progressi restano solo in questo browser"
	nota.theme_type_variation = "Nota"; nota.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(nota)
	Suoni.musica("tema")

func _inizia() -> void:
	titolo.queue_free()
	Suoni.ambiente("porto")
	if stato.fatti.is_empty() and not stato.get("intro", false):
		stato.intro = true
		_salva()
		_racconta("intro")
	else:
		Suoni.musica("piazza")
		mappa.attivo = true

# ---------- HUD ----------
func _crea_hud(r: Control) -> void:
	hud = Control.new(); hud.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.add_child(hud)
	var carta := PanelContainer.new(); carta.theme_type_variation = "Obiettivo"
	carta.position = Vector2(20, 18)
	var v := VBoxContainer.new(); carta.add_child(v)
	var c := Label.new(); c.text = "CAPITOLO 4 · I NUMERI DEL FARO"; c.theme_type_variation = "Etichetta"; v.add_child(c)
	obiettivo = Label.new(); obiettivo.theme_type_variation = "Obiettivo"; v.add_child(obiettivo)
	hud.add_child(carta)
	var bar := HBoxContainer.new()
	bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	bar.offset_left = -420; bar.offset_right = -20; bar.offset_top = 18; bar.offset_bottom = 78
	bar.alignment = BoxContainer.ALIGNMENT_END
	bar.add_theme_constant_override("separation", 10)
	hud.add_child(bar)
	var bt := Button.new(); bt.text = "Taccuino"; bt.theme_type_variation = "Tondo"
	bt.pressed.connect(func(): _apri_taccuino(""))
	bar.add_child(bt)
	usa = Button.new(); usa.theme_type_variation = "Primario"
	usa.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	usa.offset_left = -460; usa.offset_top = -100; usa.offset_right = -24; usa.offset_bottom = -24
	usa.visible = false
	usa.pressed.connect(func(): var v2 := mappa.vicino(); if v2 != "": _interagisci(v2))
	hud.add_child(usa)
	var ba := Button.new(); ba.text = "Audio sì"; ba.theme_type_variation = "Tondo"
	ba.pressed.connect(func(): ba.text = "Audio sì" if Suoni.commuta() else "Audio no")
	bar.add_child(ba)

func _crea_avviso(r: Control) -> void:
	avviso = PanelContainer.new(); avviso.theme_type_variation = "Avviso"
	avviso.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	avviso.offset_top = 100; avviso.offset_left = -360; avviso.offset_right = 360
	avviso_testo = Label.new(); avviso_testo.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	avviso_testo.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	avviso.add_child(avviso_testo)
	avviso.modulate.a = 0
	avviso.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.add_child(avviso)

func _avvisa(t: String) -> void:
	avviso_testo.text = t
	var tw := create_tween()
	tw.tween_property(avviso, "modulate:a", 1.0, 0.2)
	tw.tween_interval(2.6)
	tw.tween_property(avviso, "modulate:a", 0.0, 0.5)

func _apri_taccuino(p: String) -> void:
	mappa.attivo = false
	taccuino.apri(p)
	r_alto(taccuino)

func r_alto(c: Control) -> void:
	c.get_parent().move_child(c, -1)

# ---------- racconto ----------
func _racconta(sezione: String) -> void:
	mappa.attivo = false
	hud.visible = false
	vn.esegui(sezione)
	r_alto(vn)

func _vn_finito() -> void:
	hud.visible = true
	mappa.attivo = aperto == null
	_salva()

func _interagisci(id: String) -> void:
	if vn.visible or aperto != null:
		return
	var p := _prossimo()
	if id in Mappa.PERSONE:
		if id == "bea" and p == "bea":
			_racconta("bea")
			return
		var fase: int = stato.fatti.size()
		var s := "parla_%s_%d" % [id, fase]
		while fase > 0 and not storia.sezioni.has(s):
			fase -= 1
			s = "parla_%s_%d" % [id, fase]
		_racconta(s if storia.sezioni.has(s) else "parla_" + id)
		return
	if id in stato.fatti:
		_racconta(id + "_dopo" if storia.sezioni.has(id + "_dopo") else "gia_fatto")
	elif id == p:
		_racconta(id)
	else:
		_racconta("presto_" + id if storia.sezioni.has("presto_" + id) else "presto")

func _richiesta(cmd: String, arg: String) -> void:
	match cmd:
		"puzzle":
			var d := DatiPuzzle.crea(arg, rng)
			_apri_puzzle(d)
		"confronto":
			_apri_confronto()
		"flag":
			if not (arg in stato.fatti):
				stato.fatti.append(arg)
			match arg:
				"centralina": _accendi_lampioni()
				"portatile": mappa.colore_faro = Color("#b06cff")
				"lanterna": mappa.colore_faro = Color("#ffd36b"); Suoni.effetto("lampione")
				"quadro": mappa.ponte_giu = true
			_aggiorna_obiettivo()
			_salva()
		"taccuino":
			if not (arg in stato.taccuino):
				stato.taccuino.append(arg)
				taccuino.sbloccate = stato.taccuino
				_avvisa("Nuova pagina nel Taccuino: " + Taccuino.PAGINE[arg][0])
		"fiducia":
			var k := arg.to_lower()
			stato.fiducia[k] = int(stato.fiducia.get(k, 0)) + 1
			_avvisa("%s si fida un po' di più di te." % VN.PERSONAGGI.get(arg, [arg])[0])
		"musica":
			Suoni.musica(arg)
		"ambiente":
			Suoni.ambiente(arg)
		"fine":
			_fine()

func _apri_puzzle(d: Dictionary) -> void:
	var pz := Puzzle.new(d)
	aperto = pz
	radice().add_child(pz)
	pz.apri_taccuino.connect(_apri_taccuino)
	pz.risolto.connect(func(_id): pz.queue_free(); aperto = null; vn.prosegui(); r_alto(vn))

func _apri_confronto() -> void:
	Suoni.musica("confronto")
	var c := Confronto.new(rng, stato.fiducia)
	aperto = c
	radice().add_child(c)
	c.vinto.connect(func(): c.queue_free(); aperto = null; Suoni.musica("piazza"); vn.prosegui(); r_alto(vn))
	c.ritirata.connect(func(): c.queue_free(); aperto = null; _apri_confronto())

func _accendi_lampioni() -> void:
	for i in 6:
		await get_tree().create_timer(0.35).timeout
		mappa.lampioni_accesi = i + 1
		Suoni.effetto("lampione")

func _fine() -> void:
	var h := hash(str(stato.seme) + "NM1-C4")
	stato.codice = "NM1-C4-%04X-%04X" % [int(stato.seme) % 65536, abs(h) % 65536]
	_salva()
	var f := Control.new(); f.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	radice().add_child(f)
	var fondo := ColorRect.new(); fondo.color = Color("#060b16f2"); fondo.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); f.add_child(fondo)
	f.add_child(Sfondo.new())
	f.get_child(1).set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var v := VBoxContainer.new(); v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 14)
	f.add_child(v)
	var righe := [["FINE DEL CAPITOLO 4", "Sopratitolo"], ["I numeri del Faro", "Marchio2"],
		["Codice di completamento (incollalo su Classroom):", "Sottotitolo"], [stato.codice, "Codice"],
		["In laboratorio: la calcolatrice da programmatore, i colori nel browser e la palette per l'evento della scuola.", "Nota"],
		["Prossimamente · Capitolo 5: La logica del ponte levatoio", "Nota"]]
	for r in righe:
		var l := Label.new(); l.text = r[0]; l.theme_type_variation = r[1]
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		v.add_child(l)
	var b := Button.new(); b.text = "Torna alla piazza"; b.theme_type_variation = "Primario"
	b.custom_minimum_size = Vector2(320, 64)
	var cc := CenterContainer.new(); cc.add_child(b); v.add_child(cc)
	b.pressed.connect(func(): f.queue_free(); Suoni.musica("piazza"); vn.prosegui())
	Suoni.musica("tema")


func _process(_d: float) -> void:
	if usa == null or mappa == null:
		return
	var v := mappa.vicino() if mappa.attivo else ""
	usa.visible = v != ""
	if v != "":
		usa.text = mappa.nome_di(v)
