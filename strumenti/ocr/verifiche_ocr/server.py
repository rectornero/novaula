"""Piccolo server web SOLO per questo PC (127.0.0.1): l'interfaccia si apre nel browser,
ma niente esce dal computer. Ogni chiamata all'API porta un gettone casuale generato
all'avvio, così nessun altro sito aperto nel browser può usare lo strumento.
"""
import json
import os
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import threading

from . import answers, engines, lotto, names, offline, template
from .store import Store

MAX_UPLOAD = 25 * 1024 * 1024
UI = os.path.join(os.path.dirname(__file__), "ui.html")
STATIC = os.path.join(os.path.dirname(__file__), "static")
STATIC_FILES = {"logo.png", "logo-dark.png", "favicon.png"}  # marchio Artache (solo questi file)


class App:
    def __init__(self, store, model_dir=None):
        self.store = store
        self.model_dir = model_dir
        self.token = secrets.token_urlsafe(24)
        self._engines = {e.name: e for e in engines.all_engines(model_dir)}
        self.namelist = None  # elenco nome → codice: solo in memoria, mai su disco
        self.lotti = {}

    def lotto(self, lid):
        lo = self.lotti.get(lid)
        if lo is None:
            raise KeyError(lid)
        return lo

    def drop_lotto(self, lid):
        lo = self.lotti.pop(lid, None)
        if lo:
            lo.forget()

    def engine_list(self):
        out = []
        for e in self._engines.values():
            ok, why = e.available()
            out.append({"name": e.name, "label": e.label, "ok": ok, "why": why})
        return out

    def engine(self, name):
        e = self._engines.get(name)
        if not e:
            raise ValueError("Motore sconosciuto.")
        ok, why = e.available()
        if not ok:
            raise ValueError(why)
        return e


