## Casella di risposta. Non apre mai la tastiera del telefono: si scrive con il tastierino del gioco
## (o con la tastiera fisica, sul PC e alla LIM).
class_name Campo
extends Button

signal cambiato(campo: Campo)

var valore := ""
var tasti := "0123456789"     # caratteri ammessi
var max_len := 12
var segnaposto := "…"
var risposte: Array = []      # risposte giuste (normalizzate)
var trappole := {}            # valore sbagliato tipico -> suggerimento
var aiuto := ""               # suggerimento generico
var zeri_contano := false     # true: «0101» è diverso da «101»
var _stato := 0               # 0 neutro, 1 giusto, -1 sbagliato

func _init(cfg: Dictionary = {}) -> void:
	tasti = cfg.get("tasti", tasti)
	max_len = cfg.get("max", max_len)
	zeri_contano = cfg.get("zeri", false)
	aiuto = cfg.get("aiuto", "")
	var rr = cfg.get("risposta", "")
	if not (rr is Array):
		rr = [rr]
	for r in rr:
		risposte.append(normalizza(str(r)))
	var tt: Dictionary = cfg.get("trappole", {})
	for k in tt:
		trappole[normalizza(str(k))] = tt[k]
	custom_minimum_size = Vector2(cfg.get("w", 140), 56)
	focus_mode = Control.FOCUS_NONE
	toggle_mode = false
	_aggiorna()

func normalizza(s: String) -> String:
	s = s.to_upper().replace(" ", "").replace("#", "")
	if not zeri_contano:
		while s.length() > 1 and s.begins_with("0"):
			s = s.substr(1)
	return s

func scrivi(c: String) -> void:
	if valore.length() >= max_len:
		return
	valore += c
	_stato = 0
	_aggiorna()
	cambiato.emit(self)

func cancella() -> void:
	if valore.length() > 0:
		valore = valore.substr(0, valore.length() - 1)
		_stato = 0
		_aggiorna()
		cambiato.emit(self)

func giusto() -> bool:
	return normalizza(valore) in risposte

func suggerimento() -> String:
	var v := normalizza(valore)
	if valore == "":
		return "Manca ancora una risposta."
	if trappole.has(v):
		return trappole[v]
	return aiuto

func segna(ok: bool) -> void:
	_stato = 1 if ok else -1
	_aggiorna()

func attivo(si: bool) -> void:
	add_theme_color_override("font_color", Color("#ffe48a") if si else Color("#f4f1e8"))
	_aggiorna(si)

func _aggiorna(acceso := false) -> void:
	text = valore if valore != "" else segnaposto
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#0f1a2b")
	sb.set_corner_radius_all(10)
	sb.set_border_width_all(3)
	sb.border_color = Color("#3d5a80")
	if acceso:
		sb.border_color = Color("#ffcf4a")
	if _stato == 1:
		sb.border_color = Color("#5fd38d")
		sb.bg_color = Color("#12301f")
	elif _stato == -1:
		sb.border_color = Color("#ff6b6b")
		sb.bg_color = Color("#3a1418")
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	for s in ["normal", "hover", "pressed", "focus"]:
		add_theme_stylebox_override(s, sb)
