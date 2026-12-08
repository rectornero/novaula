import io
import json
import os
import shutil
import socket
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.dirname(__file__))

from PIL import Image  # noqa: E402

from verifiche_ocr import answers, codes, images, offline, segment  # noqa: E402
from verifiche_ocr.store import Store  # noqa: E402
import sintetico  # noqa: E402


def jpeg_with_exif(im, orientation=None):
    exif = Image.Exif()
    exif[0x010F] = "TelefonoFinto"  # Make
    exif[0x0132] = "2026:12:08 10:00:00"
    if orientation:
        exif[0x0112] = orientation
    exif.get_ifd(0x8825)[2] = (41.0, 54.0, 0.0)  # GPS latitude
    buf = io.BytesIO()
    im.save(buf, "JPEG", exif=exif)
    return buf.getvalue()


class TestOffline(unittest.TestCase):
    def test_blocks_external_allows_local(self):
        offline.lock()
        with self.assertRaises(offline.OfflineError):
            socket.create_connection(("example.org", 443), timeout=2)
        with self.assertRaises(offline.OfflineError):
            socket.getaddrinfo("huggingface.co", 443)
        with self.assertRaises(urllib.error.URLError) as cm:
            urllib.request.urlopen("https://example.org", timeout=2)
        self.assertIsInstance(cm.exception.reason, offline.OfflineError)
        srv = socket.socket()
        srv.bind(("127.0.0.1", 0))
        srv.listen(1)
        c = socket.create_connection(srv.getsockname(), timeout=2)
        c.close()
        srv.close()
        self.assertEqual(os.environ["HF_HUB_OFFLINE"], "1")


class TestCodes(unittest.TestCase):
    def test_random(self):
        seen = set()
        for _ in range(300):
            c = codes.new_code(seen)
            self.assertEqual(codes.check_code(c), c)
            self.assertNotIn(c, seen)
            seen.add(c)

    def test_rejects_register_numbers_and_initials(self):
        for bad in ["12", "0012", "ABCD", "MR", "K7 Q2", ""]:
            with self.assertRaises(ValueError):
                codes.check_code(bad)
        self.assertEqual(codes.check_code("k7q2"), "K7Q2")
        with self.assertRaises(ValueError):
            codes.check_code("K7Q2", ["K7Q2"])


class TestImages(unittest.TestCase):
    def test_exif_removed_and_rotated(self):
        im = Image.new("RGB", (400, 200), "white")
        out = images.load_photo(jpeg_with_exif(im, orientation=6))
        self.assertEqual(out.size, (200, 400))  # raddrizzata
        data = images.to_jpeg(out)
        self.assertEqual(len(Image.open(io.BytesIO(data)).getexif()), 0)
        self.assertNotIn(b"TelefonoFinto", data)

    def test_header_blanked(self):
        im = sintetico.page(sintetico.SAMPLE)
        b = images.blank_header(im, 0.12)
        h = int(round(im.height * 0.12))
        px = b.crop((0, 0, im.width, h)).getcolors(10)
        self.assertEqual(px, [(im.width * h, (0, 0, 0))])
        self.assertEqual(b.getpixel((10, h + 5)), im.getpixel((10, h + 5)))

    def test_pdf(self):
        pdf = images.build_pdf([sintetico.page(["1) a"]), sintetico.page(["2) b"], seed=2)], "K7Q2")
        self.assertTrue(pdf.startswith(b"%PDF"))
        self.assertNotIn(b"Studente Finto", pdf)


class TestSegment(unittest.TestCase):
    def test_lines_after_blanking(self):
        im = images.blank_header(sintetico.page(sintetico.SAMPLE), 0.12)
        lines = segment.find_lines(im)
        self.assertEqual(len(lines), len(sintetico.SAMPLE))
        self.assertTrue(all(y0 > im.height * 0.12 for y0, _ in lines))
        crops = segment.crop_lines(im, lines)
        self.assertTrue(all(c.width < im.width for c in crops))


class TestAnswers(unittest.TestCase):
    def test_split(self):
        text = "premessa\n1) uno\nancora uno\n2. due\nEs. 3 tre\n7) fuori\n"
        a = answers.split_questions(text, 3)
        self.assertEqual(a[1], "premessa\nuno\nancora uno")
        self.assertEqual(a[2], "due")
        self.assertEqual(a[3], "tre\n7) fuori")

    def test_flags(self):
        t = "Il progetto di Marco usa il Gantt. Scrivimi a mario.rossi@scuola.it o al 3331234567."
        kinds = [f[2] for f in answers.flags(t)]
        self.assertIn("email", kinds)
        self.assertIn("numero lungo", kinds)
        words = [t[a:b] for a, b, k in answers.flags(t) if k == "parola con la maiuscola"]
        self.assertEqual(words, ["Marco"])

    def test_by_question_has_no_codes(self):
        tr = {"K7Q2": {1: "a1", 2: "a2"}, "M3XR": {1: "b1", 2: ""}}
        out = answers.by_question(tr, 2, seed=3)
        self.assertEqual(sorted(out[1]), ["a1", "b1"])
        self.assertEqual(out[2], ["a2"])
        self.assertNotIn("K7Q2", json.dumps(out))


