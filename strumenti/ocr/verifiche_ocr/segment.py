"""Divide una pagina scritta a mano in righe, per il modello che legge una riga alla volta.

Metodo semplice e senza dipendenze pesanti: si binarizza la pagina, si contano i pixel
scuri per ogni riga orizzontale (profilo di proiezione) e si tagliano le fasce di
inchiostro separate da spazi bianchi. Le righe nere dell'intestazione oscurata si saltano.
"""
import numpy as np
from PIL import Image, ImageOps


def _ink_mask(im):
    g = np.asarray(ImageOps.grayscale(im), dtype=np.float32)
    # soglia adattiva semplice: più scuro della media della pagina di un buon margine
    thr = min(g.mean() - 2.0 * g.std() / 3.0, 160.0)
    return g < thr


def _solid_rows(mask):
    """Righe quasi completamente nere: è la fascia oscurata, non scrittura."""
    return mask.mean(axis=1) > 0.9


def find_lines(im, min_height=8, gap=4, pad=6):
    """Restituisce le fasce (y0, y1) che contengono scrittura, dall'alto in basso."""
    mask = _ink_mask(im)
    solid = _solid_rows(mask)
    mask[solid, :] = False
    prof = mask.sum(axis=1).astype(np.float32)
    if prof.max() <= 0:
        return []
    on = prof > max(2.0, 0.01 * im.width)
    lines, y, n = [], 0, len(on)
    while y < n:
        if not on[y]:
            y += 1
            continue
        y0 = y
        blank = 0
        while y < n and blank <= gap:
            blank = 0 if on[y] else blank + 1
            y += 1
        y1 = y - blank
        if y1 - y0 >= min_height:
            lines.append((max(0, y0 - pad), min(im.height, y1 + pad)))
    return lines


def crop_lines(im, lines):
    out = []
    for y0, y1 in lines:
        row = mask_cols(im.crop((0, y0, im.width, y1)))
        out.append(row)
    return out


def mask_cols(row):
    """Toglie i margini bianchi a sinistra e a destra della riga."""
    m = _ink_mask(row)
    cols = np.where(m.any(axis=0))[0]
    if cols.size == 0:
        return row
    x0, x1 = max(0, cols[0] - 8), min(row.width, cols[-1] + 8)
    return row.crop((x0, 0, x1, row.height))


def to_rgb(im):
    return im if im.mode == "RGB" else im.convert("RGB")


__all__ = ["find_lines", "crop_lines", "to_rgb", "Image"]
