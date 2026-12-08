"""Dalla pila di foto di tutta la classe ai fogli di ogni studente, e dalla scrittura al testo.

1. dividi(): ogni foto si confronta con la verifica in bianco; ogni volta che compare la
   pagina 1 (quella col nome) comincia un nuovo studente. La zona del nome si legge SOLO in
   memoria per proporre il codice dall'elenco; poi si oscura. Niente di tutto questo tocca il disco.
2. conferma(): il docente ha controllato i codici; solo ora le pagine (già senza nome) si salvano.
3. trascrivi(): su ogni pagina salvata si trovano le zone scritte a mano e si leggono.
4. pdf_trascritto(): pagine in bianco + testo battuto.
"""
import secrets
import threading

from PIL import Image

from . import images, render, template

MIN_COVERAGE = 0.55   # sotto, la foto non somiglia a nessuna pagina della verifica
GOOD_COVERAGE = 0.93  # sotto, la foto è riconosciuta ma va controllata


class Lotto:
    """Una pila di foto in attesa: vive solo nella memoria del programma."""

    def __init__(self, test_id):
        self.id = secrets.token_hex(6)
        self.test_id = test_id
        self.photos = []      # bytes come arrivano (si buttano dopo la divisione)
        self.groups = []      # [{pages: [(tpl, jpeg)], name_jpeg, proposal, score, flags}]
        self.progress = (0, 0)
        self.error = ""
        self.done = False
        self.lock = threading.Lock()

    def forget(self):
        """Cancella tutto dalla memoria (foto, ritagli dei nomi, testo letto)."""
        self.photos.clear()
        for g in self.groups:
            g.clear()
        self.groups.clear()


def _jpeg(im):
    return images.to_jpeg(im, quality=88)


def blank_zone(im, frac):
    """La fascia del nome diventa nera piena sulla pagina salvata."""
    return images.blank_header(im, frac)


def dividi(lotto, tpl_pages, header_frac, engine, namelist=None):
    m = template.Matcher(tpl_pages)
    photos, lotto.photos = lotto.photos, []
    total = len(photos)
    cur = None
    for i, data in enumerate(photos):
        lotto.progress = (i, total)
        im = images.load_photo(data)
        photos[i] = None  # l'originale esce subito dalla memoria
        fit, aligned, cov = m.align(im)
        if fit is None or cov < MIN_COVERAGE:
            if cur is None:
                cur = _new_group(None)
                lotto.groups.append(cur)
            cur["flags"].append("La foto %d non somiglia a nessuna pagina della verifica: controllala." % (i + 1))
            cur["pages"].append((-1, _jpeg(im)))
            continue
        tpl = m.pages[fit.page]
        if fit.page == 0:
            cur = _new_group(i + 1)
            lotto.groups.append(cur)
            _read_name(cur, aligned, tpl, header_frac, engine, namelist)
            aligned = blank_zone(aligned, header_frac)
        elif cur is None:
            cur = _new_group(None)
            cur["flags"].append("La pila comincia senza la pagina col nome.")
            lotto.groups.append(cur)
        expected = len(cur["pages"])
        if fit.page != expected and cur["first"] is not None:
            cur["flags"].append("Pagina %d al posto della %d: forse manca un foglio o l'ordine è diverso." % (fit.page + 1, expected + 1))
        if cov < GOOD_COVERAGE:
            cur["flags"].append("Foto %d: la stampa combacia solo in parte (%d%%). Controlla che il testo sia al posto giusto."
                                % (i + 1, round(cov * 100)))
        cur["pages"].append((fit.page, _jpeg(aligned)))
    lotto.progress = (total, total)
    for g in lotto.groups:
        if len(g["pages"]) != len(tpl_pages):
            g["flags"].append("%d pagine su %d." % (len(g["pages"]), len(tpl_pages)))
    lotto.done = True


def _new_group(first_photo):
    return {"first": first_photo, "pages": [], "name_jpeg": None, "proposal": None, "score": 0.0, "flags": []}


def _read_name(group, aligned, tpl, header_frac, engine, namelist):
    """Legge la zona del nome (solo in memoria) e propone un codice. Il nome letto non si conserva:
    resta solo il ritaglio da mostrare al docente finché non conferma."""
    h = int(round(aligned.height * header_frac))
    top_a = aligned.crop((0, 0, aligned.width, h))
    top_t = tpl.crop((0, 0, tpl.width, h))
    mask = template.handwriting(top_a, top_t)
    boxes = template.lines(mask)
    clean = template.clean_handwriting(top_a, top_t)
    if boxes:
        x0 = min(b[0] for b in boxes)
        y0 = min(b[1] for b in boxes)
        x1 = max(b[2] for b in boxes)
        y1 = max(b[3] for b in boxes)
        group["name_jpeg"] = _jpeg(render.thumb(top_a, (x0, y0, x1, y1), 24))  # al docente: la foto vera, non sbiancata
    else:
        group["name_jpeg"] = _jpeg(top_a)
        group["flags"].append("Non trovo la scrittura del nome.")
    if namelist is None or not boxes:
        return
    text = " ".join(engine.read_lines([render.thumb(clean, b, 6) for b in boxes]))
    code, score = namelist.match(text)
    del text
    group["proposal"], group["score"] = code, round(score, 2)


