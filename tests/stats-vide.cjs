const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(process.argv[2] || 'https://patator.miyukini.org');
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 50, cumul: 50, clics: 5, objets: { 'OBJ-01': 1 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-reglages'); await p.click('#r-stats'); await p.waitForTimeout(400);
  console.log(await p.evaluate(() => document.querySelector('#dlg-stats').innerText.replace(/\s+/g, ' ').slice(0, 500)));
  await p.screenshot({ path: 'captures/ux3-stats.png' }); await nav.close();
})();
