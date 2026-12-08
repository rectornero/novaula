"""Il PDF «trascritto»: le pagine della verifica in bianco, così come sono state stampate,
con il testo battuto al posto della scrittura a mano. Nessun pixel della foto finisce nel PDF:
la calligrafia non c'è, nemmeno quella sfuggita al riconoscimento delle zone."""
import io

from PIL import Image, ImageDraw, ImageFont

INK = (20, 45, 150)       # blu: si vede subito che è la risposta dello studente
LOST_BG = (255, 236, 179)  # giallo tenue dietro [lost in translation]
FONT_FILES = ["DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "arial.ttf",
              "C:/Windows/Fonts/arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf"]


def font(size):
    for f in FONT_FILES:
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def _wrap(d, text, f, width):
    out = []
    for para in (text or "").split("\n"):
        words, line = para.split(" "), ""
        for w in words:
            cand = (line + " " + w).strip()
            if not line or d.textlength(cand, font=f) <= width:
                line = cand
            else:
                out.append(line)
                line = w
        out.append(line)
    return out


def fit_text(d, text, box, start):
    """La dimensione più grande (da start in giù) con cui il testo sta nel riquadro."""
    w, h = box[2] - box[0], box[3] - box[1]
    size = start
    while True:
        f = font(size)
        lines = _wrap(d, text, f, w)
        if size <= 14 or len(lines) * size * 1.25 <= h:
            return f, size, lines
        size -= 2


def compose(tpl, regions, code=""):
    """tpl: pagina del modello. regions: [{"box": [x0,y0,x1,y1], "text": str, "line_h": int}]."""
    from .engines import LOST

    page = tpl.convert("RGB").copy()
    d = ImageDraw.Draw(page)
    if code:  # solo il codice, in alto a destra; la riga del nome resta vuota come sul modello
        f = font(max(18, page.width // 50))
        label = "Codice %s" % code
        w = d.textlength(label, font=f)
        x1, y0 = page.width - 30, 18
        d.rounded_rectangle((x1 - w - 28, y0, x1, y0 + f.size + 18), radius=10, fill=(17, 17, 17))
        d.text((x1 - w - 14, y0 + 8), label, fill=(255, 255, 255), font=f)
    for r in regions:
        text = (r.get("text") or "").rstrip("\n")
        if not text.strip():
            continue
        rows = text.split("\n")
        lines = r.get("lines") or []
        if lines and len(rows) == len(lines):
            # una riga battuta per ogni riga scritta, alla stessa altezza
            for row, (lx0, ly0, lx1, ly1) in zip(rows, lines):
                size = max(16, min(44, int((ly1 - ly0) * 0.9)))
                f = font(size)
                while size > 14 and d.textlength(row, font=f) > page.width - 40 - lx0:
                    size -= 2
                    f = font(size)
                _draw_row(d, (lx0, max(0, ly1 - int(size * 1.15))), row, f, size, LOST)
            continue
        x0, y0, x1, y1 = r["box"]
        start = max(16, min(40, int(r.get("line_h", 30) * 0.8)))
        # spazio verso destra fino al margine: le risposte corte si scrivono comode
        box = (x0, y0, max(x1, page.width - 60), max(y1, y0 + start + 4))
        f, size, wrapped = fit_text(d, text, box, start)
        y = y0
        for line in wrapped:
            _draw_row(d, (x0, y), line, f, size, LOST)
            y += int(size * 1.25)
    return page


def _draw_row(d, xy, line, f, size, lost):
    x, y = xy
    for part in _split_lost(line, lost):
        if part == lost:
            wpx = d.textlength(part, font=f)
            d.rectangle((x - 2, y, x + wpx + 2, y + size * 1.15), fill=LOST_BG)
        d.text((x, y), part, fill=INK, font=f)
        x += d.textlength(part, font=f)


def _split_lost(line, lost):
    out, rest = [], line
    while lost in rest:
        i = rest.index(lost)
        if i:
            out.append(rest[:i])
        out.append(lost)
        rest = rest[i + len(lost):]
    if rest:
        out.append(rest)
    return out


def pdf(pages, code, label=""):
    if not pages:
        raise ValueError("Nessuna pagina da mettere nel PDF.")
    buf = io.BytesIO()
    pages[0].save(buf, "PDF", save_all=True, append_images=pages[1:], resolution=150.0,
                  title="Verifica %s" % code, author="", subject=label or "", creator="Verifiche OCR · Artache")
    return buf.getvalue()


def thumb(im, box, pad=10):
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


__all__ = ["compose", "pdf", "thumb", "font", "Image"]
