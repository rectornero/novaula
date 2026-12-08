"""Foto dei fogli: raddrizza, toglie i metadati, oscura l'intestazione, fa il PDF.

Della foto originale si tiene solo la versione già oscurata e senza metadati (EXIF:
data, telefono, a volte la posizione GPS). La fascia dell'intestazione (nome, classe,
data) diventa un rettangolo nero pieno e non viene mai letta dal riconoscimento.
"""
import io

from PIL import Image, ImageOps

MAX_SIDE = 2400  # basta per leggere la scrittura e tiene piccoli i file


def load_photo(data):
    """bytes → immagine RGB raddrizzata secondo l'EXIF, senza metadati."""
    try:
        im = Image.open(io.BytesIO(data))
        im.load()
    except Exception as e:  # noqa: BLE001
        raise ValueError("Non riesco ad aprire questa immagine (usa JPG o PNG).") from e
    im = ImageOps.exif_transpose(im)
    im = im.convert("RGB")
    if max(im.size) > MAX_SIDE:
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    clean = Image.new("RGB", im.size)
    clean.paste(im)  # copia solo i pixel: nessun EXIF, ICC o commento
    return clean


def blank_header(im, fraction):
    """Copre con un rettangolo nero la parte alta del foglio (fraction = 0..0.5 dell'altezza)."""
    fraction = max(0.0, min(0.5, float(fraction)))
    if fraction <= 0:
        return im.copy()
    out = im.copy()
    h = int(round(out.height * fraction))
    out.paste((0, 0, 0), (0, 0, out.width, h))
    return out


def to_jpeg(im, quality=85):
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=quality, optimize=True)  # Pillow non scrive EXIF se non glielo si passa
    return buf.getvalue()


def build_pdf(images, code, label=""):
    """Un PDF con una pagina per foto e, sulla prima, solo il codice in alto."""
    from PIL import ImageDraw

    pages = []
    for i, im in enumerate(images):
        p = im.convert("RGB").copy()
        if i == 0:
            d = ImageDraw.Draw(p)
            text = "Codice: %s" % code
            size = max(12, p.width // 40)
            try:
                from PIL import ImageFont
                font = ImageFont.load_default(size=size)
            except Exception:  # noqa: BLE001
                font = None
            d.rectangle((0, 0, p.width, size * 2), fill=(0, 0, 0))
            d.text((size // 2, size // 2), text, fill=(255, 255, 255), font=font)
        pages.append(p)
    if not pages:
        raise ValueError("Nessuna foto per questo codice.")
    buf = io.BytesIO()
    pages[0].save(buf, "PDF", save_all=True, append_images=pages[1:], resolution=150.0,
                  title="Verifica %s" % code, author="", subject=label or "", creator="verifiche_ocr")
    return buf.getvalue()
