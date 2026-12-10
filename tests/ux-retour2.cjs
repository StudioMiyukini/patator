const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 7300, patates: 300, cumul: 5e6, clics: 800, saisonsJouees: 1, graines: 7, nuits: 4, succes: ['SUC-01'], objets: { 'OBJ-01': 1 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.waitForTimeout(700);
  console.log('retour:', await p.evaluate(() => document.querySelector('#dlg-retour')?.innerText.replace(/\s+/g, ' ')));
  await p.screenshot({ path: 'captures/ux3-retour-b.png' });
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('[data-onglet="ameliorations"]'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-onglet="ameliorations"]').scrollIntoView());
  await p.screenshot({ path: 'captures/ux3-ameliorations-b.png' });
  await nav.close();
})();
