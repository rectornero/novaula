"""Elenco di conversione nome → codice, SOLO in memoria.

Il docente sceglie il file a ogni sessione (un CSV in una cartella non sincronizzata, fuori
dalla cartella dello strumento). Lo strumento non lo copia, non lo salva e non scrive i nomi
da nessuna parte: né su disco, né nel registro, né nei PDF. Il nome letto dalla foto serve
solo a proporre il codice; il docente conferma sempre, e se la lettura è incerta sceglie lui.

Formato: una riga per studente, «nome e cognome» e codice, separati da virgola, punto e
virgola o tabulazione (anche «cognome; nome; codice»). Nient'altro: niente classe, data di
nascita, numero del registro o note.
"""
import csv
import difflib
import io
import re
import unicodedata

from . import codes

FORBIDDEN = re.compile(r"class|nasc|registro|matric|data|nota|note|email|telefono|indirizzo|cf\b|codice fiscale", re.I)
SURE = 0.78    # somiglianza minima per proporre un codice
MARGIN = 0.12  # distacco minimo dal secondo candidato


def norm(s):
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    return " ".join(w for w in re.sub(r"[^a-z' ]+", " ", s).split() if len(w) > 1)


class NameList:
    def __init__(self, text):
        text = (text or "").lstrip("﻿")
        if not text.strip():
            raise ValueError("Il file dell'elenco è vuoto.")
        try:
            dialect = csv.Sniffer().sniff(text[:2000], delimiters=",;\t")
        except csv.Error:
            dialect = csv.excel
        rows = [[c.strip() for c in r if c.strip()] for r in csv.reader(io.StringIO(text), dialect)]
        rows = [r for r in rows if r]
        if rows and FORBIDDEN.search(" ".join(rows[0])):
            raise ValueError("L'elenco deve avere solo nome e codice: togli le colonne con classe, date, registro o note.")
        if rows and re.search(r"nome|cognome|codice|id\b", " ".join(rows[0]), re.I):
            rows = rows[1:]  # riga di intestazione
        self.entries = []
        seen = set()
        for i, r in enumerate(rows, 1):
            if len(r) < 2 or len(r) > 3:
                raise ValueError("Riga %d: servono solo nome e codice (al massimo cognome, nome, codice)." % i)
            code = codes.check_code(r[-1], seen)
            seen.add(code)
            name = " ".join(r[:-1])
            if not norm(name):
                raise ValueError("Riga %d: manca il nome." % i)
            self.entries.append((name, code))
        if not self.entries:
            raise ValueError("Nell'elenco non c'è nessuno studente.")

    def codes(self):
        return [c for _, c in self.entries]

    def options(self):
        """Per il menu di scelta (solo sullo schermo del docente), in ordine alfabetico."""
        return [{"name": n, "code": c} for n, c in sorted(self.entries, key=lambda e: norm(e[0]))]

    def match(self, read_text):
        """Testo letto nella zona del nome → (codice proposto o None, punteggio)."""
        got = norm(read_text)
        if not got:
            return None, 0.0
        scored = sorted(((score(got, norm(n)), c) for n, c in self.entries), reverse=True)
        best = scored[0]
        second = scored[1][0] if len(scored) > 1 else 0.0
        if best[0] >= SURE and best[0] - second >= MARGIN:
            return best[1], best[0]
        return None, best[0]


def score(got, name):
    """Somiglianza fra il testo letto e un nome dell'elenco, a prescindere dall'ordine nome/cognome."""
    a, b = got.split(), name.split()
    if not a or not b:
        return 0.0
    whole = max(difflib.SequenceMatcher(None, " ".join(a), " ".join(b)).ratio(),
                difflib.SequenceMatcher(None, " ".join(sorted(a)), " ".join(sorted(b))).ratio())
    # ogni parola del nome ritrovata (anche con qualche lettera sbagliata) fra le parole lette
    per_word = sum(max(difflib.SequenceMatcher(None, w, x).ratio() for x in a) for w in b) / len(b)
    return max(whole, per_word * 0.98)
