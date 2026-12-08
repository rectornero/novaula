## L'aspetto del gioco: blu notte del porto, accenti ciano e ambra, caratteri Oxanium (titoli), Nunito (testo), JetBrains Mono (numeri).
class_name Tema

const NOTTE := Color("#0b1220")
const PANNELLO := Color("#101b2e")
const BORDO := Color("#2e4a70")
const CIANO := Color("#4aa3ff")
const AMBRA := Color("#ffcf4a")
const CARTA := Color("#f4f1e8")

## DejaVu Sans Mono (licenza Bitstream Vera, file non modificato) copre frecce, ✓, ⌫, apici e pedici.
static func carica(path: String) -> FontFile:
	var base: FontFile = load(path)
	if base.fallbacks.is_empty():
		base.fallbacks = [load("res://arte/font/DejaVuSansMono.ttf")]
	return base

static func _font(path: String, peso := 0) -> Font:
	var base: FontFile = carica(path)
	if peso == 0:
		return base
	var v := FontVariation.new()
	v.base_font = base
	v.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): peso}
	return v

static func _box(bg: Color, bordo := Color.TRANSPARENT, r := 14, bw := 0, m := 14) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = bordo
	s.set_border_width_all(bw)
	s.set_corner_radius_all(r)
	s.content_margin_left = m + 4; s.content_margin_right = m + 4
	s.content_margin_top = m * 0.6; s.content_margin_bottom = m * 0.6
	s.anti_aliasing = true
	return s

static func crea() -> Theme:
	var t := Theme.new()
	var testo := _font("res://arte/font/Nunito.ttf", 600)
	var grassetto := _font("res://arte/font/Nunito.ttf", 850)
	var titoli := _font("res://arte/font/Oxanium.ttf", 700)
	var mono := _font("res://arte/font/JetBrainsMono.woff2", 600)
	t.default_font = testo
	t.default_font_size = 24
	t.set_color("font_color", "Label", CARTA)
	t.set_font("normal_font", "RichTextLabel", testo)
	t.set_font("bold_font", "RichTextLabel", grassetto)
	t.set_font("mono_font", "RichTextLabel", mono)
	t.set_color("default_color", "RichTextLabel", CARTA)

	# bottoni
	t.set_font("font", "Button", titoli)
	t.set_font_size("font_size", "Button", 22)
	t.set_color("font_color", "Button", CARTA)
	t.set_color("font_hover_color", "Button", Color.WHITE)
	t.set_color("font_pressed_color", "Button", NOTTE)
	t.set_stylebox("normal", "Button", _box(Color("#16253d"), BORDO, 14, 2))
	t.set_stylebox("hover", "Button", _box(Color("#1d3354"), CIANO, 14, 2))
	t.set_stylebox("pressed", "Button", _box(AMBRA, AMBRA, 14, 2))
	t.set_stylebox("hover_pressed", "Button", _box(AMBRA, AMBRA, 14, 2))
	t.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	t.set_stylebox("disabled", "Button", _box(Color("#111a2a"), Color("#1b2a40"), 14, 2))

	t.set_type_variation("Primario", "Button")
	t.set_stylebox("normal", "Primario", _box(AMBRA, Color("#fff0b8"), 34, 2))
	t.set_stylebox("hover", "Primario", _box(Color("#ffdb70"), Color.WHITE, 34, 3))
	t.set_stylebox("pressed", "Primario", _box(Color("#e6b52e"), Color.WHITE, 34, 3))
	t.set_color("font_color", "Primario", NOTTE)
	t.set_color("font_hover_color", "Primario", NOTTE)
	t.set_font_size("font_size", "Primario", 28)

	t.set_type_variation("Tondo", "Button")
	t.set_stylebox("normal", "Tondo", _box(Color("#0b1220cc"), BORDO, 30, 2, 12))
	t.set_stylebox("hover", "Tondo", _box(Color("#13233bdd"), CIANO, 30, 2, 12))
	t.set_font_size("font_size", "Tondo", 20)

	t.set_type_variation("Carta", "Button")
	t.set_stylebox("normal", "Carta", _box(Color("#1a1030"), Color("#6b45a8"), 18, 3, 18))
	t.set_stylebox("hover", "Carta", _box(Color("#24164a"), Color("#d9b3ff"), 18, 3, 18))
	t.set_stylebox("pressed", "Carta", _box(AMBRA, AMBRA, 18, 3, 18))
	t.set_font_size("font_size", "Carta", 22)

	# opzioni a tendina
	t.set_font("font", "OptionButton", testo)
	t.set_stylebox("normal", "OptionButton", _box(Color("#0f1a2b"), BORDO, 10, 3, 10))
	t.set_stylebox("hover", "OptionButton", _box(Color("#13233b"), CIANO, 10, 3, 10))
	t.set_stylebox("pressed", "OptionButton", _box(Color("#13233b"), AMBRA, 10, 3, 10))
	t.set_font("font", "PopupMenu", testo)
	t.set_font_size("font_size", "PopupMenu", 26)
	t.set_stylebox("panel", "PopupMenu", _box(PANNELLO, CIANO, 12, 2, 10))
	t.set_constant("v_separation", "PopupMenu", 14)

	# pannelli
	t.set_stylebox("panel", "PanelContainer", _box(PANNELLO, BORDO, 18, 2, 20))
	t.set_type_variation("Scheda", "PanelContainer")
	t.set_stylebox("panel", "Scheda", _box(Color("#101b2ef8"), BORDO, 22, 2, 26))
	t.set_type_variation("Obiettivo", "PanelContainer")
	var ob := _box(Color("#0b1220d9"), BORDO, 16, 2, 14)
	ob.border_width_left = 6; ob.border_color = AMBRA
	t.set_stylebox("panel", "Obiettivo", ob)
	t.set_type_variation("Avviso", "PanelContainer")
	t.set_stylebox("panel", "Avviso", _box(Color("#12301fee"), Color("#5fd38d"), 30, 2, 14))

	# barre
	t.set_type_variation("BarraNemico", "ProgressBar")
	t.set_stylebox("background", "BarraNemico", _box(Color("#1a1030"), Color("#6b45a8"), 13, 2, 0))
	t.set_stylebox("fill", "BarraNemico", _box(Color("#b06cff"), Color.TRANSPARENT, 13, 0, 0))

	# etichette
	for v in [["Titolo", titoli, 34, CARTA], ["Etichetta", titoli, 17, Color("#8fb3d9")], ["Sopratitolo", titoli, 26, Color("#8fb3d9")],
			["Marchio", titoli, 112, CIANO], ["Marchio2", titoli, 72, AMBRA], ["Sottotitolo", testo, 26, CARTA], ["Nota", testo, 18, Color("#8f9bb3")],
			["Codice", mono, 46, AMBRA], ["Obiettivo", grassetto, 22, CARTA]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], v[3])
	t.set_color("font_shadow_color", "Marchio", Color(CIANO, 0.45))
	t.set_constant("shadow_offset_x", "Marchio", 0)
	t.set_constant("shadow_offset_y", "Marchio", 0)
	t.set_constant("shadow_outline_size", "Marchio", 22)
	t.set_constant("outline_size", "Etichetta", 0)
	return t
