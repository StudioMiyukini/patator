// Recette T298 : visibilité, stades, chapeaux (traits), toucher, aide, EN. node tests/compagnon-recette.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  const charger = async (s) => {
    await p.goto(url);
    await p.evaluate((s) => localStorage.setItem('patator.save.v1', JSON.stringify(Object.assign({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 50, cumul: 50, clics: 5, graines: 0, objets: {}, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] }, s))), s);
    await p.reload();
    const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.waitForTimeout(500);
  };
  const etat = () => p.evaluate(() => { const b = document.querySelector('#compagnon'); return { hidden: b.hidden, aria: b.getAttribute('aria-label'), svg: b.innerHTML.length, h: b.innerHTML.replace(/\s+/g, '').length }; });
  const r = {};
  await charger({}); r.zero = (await etat()).hidden;
  await charger({ objets: { 'OBJ-01': 1 } }); r.unProd = await etat();
  await charger({ objets: { 'OBJ-01': 1 }, saisonsJouees: 1 }); r.saison1 = (await etat()).aria;
  await charger({ objets: { 'OBJ-01': 1 }, saisonsJouees: 3, nuits: 5 }); const g = await etat(); r.grand = g.aria;
  const h = {};
  for (const [n, s] of [['paille', { clics: 10 }], ['bandeau', { clics: 1500 }], ['casque', { clics: 10, nuits: 6, saisonsJouees: 1 }]]) {
    await charger(Object.assign({ objets: { 'OBJ-01': 1 }, saisonsJouees: 1 }, s)); h[n] = await p.evaluate(() => document.querySelector('#compagnon').innerHTML);
  }
  r.chapeauxDistincts = new Set(Object.values(h)).size;
  await charger({ objets: { 'OBJ-01': 1 } });
  await p.click('#compagnon'); r.toast = await p.evaluate(() => document.querySelector('#toasts, .toast, [role=status]')?.textContent?.slice(0, 200) || document.body.innerText.slice(-200));
  await p.keyboard.press('?'); await p.waitForTimeout(300);
  r.aidePepin = await p.evaluate(() => /Pépin/.test(document.querySelector('dialog[open]')?.textContent || ''));
  r.erreurs = err; console.log(JSON.stringify(r, null, 1)); await nav.close();
})();
