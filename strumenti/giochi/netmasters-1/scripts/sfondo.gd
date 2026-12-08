## Fondale astratto in movimento (griglia e bit che scendono): solo effetto di movimento, nessuna illustrazione.
class_name Sfondo
extends Control

var tinta := Color("#4aa3ff")
var cifre: Array = []

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	for i in 60:
		cifre.append([randf(), randf(), randf_range(0.02, 0.08), "01"[randi() % 2], randf_range(14, 30)])

func _process(delta: float) -> void:
	for c in cifre:
		c[1] += c[2] * delta
		if c[1] > 1.05:
			c[1] = -0.05; c[0] = randf(); c[3] = "01"[randi() % 2]
	queue_redraw()

func _draw() -> void:
	var s := size
	var passo := 48.0
	var off := fmod(Time.get_ticks_msec() / 60.0, passo)
	var x := 0.0
	while x < s.x:
		draw_line(Vector2(x, 0), Vector2(x, s.y), Color(tinta, 0.05), 1.0)
		x += passo
	var y := off
	while y < s.y:
		draw_line(Vector2(0, y), Vector2(s.x, y), Color(tinta, 0.05), 1.0)
		y += passo
	for c in cifre:
		draw_string(ThemeDB.fallback_font, Vector2(c[0] * s.x, c[1] * s.y), c[3], HORIZONTAL_ALIGNMENT_LEFT, -1, int(c[4]), Color(tinta, 0.18))
