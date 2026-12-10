// Livraisons O/P : SUC-42..44 par simulation (fêtes), puis ngplus.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: { 'OBJ-01': 50, 'OBJ-02': 20, 'OBJ-03': 12 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function run(save) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x)));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.click('#btn-fete'); await p.waitForTimeout(600);
    const s = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    await ctx.close(); return s;
  }
  let s = await run(base({ temps: 10, fetes: { 'FET-01': 0, 'FET-02': 1, 'FET-03': 1, 'FET-04': 1 } }));
  ok('SUC-42 (4e fête distincte)', s.succes.includes('SUC-42') && s.succes.includes('SUC-41'), JSON.stringify(s.fetes));
  ok('SUC-43 pas encore (3 fêtes)', !s.succes.includes('SUC-43'));
  s = await run(base({ temps: 10, fetes: { 'FET-01': 24, 'FET-02': 0, 'FET-03': 0, 'FET-04': 0 } }));
  ok('SUC-43 à 25 fêtes', s.succes.includes('SUC-43') && !s.succes.includes('SUC-42') && !s.succes.includes('SUC-44'));
  s = await run(base({ temps: 10, fetes: { 'FET-01': 99, 'FET-02': 0, 'FET-03': 0, 'FET-04': 0 } }));
  ok('SUC-44 à 100 fêtes', s.succes.includes('SUC-44') && s.succes.includes('SUC-43'));
  ok('aucune erreur JS', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
