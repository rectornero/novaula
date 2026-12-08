"""Motori di riconoscimento della scrittura a mano. Tutti lavorano solo su questo PC.

- "manuale": non legge nulla; il docente trascrive (sempre disponibile).
- "trocr": TrOCR per la scrittura a mano (Microsoft, licenza MIT), una riga alla volta.
  Il modello si scarica UNA volta in una cartella locale (installazione di World Build);
  poi si carica con local_files_only=True e la rete bloccata (vedi offline.py).

Il riconoscimento è solo una bozza: il docente corregge sempre il testo accanto alla foto.
"""
import os

from . import segment


class ManualEngine:
    name = "manuale"
    label = "Nessun riconoscimento: trascrivo io"

    def available(self):
        return True, ""

    def read_page(self, im):
        return ""

    def read_lines(self, crops):
        return ["" for _ in crops]


class TrOCREngine:
    name = "trocr"
    label = "TrOCR scrittura a mano (offline)"

    def __init__(self, model_dir):
        self.model_dir = model_dir
        self._proc = self._model = None

    def available(self):
        if not self.model_dir or not os.path.isdir(self.model_dir):
            return False, "Modello non installato (cartella %s)." % (self.model_dir or "non impostata")
        try:
            import torch  # noqa: F401
            import transformers  # noqa: F401
        except ImportError:
            return False, "Mancano le librerie torch e transformers (le installa World Build)."
        return True, ""

    def _load(self):
        if self._model is None:
            from transformers import TrOCRProcessor, VisionEncoderDecoderModel
            self._proc = TrOCRProcessor.from_pretrained(self.model_dir, local_files_only=True)
            self._model = VisionEncoderDecoderModel.from_pretrained(self.model_dir, local_files_only=True)
            self._model.eval()

    def read_page(self, im):
        lines = segment.crop_lines(im, segment.find_lines(im))
        return "\n".join(t for t in self.read_lines(lines) if t)

    def read_lines(self, crops):
        """Una stringa per riga; dove il modello è insicuro scrive LOST al posto delle parole."""
        self._load()
        import torch
        out = []
        for row in crops:
            px = self._proc(images=segment.to_rgb(row), return_tensors="pt").pixel_values
            with torch.no_grad():
                g = self._model.generate(px, max_new_tokens=96, output_scores=True, return_dict_in_generate=True)
            scores = self._model.compute_transition_scores(g.sequences, g.scores, normalize_logits=True)[0]
            toks = g.sequences[0][1:]
            pieces = []
            for tid, sc in zip(toks.tolist(), scores.tolist()):
                if tid in self._proc.tokenizer.all_special_ids:
                    continue
                pieces.append((self._proc.tokenizer.convert_ids_to_tokens(tid), float(torch.tensor(sc).exp())))
            out.append(mark_unsure(pieces, self._proc.tokenizer.convert_tokens_to_string))
        return out


LOST = "[lost in translation]"
MIN_PROB = 0.35


def mark_unsure(pieces, join=None, min_prob=MIN_PROB):
    """pieces: [(token, probabilità)] → testo, con LOST al posto di ogni tratto di parole insicure.
    Si lavora per parole intere: se un pezzo di una parola è insicuro, è insicura la parola."""
    join = join or "".join
    words, cur = [], []
    for tok, p in pieces:
        if cur and (tok.startswith(" ") or tok.startswith("\u0120") or tok.startswith("\u2581")):
            words.append(cur)
            cur = []
        cur.append((tok, p))
    if cur:
        words.append(cur)
    if not words:
        return ""
    if sum(p for w in words for _, p in w) / sum(len(w) for w in words) < min_prob:
        return LOST  # riga quasi tutta illeggibile
    out, lost = [], False
    for w in words:
        if min(p for _, p in w) < min_prob:
            if not lost:
                out.append(" " + LOST)
            lost = True
        else:
            out.append(join([t for t, _ in w]))
            lost = False
    return "".join(out).strip()


def all_engines(model_dir=None):
    return [ManualEngine(), TrOCREngine(model_dir or os.environ.get("VERIFICHE_OCR_MODELLO", ""))]


def get(name, model_dir=None):
    for e in all_engines(model_dir):
        if e.name == name:
            return e
    raise ValueError("Motore sconosciuto: %s" % name)