def make_handler(app, port):
    allowed_hosts = {"127.0.0.1:%d" % port, "localhost:%d" % port, "[::1]:%d" % port}

    class H(BaseHTTPRequestHandler):
        server_version = "verifiche-ocr"

        def log_message(self, fmt, *args):  # niente percorsi o codici nel terminale
            pass

        # ---------- risposte ----------
        def _send(self, code, body, ctype="application/json; charset=utf-8", extra=None):
            if isinstance(body, (dict, list)):
                body = json.dumps(body, ensure_ascii=False).encode("utf-8")
            elif isinstance(body, str):
                body = body.encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            # la pagina non può caricare né inviare nulla fuori da questo PC
            self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' blob:; style-src 'self' 'unsafe-inline'; "
                                                       "script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'")
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def _err(self, code, msg):
            self._send(code, {"error": msg})

        def _body(self):
            n = int(self.headers.get("Content-Length") or 0)
            if n > MAX_UPLOAD:
                raise ValueError("File troppo grande (massimo 25 MB).")
            return self.rfile.read(n) if n else b""

        def _json(self):
            raw = self._body()
            return json.loads(raw.decode("utf-8")) if raw else {}

        # ---------- controlli ----------
        def _guard(self, api, query_token=""):
            if self.headers.get("Host") not in allowed_hosts:
                self._err(403, "Accesso solo da questo PC.")
                return False
            # le immagini e i PDF si aprono anche da <img>/<a>: lì il gettone arriva nell'indirizzo (?g=)
            tok = self.headers.get("X-Gettone") or (query_token if self.command == "GET" else "")
            if api and not secrets.compare_digest(tok or "", app.token):
                self._err(403, "Gettone mancante: ricarica la pagina.")
                return False
            return True

        def do_GET(self):
            self._route("GET")

        def do_POST(self):
            self._route("POST")

        def do_PUT(self):
            self._route("PUT")

        def do_DELETE(self):
            self._route("DELETE")

        def _route(self, method):
            u = urlparse(self.path)
            parts = [p for p in u.path.split("/") if p]
            if method == "GET" and u.path in ("/", "/index.html"):
                if not self._guard(False):
                    return
                with open(UI, encoding="utf-8") as f:
                    html = f.read().replace("__GETTONE__", app.token)
                return self._send(200, html, "text/html; charset=utf-8")
            if method == "GET" and len(parts) == 2 and parts[0] == "static" and parts[1] in STATIC_FILES:
                if not self._guard(False):
                    return
                with open(os.path.join(STATIC, parts[1]), "rb") as f:
                    return self._send(200, f.read(), "image/png")
            q = parse_qs(u.query)
            if not parts or parts[0] != "api":
                return self._err(404, "Pagina non trovata.")
            if not self._guard(True, (q.get("g") or [""])[0]):
                return
            try:
                return self._api(method, parts[1:], q)
            except (KeyError, IndexError):
                return self._err(404, "Non trovato.")
            except (ValueError, offline.OfflineError) as e:
                return self._err(400, str(e))
            except Exception as e:  # noqa: BLE001
                return self._err(500, "Errore interno: %s" % type(e).__name__)

        # ---------- API ----------
        def _api(self, m, p, q):
            S = app.store
            if p == ["stato"] and m == "GET":
                return self._send(200, {"tests": S.tests(), "engines": app.engine_list(), "root": S.root,
                                        "offline": offline.is_locked(),
                                        "elenco": len(app.namelist.entries) if app.namelist else 0})
            if p == ["elenco"]:
                if m == "POST":
                    app.namelist = names.NameList(self._body().decode("utf-8-sig", errors="replace"))
                    return self._send(200, {"n": len(app.namelist.entries)})
                if m == "DELETE":
                    app.namelist = None
                    return self._send(200, {"ok": True})
            if p and p[0] == "lotti":
                return self._lotti(m, p[1:], q)
            if p == ["verifiche"] and m == "POST":
                d = self._json()
                return self._send(200, S.create_test(d.get("label"), d.get("questions", 5), d.get("header", 0.15), d.get("header_all", False)))
            if len(p) < 2 or p[0] != "verifiche":
                raise KeyError()
            t = p[1]
            if len(p) == 2:
                if m == "GET":
                    return self._send(200, {"test": S.test(t), "students": S.students(t), "template": S.template_names(t)})
                if m == "POST":
                    d = self._json()
                    return self._send(200, S.update_test(t, **{k: d.get(k) for k in ("label", "questions", "header", "header_all")}))
                if m == "DELETE":
                    S.delete_test(t)
                    return self._send(200, {"ok": True})
            if p[2:] == ["modello"]:
                if m == "PUT":
                    pages = template.load_template_pages(self._body())
                    pngs = [template.to_png(x) for x in pages]
                    if (q.get("aggiungi") or [""])[0] == "1":
                        for png in pngs:
                            names_ = S.add_template_page(t, png)
                    else:
                        names_ = S.set_template(t, pngs)
                    return self._send(200, {"pages": names_})
                if m == "DELETE":
                    return self._send(200, {"pages": S.set_template(t, [])})
            if len(p) == 4 and p[2] == "modello" and m == "GET":
                with open(S.template_path(t, p[3]), "rb") as f:
                    return self._send(200, f.read(), "image/png")
            if p[2:] == ["lotto"] and m == "POST":
                if not S.template_names(t):
                    raise ValueError("Carica prima la verifica in bianco.")
                lo = lotto.Lotto(t)
                app.lotti[lo.id] = lo
                return self._send(200, {"id": lo.id})
            if p[2:] == ["codici"] and m == "POST":
                return self._send(200, {"code": S.add_code(t, self._json().get("code") or None)})
            if p[2:] == ["domande"] and m == "GET":
                return self._questions(t)
            if len(p) < 3:
                raise KeyError()
            c = p[2]
            rest = p[3:]
            if not rest and m == "DELETE":
                S.delete_code(t, c)
                return self._send(200, {"ok": True})
            if rest == ["foto"] and m == "PUT":
                return self._send(200, {"name": S.add_photo(t, c, self._body())})
            if len(rest) == 2 and rest[0] == "foto":
                if m == "GET":
                    with open(S.photo_path(t, c, rest[1]), "rb") as f:
                        return self._send(200, f.read(), "image/jpeg")
                if m == "DELETE":
                    S.delete_photo(t, c, rest[1])
                    return self._send(200, {"ok": True})
                if m == "POST":
                    S.blank_more(t, c, rest[1], self._json().get("header", 0.2))
                    return self._send(200, {"ok": True})
            if rest == ["pdf"]:
                if m == "POST":
                    S.build_pdf(t, c)
                    S.log(t, "pdf creato")
                    return self._send(200, {"ok": True})
                if m == "GET":
                    path = S.pdf_path(t, c)
                    if not path:
                        raise KeyError()
                    with open(path, "rb") as f:
                        return self._send(200, f.read(), "application/pdf",
                                          {"Content-Disposition": 'attachment; filename="%s-%s.pdf"' % (t, c)})
            if rest == ["leggi"] and m == "POST":
                d = self._json()
                from PIL import Image
                im = Image.open(S.photo_path(t, c, d.get("page", ""))).convert("RGB")
                text = app.engine(d.get("engine", "manuale")).read_page(im)
                S.log(t, "lettura offline", n=1, mode=d.get("engine", ""))
                return self._send(200, {"text": text})
            if rest == ["testo"]:
                if m == "GET":
                    return self._send(200, S.transcript(t, c))
                if m == "POST":
                    return self._send(200, S.save_transcript(t, c, self._json()))
            if rest == ["trascrivi"] and m == "POST":
                eng = app.engine(self._json().get("engine", "manuale"))
                return self._send(200, lotto.trascrivi(S, t, c, eng))
            if rest == ["trascritto"]:
                if m == "POST":
                    lotto.pdf_trascritto(S, t, c)
                    S.log(t, "pdf trascritto creato")
                    return self._send(200, {"ok": True})
                if m == "GET":
                    path = S.typed_pdf_path(t, c)
                    if not path:
                        raise KeyError()
                    with open(path, "rb") as f:
                        return self._send(200, f.read(), "application/pdf",
                                          {"Content-Disposition": 'attachment; filename="%s-%s-trascritto.pdf"' % (t, c)})
            if len(rest) == 3 and rest[0] == "foto" and rest[2] == "ritaglio" and m == "GET":
                from PIL import Image
                from . import images, render
                box = [int(v) for v in (q.get("box") or [""])[0].split(",")]
                if len(box) != 4:
                    raise ValueError("Riquadro non valido.")
                with Image.open(S.photo_path(t, c, rest[1])) as im:
                    crop = render.thumb(im.convert("RGB"), box, 12)
                return self._send(200, images.to_jpeg(crop), "image/jpeg")
            if rest == ["dividi"] and m == "POST":
                tr = S.transcript(t, c)
                full = "\n".join(tr["pages"][k] for k in sorted(tr["pages"]))
                ans = answers.split_questions(full, S.test(t)["questions"])
                return self._send(200, S.save_transcript(t, c, {"answers": {str(k): v for k, v in ans.items()}}))
            raise KeyError()

        def _lotti(self, m, p, q):
            if not p:
                raise KeyError()
            lo = app.lotto(p[0])
            rest = p[1:]
            if not rest:
                if m == "GET":
                    return self._send(200, lotto.summary(lo, app.namelist))
                if m == "DELETE":
                    app.drop_lotto(lo.id)
                    return self._send(200, {"ok": True})
            if rest == ["foto"] and m == "PUT":
                if lo.done or lo.groups:
                    raise ValueError("Questa pila è già stata divisa.")
                data = self._body()
                if not data:
                    raise ValueError("Foto vuota.")
                lo.photos.append(data)
                return self._send(200, {"n": len(lo.photos)})
            if rest == ["dividi"] and m == "POST":
                if not lo.photos:
                    raise ValueError("Nessuna foto nella pila.")
                eng = app.engine(self._json().get("engine", "manuale"))
                meta = app.store.test(lo.test_id)
                tpls = app.store.template_pages(lo.test_id)

                def run():
                    try:
                        lotto.dividi(lo, tpls, meta["header"], eng, app.namelist)
                    except Exception as e:  # noqa: BLE001  (nessun dettaglio: potrebbe contenere testo letto)
                        lo.error = "Errore durante la divisione (%s)." % type(e).__name__
                        lo.done = True
                threading.Thread(target=run, daemon=True).start()
                return self._send(200, {"ok": True})
            if len(rest) == 2 and rest[0] == "nome" and m == "GET":
                g = lo.groups[int(rest[1])]
                if not g.get("name_jpeg"):
                    raise KeyError()
                return self._send(200, g["name_jpeg"], "image/jpeg")
            if len(rest) == 3 and rest[0] == "pagina" and m == "GET":
                return self._send(200, lo.groups[int(rest[1])]["pages"][int(rest[2])][1], "image/jpeg")
            if rest == ["conferma"] and m == "POST":
                if not lo.done:
                    raise ValueError("La divisione non è ancora finita.")
                choices = {int(k): v for k, v in (self._json().get("choices") or {}).items() if v}
                meta = app.store.test(lo.test_id)
                saved = lotto.conferma(lo, app.store, choices, meta["header"])
                app.drop_lotto(lo.id)
                return self._send(200, {"saved": saved})
            raise KeyError()

        def _questions(self, t):
            """Risposte per domanda, mescolate e senza codici: solo quelle confermate dal docente."""
            S = app.store
            meta = S.test(t)
            confirmed = {}
            for c in S.codes(t):
                tr = S.transcript(t, c)
                if tr["confirmed"]:
                    confirmed[c] = {int(k): v for k, v in tr["answers"].items()}
            groups = answers.by_question(confirmed, meta["questions"])
            out = []
            for qn, items in groups.items():
                out.append({"q": qn, "answers": [{"text": x, "flags": answers.flags(x)} for x in items]})
            S.log(t, "vista per domanda", n=len(confirmed), mode="locale")
            return self._send(200, {"questions": out, "confirmed": len(confirmed), "total": len(S.codes(t))})

    return H


def serve(root, port=8765, model_dir=None, allow_synced=False, open_browser=True):
    offline.lock()
    app = App(Store(root, allow_synced=allow_synced), model_dir)
    httpd = ThreadingHTTPServer(("127.0.0.1", port), make_handler(app, port))
    url = "http://127.0.0.1:%d/" % port
    print("Verifiche OCR: %s  (rete esterna bloccata; Ctrl+C per chiudere)" % url)
    if open_browser:
        import webbrowser
        try:
            webbrowser.open(url)
        except Exception:  # noqa: BLE001
            pass
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
    return app

