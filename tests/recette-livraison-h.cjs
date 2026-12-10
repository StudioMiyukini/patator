// Livraison H (T275) : croisements de 2e génération.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const O = { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 1, 'OBJ-04': 0, 'OBJ-05': 0 };
const base = (o) => Object.assign({ v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: O, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'] }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 }, hasTouch: !vp });
    const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const lire = (p) => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  // 1 hybride : pas de 2e rangée
  let p = await ouvrir(base({ varietes: ['soleil'] }));
  await p.click('#btn-croisement');
  ok('1 hybride : 2e rangée masquée', await p.isHidden('#crois-gen2'));
  await p.close();
  // 2 hybrides soleil+minuit : 2e rangée, 2 boutons
  p = await ouvrir(base({ varietes: ['soleil', 'minuit'] }));
  await p.click('#btn-croisement');
  ok('2 hybrides : 2e rangée visible', await p.isVisible('#crois-gen2'));
  const par = await p.$$eval('#crois-parents2 button', (a) => a.map((b) => b.dataset.base));
  ok('2e rangée = hybrides connus', par.length === 2 && par.includes('soleil') && par.includes('minuit'), JSON.stringify(par));
  // base x hybride refusé
  await p.click('#crois-bases button[data-base="doree"]'); await p.click('#crois-parents2 button[data-base="soleil"]');
  const go1 = await p.isDisabled('#crois-go');
  if (!go1) { await p.click('#crois-go'); await p.waitForTimeout(200); }
  let s = await lire(p);
  ok('base × hybride : refusé (Croiser inactif ou sans effet)', go1 || ((s.varietes2 || []).length === 0 && (s.varietes || []).length === 2), 'go désactivé=' + go1 + ' prochain-temps=' + (s.croisement.prochain - s.temps).toFixed(0));
  // choisir deux hybrides
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-croisement');
  await p.click('#crois-parents2 button[data-base="soleil"]'); await p.click('#crois-parents2 button[data-base="minuit"]');
  ok('2 hybrides choisis : Croiser actif', !(await p.isDisabled('#crois-go')));
  await p.click('#crois-go'); await p.waitForTimeout(300);
  s = await lire(p);
  ok('VAR-01 obtenue', (s.varietes2 || []).includes('VAR-01'), JSON.stringify(s.varietes2));
  ok('essai consommé (recharge commune ≈180 s)', s.croisement.prochain - s.temps > 130 && s.croisement.prochain - s.temps <= 181, (s.croisement.prochain - s.temps).toFixed(0));
  ok('Croiser désactivé pendant la recharge', await p.isDisabled('#crois-go'));
  ok('retour affiché', ((await p.textContent('#crois-retour')) || '').length > 0);
  ok('liste : 12 hybrides + 8 VAR', (await p.$$eval('#crois-hybrides li', (a) => a.length)) === 20, '' + (await p.$$eval('#crois-hybrides li', (a) => a.length)));
  ok('pas de débordement horizontal', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // persistance
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300);
  s = await lire(p);
  ok('VAR-01 persiste après rechargement', (s.varietes2 || []).includes('VAR-01'));
  await p.close();
  // paire stérile d'hybrides use l'essai ; variété connue n'use pas l'essai
  p = await ouvrir(base({ varietes: ['soleil', 'minuit', 'aurore'], varietes2: ['VAR-01'] }));
  await p.click('#btn-croisement');
  await p.click('#crois-parents2 button[data-base="soleil"]'); await p.click('#crois-parents2 button[data-base="minuit"]');
  if (!(await p.isDisabled('#crois-go'))) await p.click('#crois-go');
  await p.waitForTimeout(300); s = await lire(p);
  ok('variété déjà connue : essai non consommé', s.croisement.prochain <= s.temps + 1, (s.croisement.prochain - s.temps).toFixed(0));
  ok('pas de doublon varietes2', s.varietes2.length === 1);
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-croisement');
  await p.click('#crois-parents2 button[data-base="soleil"]'); await p.click('#crois-parents2 button[data-base="aurore"]');
  if (!(await p.isDisabled('#crois-go'))) await p.click('#crois-go');
  await p.waitForTimeout(300); s = await lire(p);
  ok('paire stérile : essai consommé, rien gagné', s.varietes2.length === 1 && s.croisement.prochain - s.temps > 100, (s.croisement.prochain - s.temps).toFixed(0));
  await p.close();
  // sauvegarde aberrante
  p = await ouvrir(base({ varietes: ['soleil', 'minuit'], varietes2: ['VAR-01', 'VAR-01', 'XXX', 7, null] }));
  s = await lire(p);
  ok('varietes2 aberrante nettoyée', JSON.stringify(s.varietes2) === '["VAR-01"]', JSON.stringify(s.varietes2));
  await p.close();
  // ancienne sauvegarde sans varietes2
  p = await ouvrir(base({ varietes: ['soleil', 'minuit', 'aurore'] }));
  s = await lire(p);
  ok('ancienne sauvegarde sans varietes2 : chargée', Array.isArray(s.varietes2 || []) && s.varietes.length === 3);
  await p.close();
  // album 5e page + PC
  p = await ouvrir(base({ varietes: ['soleil', 'minuit'], varietes2: ['VAR-01', 'VAR-02'] }), { width: 1366, height: 768 });
  const opened = await p.evaluate(() => { const b = [...document.querySelectorAll('.btn-album')].find((x) => x.offsetParent); if (b) b.click(); return !!b; });
  await p.waitForTimeout(300);
  if (!opened) { await p.click('#btn-croisement'); await p.evaluate(() => [...document.querySelectorAll('.btn-album')].find((x) => x.offsetParent)?.click()); await p.waitForTimeout(300); }
  const tot = (await p.textContent('#album-total')) || '';
  ok('album ouvert, total sur 32', /32/.test(tot), tot.slice(0, 120));
  const nb = await p.$$eval('#album-pages > *', (a) => a.length);
  ok('album : 5 pages', nb === 5, '' + nb);
  ok('PC : pas de débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.close();
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
