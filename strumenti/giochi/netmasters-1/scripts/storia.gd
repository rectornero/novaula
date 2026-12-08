## Legge il copione (data/*.txt). Formato:
##   [sezione]            inizio di una sezione
##   CHI: battuta          dialogo (NARRATORE: per il narratore)
##   > comando argomento   sfondo, titolo, puzzle, confronto, flag, taccuino, scelta, fine, mappa
##   * opzione => reazione +   opzioni della scelta precedente («+» = quella giusta)
class_name Storia

var sezioni := {}

func carica(path: String) -> void:
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("copione mancante: " + path)
		return
	var cur := ""
	for raw in f.get_as_text().split("\n"):
		var line := raw.strip_edges()
		if line == "" or line.begins_with("#"):
			continue
		if line.begins_with("[") and line.ends_with("]"):
			cur = line.substr(1, line.length() - 2)
			sezioni[cur] = []
		elif line.begins_with(">"):
			var p := line.substr(1).strip_edges().split(" ", false, 1)
			sezioni[cur].append({"cmd": p[0], "arg": p[1] if p.size() > 1 else "", "opzioni": []})
		elif line.begins_with("*"):
			var corpo := line.substr(1).strip_edges()
			var giusta := corpo.ends_with("+")
			if giusta:
				corpo = corpo.substr(0, corpo.length() - 1).strip_edges()
			var p2 := corpo.split("=>")
			sezioni[cur][-1].opzioni.append({"testo": p2[0].strip_edges(), "va": p2[1].strip_edges() if p2.size() > 1 else "", "giusta": giusta})
		else:
			var i := line.find(":")
			sezioni[cur].append({"chi": line.substr(0, i).strip_edges(), "testo": line.substr(i + 1).strip_edges()})
