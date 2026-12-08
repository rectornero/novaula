"""Avvio:  python -m verifiche_ocr --cartella "C:\\Users\\...\\Scuola\\verifiche-ocr"

Opzioni:
  --cartella PERCORSO     dove tenere le verifiche (solo locale, non sincronizzata)
  --porta N               porta locale (predefinita 8765)
  --modello PERCORSO      cartella del modello TrOCR già scaricato (facoltativo)
  --no-browser            non aprire il browser da solo
  --controlla-rete        prova che la rete esterna è bloccata ed esce
"""
import argparse
import os
import sys

from . import offline


def main(argv=None):
    p = argparse.ArgumentParser(prog="verifiche_ocr", description="Verifiche scritte a mano: foto → PDF per codice → testo, tutto offline.")
    p.add_argument("--cartella", default=os.environ.get("VERIFICHE_OCR_CARTELLA", os.path.join(os.path.expanduser("~"), "verifiche-ocr")))
    p.add_argument("--porta", type=int, default=8765)
    p.add_argument("--modello", default=os.environ.get("VERIFICHE_OCR_MODELLO", ""))
    p.add_argument("--no-browser", action="store_true")
    p.add_argument("--consenti-sincronizzata", action="store_true", help=argparse.SUPPRESS)
    p.add_argument("--controlla-rete", action="store_true")
    a = p.parse_args(argv)
    if a.controlla_rete:
        offline.lock()
        import socket
        try:
            socket.create_connection(("example.org", 443), timeout=3)
        except offline.OfflineError as e:
            print("OK, rete esterna bloccata: %s" % e)
            return 0
        print("ATTENZIONE: la connessione è riuscita, la rete NON è bloccata.")
        return 1
    from .server import serve
    try:
        serve(a.cartella, a.porta, a.modello or None, a.consenti_sincronizzata, not a.no_browser)
    except ValueError as e:
        print(e)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
