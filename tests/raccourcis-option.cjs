// Correctif T265 : option « Raccourcis clavier ». node tests/raccourcis-option.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 1280, height: 800 } });
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 4000, patates: 1e6, cumul: 1e6, clics: 20, saisonsJouees: 1, graines: 2, objets: { 'OBJ-01': 3 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload();
  const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const ouv = () => p.evaluate(() => document.querySelector('dialog[open]')?.id || null);
  const onglet = () => p.evaluate(() => document.querySelector('[data-onglet][aria-selected="true"], [data-onglet].actif, [data-onglet].on')?.getAttribute('data-onglet'));
  const r = {};
  await p.click('#btn-reglages'); r.defaut = await p.isChecked('#r-raccourcis');
  await p.uncheck('#r-raccourcis'); await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.keyboard.press('j'); r.jOff = await ouv(); await p.keyboard.press('2'); r.deuxOff = await onglet();
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await p.reload();
  const c2 = p.locator('button', { hasText: /Continuer/ }); if (await c2.count()) await c2.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-reglages'); r.apresReload = await p.isChecked('#r-raccourcis');
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.keyboard.press('j'); r.jStillOff = await ouv();
  await p.click('#btn-reglages'); await p.check('#r-raccourcis'); await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.keyboard.press('j'); r.jOn = await ouv();
  r.err = err; console.log(JSON.stringify(r)); await nav.close();
})();
