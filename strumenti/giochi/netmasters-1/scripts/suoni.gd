## Musica (BGM), ambiente (BGS), effetti e voci a tasti. Tutto sintetizzato da strumenti/suoni.py.
extends Node

var bgm: AudioStreamPlayer
var bgs: AudioStreamPlayer
var sfx: Array[AudioStreamPlayer] = []
var voce_p: AudioStreamPlayer
var attivo := true
var _cache := {}
var _bgm_nome := ""

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	bgm = AudioStreamPlayer.new(); bgm.volume_db = -8; add_child(bgm)
	bgs = AudioStreamPlayer.new(); bgs.volume_db = -14; add_child(bgs)
	voce_p = AudioStreamPlayer.new(); voce_p.volume_db = -10; add_child(voce_p)
	for i in 4:
		var p := AudioStreamPlayer.new(); p.volume_db = -6; add_child(p); sfx.append(p)

func _carica(nome: String) -> AudioStream:
	if not _cache.has(nome):
		for ext in [".ogg", ".wav"]:
			var p: String = "res://audio/" + nome + ext
			if ResourceLoader.exists(p):
				_cache[nome] = load(p)
				break
	return _cache.get(nome)

func musica(nome: String) -> void:
	if nome == _bgm_nome and bgm.playing:
		return
	_bgm_nome = nome
	var s := _carica("bgm_" + nome) as AudioStreamOggVorbis
	if s == null:
		bgm.stop(); return
	s.loop = true
	bgm.stream = s
	if attivo: bgm.play()

func ambiente(nome: String) -> void:
	var s := _carica("bgs_" + nome) as AudioStreamOggVorbis
	if s == null:
		bgs.stop(); return
	s.loop = true
	bgs.stream = s
	if attivo: bgs.play()

func effetto(nome: String) -> void:
	if not attivo: return
	var s := _carica("sfx_" + nome)
	if s == null: return
	for p in sfx:
		if not p.playing:
			p.stream = s; p.play(); return

func voce(chi: String) -> void:
	if not attivo: return
	var s := _carica("voce_%s_%d" % [chi.to_lower(), randi_range(1, 3)])
	if s == null: s = _carica("voce_narratore_%d" % randi_range(1, 3))
	if s == null: return
	voce_p.stream = s
	voce_p.pitch_scale = randf_range(0.96, 1.04)
	voce_p.play()

func commuta() -> bool:
	attivo = not attivo
	if attivo:
		if bgm.stream: bgm.play()
		if bgs.stream: bgs.play()
	else:
		bgm.stop(); bgs.stop()
	return attivo
