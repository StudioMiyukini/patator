// Recette MJ-05 Marché aux enchères : déblocage, 5 lots, précision (parfaite / nulle), gain, recharge, fermeture en cours.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const base = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'] }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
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
  async function lot(p, delta) { // compte les patates montrées puis estime vrai+delta
    await p.waitForSelector('.marche-patate', { timeout: 5000 });
    const n = await p.locator('.marche-patate').count();
    await p.waitForSelector('.marche-caisse', { timeout: 6000 });
    await p.waitForFunction(() => !document.querySelector('#marche-ok').disabled);
    await p.evaluate((v) => { const c = document.querySelector('#marche-curseur'); c.value = String(v); c.dispatchEvent(new Event('input')); }, Math.max(0, n + delta));
    await p.click('#marche-ok');
    return { n, verdict: await p.textContent('#marche-retour') };
  }
  let p = await ouvrir(base({ objets: { 'OBJ-01': 10, 'OBJ-02': 0, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0 } }));
  ok('bouton maillet masqué sans Tonton Râteau', !(await p.isVisible('#btn-marche')));
  await p.close();
  p = await ouvrir(base({}));
  ok('bouton visible dès 1 Tonton Râteau (OBJ-02)', await p.isVisible('#btn-marche'));
  const bb = await p.locator('#btn-marche').boundingBox();
  ok('bouton ≥ 44 px + aria-label', bb.width >= 43.5 && bb.height >= 43.5 && !!(await p.getAttribute('#btn-marche', 'aria-label')), `${Math.round(bb.width)}x${Math.round(bb.height)}`);
  const pat0 = (await lire(p)).patates;
  await p.click('#btn-marche');
  const t0 = Date.now(); const res = [];
  for (let i = 0; i < 5; i++) res.push(await lot(p, 0));
  ok('5 lots, estimation exacte = 100 % chacun', res.slice(0, 4).every((r) => /100/.test(r.verdict)), JSON.stringify(res.map((r) => r.n + ':' + r.verdict.slice(-12))));
  await p.waitForSelector('#marche-fermer:not([hidden])', { timeout: 5000 });
  const fin = await p.textContent('#marche-retour'); const info = await p.textContent('#marche-info');
  console.log('FIN', info, '|', fin);
  const s = await lire(p);
  ok('partie parfaite : gain > 0', s.patates > pat0, `patates ${pat0} -> ${s.patates}`);
  ok('recharge enregistrée', JSON.stringify(s).includes('marche'), JSON.stringify(s.marche));
  await p.click('#marche-fermer');
  ok('bouton masqué/désactivé pendant la recharge', !(await p.isVisible('#btn-marche')) || await p.isDisabled('#btn-marche'));
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300);
  ok('recharge conservée au rechargement', !(await p.isVisible('#btn-marche')) || await p.isDisabled('#btn-marche'));
  await p.close();
  // précision nulle
  p = await ouvrir(base({})); const pa = (await lire(p)).patates; await p.click('#btn-marche');
  for (let i = 0; i < 5; i++) await lot(p, 200);
  await p.waitForSelector('#marche-fermer:not([hidden])');
  const s0 = await lire(p);
  console.log('FIN0', await p.textContent('#marche-info'), '|', await p.textContent('#marche-retour'));
  ok('estimations absurdes : pas de gain négatif, pas d\'erreur', s0.patates >= pa, `${pa} -> ${s0.patates}`);
  await p.close();
  // fermer en cours : encaisse les lots estimés
  p = await ouvrir(base({})); const pb = (await lire(p)).patates; await p.click('#btn-marche');
  await lot(p, 0); await lot(p, 0);
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  const sb = await lire(p);
  ok('fermer après 2 lots : encaisse', sb.patates > pb, `${pb} -> ${sb.patates}`);
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