class TestStoreAndServer(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="vocr-")

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def test_synced_folder_refused(self):
        with self.assertRaises(ValueError):
            Store(os.path.join(self.dir, "OneDrive", "Scuola"))

    def test_full_flow_over_http(self):
        from verifiche_ocr import server
        offline.lock()
        app = server.App(Store(self.dir))
        httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), None)
        port = httpd.server_address[1]
        httpd.RequestHandlerClass = server.make_handler(app, port)
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        base = "http://127.0.0.1:%d" % port

        def call(method, path, body=None, raw=None, token=True, host=None):
            data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
            req = urllib.request.Request(base + path, data=data, method=method)
            if token:
                req.add_header("X-Gettone", app.token)
            if host:
                req.add_header("Host", host)
            try:
                with urllib.request.urlopen(req, timeout=5) as r:
                    return r.status, r.read()
            except urllib.error.HTTPError as e:
                return e.code, e.read()

        try:
            st, html = call("GET", "/", token=False)
            self.assertEqual(st, 200)
            self.assertIn(app.token.encode(), html)
            self.assertEqual(call("GET", "/", token=False, host="evil.example:%d" % port)[0], 403)
            self.assertEqual(call("GET", "/api/stato", token=False)[0], 403)

            st, b = call("POST", "/api/verifiche", {"label": "Prova sintetica", "questions": 3, "header": 0.12})
            t = json.loads(b)["id"]
            st, b = call("POST", "/api/verifiche/%s/codici" % t, {"code": "12"})
            self.assertEqual(st, 400)
            st, b = call("POST", "/api/verifiche/%s/codici" % t, {})
            code = json.loads(b)["code"]
            photo = jpeg_with_exif(sintetico.page(sintetico.SAMPLE))
            st, b = call("PUT", "/api/verifiche/%s/%s/foto" % (t, code), raw=photo)
            self.assertEqual(st, 200, b)
            name = json.loads(b)["name"]
            st, img = call("GET", "/api/verifiche/%s/%s/foto/%s?g=%s" % (t, code, name, app.token), token=False)
            self.assertEqual(st, 200)
            saved = Image.open(io.BytesIO(img))
            self.assertEqual(len(saved.getexif()), 0)
            self.assertEqual(saved.convert("RGB").getpixel((5, 5)), (0, 0, 0))
            self.assertEqual(call("GET", "/api/verifiche/%s/%s/foto/../../verifica.json" % (t, code))[0], 404)

            self.assertEqual(call("POST", "/api/verifiche/%s/%s/pdf" % (t, code))[0], 200)
            st, pdf = call("GET", "/api/verifiche/%s/%s/pdf" % (t, code))
            self.assertTrue(pdf.startswith(b"%PDF"))

            st, b = call("POST", "/api/verifiche/%s/%s/leggi" % (t, code), {"engine": "trocr", "page": name})
            self.assertEqual(st, 400)  # modello non installato: messaggio chiaro, nessun tentativo di rete
            call("POST", "/api/verifiche/%s/%s/testo" % (t, code), {"pages": {name: "\n".join(sintetico.SAMPLE)}})
            st, b = call("POST", "/api/verifiche/%s/%s/dividi" % (t, code))
            ans = json.loads(b)["answers"]
            self.assertTrue(ans["1"].startswith("Il diagramma"))
            st, b = call("GET", "/api/verifiche/%s/domande" % t)
            self.assertEqual(json.loads(b)["confirmed"], 0)  # non ancora confermato: non compare
            call("POST", "/api/verifiche/%s/%s/testo" % (t, code), {"confirmed": True})
            st, b = call("GET", "/api/verifiche/%s/domande" % t)
            d = json.loads(b)
            self.assertEqual(d["confirmed"], 1)
            self.assertNotIn(code, b.decode())

            log = open(os.path.join(self.dir, "registro.csv"), encoding="utf-8").read()
            self.assertNotIn("diagramma", log)
            self.assertNotIn(code, log)

            self.assertEqual(call("DELETE", "/api/verifiche/%s" % t)[0], 200)
            self.assertFalse(os.path.exists(os.path.join(self.dir, t)))
        finally:
            httpd.shutdown()
            httpd.server_close()


if __name__ == "__main__":
    unittest.main()
