// Boutons mini-jeux en icônes : taille, aria-label, image chargée, focus, mobile + PC.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
(async () => {
  const nav = await chromium.launch();
  for (const [nom, vp] of [['mobile', { width: 390, height: 844 }], ['PC', { width: 1366, height: 768 }]]) {
    const ctx = await nav.newContext({ viewport: vp }); const p = await ctx.newPage(); await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie'));  const err = [];
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    p.on('response', (r) => r.status() >= 400 && err.push('HTTP ' + r.status() + ' ' + r.url()));
    await p.addInitScript((s) => localStorage.setItem('patator.save.v1', JSON.stringify(s)),
      { v: 1, t: Date.now(), temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 1 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'], varietes: [] });
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    for (const id of ['#btn-planter', '#btn-eclair', '#btn-mildiou', '#btn-croisement']) {
      const b = p.locator(id);
      if (!(await b.isVisible())) { ok(`${nom} ${id} visible`, false); continue; }
      const bb = await b.boundingBox(); const al = await b.getAttribute('aria-label');
      const img = await b.evaluate((e) => { const i = e.querySelector('img'); const bg = getComputedStyle(e).backgroundImage; return i ? (i.complete && i.naturalWidth > 0 ? 'img' : 'img-cassée') : bg !== 'none' ? 'bg' : 'texte:' + e.textContent.trim(); });
      ok(`${nom} ${id} ≥44px, aria-label, icône`, bb.width >= 43.5 && bb.height >= 43.5 && !!al && img !== 'img-cassée', `${Math.round(bb.width)}x${Math.round(bb.height)} "${al}" ${img}`);
    }
    await p.focus('#btn-planter'); await p.keyboard.press('Tab');
    ok(`${nom} focus clavier passe au bouton suivant`, await p.evaluate(() => document.activeElement && document.activeElement.id !== 'btn-planter'));
    const deb = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(`${nom} pas de débord horizontal`, !deb);
    ok(`${nom} 0 erreur/404`, err.length === 0, err.join('|'));
    await ctx.close();
  }
  console.log(R.join('\n')); await nav.close();
})();
