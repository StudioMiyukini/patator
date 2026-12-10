const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 10, patates: 9e9, cumul: 9e9, saisonsJouees: 5, graines: 30, clics: 20, nuits: 3, objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4, 'OBJ-04': 3, 'OBJ-05': 2, 'OBJ-06': 1, 'OBJ-07': 1 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp, opts) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 }, ...(opts || {}) }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x)));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    return p;
  }
  let p = await ouvrir(base({}));
  for (const id of ['OBJ-08', 'OBJ-09']) { const b = p.locator(`#liste button[data-action="objet"][data-id="${id}"]`); ok('bouton ' + id, await b.count() > 0); if (await b.count()) { await b.first().click(); await p.waitForTimeout(400); } }
  let s = await p.lire();
  ok('achats OBJ-08/09 sauvegardés', s.objets['OBJ-08'] === 1 && s.objets['OBJ-09'] === 1, JSON.stringify(s.objets));
  await p.reload(); await p.waitForTimeout(600);
  s = await p.lire(); ok('achats tiennent un rechargement', s.objets['OBJ-08'] === 1);
  await p.context().close();
  // 4 saisons : pas de marais
  p = await ouvrir(base({ saisonsJouees: 4 })); ok('4 saisons : pas de Tourbière', await p.locator('#liste button[data-id="OBJ-08"]').count() === 0); await p.context().close();
  // nuit
  p = await ouvrir(base({ objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4, 'OBJ-04': 3, 'OBJ-05': 2, 'OBJ-06': 1, 'OBJ-07': 1, 'OBJ-08': 1, 'OBJ-09': 1 } }));
  await p.click('#btn-nuit'); await p.waitForTimeout(300); await p.click('#nuit-panneau button[data-a="lancer"]');
  await p.waitForTimeout(25000);
  s = await p.lire(); const b = s.bestiaire || {};
  ok('nuit jouée sans erreur', err.length === 0, err.join('|'));
  ok('bestiaire 10 espèces (clés)', Object.keys(b).length === 10, Object.keys(b).join());
  await p.context().close();
  // animations réduites
  p = await ouvrir(base({}), null, { reducedMotion: 'reduce' }); ok('animations réduites : charge OK', err.length === 0); await p.context().close();
  console.log(R.join('\n')); await nav.close();
})();
