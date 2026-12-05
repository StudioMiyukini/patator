// Recette RPG T219 : talents/XP conservés au rechargement et après une saison ; effets ; niveau 0.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const base = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 0, cumul: 0, clics: 20, objets: { 'OBJ-01': 0, 'OBJ-02': 0, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0 }, tuto: 9 }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const err = [];
  async function ouvrir(save) {
    const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url);
    await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const lire = (p) => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  // 1 : niveau 0 (xp 0) -> bouton sans étoile
  let p = await ouvrir(base({}));
  const b0 = await p.textContent('#btn-rpg');
  ok('niveau initial sans ★', !/★/.test(b0), b0);
  await p.close();
  // 2 : talents dépensés, rechargement
  p = await ouvrir(base({ xp: 18000, patates: 50, cumul: 100 }));
  await p.click('#btn-rpg'); await p.waitForTimeout(200);
  await p.click('#rpg-talents button[data-talent="TAL-02"]');
  await p.click('#rpg-talents button[data-talent="TAL-02"]');
  let s = await lire(p);
  ok('2 points sur TAL-02', s.talents && s.talents['TAL-02'] === 2, JSON.stringify(s.talents));
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300);
  s = await lire(p);
  ok('talents conservés au rechargement', s.talents['TAL-02'] === 2 && s.xp >= 18000, `xp=${s.xp}`);
  await p.close();
  // 3 : prestige conserve xp et talents
  p = await ouvrir(base({ patates: 1500000, cumul: 1500000, xp: 18000, talents: { 'TAL-01': 1, 'TAL-02': 2, 'TAL-03': 0 }, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0 } }));
  await p.click('[data-onglet="ameliorations"]');
  p.on('dialog', (d) => d.accept());
  const n = await p.locator('button[data-action="saison"]').count();
  if (n && !(await p.locator('button[data-action="saison"]').isDisabled())) await p.click('button[data-action="saison"]'); await p.waitForTimeout(300); if (await p.locator('#voie-choix button[data-voie]').count()) await p.locator('#voie-choix button[data-voie]').first().click();
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  s = await lire(p);
  ok('saison déclenchée', (s.saisonsJouees || 0) >= 1 && s.objets['OBJ-01'] === 0, `saisons=${s.saisonsJouees} obj1=${s.objets['OBJ-01']}`);
  ok('xp et talents conservés après saison', s.xp >= 18000 && s.talents['TAL-01'] === 1 && s.talents['TAL-02'] === 2, JSON.stringify({ xp: s.xp, t: s.talents }));
  await p.close();
  // 4 : sauvegarde aberrante
  p = await ouvrir(base({ xp: -5, talents: { 'TAL-01': 999, 'TAL-02': 'x', 'TAL-03': null } }));
  s = await lire(p);
  ok('talents aberrants tolérés', !!s.talents && Number.isFinite(s.xp) && s.xp >= 0, JSON.stringify({ xp: s.xp, t: s.talents }));
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
