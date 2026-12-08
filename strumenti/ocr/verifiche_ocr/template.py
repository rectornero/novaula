"""Confronto con la verifica in bianco (il «modello»).

Il docente carica la verifica stampata vuota (PDF o immagini). Ogni foto viene:
  1. raddrizzata e messa alla stessa scala del modello (allineamento senza rete, solo numpy);
  2. riconosciuta: a quale pagina del modello corrisponde (la pagina 1 apre un nuovo studente);
  3. confrontata col modello: quello che c'è sulla foto e non sul modello è la scrittura a mano.

Le parti stampate non si leggono e non si toccano: nel PDF finale restano le pagine del
modello, così come sono, e sopra le zone scritte a mano va il testo battuto.
"""
import io

import numpy as np
from PIL import Image, ImageFilter, ImageOps

COARSE = 300         # larghezza di lavoro per la ricerca grossolana
SMALL = 480          # e per la rifinitura
MAX_TEMPLATE = 2000  # lato massimo del modello in pixel


# ---------- utilità numpy ----------
def gray(im):
    return np.asarray(ImageOps.grayscale(im), dtype=np.float32)


def _box_sum(a, ry, rx):
    """Somma su una finestra (2ry+1)x(2rx+1) centrata, con i bordi tagliati (immagine integrale)."""
    a = np.asarray(a, dtype=np.float64)
    h, w = a.shape
    ii = np.zeros((h + 1, w + 1))
    ii[1:, 1:] = a.cumsum(0).cumsum(1)
    y0 = np.clip(np.arange(h) - ry, 0, h)
    y1 = np.clip(np.arange(h) + ry + 1, 0, h)
    x0 = np.clip(np.arange(w) - rx, 0, w)
    x1 = np.clip(np.arange(w) + rx + 1, 0, w)
    return ii[y1][:, x1] - ii[y0][:, x1] - ii[y1][:, x0] + ii[y0][:, x0]


def box_mean(a, r):
    """Media su una finestra quadrata (filtro di Pillow, veloce). a: valori 0..255 oppure 0..1."""
    a = np.asarray(a, dtype=np.float32)
    scale = 255.0 if a.max(initial=0) <= 1.0 else 1.0
    im = Image.fromarray(np.clip(a * scale, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.BoxBlur(r)), dtype=np.float32) / scale


def dilate(mask, r):
    im = Image.fromarray(np.asarray(mask, dtype=np.uint8) * 255)
    return np.asarray(im.filter(ImageFilter.MaxFilter(2 * r + 1))) > 0


