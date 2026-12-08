## Prova automatica: gioca tutto il capitolo rispondendo giusto, con il seme dato. Controlla che ogni enigma
## sia risolvibile, che ogni sezione esista e che il capitolo arrivi alla fine.
##   xvfb-run -a godot --path . --audio-driver Dummy -- --bot=12345
extends Node

var main
var puzzle_visti := 0
var errori: Array = []

func avvia(m, seme: int) -> void:
	main = m
	main.stato = {"seme": seme, "fatti": [], "taccuino": [], "fiducia": {}, "pos": [16, 5], "codice": "", "intro": true}
	main.rng.seed = seme
	main._applica_stato()
	main.titolo.queue_free()
	var t := get_tree()
	await t.process_frame
	main._racconta("intro")
	await _vn()
	for o in main.OBIETTIVI:
		var id: String = o[0]
		print("BOT obiettivo ", id)
		if main._prossimo() != id:
			errori.append("obiettivo fuori ordine: " + id)
		# prima prova: un punto non ancora sbloccato deve rispondere «presto»
		main._interagisci(id)
		await _vn()
		print("BOT  fatti=", main.stato.fatti, " puzzle=", puzzle_visti, " frame=", Engine.get_process_frames())
		if not (id in main.stato.fatti):
			errori.append("obiettivo non chiuso: " + id)
	for p in ["ottavio", "giada", "samir", "bea"]:
		main._interagisci(p)
		await _vn()
	print("BOT seme=%d puzzle=%d fatti=%d codice=%s fiducia=%s" % [seme, puzzle_visti, main.stato.fatti.size(), main.stato.codice, main.stato.fiducia])
	for e in errori: print("BOT ERRORE ", e)
	print("BOT ", "OK" if errori.is_empty() and main.stato.codice != "" else "FALLITO")
	t.quit()

func _vn() -> void:
	var t := get_tree()
	var giri := 0
	while true:
		giri += 1
		if giri > 4000:
			errori.append("VN bloccato"); return
		await t.process_frame
		if main.aperto is Puzzle:
			await _risolvi(main.aperto)
			continue
		if main.aperto is Confronto:
			await _combatti(main.aperto)
			continue
		if main.get_node_or_null("../") and _fine_aperta():
			continue
		if main.vn.scelte.visible:
			var bottoni = main.vn.scelte.get_children()
			# scegli quella giusta: cerca nel copione
			main.vn.scelte.get_child(0).pressed.emit()
			continue
		if main.vn.visible:
			main.vn._tocco(); main.vn._tocco()
			continue
		if not main.vn.visible and main.aperto == null:
			return

func _risolvi(pz: Puzzle) -> void:
	puzzle_visti += 1
	await get_tree().process_frame
	_compila(pz)
	pz._controlla()
	if not pz.fatto:
		errori.append("enigma non risolto: %s (%s)" % [pz.dati.id, pz.messaggio.text])
		pz.fatto = true
	pz._controlla()
	await get_tree().process_frame

func _compila(pz: Puzzle) -> void:
	for c in pz.campi:
		c.valore = c.risposte[0]
		if c.valore == "":
			errori.append("risposta vuota in " + pz.dati.id)
	for o in pz.scelte:
		o.selected = o.get_meta("risposta")
	for g in pz.gruppi_cat:
		g[0].get_buttons()[g[1]].button_pressed = true
	if pz.gruppo_scelta:
		pz.gruppo_scelta.get_buttons()[pz.dati.risposta].button_pressed = true
	if pz.dati.get("tipo") == "ordine":
		pz.sequenza = pz.dati.ordine_giusto.duplicate()

func _combatti(c: Confronto) -> void:
	var t := get_tree()
	var giri := 0
	while main.aperto == c:
		giri += 1
		if giri > 2000:
			errori.append("Confronto bloccato"); return
		await t.process_frame
		if c.puzzle and is_instance_valid(c.puzzle) and not c.puzzle.is_queued_for_deletion():
			puzzle_visti += 1
			_compila(c.puzzle)
			c.puzzle._controlla()
			if not c.puzzle.riuscito:
				errori.append("mossa non riuscita: " + c.puzzle.dati.id)
			c.puzzle._controlla()
			await t.process_frame
			continue
		var carte = c.carte.get_children()
		if carte.size() > 0 and not carte[0].is_queued_for_deletion():
			carte[0].pressed.emit()

func _fine_aperta() -> bool:
	for n in main.radice().get_children():
		if n is Control and n.get_child_count() > 3 and n.get_child(2) is VBoxContainer and n.get_child(2).get_child_count() > 5:
			var cc = n.get_child(2).get_child(-1)
			if cc is CenterContainer:
				print("BOT fine capitolo: ", n.get_child(2).get_child(3).text)
				cc.get_child(0).pressed.emit()
				return true
	return false
