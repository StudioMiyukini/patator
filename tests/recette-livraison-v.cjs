const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 10, patates: 1e6, cumul: 1e7, clics: 20, xp: 2000 * 30 * 30, objets: {}, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x)));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    return p;
  }
  let p = await ouvrir(base({}));
  for (let i = 0; i < 40; i++) await p.click('#btn-recolter');
  const t1 = await p.textContent('#combo'); const m = /([\d,]+)/.exec(t1 || ''); const val = m ? parseFloat(m[1].replace(',', '.')) : 0;
  ok('série visible et ≤ ×1,5 sans Rythme', /Série|CRITIQUE/.test(t1 || '') && val <= 1.5 + 1e-9 + 0, t1);
  await p.waitForTimeout(1800);
  ok('série disparaît après pause', !(await p.isVisible('#combo')), await p.textContent('#combo'));
  const g0 = (await p.lire()).patates; await p.click('#btn-recolter'); await p.waitForTimeout(1500);
  await p.context().close();
  p = await ouvrir(base({ xp: 2000 * 30 * 30 })); await p.click('#btn-rpg'); await p.waitForTimeout(300);
  const dis2 = await p.locator('#cli-liste button[data-cli="CLI-02"]').isDisabled(); ok('rang 2 grisé sans rang 1', dis2);
  const pts0 = await p.textContent('#dlg-rpg'); await p.click('#cli-liste button[data-cli="CLI-01"]'); await p.waitForTimeout(300);
  const pts1 = await p.textContent('#dlg-rpg'); ok('apprendre CLI-01 change les points', pts0 !== pts1);
  let s = await p.lire(); ok('CLI-01 sauvegardé', JSON.stringify(s.cli) === '["CLI-01"]', JSON.stringify(s.cli));
  ok('CLI-02 dégrisé', !(await p.locator('#cli-liste button[data-cli="CLI-02"]').isDisabled()));
  await p.reload(); await p.locator('#btn-jouer').click().catch(() => {}); await p.waitForTimeout(500); s = await p.lire(); ok('talents tiennent un rechargement', (s.cli || []).includes('CLI-01'));
  await p.context().close();
  // rythme : plafond ×2
  p = await ouvrir(base({ cli: ['CLI-01'] })); let mx = 0;
  for (let i = 0; i < 70; i++) { await p.click('#btn-recolter'); const t = await p.textContent('#combo'); const q = /Série ×([\d,]+)/.exec(t || ''); if (q) mx = Math.max(mx, parseFloat(q[1].replace(',', '.'))); }
  ok('Rythme I : plafond de série relevé (>1,5, ≤2)', mx > 1.5 && mx <= 2.0001, 'max ' + mx); await p.context().close();
  // critique : présence sur 300 clics (5 %)
  p = await ouvrir(base({})); let crit = 0, n = 0;
  for (let i = 0; i < 300; i++) { await p.click('#btn-recolter'); n++; if (/CRITIQUE/.test((await p.textContent('#combo')) || '')) crit++; }
  ok('critiques apparaissent (≈5 %)', crit > 0 && crit < 60, `${crit}/${n}`); await p.context().close();
  // aberrante / ancienne
  p = await ouvrir(base({ cli: ['CLI-99', 'CLI-02', 'CLI-02', 5] })); s = await p.lire(); ok('cli aberrant borné (CLI-02 sans CLI-01 retiré ou toléré)', (s.cli || []).every((x) => /^CLI-0[1-6]$/.test(x)) && new Set(s.cli || []).size === (s.cli || []).length, JSON.stringify(s.cli)); await p.context().close();
  p = await ouvrir(base({})); s = await p.lire(); ok('ancienne sauvegarde : aucun talent', (s.cli || []).length === 0); await p.context().close();
  ok('aucune erreur JS', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
