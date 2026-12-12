// node strumenti/telefono/controlla.js [slug ...]
// Controlla le lezioni da telefono (sito/contenuti/telefono/<slug>.html + <slug>-esercizi.html).
// Senza argomenti controlla tutte le pagine presenti. Esce con codice 1 se trova problemi.
// Controlli: pagina larga 360 px senza scorrimento orizzontale, nessun errore in console, link interni
// esistenti, nessun link esterno, ancore dell'indice, quiz/select/classifica/ordina coerenti, ogni
// esercizio verificabile risolvibile premendo «Soluzione» e poi «Controlla».
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../../sito/contenuti/telefono');
const sito = path.join(__dirname, '../../sito');

const args = process.argv.slice(2);
const slugs = args.length ? args : fs.readdirSync(dir).filter(f => f.endsWith('.html') && !f.endsWith('-esercizi.html')).map(f => f.replace(/\.html$/, '')).sort();

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 });
  let problemi = 0;
  const dì = (f, m) => { problemi++; console.log(`✗ ${f}: ${m}`); };
  for (const slug of slugs) {
    for (const f of [slug + '.html', slug + '-esercizi.html']) {
      const file = path.join(dir, f);
      if (!fs.existsSync(file)) { dì(f, 'file mancante'); continue; }
      const html = fs.readFileSync(file, 'utf8');
      // link
      // il codice mostrato come testo (pre, code) non conta come link
      const vivo = html.replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<code[\s\S]*?<\/code>/g, '');
      for (const m of vivo.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const u = m[1];
        if (/^(https?:)?\/\//.test(u)) { dì(f, 'link esterno ' + u); continue; }
        if (u.startsWith('#') || u.startsWith('mailto:')) continue;
        const t = path.resolve(dir, u.split('#')[0].split('?')[0]);
        if (!t.startsWith(sito) || !fs.existsSync(t)) dì(f, 'link rotto ' + u);
      }
      if (/data-azione="tema"/.test(html) === false) dì(f, 'barra senza il pulsante del tema (copia la barra del modello)');
      const p = await ctx.newPage();
      const errori = [];
      p.on('pageerror', e => errori.push(e.message));
      p.on('console', m => { if (m.type() === 'error') errori.push(m.text()); });
      await p.goto('file://' + file);
      await p.waitForTimeout(120);
      errori.forEach(e => dì(f, 'errore JS: ' + e));
      const r = await p.evaluate(() => {
        const out = [];
        const W = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > W + 1) out.push('la pagina scorre in orizzontale (' + document.documentElement.scrollWidth + ' px su ' + W + ')');
        document.querySelectorAll('main *').forEach(el => {
          if (el.closest('pre') || el.closest('.tabella-scorre') || el.closest('svg')) return;
          const rc = el.getBoundingClientRect();
          if (rc.width && rc.right > W + 1 && getComputedStyle(el).position !== 'fixed') out.push('esce dallo schermo: <' + el.tagName.toLowerCase() + ' class="' + el.className + '"> ' + (el.textContent || '').trim().slice(0, 40));
        });
        document.querySelectorAll('a[href^="#"]').forEach(a => { const id = a.getAttribute('href').slice(1); if (id && !document.getElementById(id)) out.push('ancora mancante #' + id); });
        const ids = {}; document.querySelectorAll('[id]').forEach(e => { if (ids[e.id]) out.push('id doppio ' + e.id); ids[e.id] = 1; });
        document.querySelectorAll('.quiz[data-giusta]').forEach(q => {
          const n = q.querySelectorAll('.opz button').length, g = +q.getAttribute('data-giusta');
          if (!(g >= 0 && g < n)) out.push('quiz con data-giusta fuori dalle opzioni: ' + (q.querySelector('.q') || {}).textContent);
        });
        document.querySelectorAll('select[data-giusta]').forEach(s => {
          const opts = [...s.options].map(o => o.value.trim().toLowerCase());
          s.getAttribute('data-giusta').split('|').forEach(g => { if (!opts.includes(g.trim().toLowerCase())) out.push('select: la risposta «' + g + '» non è tra le opzioni'); });
        });
        document.querySelectorAll('.classifica').forEach(ul => {
          const n = (ul.getAttribute('data-scelte') || '').split('|').length;
          ul.querySelectorAll('li').forEach(li => { const g = +li.getAttribute('data-giusta'); if (!(g >= 0 && g < n)) out.push('classifica: data-giusta fuori dalle scelte'); });
        });
        document.querySelectorAll('ol.ordina').forEach(ol => {
          const n = ol.querySelectorAll(':scope > li').length;
          const m = (ol.getAttribute('data-mescola') || '').split(',').map(Number).sort((a, b) => a - b);
          if (m.length !== n || m.some((x, i) => x !== i)) out.push('ordina: data-mescola non è una permutazione di 0..' + (n - 1));
        });
        document.querySelectorAll('.es[data-es]').forEach(s => {
          if (!s.querySelector('.quiz, select[data-giusta], input[data-giusta], .classifica, ol.ordina')) out.push('esercizio ' + s.id + ' ha data-es ma niente da controllare (usa data-es-aperto)');
        });
        document.querySelectorAll('details.prova, details.sol').forEach(d => { if (!d.querySelector('.r, div')) out.push('soluzione vuota'); });
        return out;
      });
      r.forEach(m => dì(f, m));
      if (f.endsWith('-esercizi.html')) {
        // ogni esercizio verificabile si risolve con la sua soluzione
        const ko = await p.evaluate(() => {
          const out = [];
          document.querySelectorAll('.es[data-es]').forEach(s => {
            const bt = [...s.querySelectorAll('.azioni button')];
            const sol = bt.find(x => /soluzione/i.test(x.textContent)), con = bt.find(x => /controlla/i.test(x.textContent));
            if (!s.querySelector('select[data-giusta], input[data-giusta], .classifica, ol.ordina')) {
              // solo quiz a tocco: si tocca la risposta giusta e deve diventare verde
              s.querySelectorAll('.quiz[data-giusta]').forEach(q => { const b = q.querySelectorAll('.opz button')[+q.getAttribute('data-giusta')]; if (b) b.click(); });
              if (s.querySelectorAll('.sbagliata').length) out.push(s.id + ': un quiz segna sbagliata la risposta giusta');
              return;
            }
            if (!sol || !con) { out.push(s.id + ': pulsanti mancanti'); return; }
            sol.click();
            const sbagliate = s.querySelectorAll('.sbagliata').length;
            if (sbagliate) out.push(s.id + ': con la soluzione restano ' + sbagliate + ' risposte segnate sbagliate');
          });
          return out;
        });
        ko.forEach(m => dì(f, m));
      }
      await p.close();
    }
  }
  console.log(problemi ? `\n${problemi} problemi in ${slugs.length} lezioni` : `OK: ${slugs.length} lezioni senza problemi`);
  await b.close();
  process.exit(problemi ? 1 : 0);
})();
