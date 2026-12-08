"""Dal testo corretto alle risposte per domanda, mescolate, senza codice; e segnalazione
delle parole che potrebbero identificare qualcuno (le controlla il docente)."""
import random
import re

# «1)», «1.», «1 -», «D1», «Es. 1», «Esercizio 1», «Domanda 1» all'inizio di una riga
_Q = re.compile(r"^\s*(?:(?:d|es\.?|esercizio|domanda|q)\s*)?(\d{1,2})\s*(?:[).:\-]|\s)\s*", re.I)


def split_questions(text, n_questions):
    """Divide il testo in n risposte guardando i numeri all'inizio delle righe.
    Il testo prima del primo numero va nella domanda 1. Righe di numeri fuori intervallo restano dove sono."""
    out = {i: [] for i in range(1, n_questions + 1)}
    cur = 1
    for line in (text or "").splitlines():
        m = _Q.match(line)
        if m and 1 <= int(m.group(1)) <= n_questions:
            cur = int(m.group(1))
            line = line[m.end():]
        out[cur].append(line)
    return {i: "\n".join(v).strip() for i, v in out.items()}


_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_LONGNUM = re.compile(r"\b\d{6,}\b")
_WORD = re.compile(r"[A-ZÀ-Ý][a-zà-ÿ']+")
# parole con la maiuscola che di solito non sono nomi di persona (termini delle materie)
COMMON = {
    "Gantt", "Pert", "Cpm", "Wbs", "Project", "Charter", "Excel", "Calc", "Linux", "Windows", "Cpu", "Ram",
    "Fcfs", "Sjf", "Round", "Robin", "Italia", "Internet", "Web", "Google", "Il", "La", "Lo", "Le", "Gli",
    "Un", "Una", "Uno", "In", "Per", "Con", "Se", "Ma", "Quando", "Poi", "Nel", "Nella", "Questo", "Questa",
    "Si", "Non", "E", "Ogni", "Il", "Dopo", "Prima", "Perché", "Quindi", "Infatti", "Inoltre",
}


def flags(text):
    """Elenco di (inizio, fine, motivo) da far confermare al docente."""
    found = []
    for m in _EMAIL.finditer(text):
        found.append((m.start(), m.end(), "email"))
    for m in _LONGNUM.finditer(text):
        found.append((m.start(), m.end(), "numero lungo"))
    for m in _WORD.finditer(text):
        w = m.group(0)
        if w in COMMON:
            continue
        before = text[:m.start()].rstrip()
        if before == "" or before[-1] in ".!?:\n":
            continue  # maiuscola d'inizio frase
        if any(a <= m.start() < b for a, b, _ in found):
            continue
        found.append((m.start(), m.end(), "parola con la maiuscola"))
    return sorted(found)


def by_question(transcripts, n_questions, seed=None):
    """transcripts: {codice: {domanda: testo}} → {domanda: [testi mescolati]} senza codici."""
    rnd = random.Random(seed)
    out = {}
    for q in range(1, n_questions + 1):
        items = [t.get(q, "") or t.get(str(q), "") for t in transcripts.values()]
        items = [x for x in items if x and x.strip()]
        rnd.shuffle(items)
        out[q] = items
    return out
