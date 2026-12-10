// Recette recharge de nuit (GDD §21.1) : bouton grisé avec compte à rebours, réactivé, conservé au rechargement.
const { chromium } = require('playwright');
const url = process.argv[2]; let ko = 0; const ok = (n, c, d = '') => { console.log((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : '')); if (!c) ko++; };
const save = (np) => ({ v: 1, t: Date.now(), temps: 100, patates: 5000, cumul: 8000, clics: 20, objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, nuitProchaine: np, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'] });
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const err = []; const p = await ctx.newPage();
  p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.addInitScript((s) => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save(100 + 300));
  await p.goto(url); await p.click('#btn-jouer'); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const b = p.locator('#btn-nuit');
  ok('bouton Nuit grisé pendant la recharge', await b.isDisabled());
  const txt = (await b.innerText()).trim(); ok('compte à rebours m:ss affiché', /\d:\d\d/.test(txt), txt);
  await b.click({ force: true }).catch(() => {}); await p.waitForTimeout(300);
  ok('clic forcé n\'ouvre pas la défense', !(await p.isVisible('#nuit-canvas')));
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await p.reload(); await p.click('#btn-jouer').catch(() => {}); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  ok('recharge conservée au rechargement', await b.isDisabled());
  const c2 = await nav.newContext({ viewport: { width: 390, height: 844 } }); const q = await c2.newPage();
  await q.addInitScript((s) => { localStorage.setItem('patator.save.v1', JSON.stringify(s)); }, save(0));
  await q.goto(url); await q.click('#btn-jouer').catch(() => {}); await q.waitForTimeout(400);
  await q.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  ok('bouton actif sans recharge', await q.locator('#btn-nuit').isEnabled());
  ok('0 erreur console', err.length === 0, err.join('|'));
  await nav.close(); process.exit(ko ? 1 : 0);
})();
