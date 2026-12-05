// Livraison I (T276) : saisons SAI-01..04 — bandeau bouton, détail, Aide, cycle, sans erreur.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const base = (o) => Object.assign({ v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 1, 'OBJ-04': 0, 'OBJ-05': 0 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'] }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  for (const [nom, vp] of [['390', { width: 390, height: 844 }], ['PC', { width: 1366, height: 768 }]]) {
    const noms = [];
    for (const temps of [10, 200, 380, 560, 730]) {
      const ctx = await nav.newContext({ viewport: vp });
      const p = await ctx.newPage();
      p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
      await p.addInitScript((s) => { localStorage.setItem('patator.save.v1', JSON.stringify(s)); }, base({ temps }));
      await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
      await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
      const t = (await p.textContent('#saison')) || '';
      const tag = await p.$eval('#saison', (b) => b.tagName);
      const nbToast0 = await p.$$eval('.toast, #toasts > *', (a) => a.length).catch(() => 0);
      await p.click('#saison'); await p.waitForTimeout(300);
      const toast = await p.evaluate(() => (document.querySelector('#toasts')?.innerText || document.body.innerText.slice(0, 0)));
      noms.push(t.trim());
      ok(`${nom} temps=${temps} : bouton saison «${t.trim()}», toast détail`, tag === 'BUTTON' && t.trim().length > 0 && toast.length > 5, toast.replace(/\n/g, ' | ').slice(0, 140));
      ok(`${nom} temps=${temps} : pas de débordement`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await ctx.close();
    }
    ok(`${nom} 4 saisons distinctes, cycle bouclé (t=730 = t=10)`, new Set(noms.slice(0, 4)).size === 4 && noms[4] === noms[0], JSON.stringify(noms));
  }
  // Aide
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  p.on('pageerror', (x) => err.push(String(x)));
  await p.addInitScript((s) => { localStorage.setItem('patator.save.v1', JSON.stringify(s)); }, base({}));
  await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-reglages'); await p.click('#r-aide'); await p.waitForTimeout(300); const txt = await p.textContent('#aide-liste');
  ok('Aide : section « Saisons de la ferme »', /Saisons de la ferme/i.test(txt), txt.length + ' car.');
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
