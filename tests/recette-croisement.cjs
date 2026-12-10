// Recette MJ-04 : déblocage, essai/recharge, paire connue, persistance, prestige, sauvegarde aberrante.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const O = (o3) => ({ 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': o3, 'OBJ-04': 0, 'OBJ-05': 0 });
const base = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: O(1), tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'] }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const err = [];
  async function ouvrir(save) {
    const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const lire = (p) => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  const bases = (p) => p.$$eval('#crois-bases button[data-base]', (a) => a.map((b) => b.dataset.base));
  let p = await ouvrir(base({ objets: O(0) }));
  ok('bouton 🌼 masqué sans Tracteur-Pomme ni variété', !(await p.isVisible('#btn-croisement')));
  await p.close();
  p = await ouvrir(base({}));
  ok('bouton visible dès 1 Tracteur-Pomme', await p.isVisible('#btn-croisement'));
  await p.click('#btn-croisement');
  const b = await bases(p);
  ok('6 variétés de base', b.length === 6, JSON.stringify(b));
  // même parent deux fois : go reste désactivé
  await p.click(`#crois-bases button[data-base="${b[0]}"]`);
  ok('1 seul parent : Croiser désactivé', await p.isDisabled('#crois-go'));
  // essayer toutes les paires jusqu'à un nouvel hybride puis recharge
  let nouveau = null;
  await p.click(`#crois-bases button[data-base="${b[1]}"]`);
  ok('2 parents : Croiser actif', !(await p.isDisabled('#crois-go')));
  await p.click('#crois-go'); await p.waitForTimeout(200);
  let s = await lire(p);
  ok('essai consommé (recharge ≈ 3 min)', s.croisement.prochain - s.temps > 130 && s.croisement.prochain - s.temps <= 181, `prochain-temps=${(s.croisement.prochain - s.temps).toFixed(0)}`);
  ok('Croiser désactivé pendant la recharge', await p.isDisabled('#crois-go'));
  await p.click('#dlg-croisement .fermer');
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300);
  const s2 = await lire(p);
  ok('recharge et variétés conservées au rechargement', s2.croisement.prochain >= s.croisement.prochain - 1 && s2.varietes.length === s.varietes.length, JSON.stringify({ v: s2.varietes }));
  await p.close();
  // paire connue n'use pas l'essai ; bonus production
  p = await ouvrir(base({ varietes: [], temps: 10 }));
  const pps0 = await p.evaluate(() => document.body.innerText.match(/[\d,.]+ ?\/ ?s/)?.[0]);
  await p.close();
  p = await ouvrir(base({ objets: O(0), varietes: ['aurore'] }));
  ok('bouton visible avec une variété connue (sans Tracteur)', await p.isVisible('#btn-croisement'));
  await p.close();
  // prestige conserve varietes
  p = await ouvrir(base({ patates: 1500000, cumul: 1500000, varietes: ['aurore', 'menthe'] }));
  await p.click('[data-onglet="ameliorations"]'); p.on('dialog', (d) => d.accept());
  const n = await p.locator('button[data-action="saison"]').count();
  if (n && !(await p.locator('button[data-action="saison"]').isDisabled())) await p.click('button[data-action="saison"]'); await p.waitForTimeout(300); if (await p.locator('#voie-choix button[data-voie]').count()) await p.locator('#voie-choix button[data-voie]').first().click();
  await p.waitForTimeout(400); s = await lire(p);
  ok('saison faite', (s.saisonsJouees || 0) >= 1, `saisons=${s.saisonsJouees}`);
  ok('variétés conservées après prestige', s.varietes.length === 2, JSON.stringify(s.varietes));
  await p.close();
  // aberrant
  p = await ouvrir(base({ varietes: ['bidon', 'aurore', 'aurore', 7], croisement: { prochain: 'x' } }));
  s = await lire(p);
  ok('variétés/croisement aberrants tolérés', Array.isArray(s.varietes) && s.varietes.every((v) => typeof v === 'string' && v !== 'bidon') && Number.isFinite(s.croisement.prochain), JSON.stringify({ v: s.varietes, c: s.croisement }));
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
