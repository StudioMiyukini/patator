const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(process.argv[2] || 'https://patator.miyukini.org');
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const nv = p.locator('button', { hasText: /Jouer|Nouvelle/ }); if (await nv.count()) await nv.first().click();
  const vis = () => p.evaluate(() => ['achats', 'ameliorations', 'succes'].map((o) => { const b = document.querySelector(`[data-onglet="${o}"]`); return b && !b.hidden && !!b.offsetParent; }));
  const r = { debut: await vis() };
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 20, cumul: 20, clics: 20, objets: { 'OBJ-01': 1 }, tuto: 9, vus: [] })));
  await p.goto(p.url()); await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 20, cumul: 20, clics: 20, objets: { 'OBJ-01': 1 }, tuto: 9, vus: [] })));
  await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.waitForTimeout(500); r.apresProducteur = await vis();
  console.log(JSON.stringify(r)); await nav.close();
})();