def ink(g, r=None):
    """Pixel di inchiostro: più scuri dello sfondo vicino (regge le ombre delle foto)."""
    if r is None:
        r = max(8, g.shape[1] // 60)
    bg = box_mean(g, r)
    return (g < bg * 0.75) & (g < 200)


# ---------- modello ----------
def load_template_pages(data):
    """bytes di un PDF o di un'immagine → lista di pagine RGB (senza metadati)."""
    if data[:5] == b"%PDF-":
        try:
            import pypdfium2 as pdfium
        except ImportError as e:
            raise ValueError("Per leggere un PDF serve la libreria pypdfium2: carica le pagine come immagini PNG o JPG.") from e
        pdf = pdfium.PdfDocument(data)
        pages = []
        for i in range(len(pdf)):
            page = pdf[i]
            w = page.get_width()
            im = page.render(scale=MAX_TEMPLATE / max(w, page.get_height())).to_pil().convert("RGB")
            pages.append(_clean(im))
        if not pages:
            raise ValueError("Il PDF non ha pagine.")
        return pages
    from . import images
    im = images.load_photo(data)
    if max(im.size) > MAX_TEMPLATE:
        im.thumbnail((MAX_TEMPLATE, MAX_TEMPLATE), Image.LANCZOS)
    return [_clean(im)]


def _clean(im):
    out = Image.new("RGB", im.size, (255, 255, 255))
    out.paste(im)
    return out


def to_png(im):
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return buf.getvalue()


# ---------- allineamento ----------
def _border(im):
    """Colore tipico del bordo della foto (il tavolo): per riempire gli angoli dopo la rotazione."""
    a = np.asarray(im)
    edge = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
    return tuple(int(v) for v in np.median(edge, axis=0))


def _deskew_angle(im):
    """Angolo (gradi) che rende orizzontali le righe: massima varianza del profilo orizzontale."""
    w = 900
    small = im.resize((w, max(1, round(im.height * w / im.width))), Image.BILINEAR)
    m = Image.fromarray((ink(gray(small)) * 255).astype(np.uint8))

    def score(a):
        prof = np.asarray(m.rotate(a, resample=Image.NEAREST, expand=True), dtype=np.float32).sum(axis=1)
        return float(prof.var())

    best = max(np.arange(-8, 8.01, 0.5), key=score)
    return float(max(np.arange(best - 0.5, best + 0.51, 0.1), key=score))


def _prep(g):
    """Inchiostro sfocato a media zero: la «firma» della pagina per il confronto."""
    a = box_mean(ink(g, r=max(6, g.shape[1] // 40)).astype(np.float32), 2)
    return a - a.mean()


def _good(n):
    """Lunghezza comoda per la FFT (solo fattori 2, 3, 5): molto più veloce."""
    while True:
        m = n
        for f in (2, 3, 5):
            while m % f == 0:
                m //= f
        if m == 1:
            return n
        n += 1


def _ncc(t, p):
    """Correlazione normalizzata del modello t dentro la foto p: (punteggio, dx, dy)."""
    th, tw = t.shape
    ph, pw = p.shape
    H, W = _good(th + ph), _good(tw + pw)
    F = np.fft.rfft2(p, (H, W)) * np.conj(np.fft.rfft2(t, (H, W)))
    corr = np.fft.irfft2(F, (H, W))
    # spostamenti validi: il modello può uscire dalla foto al massimo per un quarto, su ogni lato
    ys = np.r_[0:max(1, ph - (3 * th) // 4), H - th // 4:H]
    xs = np.r_[0:max(1, pw - (3 * tw) // 4), W - tw // 4:W]
    sub = corr[np.ix_(ys, xs)]
    # energia della foto sotto la finestra del modello
    ii = np.zeros((ph + 1, pw + 1))
    ii[1:, 1:] = (p.astype(np.float64) ** 2).cumsum(0).cumsum(1)
    oy = np.where(ys < ph, ys, ys - H)
    ox = np.where(xs < pw, xs, xs - W)
    y0 = np.clip(oy, 0, ph)[:, None]
    y1 = np.clip(oy + th, 0, ph)[:, None]
    x0 = np.clip(ox, 0, pw)[None, :]
    x1 = np.clip(ox + tw, 0, pw)[None, :]
    en = ii[y1, x1] - ii[y0, x1] - ii[y1, x0] + ii[y0, x0]
    tn = float(np.sqrt((t * t).sum())) or 1.0
    ncc = sub / (tn * np.sqrt(np.maximum(en, 1e-6)))
    ncc[en < 0.15 * tn * tn] = -1  # finestre quasi vuote: non contano
    i = int(np.argmax(ncc))
    yi, xi = divmod(i, ncc.shape[1])
    return float(ncc[yi, xi]), int(ox[xi]), int(oy[yi])


# ---------- il foglio intero nella foto (come le app per scansionare) ----------
def _otsu(g):
    hist = np.bincount(g.astype(np.uint8).ravel(), minlength=256).astype(np.float64)
    p = hist / hist.sum()
    w = np.cumsum(p)
    mu = np.cumsum(p * np.arange(256))
    with np.errstate(divide="ignore", invalid="ignore"):
        between = (mu[-1] * w - mu) ** 2 / (w * (1 - w))
    return int(np.nanargmax(between))


def find_paper(photo, work=500):
    """I 4 angoli del foglio [(x, y)] in alto-sx, alto-dx, basso-dx, basso-sx, oppure None.
    Funziona quando il foglio è più chiaro di quello che ha intorno e si vede intero."""
    k = work / max(photo.size)
    sm = photo.resize((max(1, round(photo.width * k)), max(1, round(photo.height * k))), Image.BILINEAR)
    g = gray(sm)
    thr = _otsu(g)
    if g.mean() > 0 and (g > thr).mean() > 0.97:
        return None
    m = Image.fromarray(((g > thr) * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))  # chiude i buchi della scrittura
    m = m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))  # toglie i riflessi piccoli
    mask = np.asarray(m) > 0
    h, w = mask.shape
    # la zona chiara che contiene il centro della foto (ricostruzione geodetica)
    seed = np.zeros_like(mask)
    cy, cx = h // 2, w // 2
    seed[cy - 3:cy + 4, cx - 3:cx + 4] = True
    seed &= mask
    if not seed.any():
        return None
    for _ in range(200):
        grown = dilate(seed, 4) & mask
        if grown.sum() == seed.sum():
            break
        seed = grown
    area = seed.mean()
    if area < 0.25 or area > 0.985:
        return None  # foglio troppo piccolo, oppure riempie tutta la foto (bordi non visibili)
    ys, xs = np.nonzero(seed)
    sx, dx = xs + ys, xs - ys
    pts = [(xs[sx.argmin()], ys[sx.argmin()]), (xs[dx.argmax()], ys[dx.argmax()]),
           (xs[sx.argmax()], ys[sx.argmax()]), (xs[dx.argmin()], ys[dx.argmin()])]
    m_x, m_y = 0.01 * w, 0.01 * h
    if any(px < m_x or py < m_y or px > w - 1 - m_x or py > h - 1 - m_y for px, py in pts):
        return None  # un angolo tocca il bordo della foto: il foglio non si vede intero
    quad = np.array(pts, dtype=np.float64)
    # controllo: il quadrilatero deve riempire quasi tutta la zona trovata
    x, y = quad[:, 0], quad[:, 1]
    qa = 0.5 * abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))
    if qa <= 0 or not 0.9 <= seed.sum() / qa <= 1.1:
        return None
    return [(float(px / k), float(py / k)) for px, py in pts]


def _perspective(dst_size, quad):
    """Coefficienti di Image.transform(PERSPECTIVE): angoli del riquadro di arrivo → quad nella foto."""
    W, H = dst_size
    src = [(0, 0), (W, 0), (W, H), (0, H)]
    A, b = [], []
    for (u, v), (x, y) in zip(src, quad):
        A.append([u, v, 1, 0, 0, 0, -u * x, -v * x])
        b.append(x)
        A.append([0, 0, 0, u, v, 1, -u * y, -v * y])
        b.append(y)
    return tuple(np.linalg.solve(np.array(A, float), np.array(b, float)))


class Fit:
    """Come portare una foto nel riquadro di una pagina del modello."""

    def __init__(self, page, score, angle, flip, k, ox, oy, m):
        self.page, self.score, self.angle, self.flip = page, score, angle, flip
        self.k, self.ox, self.oy, self.m = k, ox, oy, m


class Matcher:
    """Tiene in memoria le «firme» delle pagine del modello per riconoscere le foto."""

    SCALES = np.arange(0.6, 1.26, 0.03)  # quanta parte della larghezza della foto occupa il foglio

    def __init__(self, pages):
        if not pages:
            raise ValueError("Carica prima la verifica in bianco.")
        self.pages = pages
        self.size = pages[0].size
        self._cov = {}
        self.sig = {}
        for width in (COARSE, SMALL):
            self.sig[width] = []
            for p in pages:
                k = width / p.width
                sm = p.resize((width, round(p.height * k)), Image.BILINEAR)
                self.sig[width].append((k, _prep(gray(sm))))

    def fit(self, photo):
        """Trova pagina, rotazione, scala e posizione. Restituisce Fit col punteggio migliore.
        Il punteggio finale è la copertura: quanta parte della stampa del modello si ritrova,
        lettera per lettera, sulla foto allineata (le pagine con righe ripetute ingannano la sola correlazione)."""
        angle = _deskew_angle(photo)
        fill = _border(photo)
        cands = []
        for flip in (False, True):
            if flip and cands and max(c.score for c in cands) >= 0.3:
                break  # la foto è dritta: non serve provarla capovolta
            a = angle + (180 if flip else 0)
            rot = photo.rotate(a, resample=Image.BICUBIC, expand=True, fillcolor=fill)
            for f in self.SCALES:
                cands.extend(self._try(rot, f, a, flip, range(len(self.pages)), COARSE))
        top = max(c.score for c in cands)
        rots = {}

        def rotated(a):
            if a not in rots:
                rots[a] = photo.rotate(a, resample=Image.BICUBIC, expand=True, fillcolor=fill)
            return rots[a]

        def cov(c, k):
            return self.coverage(self.warp(photo, c, refine=False, scale=k, rot=rotated(c.angle)), c.page, k)

        # per ogni pagina: tutte le scale si giudicano dalla somiglianza delle forme (veloce, a bassa
        # risoluzione); le 2 migliori si rifiniscono e decide la copertura della stampa
        finals = []
        for page in range(len(self.pages)):
            mine = [c for c in cands if c.page == page and c.score >= 0.4 * top]
            if not mine:
                continue
            for c in mine:
                c.sim = self.similarity(self.warp(photo, c, refine=False, scale=0.25, rot=rotated(c.angle)), page, 0.25)
            for c in sorted(mine, key=lambda x: -x.sim)[:2]:
                rot = rotated(c.angle)
                f0 = COARSE / (rot.width / c.m)
                fine = [x for f in np.arange(f0 - 0.02, f0 + 0.021, 0.01)
                        for x in self._try(rot, f, c.angle, c.flip, [page], SMALL)]
                cand = max(fine, key=lambda x: x.score)
                cand.ncc = cand.score
                cand.score = cov(cand, 0.5)
                finals.append(cand)
        finals.sort(key=lambda x: -x.score)
        best = finals[0] if finals else None
        if best is not None:
            best.alternatives = finals[1:]
        return best

    def align(self, photo, good=0.95):
        """Foto → (Fit, immagine allineata, copertura finale). Se dopo la rifinitura la stampa non
        combacia bene, prova le altre ipotesi. Copertura bassa = la foto va controllata dal docente."""
        quad = find_paper(photo)
        if quad is not None:
            # foglio intero visibile: si raddrizza dai 4 angoli (anche la prospettiva), in tutti i versi
            best = None
            for turn in range(4):
                q = quad[turn:] + quad[:turn]
                for page, tpl in enumerate(self.pages):
                    small = photo.transform((round(tpl.width * 0.5), round(tpl.height * 0.5)), Image.PERSPECTIVE,
                                            _perspective((round(tpl.width * 0.5), round(tpl.height * 0.5)), q),
                                            resample=Image.BILINEAR, fillcolor=(255, 255, 255))
                    c = self.coverage(small, page)
                    if best is None or c > best[0]:
                        best = (c, page, q)
            if best[0] >= 0.8:
                tpl = self.pages[best[1]]
                al = photo.transform(tpl.size, Image.PERSPECTIVE, _perspective(tpl.size, best[2]),
                                     resample=Image.BICUBIC, fillcolor=(255, 255, 255))
                ref = _refine(al, tpl)
                if self.coverage(ref, best[1]) >= self.coverage(al, best[1]):
                    al = ref
                c = self.coverage(al, best[1])
                if c >= good:
                    return Fit(best[1], c, 0.0, False, 1.0, 0, 0, 1.0), al, c
        fit = self.fit(photo)
        if fit is None:
            return None, None, 0.0
        best = None
        for cand in [fit] + getattr(fit, "alternatives", [])[:3]:
            al = self.warp(photo, cand)
            c = self.coverage(al, cand.page, 0.5)
            if best is None or c > best[2]:
                best = (cand, al, c)
            if c >= good:
                break
        best[0].score = best[2]
        return best

    def similarity(self, aligned, page, k=0.5):
        """Correlazione delle forme d'inchiostro (sfocate appena): distingue bene le scale sbagliate."""
        t = self.pages[page]
        size = (round(t.width * k), round(t.height * k))
        key = ("sim", page, k)
        if key not in self._cov:
            self._cov[key] = box_mean(ink(gray(t.resize(size, Image.BILINEAR))), 2)
        b = self._cov[key]
        if aligned.size != size:
            aligned = aligned.resize(size, Image.BILINEAR)
        a = box_mean(ink(gray(aligned)), 2)
        den = float(np.sqrt((a * a).sum() * (b * b).sum()))
        return float((a * b).sum() / den) if den else 0.0

    def coverage(self, aligned, page, k=0.5):
        """Frazione della stampa del modello che si ritrova (con un po' di tolleranza) sulla foto allineata."""
        t = self.pages[page]
        size = (round(t.width * k), round(t.height * k))
        if (page, k) not in self._cov:
            self._cov[(page, k)] = ink(gray(t.resize(size, Image.BILINEAR)))
        tm = self._cov[(page, k)]
        if aligned.size != size:
            aligned = aligned.resize(size, Image.BILINEAR)
        pm = dilate(ink(gray(aligned)), 2)
        n = tm.sum()
        return float((tm & pm).sum() / n) if n else 0.0

    def _try(self, rot, f, a, flip, pages, width):
        w = round(width / f)
        h = round(rot.height * w / rot.width)
        p = _prep(gray(rot.resize((w, h), Image.BILINEAR)))
        out = []
        for i in pages:
            k, t = self.sig[width][i]
            s, ox, oy = _ncc(t, p)
            out.append(Fit(i, s, a, flip, k, ox, oy, rot.width / w))
        return out

    def warp(self, photo, fit, refine=True, scale=1.0, rot=None):
        """Foto → immagine grande quanto la pagina del modello (× scale), sovrapponibile al modello."""
        if rot is None:
            rot = photo.rotate(fit.angle, resample=Image.BICUBIC, expand=True, fillcolor=_border(photo))
        c = fit.k * fit.m / scale
        tpl = self.pages[fit.page]
        size = (round(tpl.width * scale), round(tpl.height * scale))
        out = rot.transform(size, Image.AFFINE, (c, 0, fit.ox * fit.m, 0, c, fit.oy * fit.m),
                            resample=Image.BICUBIC if scale == 1.0 else Image.BILINEAR, fillcolor=(255, 255, 255))
        if scale != 1.0:
            return out
        if refine:
            # la rifinitura locale si tiene solo se fa combaciare meglio la stampa
            ref = _refine(out, tpl)
            if self.coverage(ref, fit.page) >= self.coverage(out, fit.page):
                out = ref
        return out


def _refine(im, tpl, gx=4, gy=5, R=28):
    """Piccole correzioni locali (la foto non è mai perfettamente piatta): uno spostamento per riquadro."""
    g, t = gray(im), gray(tpl)
    h, w = t.shape
    pa, pt = _prep_full(g), _prep_full(t)
    tink = ink(t)
    dys = np.zeros((gy, gx))
    dxs = np.zeros((gy, gx))
    ok = np.zeros((gy, gx), bool)
    for j in range(gy):
        for i in range(gx):
            y0, y1 = j * h // gy, (j + 1) * h // gy
            x0, x1 = i * w // gx, (i + 1) * w // gx
            if tink[y0:y1, x0:x1].mean() < 0.004:
                continue  # niente stampa qui: nulla a cui agganciarsi
            tt = pt[y0:y1, x0:x1]
            py0, py1, px0, px1 = max(0, y0 - R), min(h, y1 + R), max(0, x0 - R), min(w, x1 + R)
            pp = pa[py0:py1, px0:px1]
            s, ox, oy = _ncc(tt - tt.mean(), pp - pp.mean())
            dx, dy = ox - (x0 - px0), oy - (y0 - py0)
            if s > 0.3 and abs(dx) <= R and abs(dy) <= R:
                dxs[j, i], dys[j, i], ok[j, i] = dx, dy, True
    if not ok.any():
        return im
    med_x, med_y = np.median(dxs[ok]), np.median(dys[ok])
    dxs[~ok], dys[~ok] = med_x, med_y
    # campo di spostamenti continuo (bilineare fra i centri dei riquadri)
    DY = np.asarray(Image.fromarray(dys.astype(np.float32), "F").resize((w, h), Image.BILINEAR))
    DX = np.asarray(Image.fromarray(dxs.astype(np.float32), "F").resize((w, h), Image.BILINEAR))
    yy = np.arange(h, dtype=np.float32)
    xx = np.arange(w, dtype=np.float32)
    src = np.asarray(im, dtype=np.float32)
    Y = np.clip(yy[:, None] + DY, 0, h - 1)
    X = np.clip(xx[None, :] + DX, 0, w - 1)
    y0, x0 = np.floor(Y).astype(int), np.floor(X).astype(int)
    y1, x1 = np.minimum(y0 + 1, h - 1), np.minimum(x0 + 1, w - 1)
    wy, wx = (Y - y0)[..., None], (X - x0)[..., None]
    out = (src[y0, x0] * (1 - wy) * (1 - wx) + src[y0, x1] * (1 - wy) * wx
           + src[y1, x0] * wy * (1 - wx) + src[y1, x1] * wy * wx)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def _prep_full(g):
    a = box_mean(ink(g).astype(np.float32), 3)
    return a - a.mean()


# ---------- scrittura a mano ----------
def handwriting(aligned, tpl, skip_top=0.0, tol=None):
    """Maschera della scrittura a mano: inchiostro sulla foto che non c'è sul modello.
    skip_top: frazione alta della pagina da ignorare (la fascia già oscurata)."""
    g, t = gray(aligned), gray(tpl)
    if tol is None:
        tol = max(4, t.shape[1] // 300)
    m = ink(g) & ~dilate(ink(t), tol)
    m &= _box_sum(m, 1, 1) >= 4  # via i puntini isolati
    if skip_top > 0:
        m[: int(round(m.shape[0] * skip_top)), :] = False
    return m


def clean_handwriting(aligned, tpl, tol=None):
    """La foto allineata con le parti stampate sbiancate: resta solo la scrittura (per il riconoscimento)."""
    t = gray(tpl)
    if tol is None:
        tol = max(4, t.shape[1] // 300)
    a = np.asarray(aligned).copy()
    a[dilate(ink(t), tol)] = 255
    return Image.fromarray(a)


def lines(mask, min_h=None, gap_x=None):
    """Righe di scrittura: [(x0, y0, x1, y1)], dall'alto in basso e da sinistra a destra."""
    h, w = mask.shape
    if min_h is None:
        min_h = max(8, h // 250)
    if gap_x is None:
        gap_x = max(40, w // 25)
    prof = mask.sum(axis=1)
    on = prof > max(3, w // 400)
    out = []
    y = 0
    while y < h:
        if not on[y]:
            y += 1
            continue
        y0, blank = y, 0
        while y < h and blank <= max(3, min_h // 2):
            blank = 0 if on[y] else blank + 1
            y += 1
        y1 = y - blank
        if y1 - y0 < min_h:
            continue
        cols = mask[y0:y1].any(axis=0)
        idx = np.where(cols)[0]
        if idx.size == 0:
            continue
        start = prev = idx[0]
        for x in list(idx[1:]) + [None]:
            if x is None or x - prev > gap_x:
                if prev - start >= min_h:
                    rows = np.where(mask[y0:y1, start:prev + 1].any(axis=1))[0]
                    out.append((int(start), int(y0 + rows[0]), int(prev + 1), int(y0 + rows[-1] + 1)))
                if x is not None:
                    start = x
            if x is not None:
                prev = x
    return out


def blocks(line_boxes):
    """Raggruppa le righe vicine e sovrapposte in blocchi (una risposta = di solito un blocco)."""
    out = []
    for b in sorted(line_boxes, key=lambda r: (r[1], r[0])):
        lh = b[3] - b[1]
        for blk in out:
            last = blk["lines"][-1]
            overlap = min(b[2], blk["box"][2]) - max(b[0], blk["box"][0])
            if 0 <= b[1] - last[3] <= 1.6 * max(lh, last[3] - last[1]) and overlap > 0:
                blk["lines"].append(b)
                x0, y0, x1, y1 = blk["box"]
                blk["box"] = (min(x0, b[0]), min(y0, b[1]), max(x1, b[2]), max(y1, b[3]))
                break
        else:
            out.append({"box": tuple(b), "lines": [b]})
    return out


def pad(box, size, p=6):
    x0, y0, x1, y1 = box
    return (max(0, x0 - p), max(0, y0 - p), min(size[0], x1 + p), min(size[1], y1 + p))
