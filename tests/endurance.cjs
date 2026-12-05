// T296 endurance : partie longue accélérée (horloge simulée Playwright), tas JS, taille de sauvegarde, DOM, images/s.
const { chromium } = require('playwright');
const url = process.argv[2]; const MIN = +(process.argv[3] || 60);
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
(async () => {
  const nav = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const err = []; p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.clock.install({ time: Date.now() });
  await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, { v: 1, t: Date.now() + 1e9, temps: 10, patates: 1e6, cumul: 1e6, clics: 20, nuits: 6, objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9, vus: VUS, defense: ['poule','arroseur','poule','piege'].map((id) => ({ id, niveau: 3, paye: 100 })) });
  await p.goto(url); await p.locator('#btn-jouer').click();
  await p.clock.runFor(500);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const snap = () => p.evaluate(() => { window.gc && window.gc(); window.dispatchEvent(new Event('pagehide')); const raw = localStorage.getItem('patator.save.v1') || ''; return { tas: Math.round(performance.memory.usedJSHeapSize / 1e5) / 10, save: raw.length, dom: document.getElementsByTagName('*').length, patates: JSON.parse(raw).patates }; });
  const lignes = [await snap()];
  const t0 = Date.now();
  for (let m = 1; m <= MIN; m++) {
    for (let s = 0; s < 6; s++) { await p.clock.runFor(10000); }
    await p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); document.querySelector('#btn-recolter')?.click(); });
    if (m % 10 === 0) { lignes.push({ min: m, ...(await snap()), realS: Math.round((Date.now() - t0) / 1000) }); console.log(JSON.stringify(lignes[lignes.length - 1])); }
  }
  console.log(JSON.stringify({ debut: lignes[0], fin: lignes[lignes.length - 1], erreurs: err.slice(0, 5) }));
  await nav.close();
})();
