"""Codici casuali al posto dei nomi.

Un codice è di 4 caratteri presi da un alfabeto senza simboli che si confondono
a mano (niente 0/O, 1/I/L, 5/S, 2/Z, 8/B). Non deve mai essere il numero del registro,
le iniziali o il posto in classe: lo strumento rifiuta i codici che lo sembrano.
"""
import re
import secrets

ALPHABET = "ACDEFGHJKMNPQRTUVWXY34679"
LENGTH = 4
_VALID = re.compile(r"^[A-Z0-9]{4,8}$")


def new_code(existing=()):
    taken = {c.upper() for c in existing}
    while True:
        code = "".join(secrets.choice(ALPHABET) for _ in range(LENGTH))
        # almeno una lettera e una cifra: non sembra né un numero né delle iniziali
        if any(c.isdigit() for c in code) and any(c.isalpha() for c in code) and code not in taken:
            return code


def check_code(code, existing=()):
    """Restituisce il codice normalizzato oppure alza ValueError con il motivo (in italiano)."""
    c = (code or "").strip().upper()
    if not _VALID.match(c):
        raise ValueError("Il codice deve avere da 4 a 8 lettere o cifre, senza spazi.")
    if c.isdigit():
        raise ValueError("Solo cifre sembra il numero del registro: usa un codice casuale con lettere e cifre (per esempio K7Q2).")
    if c.isalpha():
        raise ValueError("Solo lettere può sembrare un nome o delle iniziali: aggiungi almeno una cifra (per esempio K7Q2).")
    if c in {x.upper() for x in existing}:
        raise ValueError("Questo codice c'è già in questa verifica.")
    return c
