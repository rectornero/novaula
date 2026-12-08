## La mappa da esplorare, vista dall'alto, a caselle. Tocca/clicca dove andare, oppure frecce/WASD; E o Spazio per parlare.
## Grafica provvisoria: colori pieni al posto delle tavole di GPT Images.
class_name Mappa
extends Node2D

signal interagisci(id: String)

const T := 64
const PIANTA := [
	"################################",
	"#CCCCCCCCC#HHHHHHHHHH#HHHHHHHHH#",
	"#CCCCCCCCC#HHHHHHHHHH#HHHHHHHHH#",
	"#CCCCKCCWC#HHHHHHHHHH#HHHHHHHHH#",
	"#..............................#",
	"#..T......................T....#",
	"#.......l.......l.......l......#",
	"#..............................#",
	"#....SS...........QQ......b....#",
	"#..............................#",
	"#.......l.......l.......l......#",
	"#..............................#",
	"#,,L,,,,,,,,P,,,,,,,,,,,,,,,,,,#",
	"#~~~~~~~~~~~~~====~~~~~~~~~~~~~#",
	"#~~~~~~~~~~~~~====~~~~~~~~~~~~~#",
	"#~~~~~~~~~~~~~====~~~~~~~~~~~~~#",
	"#,,,,,,,,,,,,,,,,,,,,,,,,,FFF,,#",
	"################################",
]
const CAMMINABILE := ".,"
const COLORI := {
	"#": "#0d1424", "C": "#2c3e50", "H": "#3b2f4a", ".": "#2a3550", ",": "#5a4632", "~": "#0e2a47",
	"=": "#6b5a3a", "T": "#1f4d3a", "F": "#c9c3b6", "l": "#2a3550", "S": "#8a5a2b", "Q": "#3d4f66",
	"b": "#6b4f2a", "K": "#c99a2e", "W": "#4b7bb5", "L": "#2a3550", "P": "#7a2f2f",
}
## Punti da usare: casella, nome, sezione del copione.
const PUNTI := {
	"bancarella": [Vector2i(5, 8), "La bancarella di Ottavio"],
	"radio": [Vector2i(8, 3), "La radio della Capitaneria"],
	"tastierino": [Vector2i(5, 3), "Il tastierino della Capitaneria"],
	"centralina": [Vector2i(18, 8), "La centralina dei lampioni"],
	"portatile": [Vector2i(26, 8), "Il portatile di Samir"],
	"lanterna": [Vector2i(3, 12), "La lanterna del molo"],
	"quadro": [Vector2i(12, 12), "Il quadro del ponte"],
	"faro": [Vector2i(26, 16), "Il Faro"],
}
const PERSONE := {
	"ottavio": [Vector2i(5, 7), "Ottavio", "#d1b27a"],
	"giada": [Vector2i(17, 9), "Giada", "#ff9f43"],
	"samir": [Vector2i(26, 9), "Samir", "#2ed573"],
	"bea": [Vector2i(10, 11), "Bea", "#ff6b9a"],
}
const LAMPIONI := [Vector2i(8, 6), Vector2i(16, 6), Vector2i(24, 6), Vector2i(8, 10), Vector2i(16, 10), Vector2i(24, 10)]

var pianta: Array = []
var pos := Vector2i(16, 5)
var percorso: Array = []
var bersaglio := ""
var passo := 0.0
var prossimo := ""          # punto dell'obiettivo (con il segnale)
var lampioni_accesi := 0
var colore_faro := Color("#555555")
var ponte_giu := false
var attivo := true
var giocatore: Node2D
var camera: Camera2D
var etichette := {}

func _ready() -> void:
	for r in PIANTA:
		pianta.append(r)
	camera = Camera2D.new()
	camera.limit_left = 0; camera.limit_top = 0
	camera.limit_right = PIANTA[0].length() * T; camera.limit_bottom = PIANTA.size() * T
	camera.position_smoothing_enabled = true
	add_child(camera)
	for id in PUNTI:
		etichette[id] = _etichetta(PUNTI[id][1], PUNTI[id][0])
	for id in PERSONE:
		etichette[id] = _etichetta(PERSONE[id][1], PERSONE[id][0])
	camera.position = _centro(pos)

func _etichetta(t: String, c: Vector2i) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", 20)
	l.add_theme_color_override("font_outline_color", Color.BLACK)
	l.add_theme_constant_override("outline_size", 6)
	l.position = Vector2(c.x * T - 60, c.y * T - 34)
	l.visible = false
	add_child(l)
	return l