def summary(lotto, namelist=None):
    """Quello che vede il docente prima di confermare (i ritagli dei nomi si chiedono a parte)."""
    return {"id": lotto.id, "done": lotto.done, "error": lotto.error,
            "progress": list(lotto.progress),
            "groups": [{"n": i, "pages": [p for p, _ in g["pages"]], "proposal": g["proposal"], "score": g["score"],
                        "flags": g["flags"], "has_name": bool(g["name_jpeg"])} for i, g in enumerate(lotto.groups)],
            "options": namelist.options() if namelist else []}


def conferma(lotto, store, choices, header_frac):
    """choices: {numero gruppo: codice}. Salva le pagine (già senza nome) sotto il codice."""
    test_id = lotto.test_id
    used = set(store.codes(test_id))
    seen = set()
    for n, code in choices.items():
        if code in seen:
            raise ValueError("Il codice %s è stato scelto due volte." % code)
        seen.add(code)
    saved = []
    for n, g in enumerate(lotto.groups):
        code = choices.get(n)
        if not code:
            continue  # gruppo scartato dal docente
        if code not in used:
            code = store.add_code(test_id, code)
            used.add(code)
        for tpl_index, jpeg in g["pages"]:
            if tpl_index < 0:
                # foto non riconosciuta: si salva come è arrivata, con la fascia oscurata per prudenza
                with Image.open(_bytes(jpeg)) as im:
                    jpeg = _jpeg(blank_zone(im.convert("RGB"), header_frac))
            store.add_aligned(test_id, code, jpeg, tpl_index)
        saved.append(code)
    lotto.forget()
    store.log(test_id, "fogli divisi per studente", n=len(saved), mode="locale")
    return saved


def _bytes(b):
    import io
    return io.BytesIO(b)


# ---------- trascrizione ----------
def trascrivi(store, test_id, code, engine):
    meta = store.test(test_id)
    tpls = store.template_pages(test_id)
    t = store.transcript(test_id, code)
    tplmap = t.get("tpl", {})
    regions = {}
    for name in store.pages(test_id, code):
        idx = tplmap.get(name, -1)
        if idx < 0 or idx >= len(tpls):
            regions[name] = []
            continue
        with Image.open(store.photo_path(test_id, code, name)) as im:
            page = im.convert("RGB")
        tpl = tpls[idx]
        skip = meta["header"] if idx == 0 else 0.0
        mask = template.handwriting(page, tpl, skip_top=skip)
        clean = template.clean_handwriting(page, tpl)
        out = []
        for blk in template.blocks(template.lines(mask)):
            texts = engine.read_lines([render.thumb(clean, b, 6) for b in blk["lines"]])
            lh = int(sum(b[3] - b[1] for b in blk["lines"]) / len(blk["lines"]))
            out.append({"box": list(blk["box"]), "lines": [list(b) for b in blk["lines"]],
                        "text": "\n".join(x for x in texts), "line_h": lh})
        regions[name] = out
    pages = {k: "\n\n".join(r["text"] for r in v if r["text"]) for k, v in regions.items()}
    store.save_transcript(test_id, code, {"regions": regions, "pages": pages})
    store.log(test_id, "trascrizione", n=sum(len(v) for v in regions.values()), mode=getattr(engine, "name", ""))
    return store.transcript(test_id, code)


def pdf_trascritto(store, test_id, code):
    tpls = store.template_pages(test_id)
    t = store.transcript(test_id, code)
    pages = []
    for i, name in enumerate(store.pages(test_id, code)):
        idx = t.get("tpl", {}).get(name, -1)
        if idx < 0 or idx >= len(tpls):
            continue  # pagina non riconosciuta: non entra nel PDF trascritto
        pages.append(render.compose(tpls[idx], t.get("regions", {}).get(name, []), code=code if not pages else ""))
    if not pages:
        raise ValueError("Nessuna pagina riconosciuta per questo studente.")
    return store.save_pdf(test_id, code, render.pdf(pages, code, store.test(test_id)["label"]), typed=True)
