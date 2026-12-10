const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const res = {};
  for (const [n, w, h] of [['360', 360, 640], ['1366', 1366, 768]]) for (const lg of ['fr', 'en']) {
    const p = await (await nav.newContext({ viewport: { width: w, height: h } })).newPage(); const err = []; p.on('pageerror', (x) => err.push(String(x)));
    await p.goto(url); await p.evaluate((lg) => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 900, patates: 300, cumul: 400, clics: 30, objets: { 'OBJ-01': 2 }, tuto: 9, reglages: { langue: lg } })), lg); await p.reload(); await p.waitForTimeout(400);
    await p.click('#btn-aide-titre'); await p.waitForTimeout(300);
    const vis = () => p.$$eval('#aide-liste details', (l) => l.filter((d) => !d.hidden).length);
    const r = { total: await vis(), gloss: await p.$$eval('.glossaire dt', (l) => l.length) };
    await p.fill('#aide-recherche', lg === 'fr' ? 'synergie' : 'synergy'); await p.waitForTimeout(150); r.rech = await vis();
    await p.fill('#aide-recherche', 'zzzz'); await p.waitForTimeout(150); r.aucun = await p.isVisible('#aide-aucun');
    await p.fill('#aide-recherche', ''); await p.waitForTimeout(150); r.retour = await vis();
    r.deb = await p.evaluate(() => { const d = document.querySelector('#dlg-aide'); const b = d.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1 && d.scrollWidth <= d.clientWidth + 1; });
    r.err = err; res[`${n}-${lg}`] = r; await p.close();
  }
  console.log(JSON.stringify(res)); await nav.close();
})();
