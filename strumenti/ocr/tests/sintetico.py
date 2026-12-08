"""Scrittura a mano SINTETICA per i test: testo inventato disegnato lettera per lettera con
inclinazioni e spostamenti casuali. Nessun compito vero, nessuna calligrafia di studenti."""
import random

from PIL import Image, ImageDraw, ImageFont

FONTS = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Oblique.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]


def _font(size):
    for f in FONTS:
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def page(lines, header="Nome: Studente Finto   Classe: 0X   Data: 01/01", seed=1, size=(1200, 1600)):
    rnd = random.Random(seed)
    im = Image.new("RGB", size, (250, 248, 240))
    d = ImageDraw.Draw(im)
    f = _font(34)
    d.text((60, 50), header, fill=(20, 20, 60), font=f)
    y = 260
    for line in lines:
        x = 70
        for ch in line:
            glyph = Image.new("L", (48, 60), 0)
            ImageDraw.Draw(glyph).text((6, 6), ch, fill=255, font=f)
            glyph = glyph.rotate(rnd.uniform(-12, 12), resample=Image.BICUBIC)
            im.paste((25, 25, 70), (x, y + rnd.randint(-3, 3)), glyph)
            x += 20 + rnd.randint(0, 4)
        y += 110
    return im


SAMPLE = [
    "1) Il diagramma di Gantt mostra le attivita",
    "nel tempo con barre orizzontali.",
    "2) Il cammino critico e la sequenza piu lunga",
    "3) La WBS scompone il progetto in pacchetti",
    "di lavoro piu piccoli.",
]


# ---------- verifica stampata e foto simulate ----------
PRINT = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"


def _print_font(size):
    try:
        return ImageFont.truetype(PRINT, size)
    except OSError:
        return ImageFont.load_default(size=size)


def modello(page_no, questions, size=(1240, 1754)):
    """Pagina stampata in bianco: intestazione (solo a pagina 1), domande, righe per rispondere."""
    im = Image.new("RGB", size, (255, 255, 255))
    d = ImageDraw.Draw(im)
    f, fb = _print_font(26), _print_font(34)
    y = 60
    if page_no == 1:
        d.text((70, y), "Nome e cognome:", fill=0, font=f)
        d.line((300, y + 32, 800, y + 32), fill=0, width=2)
        d.text((830, y), "Classe:", fill=0, font=f)
        d.line((940, y + 32, 1150, y + 32), fill=0, width=2)
        y += 90
        d.text((70, y), "Verifica di prova - GPOI", fill=0, font=fb)
        y += 80
    else:
        d.text((70, y), "Pagina %d" % page_no, fill=0, font=f)
        y += 70
    for q in questions:
        d.text((70, y), q, fill=0, font=f)
        y += 50
        for _ in range(4):
            d.line((70, y + 60, 1170, y + 60), fill=(120, 120, 120), width=1)
            y += 70
        y += 40
    return im


def scrivi(im, x, y, text, seed=1, size=34, step=110):
    """Scrittura a mano sintetica sopra una pagina (in blu)."""
    rnd = random.Random(seed)
    f = _font(size)
    for line in text.split("\n"):
        cx = x
        for ch in line:
            glyph = Image.new("L", (48, 60), 0)
            ImageDraw.Draw(glyph).text((6, 6), ch, fill=255, font=f)
            glyph = glyph.rotate(rnd.uniform(-10, 10), resample=Image.BICUBIC)
            im.paste((25, 35, 120), (cx, y + rnd.randint(-3, 3)), glyph)
            cx += 20 + rnd.randint(0, 3)
        y += step
    return im


def foto(im, angle=1.2, scale=0.9, shift=(40, 30), seed=3, persp=0.0):
    """Simula una foto: foglio un po' storto, più piccolo, su un tavolo, con luce non uniforme."""
    import numpy as np
    w, h = im.size
    sw, sh = int(w * scale), int(h * scale)
    page = im.resize((sw, sh), Image.BICUBIC).rotate(angle, resample=Image.BICUBIC, expand=True, fillcolor=(90, 80, 70))
    bg = Image.new("RGB", (int(w * 1.12), int(h * 1.12)), (90, 80, 70))
    mask = Image.new("L", (sw, sh), 255).rotate(angle, expand=True)
    bg.paste(page, shift, mask)
    if persp:
        r = random.Random(seed)
        W, H = bg.size
        j = lambda: r.uniform(-persp, persp)
        quad = [(W * j(), H * j()), (W * (1 + j()), H * j()), (W * (1 + j()), H * (1 + j())), (W * j(), H * (1 + j()))]
        A, b = [], []
        for (u, v), (x, y) in zip([(0, 0), (W, 0), (W, H), (0, H)], quad):
            A += [[u, v, 1, 0, 0, 0, -u * x, -v * x], [0, 0, 0, u, v, 1, -u * y, -v * y]]
            b += [x, y]
        bg = bg.transform(bg.size, Image.PERSPECTIVE, tuple(np.linalg.solve(np.array(A), np.array(b))),
                          resample=Image.BICUBIC, fillcolor=(90, 80, 70))
    a = np.asarray(bg, dtype=np.float32)
    grad = np.linspace(0.85, 1.0, a.shape[1])[None, :, None]
    noise = np.random.default_rng(seed).normal(0, 3, a.shape)
    return Image.fromarray(np.clip(a * grad + noise, 0, 255).astype(np.uint8))
