const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 7300, patates: 5e8, cumul: 9e8, clics: 2000, nuits: 10, finVue: true, objets: { 'OBJ-01': 30, 'OBJ-02': 20, 'OBJ-03': 10 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 } }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x)));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    return p;
  }
  const epi = async (save) => { const p = await ouvrir(save); await p.evaluate(() => document.querySelector('#btn-fin-revoir').click()); await p.waitForTimeout(300); const t = await p.textContent('#fin-epilogue'); const tr = await p.$$eval('#fin-trophees button', (b) => b.map((x) => x.dataset.tro + (x.disabled ? '!' : ''))); return [p, t, tr]; };
  let [p1, t1] = await epi(base({ voies: { 'VOI-03': 2 } })); await p1.context().close();
  let [p2, t2] = await epi(base({ voies: { 'VOI-01': 2 }, nuits: 0, bestiaire: { doryphore: 50, limace: 50, rat: 50, taupe: 50, corbeau: 50, mildiou: 50, 'rat-garou': 3, 'limace-reine': 3 } })); await p2.context().close();
  ok('épilogues différents selon la partie', t1 !== t2 && t1.length > 40, t1.slice(0, 60) + ' / ' + t2.slice(0, 60));
  let [p3, t3, tr] = await epi(base({ ngPlus: 1, trophees: ['TRO-01'] }));
  ok('trophée déjà gagné refusé (absent/désactivé)', !tr.includes('TRO-01') || tr.includes('TRO-01!'), tr.join());
  await p3.click('#fin-trophees button[data-tro="TRO-03"]'); await p3.click('#confirmer-oui'); await p3.waitForTimeout(500);
  let s = await p3.lire();
  ok('NG+ 2 : TRO-01+TRO-03, 10 graines, ferme vierge, succès gardés', s.ngPlus === 2 && s.trophees.includes('TRO-01') && s.trophees.includes('TRO-03') && s.graines >= 10 && s.nuits === 0 && s.cumul < 1e4, JSON.stringify({ n: s.ngPlus, t: s.trophees, g: s.graines, c: s.cumul }));
  const p4 = await ouvrir(base({ trophees: ['TRO-01'], ngPlus: 1, finVue: false, temps: 50, cumul: 100, patates: 100 }));
  const pps = parseFloat((await p4.textContent('#nb-pps')).replace(/\s/g, '').replace(',', '.'));
  const p5 = await ouvrir(base({ finVue: false, temps: 50, cumul: 100, patates: 100 }));
  const pps0 = parseFloat((await p5.textContent('#nb-pps')).replace(/\s/g, '').replace(',', '.'));
  ok('TRO-01 prod ×1,5', pps0 > 0 && Math.abs(pps / pps0 - 1.5) < 0.1, pps + '/' + pps0);
  const p6 = await ouvrir(base({ finVue: false, temps: 50, cumul: 100, patates: 100 }));
  ok('ancienne sauvegarde sans ngPlus chargée', (await p6.lire()).ngPlus === 0);
  ok('aucune erreur JS', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
