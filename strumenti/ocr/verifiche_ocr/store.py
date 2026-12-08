"""Cartella locale delle verifiche, solo su questo PC.

<cartella>/
  registro.csv                 registro senza contenuti: data, verifica, azione, domanda, quante risposte, modo
  <verifica>/verifica.json     titolo (senza nomi), numero di domande, fascia da oscurare
  <verifica>/fogli/<codice>/NN.jpg   foto già oscurate e senza metadati (gli originali non si tengono)
  <verifica>/pdf/<codice>.pdf  un PDF per studente, con il solo codice
  <verifica>/testo/<codice>.json     trascrizione corretta dal docente e risposte per domanda
  <verifica>/modello/NN.png    la verifica in bianco (stampata, senza nessuno studente)
  <verifica>/pdf/<codice>-trascritto.pdf  le pagine in bianco con il testo battuto al posto della scrittura

«Cancella verifica» elimina la cartella <verifica> per intero.
"""
import csv
import datetime as dt
import json
import os
import re
import secrets
import shutil

from . import codes, images

SYNCED = re.compile(r"onedrive|dropbox|google ?drive|googledrive|icloud|mega(sync)?|box sync|pcloud|nextcloud|owncloud", re.I)
_ID = re.compile(r"^[a-z0-9-]{3,60}$")


def synced_folder(path):
    return bool(SYNCED.search(os.path.abspath(path)))


def _slug(s):
    s = re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-")
    return s[:40] or "verifica"