func _centro(c: Vector2i) -> Vector2:
	return Vector2(c.x * T + T / 2.0, c.y * T + T / 2.0)

func camminabile(c: Vector2i) -> bool:
	if c.y < 0 or c.y >= pianta.size() or c.x < 0 or c.x >= pianta[0].length():
		return false
	for id in PERSONE:
		if PERSONE[id][0] == c:
			return false
	var ch: String = pianta[c.y][c.x]
	return CAMMINABILE.contains(ch) or (ch == "=" and ponte_giu)

func _draw() -> void:
	var tt := Time.get_ticks_msec() / 1000.0
	for y in pianta.size():
		for x in pianta[y].length():
			var ch: String = pianta[y][x]
			var r := Rect2(x * T, y * T, T, T)
			var col := Color(COLORI.get(ch, "#222"))
			if ch == "." and (x + y) % 2 == 0:
				col = col.lightened(0.03)
			draw_rect(r, col)
			match ch:
				",":
					for k in 4:
						draw_line(Vector2(x * T, y * T + k * 16), Vector2(x * T + T, y * T + k * 16), Color(0, 0, 0, 0.25), 1.0)
				"~":
					var o: float = sin(tt * 1.3 + x * 0.7 + y) * 6
					draw_line(Vector2(x * T + 10 + o, y * T + 22), Vector2(x * T + 34 + o, y * T + 20), Color(0.3, 0.55, 0.85, 0.5), 2.0)
					draw_line(Vector2(x * T + 30 - o, y * T + 46), Vector2(x * T + 52 - o, y * T + 44), Color(0.3, 0.55, 0.85, 0.35), 2.0)
				"C", "H":
					if y == 1 or (y > 0 and pianta[y - 1][x] == "#"):
						draw_rect(Rect2(x * T, y * T, T, 10), col.lightened(0.15))
					var acceso: bool = (x * 7 + y * 13) % 5 != 0
					draw_rect(Rect2(x * T + 18, y * T + 22, 28, 24), Color(1, 0.8, 0.45, 0.75) if acceso else Color(0.1, 0.12, 0.2), true)
				"K":
					draw_rect(r.grow(-8), Color("#3a2a10"))
					for k in 3:
						for j in 3:
							draw_rect(Rect2(x * T + 16 + j * 12, y * T + 14 + k * 12, 9, 9), Color("#ffcf4a"))
				"W":
					draw_circle(r.get_center(), 18, Color("#9ad0ff", 0.35 + 0.2 * sin(tt * 4)))
					draw_rect(Rect2(x * T + 22, y * T + 18, 20, 28), Color("#1b2a40"))
				"S":
					draw_rect(Rect2(x * T, y * T + 6, T, 14), Color("#d1b27a"))
					for k in 4:
						draw_rect(Rect2(x * T + k * 16, y * T + 6, 8, 14), Color("#a0522d"))
				"Q":
					draw_rect(r.grow(-6), Color("#24364f"))
					draw_rect(Rect2(x * T + 12, y * T + 14, 40, 8), Color("#ffd36b") if lampioni_accesi > 0 else Color("#555"))
				"b":
					draw_rect(Rect2(x * T + 6, y * T + 24, 52, 16), Color("#8a6a3a"))
					draw_rect(Rect2(x * T + 16, y * T + 10, 32, 18), Color("#1c1c24"))
					draw_rect(Rect2(x * T + 18, y * T + 12, 28, 14), Color("#2ed573", 0.5 + 0.3 * sin(tt * 3)))
				"T":
					draw_circle(r.get_center(), 26, Color("#1f5a40"))
					draw_circle(r.get_center() + Vector2(-6, -6), 14, Color("#2c7a56"))
				"P":
					draw_rect(r.grow(-6), Color("#4a1f1f"))
					draw_circle(r.get_center(), 10, Color("#5fd38d") if ponte_giu else Color("#b06cff"))
				"=":
					if ponte_giu:
						for k in 4:
							draw_line(Vector2(x * T + k * 16, y * T), Vector2(x * T + k * 16, y * T + T), Color(0, 0, 0, 0.3), 2.0)
					else:
						draw_rect(r, Color("#0e2a47"))
						if y == 13:
							draw_rect(Rect2(x * T + 4, y * T - 20, T - 8, 26), Color("#6b5a3a"))
				"F":
					draw_rect(r.grow(-2), Color("#d9d2c0"))
					draw_line(Vector2(x * T, y * T + 20), Vector2(x * T + T, y * T + 20), Color("#c0392b"), 8.0)
				"L":
					draw_rect(Rect2(x * T + 26, y * T + 14, 12, 48), Color("#444"))
					draw_circle(Vector2(x * T + 32, y * T + 14), 40, Color(colore_faro, 0.18))
					draw_circle(Vector2(x * T + 32, y * T + 14), 14, colore_faro)
	# fascio del Faro
	var fc := Vector2(27 * T, 16 * T)
	var ang := tt * 0.9
	draw_colored_polygon(PackedVector2Array([fc, fc + Vector2(cos(ang - 0.12), sin(ang - 0.12)) * 600, fc + Vector2(cos(ang + 0.12), sin(ang + 0.12)) * 600]), Color(colore_faro, 0.10))
	for i in LAMPIONI.size():
		var c: Vector2i = LAMPIONI[i]
		var acceso2: bool = i < lampioni_accesi
		draw_rect(Rect2(c.x * T + 28, c.y * T + 18, 8, 42), Color("#555"))
		if acceso2:
			draw_circle(Vector2(c.x * T + 32, c.y * T + 16), 60, Color(1, 0.85, 0.4, 0.10))
			draw_circle(Vector2(c.x * T + 32, c.y * T + 16), 30, Color(1, 0.85, 0.4, 0.18))
		draw_circle(Vector2(c.x * T + 32, c.y * T + 16), 11, Color("#ffd36b") if acceso2 else Color("#2b2b33"))
	for id in PUNTI:
		var q: Vector2i = PUNTI[id][0]
		var cc := _centro(q)
		draw_colored_polygon(PackedVector2Array([cc + Vector2(0, -40), cc + Vector2(7, -33), cc + Vector2(0, -26), cc + Vector2(-7, -33)]), Color("#8fb3d9", 0.8))
	if prossimo != "" and PUNTI.has(prossimo):
		var p: Vector2i = PUNTI[prossimo][0]
		var pc := _centro(p)
		draw_arc(pc, 34 + sin(tt * 3) * 4, 0, TAU, 40, Color("#ffcf4a"), 3.0)
		var su := pc + Vector2(0, -62 + sin(tt * 4) * 6)
		draw_colored_polygon(PackedVector2Array([su + Vector2(-12, -14), su + Vector2(12, -14), su + Vector2(0, 4)]), Color("#ffcf4a"))
	for id in PERSONE:
		var c2: Vector2i = PERSONE[id][0]
		var pc2 := _centro(c2)
		draw_circle(pc2 + Vector2(0, 18), 20, Color(0, 0, 0, 0.3))
		draw_circle(pc2, 24, Color(PERSONE[id][2]).darkened(0.35))
		draw_circle(pc2, 24, Color(PERSONE[id][2]), false, 4.0, true)
		draw_string(ThemeDB.fallback_font, pc2 + Vector2(-9, 10), PERSONE[id][1].substr(0, 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 26, Color.WHITE)
	var pp := giocatore_pos()
	draw_circle(pp + Vector2(0, 18), 22, Color(0, 0, 0, 0.35))
	draw_circle(pp, 27, Color("#4aa3ff"))
	draw_circle(pp, 27, Color.WHITE, false, 3.0, true)
	draw_string(ThemeDB.fallback_font, pp + Vector2(-9, 10), "L", HORIZONTAL_ALIGNMENT_LEFT, -1, 28, Color("#0b1220"))

var _vis := Vector2.ZERO
func giocatore_pos() -> Vector2:
	return _vis

func _process(delta: float) -> void:
	var meta := _centro(pos)
	_vis = _vis.move_toward(meta, delta * 520.0) if _vis != Vector2.ZERO else meta
	camera.position = _vis
	queue_redraw()
	for id in etichette:
		var c: Vector2i = PUNTI[id][0] if PUNTI.has(id) else PERSONE[id][0]
		etichette[id].visible = (c - pos).length() < 2.5 or id == prossimo
	if not attivo:
		return
	passo -= delta
	if passo > 0:
		return
	if percorso.size() > 0:
		pos = percorso.pop_front()
		passo = 0.12
		if percorso.is_empty() and bersaglio != "":
			var b := bersaglio
			bersaglio = ""
			interagisci.emit(b)
		return
	var d := Vector2i.ZERO
	if Input.is_action_pressed("ui_left") or Input.is_key_pressed(KEY_A): d = Vector2i.LEFT
	elif Input.is_action_pressed("ui_right") or Input.is_key_pressed(KEY_D): d = Vector2i.RIGHT
	elif Input.is_action_pressed("ui_up") or Input.is_key_pressed(KEY_W): d = Vector2i.UP
	elif Input.is_action_pressed("ui_down") or Input.is_key_pressed(KEY_S): d = Vector2i.DOWN
	if d != Vector2i.ZERO and camminabile(pos + d):
		pos += d
		passo = 0.14

func _unhandled_input(ev: InputEvent) -> void:
	if not attivo:
		return
	if ev is InputEventKey and ev.pressed and not ev.echo and (ev.keycode == KEY_E or ev.keycode == KEY_SPACE or ev.keycode == KEY_ENTER):
		var v := _vicino()
		if v != "":
			interagisci.emit(v)
		get_viewport().set_input_as_handled()
	elif ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
		var c := Vector2i((get_global_mouse_position() / T).floor())
		_tocca(c)
		get_viewport().set_input_as_handled()

func _cosa_in(c: Vector2i) -> String:
	for id in PUNTI:
		if PUNTI[id][0] == c: return id
	for id in PERSONE:
		if PERSONE[id][0] == c: return id
	# le caselle accanto allo stesso oggetto (bancarella, centralina, faro)
	if c.y < pianta.size() and c.x < pianta[0].length():
		var ch: String = pianta[c.y][c.x]
		if ch == "S": return "bancarella"
		if ch == "Q": return "centralina"
		if ch == "F": return "faro"
	return ""

func _tocca(c: Vector2i) -> void:
	var cosa := _cosa_in(c)
	if cosa != "":
		var dove: Vector2i = PUNTI[cosa][0] if PUNTI.has(cosa) else PERSONE[cosa][0]
		if (dove - pos).length() <= 1.01 or (cosa == "faro" and _adiacente_char(pos, "F")) or (cosa == "bancarella" and _adiacente_char(pos, "S")) or (cosa == "centralina" and _adiacente_char(pos, "Q")):
			interagisci.emit(cosa)
			return
		var p := _strada_verso_vicino(dove, cosa)
		if p.size() > 0:
			percorso = p
			bersaglio = cosa
		return
	if camminabile(c):
		percorso = _strada(pos, c)
		bersaglio = ""

func _adiacente_char(c: Vector2i, ch: String) -> bool:
	for d in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
		var q: Vector2i = c + d
		if q.y >= 0 and q.y < pianta.size() and q.x >= 0 and q.x < pianta[0].length() and pianta[q.y][q.x] == ch:
			return true
	return false

func vicino() -> String:
	return _vicino()

func nome_di(id: String) -> String:
	if PUNTI.has(id): return PUNTI[id][1]
	if PERSONE.has(id): return "Parla con " + PERSONE[id][1]
	return ""

func _vicino() -> String:
	for d in [Vector2i.ZERO, Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]:
		var cosa := _cosa_in(pos + d)
		if cosa != "":
			return cosa
	return ""

func _strada_verso_vicino(dove: Vector2i, cosa: String) -> Array:
	var migliore: Array = []
	var celle: Array = [dove]
	if cosa == "faro" or cosa == "bancarella" or cosa == "centralina":
		var ch: String = {"faro": "F", "bancarella": "S", "centralina": "Q"}[cosa]
		celle = []
		for y in pianta.size():
			for x in pianta[y].length():
				if pianta[y][x] == ch: celle.append(Vector2i(x, y))
	for cella in celle:
		for d in [Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]:
			var q: Vector2i = cella + d
			if camminabile(q) or q == pos:
				var s := _strada(pos, q) if q != pos else []
				if q == pos: return [pos]
				if s.size() > 0 and (migliore.is_empty() or s.size() < migliore.size()):
					migliore = s
	return migliore

func _strada(da: Vector2i, a: Vector2i) -> Array:
	var prima := {da: da}
	var coda: Array = [da]
	while coda.size() > 0:
		var c: Vector2i = coda.pop_front()
		if c == a:
			break
		for d in [Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]:
			var q: Vector2i = c + d
			if not prima.has(q) and camminabile(q):
				prima[q] = c
				coda.append(q)
	if not prima.has(a):
		return []
	var out: Array = []
	var k := a
	while k != da:
		out.push_front(k)
		k = prima[k]
	return out
