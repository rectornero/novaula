## Tastierino del gioco: tasti grandi, solo le cifre che la base ammette.
class_name Tastierino
extends PanelContainer

var campo: Campo = null
var griglia: GridContainer

func _ready() -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#0b1220f2")
	sb.set_corner_radius_all(16)
	sb.set_content_margin_all(10)
	sb.border_color = Color("#3d5a80")
	sb.set_border_width_all(2)
	add_theme_stylebox_override("panel", sb)
	griglia = GridContainer.new()
	griglia.columns = 6
	griglia.add_theme_constant_override("h_separation", 8)
	griglia.add_theme_constant_override("v_separation", 8)
	add_child(griglia)
	visible = false

func apri(c: Campo) -> void:
	if campo and is_instance_valid(campo):
		campo.attivo(false)
	campo = c
	campo.attivo(true)
	for b in griglia.get_children():
		b.queue_free()
	for ch in c.tasti:
		_tasto(ch, ch)
	_tasto("⌫", "DEL")
	_tasto("OK", "OK")
	visible = true

func chiudi() -> void:
	if campo and is_instance_valid(campo):
		campo.attivo(false)
	campo = null
	visible = false

func _tasto(etichetta: String, cosa: String) -> void:
	var b := Button.new()
	b.text = etichetta
	b.custom_minimum_size = Vector2(78, 62)
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_size_override("font_size", 30)
	b.pressed.connect(_premi.bind(cosa))
	griglia.add_child(b)

func _premi(cosa: String) -> void:
	if campo == null or not is_instance_valid(campo):
		return
	if cosa == "DEL":
		campo.cancella()
	elif cosa == "OK":
		get_parent().call("campo_successivo", campo)
	else:
		campo.scrivi(cosa)

## Tastiera fisica (PC, LIM): le stesse regole del tastierino.
func _unhandled_key_input(ev: InputEvent) -> void:
	if not visible or campo == null or not is_instance_valid(campo):
		return
	var k := ev as InputEventKey
	if k == null or not k.pressed:
		return
	if k.keycode == KEY_BACKSPACE:
		campo.cancella()
	elif k.keycode == KEY_ENTER or k.keycode == KEY_KP_ENTER or k.keycode == KEY_TAB:
		get_parent().call("campo_successivo", campo)
	elif k.unicode > 0:
		var ch := String.chr(k.unicode).to_upper()
		if campo.tasti.contains(ch):
			campo.scrivi(ch)
	get_viewport().set_input_as_handled()