class Store:
    def __init__(self, root, allow_synced=False):
        self.root = os.path.abspath(root)
        if synced_folder(self.root) and not allow_synced:
            raise ValueError("La cartella %s sembra sincronizzata con un servizio online: scegline una solo locale." % self.root)
        os.makedirs(self.root, exist_ok=True)

    # ---------- registro senza contenuti ----------
    def log(self, test_id, action, question="", n="", mode=""):
        path = os.path.join(self.root, "registro.csv")
        new = not os.path.exists(path)
        with open(path, "a", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            if new:
                w.writerow(["data", "verifica", "azione", "domanda", "risposte", "modo", "anonimizzato"])
            w.writerow([dt.datetime.now().isoformat(timespec="seconds"), test_id, action, question, n, mode, "sì"])

    # ---------- verifiche ----------
    def _dir(self, test_id, *parts):
        if not _ID.match(test_id or ""):
            raise ValueError("Verifica non valida.")
        return os.path.join(self.root, test_id, *parts)

    def tests(self):
        out = []
        for name in sorted(os.listdir(self.root)):
            p = os.path.join(self.root, name, "verifica.json")
            if os.path.isfile(p):
                out.append(self.test(name))
        return out

    def create_test(self, label, questions, header=0.15, header_all=False):
        questions = int(questions)
        if not 1 <= questions <= 40:
            raise ValueError("Le domande vanno da 1 a 40.")
        label = (label or "").strip()[:80]
        if not label:
            raise ValueError("Scrivi un titolo per la verifica (senza nomi di studenti).")
        test_id = "%s-%s" % (_slug(label), secrets.token_hex(2))
        os.makedirs(self._dir(test_id, "fogli"))
        meta = {"id": test_id, "label": label, "questions": questions, "header": float(header),
                "header_all": bool(header_all), "created": dt.date.today().isoformat()}
        self._write(self._dir(test_id, "verifica.json"), meta)
        self.log(test_id, "nuova verifica")
        return meta

    def test(self, test_id):
        meta = self._read(self._dir(test_id, "verifica.json"))
        if meta is None:
            raise KeyError(test_id)
        return meta

    def update_test(self, test_id, **patch):
        meta = self.test(test_id)
        for k in ("label", "questions", "header", "header_all"):
            if k in patch and patch[k] is not None:
                meta[k] = patch[k]
        meta["questions"] = max(1, min(40, int(meta["questions"])))
        meta["header"] = max(0.0, min(0.5, float(meta["header"])))
        self._write(self._dir(test_id, "verifica.json"), meta)
        return meta

    def delete_test(self, test_id):
        path = self._dir(test_id)
        if os.path.isdir(path):
            shutil.rmtree(path)
        self.log(test_id, "verifica cancellata")

    # ---------- studenti (codici) ----------
    def codes(self, test_id):
        base = self._dir(test_id, "fogli")
        return sorted(os.listdir(base)) if os.path.isdir(base) else []

    def add_code(self, test_id, code=None):
        existing = self.codes(test_id)
        code = codes.check_code(code, existing) if code else codes.new_code(existing)
        os.makedirs(self._dir(test_id, "fogli", code))
        return code

    def _code_dir(self, test_id, code, *parts):
        if code not in self.codes(test_id):
            raise KeyError(code)
        return self._dir(test_id, "fogli", code, *parts)

    def delete_code(self, test_id, code):
        shutil.rmtree(self._code_dir(test_id, code))
        for p in (self._dir(test_id, "pdf", code + ".pdf"), self._dir(test_id, "pdf", code + "-trascritto.pdf"),
                  self._dir(test_id, "testo", code + ".json")):
            if os.path.exists(p):
                os.remove(p)

    def pages(self, test_id, code):
        d = self._code_dir(test_id, code)
        return sorted(f for f in os.listdir(d) if f.endswith(".jpg"))

    def add_photo(self, test_id, code, data):
        meta = self.test(test_id)
        existing = self.pages(test_id, code)
        im = images.load_photo(data)
        first = not existing
        if first or meta.get("header_all"):
            im = images.blank_header(im, meta["header"])
        n = (int(existing[-1][:3]) + 1) if existing else 1
        name = "%03d.jpg" % n
        with open(self._code_dir(test_id, code, name), "wb") as f:
            f.write(images.to_jpeg(im))
        self._stale(test_id, code)
        return name

    def photo_path(self, test_id, code, name):
        if not re.match(r"^\d{3}\.jpg$", name or ""):
            raise KeyError(name)
        p = self._code_dir(test_id, code, name)
        if not os.path.isfile(p):
            raise KeyError(name)
        return p

    def delete_photo(self, test_id, code, name):
        os.remove(self.photo_path(test_id, code, name))
        self._stale(test_id, code)

    def blank_more(self, test_id, code, name, fraction):
        """Oscura una fascia più alta su una foto già salvata (non si può tornare indietro)."""
        from PIL import Image
        p = self.photo_path(test_id, code, name)
        im = images.blank_header(Image.open(p).convert("RGB"), fraction)
        with open(p, "wb") as f:
            f.write(images.to_jpeg(im))
        self._stale(test_id, code)

    def _stale(self, test_id, code):
        for name in (code + ".pdf", code + "-trascritto.pdf"):
            p = self._dir(test_id, "pdf", name)
            if os.path.exists(p):
                os.remove(p)

    # ---------- verifica in bianco (modello) ----------
    def template_names(self, test_id):
        d = self._dir(test_id, "modello")
        return sorted(f for f in os.listdir(d) if re.match(r"^\d{2}\.png$", f)) if os.path.isdir(d) else []

    def set_template(self, test_id, pngs):
        self.test(test_id)
        d = self._dir(test_id, "modello")
        if os.path.isdir(d):
            shutil.rmtree(d)
        os.makedirs(d)
        for i, data in enumerate(pngs, 1):
            with open(os.path.join(d, "%02d.png" % i), "wb") as f:
                f.write(data)
        return self.template_names(test_id)

    def add_template_page(self, test_id, png):
        names = self.template_names(test_id)
        os.makedirs(self._dir(test_id, "modello"), exist_ok=True)
        name = "%02d.png" % (len(names) + 1)
        with open(self._dir(test_id, "modello", name), "wb") as f:
            f.write(png)
        return self.template_names(test_id)

    def template_pages(self, test_id):
        from PIL import Image
        out = []
        for n in self.template_names(test_id):
            with Image.open(self._dir(test_id, "modello", n)) as im:
                out.append(im.convert("RGB"))
        return out

    def template_path(self, test_id, name):
        if name not in self.template_names(test_id):
            raise KeyError(name)
        return self._dir(test_id, "modello", name)

    def add_aligned(self, test_id, code, jpeg, tpl_index):
        """Pagina già allineata al modello e già oscurata nella zona del nome."""
        existing = self.pages(test_id, code)
        n = (int(existing[-1][:3]) + 1) if existing else 1
        name = "%03d.jpg" % n
        with open(self._code_dir(test_id, code, name), "wb") as f:
            f.write(jpeg)
        t = self.transcript(test_id, code)
        t.setdefault("tpl", {})[name] = int(tpl_index)
        self.save_transcript(test_id, code, {"tpl": t["tpl"]})
        self._stale(test_id, code)
        return name

    def typed_pdf_path(self, test_id, code):
        if code not in self.codes(test_id):
            raise KeyError(code)
        p = self._dir(test_id, "pdf", code + "-trascritto.pdf")
        return p if os.path.isfile(p) else None

    def save_pdf(self, test_id, code, data, typed=False):
        os.makedirs(self._dir(test_id, "pdf"), exist_ok=True)
        path = self._dir(test_id, "pdf", code + ("-trascritto.pdf" if typed else ".pdf"))
        with open(path, "wb") as f:
            f.write(data)
        return path

    def build_pdf(self, test_id, code):
        from PIL import Image
        pages = [Image.open(self.photo_path(test_id, code, n)).convert("RGB") for n in self.pages(test_id, code)]
        data = images.build_pdf(pages, code, self.test(test_id)["label"])
        os.makedirs(self._dir(test_id, "pdf"), exist_ok=True)
        path = self._dir(test_id, "pdf", code + ".pdf")
        with open(path, "wb") as f:
            f.write(data)
        return path

    def pdf_path(self, test_id, code):
        if code not in self.codes(test_id):
            raise KeyError(code)
        p = self._dir(test_id, "pdf", code + ".pdf")
        return p if os.path.isfile(p) else None

    # ---------- trascrizioni ----------
    def transcript(self, test_id, code):
        self._code_dir(test_id, code)
        t = self._read(self._dir(test_id, "testo", code + ".json")) or {}
        t.setdefault("pages", {})
        t.setdefault("answers", {})
        t.setdefault("confirmed", False)
        return t

    def save_transcript(self, test_id, code, data):
        self._code_dir(test_id, code)
        t = self.transcript(test_id, code)
        for k in ("pages", "answers", "confirmed", "regions", "tpl"):
            if k in data:
                t[k] = data[k]
        os.makedirs(self._dir(test_id, "testo"), exist_ok=True)
        self._write(self._dir(test_id, "testo", code + ".json"), t)
        return t

    def students(self, test_id):
        out = []
        for c in self.codes(test_id):
            t = self.transcript(test_id, c)
            out.append({"code": c, "pages": self.pages(test_id, c), "pdf": bool(self.pdf_path(test_id, c)),
                        "typed_pdf": bool(self.typed_pdf_path(test_id, c)), "regions": sum(len(v) for v in t.get("regions", {}).values()),
                        "transcribed": any((v or "").strip() for v in t["pages"].values()), "confirmed": bool(t["confirmed"])})
        return out

    # ---------- file ----------
    @staticmethod
    def _read(path):
        try:
            with open(path, encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            return None

    @staticmethod
    def _write(path, data):
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        os.replace(tmp, path)
