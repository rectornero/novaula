## Prova automatica: scatta foto delle schermate principali. Uso:
##   xvfb-run -a godot --path . --resolution 1280x720 -- --foto=/tmp/foto
extends Node

func avvia(main: Node, cartella: String) -> void:
	DirAccess.make_dir_recursive_absolute(cartella)
	var t := get_tree()
	await t.create_timer(1.0).timeout
	await _scatta(cartella + "/01_titolo.png")
	main._inizia()
	if not main.vn.visible:
		main._racconta("intro")
	for i in 4:
		await t.create_timer(0.6).timeout
		main.vn._tocco(); main.vn._tocco()
	await t.create_timer(1.2).timeout
	await _scatta(cartella + "/02_dialogo.png")
	while main.vn.visible:
		main.vn._tocco(); main.vn._tocco()
		await t.process_frame
		if main.vn.in_attesa: break
	main.vn.visible = false
	main.hud.visible = true
	main.mappa.attivo = true
	await t.create_timer(1.0).timeout
	await _scatta(cartella + "/03_mappa.png")
	for id in ["ripasso", "analogico", "colori", "trova_errore", "codice_ponte", "ordine"]:
		main._apri_puzzle(DatiPuzzle.crea(id, main.rng))
		await t.create_timer(0.5).timeout
		await _scatta(cartella + "/04_puzzle_%s.png" % id)
		main.aperto.queue_free(); main.aperto = null
	main._apri_confronto()
	await t.create_timer(0.8).timeout
	await _scatta(cartella + "/05_confronto.png")
	main.aperto.queue_free(); main.aperto = null
	main.stato.taccuino = ["binario", "posizionale", "dal_decimale"]
	main.taccuino.sbloccate = main.stato.taccuino
	main._apri_taccuino("dal_decimale")
	await t.create_timer(0.5).timeout
	await _scatta(cartella + "/06_taccuino.png")
	main.taccuino.visible = false
	main.vn.esegui("radio")
	for i in 6:
		main.vn._tocco(); main.vn._tocco()
	for i in 30:
		await t.process_frame
		if main.vn.scelte.visible: break
		main.vn._tocco(); main.vn._tocco()
	await t.create_timer(0.8).timeout
	await _scatta(cartella + "/07_scelta.png")
	main.vn.visible = false
	main._fine()
	await t.create_timer(0.8).timeout
	await _scatta(cartella + "/08_fine.png")
	t.quit()

func _scatta(p: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(p)
	print("foto ", p)
