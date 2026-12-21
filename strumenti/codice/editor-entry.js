// Sorgente del bundle sito/vendor/codemirror.js (CodeMirror 6, MIT).
// Ricostruire con: node strumenti/codice/build.mjs
import { EditorView, keymap } from "@codemirror/view";
import { EditorState, Compartment } from "@codemirror/state";
import { basicSetup } from "codemirror";
import { indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { cpp } from "@codemirror/lang-cpp";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { indentUnit } from "@codemirror/language";
import { oneDark } from "@codemirror/theme-one-dark";

const linguaggi = { python, c: cpp, html, css, javascript };

const frasi = EditorState.phrases.of({
  "Find": "Trova", "Replace": "Sostituisci", "next": "successivo", "previous": "precedente",
  "all": "tutti", "match case": "maiuscole", "by word": "parola intera", "regexp": "regexp",
  "replace": "sostituisci", "replace all": "sostituisci tutti", "close": "chiudi",
  "Go to line": "Vai alla riga", "go": "vai", "Folded lines": "Righe piegate",
  "Unfolded lines": "Righe aperte", "Fold line": "Piega riga", "Unfold line": "Apri riga"
});

export function creaEditor(parent, testo, lingua, onChange) {
  const lang = new Compartment();
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: testo,
      extensions: [
        basicSetup, keymap.of([indentWithTab]), indentUnit.of("    "), frasi,
        lang.of(linguaggi[lingua] ? linguaggi[lingua]() : []),
        EditorView.lineWrapping,
        (typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches) ? oneDark : [],
        EditorView.updateListener.of(u => { if (u.docChanged && onChange) onChange(); })
      ]
    })
  });
  return {
    view,
    get: () => view.state.doc.toString(),
    set: (t) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: t } }),
    lingua: (l) => view.dispatch({ effects: lang.reconfigure(linguaggi[l] ? linguaggi[l]() : []) }),
    focus: () => view.focus()
  };
}
