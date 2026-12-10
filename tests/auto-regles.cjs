// Recette W : AUT-02 réserve, AUT-03 plafond, rechargement des réglages. node tests/auto-regles.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const page = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
  const err = []; page.on('pageerror', (x) => err.push(String(x)));
  const lire = () => page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  const sim = async (auto, patates) => {
    await page.goto(url);
    await page.evaluate((p) => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 600000, temps: 10, patates: p, cumul: p, clics: 20, saisonsJouees: 1, graines: 2, objets: {}, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })), patates);
    await page.reload();
    const c = page.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.click('#btn-auto');
    await page.selectOption('#auto-form select[name="priorite"]', auto.priorite);
    await page.selectOption('#auto-form select[name="reserve"]', String(auto.reserve));
    await page.selectOption('#auto-form select[name="plafond"]', String(auto.plafond));
    await page.check('#auto-form input[name="producteurs"]');
    if (auto.upg) await page.check('#auto-form input[name="ameliorations"]'); else await page.uncheck('#auto-form input[name="ameliorations"]');
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  };
  await sim({ priorite: 'prix', reserve: 25, plafond: 10, upg: false }, 1e7);
  await page.waitForTimeout(12000);
  let s = await lire();
  const max = Math.max(0, ...Object.values(s.objets));
  const AUT03 = max <= 10 && Object.keys(s.objets).length > 0;
  await page.reload(); const s2 = await lire();
  const garde = JSON.stringify([s2.auto.reserve, s2.auto.plafond, s2.auto.priorite, s2.auto.producteurs]) === JSON.stringify([25, 10, 'prix', true]);
  await sim({ priorite: 'prix', reserve: 75, plafond: 0, upg: false }, 1e5);
  await page.waitForTimeout(8000);
  s = await lire();
  const AUT02 = s.patates >= 1e5 * 0.25 * 0.99;
  console.log(JSON.stringify({ AUT03, objets: s.objets && null, max, garde, AUT02, patatesFinal: s.patates, err }));
  await nav.close();
})();
