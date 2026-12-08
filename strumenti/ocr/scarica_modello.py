"""UNICA operazione con la rete: scarica il modello TrOCR per la scrittura a mano in una cartella locale.
La lancia World Build durante l'installazione. Dopo, lo strumento lo usa solo da disco, con la rete bloccata.

    python scarica_modello.py "C:\\Users\\...\\Scuola\\verifiche-ocr\\_modello"
"""
import sys

MODEL = "microsoft/trocr-base-handwritten"  # licenza MIT


def main(dest):
    from transformers import TrOCRProcessor, VisionEncoderDecoderModel
    TrOCRProcessor.from_pretrained(MODEL).save_pretrained(dest)
    VisionEncoderDecoderModel.from_pretrained(MODEL).save_pretrained(dest)
    print("Modello salvato in", dest)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
