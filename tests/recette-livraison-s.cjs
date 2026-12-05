const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const suc = (n) => Array.from({ length: n }, (_, i) => `SUC-${String(i + 1).padStart(2, '0')}`);
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 10, patates: 1e6, cumul: 1e7, clics: 20, objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x)));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    return p;
  }
  let p = await ouvrir(base({ succes: suc(2), cumul: 50, patates: 50, objets: {} })); ok('< 10 succès : 🎀 masqué', !(await p.isVisible('#btn-deco'))); await p.context().close();
  p = await ouvrir(base({ succes: suc(10) })); ok('10 succès : 🎀 visible', await p.isVisible('#btn-deco'));
  await p.click('#btn-deco'); await p.waitForTimeout(300);
  const opts = await p.$$eval('#deco-liste select[data-i="0"] option', (o) => o.map((x) => x.value + (x.disabled ? '!' : '')));
  ok('liste d’options : vide + ornements', opts.length >= 2, opts.join());
  const libre = opts.filter((v) => v && !v.endsWith('!'))[0];
  await p.selectOption('#deco-liste select[data-i="0"]', libre); await p.selectOption('#deco-liste select[data-i="1"]', libre); await p.waitForTimeout(200);
  let s = await p.lire();
  ok('même ornement ailleurs = déplacé', s.deco[1] === libre && s.deco[0] === null, JSON.stringify(s.deco));
  await p.selectOption('#deco-liste select[data-i="1"]', ''); await p.waitForTimeout(200);
  s = await p.lire(); ok('« vide » retire', s.deco[1] === null, JSON.stringify(s.deco));
  await p.selectOption('#deco-liste select[data-i="2"]', libre); await p.waitForTimeout(200);
  await p.reload(); await p.locator('#btn-jouer').click().catch(() => {}); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); s = await p.lire(); ok('tient un rechargement', s.deco[2] === libre);
  ok('verrouillés listés', (await (async () => { await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await p.click('#btn-deco'); return p.$$eval('#deco-verrou li', (l) => l.length); })()) > 0);
  await p.context().close();
  p = await ouvrir(base({ succes: suc(10), deco: ['ORN-99', 'ORN-08', 5, null, 'ORN-01', 'x'] })); s = await p.lire();
  ok('sauvegarde aberrante bornée', Array.isArray(s.deco) && s.deco.length === 4 && s.deco.every((x) => x === null || /^ORN-0[1-8]$/.test(x)), JSON.stringify(s.deco)); await p.context().close();
  p = await ouvrir(base({})); s = await p.lire(); ok('ancienne sauvegarde : deco vide', Array.isArray(s.deco) && s.deco.every((x) => x === null)); await p.context().close();
  ok('aucune erreur JS', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
