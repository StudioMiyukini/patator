// Recette T299 UI : nom masqué, toast + journal à l'obtention, Aide indices, EN. node tests/secrets-ui.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  const r = {};
  for (const langue of ['fr', 'en']) {
    await p.goto(url);
    await p.evaluate((l) => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 50, cumul: 50, clics: 5, objets: { 'OBJ-01': 1 }, tuto: 9, reglages: { langue: l }, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })), langue);
    await p.reload();
    const c = p.locator('button', { hasText: /Continue|Continuer/ }); if (await c.count()) await c.first().click();
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.click('[data-onglet="succes"]'); await p.waitForTimeout(300);
    const avant = await p.evaluate(() => document.querySelector('#panneau-succes, [data-panneau="succes"], #liste-succes')?.innerText || document.body.innerText);
    r[langue] = { nomsVisiblesAvant: ['Main verte', 'Doigts de fée', 'Pilote automatique', 'Green thumb', 'Fairy fingers', 'Autopilot'].filter((n) => avant.includes(n)) };
  }
  // obtention SUC-47 via l'UI (automatisation) en FR
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 50, cumul: 50, clics: 5, saisonsJouees: 1, objets: { 'OBJ-01': 1 }, tuto: 9, auto: { producteurs: true, ameliorations: true, priorite: 'prix', reserve: 0, plafond: 0, prochain: 0 }, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload();
  const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  let toast; for (let i = 0; i < 10 && !toast; i++) { await p.waitForTimeout(500); toast = await p.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).find((x) => /Pilote automatique/.test(x))); }
  r.toast47 = toast || null;
  r.apres = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); const s = JSON.parse(localStorage.getItem('patator.save.v1')); return { suc47: (s.succes || []).includes('SUC-47'), journal: JSON.stringify(s.journal || []).includes('SUC-47') || /Pilote/.test(JSON.stringify(s.journal || [])) }; });
  await p.keyboard.press('?'); await p.waitForTimeout(300);
  r.aideIndices = await p.evaluate(() => { const t = document.querySelector('dialog[open]')?.textContent || ''; return /secrets/i.test(t); });
  r.err = err; console.log(JSON.stringify(r, null, 1)); await nav.close();
})();
