"""Verifica in bianco, divisione della pila per studente, nome → codice, PDF trascritto.
Solo scrittura SINTETICA e nomi inventati."""
import io
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import sintetico as S  # noqa: E402
from verifiche_ocr import engines, images, lotto, names, template  # noqa: E402
from verifiche_ocr.store import Store  # noqa: E402

FAKE_NAMES = [("Mario Finto", "K7Q2"), ("Anna Prova", "M3X9")]


class ReadsNames:
    """Motore finto: per la zona del nome restituisce il nome inventato dello studente di turno."""
    name = "simulato"

    def __init__(self):
        self.queue = [n for n, _ in FAKE_NAMES]

    def read_lines(self, crops):
        if self.queue:
            return [self.queue.pop(0)] + ["" for _ in crops[1:]]
        return ["Testo letto " + engines.LOST for _ in crops]


def pages():
    p1 = S.modello(1, ["1) Che cos'e il diagramma di Gantt?", "2) Che cos'e il cammino critico?"])
    p2 = S.modello(2, ["3) A cosa serve la WBS?", "4) Che cos'e una milestone?"])
    return p1, p2


def stack(p1, p2):
    out = []
    for i, (nome, _) in enumerate(FAKE_NAMES):
        f1 = S.scrivi(p1.copy(), 320, 60, nome, seed=10 + i)
        S.scrivi(f1, 80, 290, "Mostra le attivita nel tempo\ncon barre", seed=20 + i, step=70)
        f2 = S.scrivi(p2.copy(), 80, 180, "Scompone il progetto", seed=30 + i, step=70)
        out += [S.foto(f1, angle=1.5, shift=(70, 80), seed=i), S.foto(f2, angle=-1, shift=(80, 70), seed=5 + i)]
    return out


class TestNames(unittest.TestCase):
    def test_parse_and_match(self):
        nl = names.NameList("nome;codice\nMario Finto;K7Q2\nAnna Prova;M3X9\n")
        self.assertEqual(nl.codes(), ["K7Q2", "M3X9"])
        self.assertEqual(nl.match("Finto Mario")[0], "K7Q2")
        self.assertEqual(nl.match("Ana Prva")[0], "M3X9")
        self.assertIsNone(nl.match("Xyz")[0])  # incerto: nessuna proposta, sceglie il docente

    def test_refuses_extra_data(self):
        with self.assertRaises(ValueError):
            names.NameList("nome;classe;codice\nMario Finto;5F;K7Q2\n")
        with self.assertRaises(ValueError):
            names.NameList("Mario Finto;12345\n")  # sembra un numero di registro
        with self.assertRaises(ValueError):
            names.NameList("Mario Finto;5F;2008;K7Q2\n")


class TestUnsure(unittest.TestCase):
    def test_marks(self):
        self.assertEqual(engines.mark_unsure([("Il", .9), (" diag", .9), ("ramma", .1), (" di", .2), (" Gantt", .9)]),
                         "Il " + engines.LOST + " Gantt")
        self.assertEqual(engines.mark_unsure([("x", .05)]), engines.LOST)


class TestTemplate(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.p1, cls.p2 = pages()
        cls.m = template.Matcher([cls.p1, cls.p2])

    def test_finds_sheet_and_page(self):
        f2 = S.scrivi(self.p2.copy(), 80, 180, "Scompone il progetto", seed=3, step=70)
        photo = S.foto(f2, angle=-2.5, scale=0.85, shift=(90, 60), seed=4, persp=0.02)
        self.assertIsNotNone(template.find_paper(photo))
        fit, aligned, cov = self.m.align(photo)
        self.assertEqual(fit.page, 1)
        self.assertGreater(cov, 0.93)
        blocks = template.blocks(template.lines(template.handwriting(aligned, self.p2)))
        self.assertEqual(len(blocks), 1)  # solo la risposta, niente stampa


class TestPipeline(unittest.TestCase):
    def test_split_match_save_and_no_names_left(self):
        p1, p2 = pages()
        with tempfile.TemporaryDirectory() as root:
            st = Store(root)
            t = st.create_test("Verifica GPOI", 4, 0.1)["id"]
            st.set_template(t, [template.to_png(p1), template.to_png(p2)])
            lo = lotto.Lotto(t)
            for im in stack(p1, p2):
                lo.photos.append(images.to_jpeg(im))
            nl = names.NameList("\n".join("%s;%s" % x for x in FAKE_NAMES))
            lotto.dividi(lo, st.template_pages(t), 0.1, ReadsNames(), nl)
            s = lotto.summary(lo, nl)
            self.assertEqual([g["pages"] for g in s["groups"]], [[0, 1], [0, 1]])
            self.assertEqual([g["proposal"] for g in s["groups"]], ["K7Q2", "M3X9"])
            self.assertTrue(all(g["has_name"] for g in s["groups"]))
            self.assertFalse(os.listdir(os.path.join(root, t, "fogli")))  # nulla su disco prima della conferma
            saved = lotto.conferma(lo, st, {0: "K7Q2", 1: "M3X9"}, 0.1)
            self.assertEqual(saved, ["K7Q2", "M3X9"])
            self.assertEqual(lo.groups, [])  # ritagli dei nomi dimenticati
            reader = ReadsNames()
            reader.queue = []
            tr = lotto.trascrivi(st, t, "K7Q2", reader)
            self.assertTrue(any(tr["regions"].values()))
            path = lotto.pdf_trascritto(st, t, "K7Q2")
            self.assertTrue(open(path, "rb").read().startswith(b"%PDF"))
            # Licensing, condizione 3: nessuna traccia dei nomi in nessun file della cartella
            for dirpath, _, files in os.walk(root):
                for f in files:
                    data = open(os.path.join(dirpath, f), "rb").read().lower()
                    for nome, _ in FAKE_NAMES:
                        for part in nome.lower().split():
                            self.assertNotIn(part.encode(), data, "%s contiene %s" % (f, part))
            # la zona del nome è nera sulla pagina salvata
            from PIL import Image
            with Image.open(st.photo_path(t, "K7Q2", "001.jpg")) as im:
                self.assertLess(sum(im.convert("L").crop((0, 0, im.width, 100)).getdata()) / (im.width * 100), 20)


if __name__ == "__main__":
    unittest.main()
