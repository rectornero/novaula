// node strumenti/percorso/stretti.js [file-esercizi.html ...]  -> elenca le slide degli esercizi troppo piene (contenuto che sfora la slide o testo tagliato).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = '/home/user/novaula/sito/contenuti/percorso';
  const files = process.argv[2] ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => f.endsWith('-esercizi.html')).sort();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.addInitScript(() => { try { localStorage.setItem('novaula-lettura', '0'); } catch (e) {} });
  const out = [];
  for (const f of files) {
    await p.goto('file://' + path.join(dir, f));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    const r = await p.evaluate(() => {
      const res = [];
      const slides = [...document.querySelectorAll('section.slide')];
      slides.forEach((s, i) => {
        slides.forEach(x => x.classList.toggle('on', x === s));
        const cs = getComputedStyle(s);
        const padB = parseFloat(cs.paddingBottom), H = s.clientHeight, W = s.clientWidth;
        const rs = s.getBoundingClientRect(); const k = rs.height / s.offsetHeight;
        let bottom = 0, right = 0;
        s.querySelectorAll('*').forEach(el => {
          if (el.closest('aside.notes') || el.closest('.timer') || el.closest('.foot') || el.closest('.lab-tag') || el.closest('.es-link') || getComputedStyle(el).position === 'absolute') return;
          const st = getComputedStyle(el); if (st.position === 'fixed' || st.display === 'none' || st.visibility === 'hidden') return;
          const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
          bottom = Math.max(bottom, (r.bottom - rs.top) / k); right = Math.max(right, (r.right - rs.left) / k);
        });
        const clipped = [...s.querySelectorAll('pre,table,td,p,li,div,dd,dt,span')].filter(el => !el.closest('aside.notes') && el.scrollWidth > el.clientWidth + 4 && getComputedStyle(el).overflowX !== 'visible').length;
        const fill = bottom / (H - padB);
        if (fill > 0.98 || right > W - 40 || clipped) res.push({ i: i + 1, fill: +fill.toFixed(2), right: Math.round(right), W, clipped, h: (s.querySelector('h2') || {}).textContent });
      });
      return res;
    });
    r.forEach(x => out.push({ f, ...x }));
  }
  console.log(JSON.stringify(out, null, 0).replace(/\},\{/g, '},\n{'));
  console.error('slides flagged:', out.length, 'decks:', new Set(out.map(o => o.f)).size, 'of', files.length);
  await b.close();
})();
