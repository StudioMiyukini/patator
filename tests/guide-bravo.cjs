const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(process.argv[2] || 'https://patator.miyukini.org');
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 1e5, cumul: 1e5, tuto: 3, clics: 30, objets: { 'OBJ-01': 5, 'OBJ-02': 1 }, ameliorations: ['UPG-01'], vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await p.waitForTimeout(400);
  const txt = () => p.evaluate(() => { const b = document.querySelector('#bulle'); return b.hidden ? null : b.textContent; });
  const r = { avant: await txt() };
  const btns = p.locator('button', { hasText: /Acheter ×1/ }); const n = await btns.count();
  await btns.nth(2).click(); await p.waitForTimeout(500);
  r.apres = await txt();
  await p.waitForTimeout(3000); r.t3s = await txt();
  await p.waitForTimeout(4500); r.t8s = await txt();
  await p.screenshot({ path: 'captures/ux5-bravo.png' });
  console.log(JSON.stringify(r)); await nav.close();
})();
