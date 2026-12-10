// Livraison N (T285) : fêtes de saison FET-01..04, SUC-41..44.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises', 'marche'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: { 'OBJ-01': 50, 'OBJ-02': 20, 'OBJ-03': 12, 'OBJ-04': 1, 'OBJ-05': 1 }, tuto: 9, vus: VUS }, o);
const num = (t) => parseFloat(t.replace(/\s/g, '').replace(',', '.'));
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 } }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    p.vue = () => p.isVisible('#btn-fete');
    return p;
  }
  const S = { Semis: [10, 'FET-01'], Pousse: [200, 'FET-02'], Recolte: [380, 'FET-03'], Repos: [560, 'FET-04'] };
  for (const [nom, [temps, id]] of Object.entries(S)) {
    const vp = nom === 'Semis' ? { width: 1366, height: 768 } : undefined;
    const p = await ouvrir(base({ temps, mj2: { 'MJ-06': temps + 150, 'MJ-07': temps + 150, 'MJ-08': temps + 150 } }), vp);
    ok(`${nom} : bouton 🎉 visible`, await p.vue(), ((await p.textContent('#btn-fete')) || '').trim());
    const pps0 = num(await p.textContent('#nb-pps')); const pat0 = (await p.lire()).patates;
    await p.click('#btn-fete'); await p.waitForTimeout(500);
    const pps1 = num(await p.textContent('#nb-pps')); let s = await p.lire();
    ok(`${nom} : fête enregistrée (${id}), compteur 1 (effet instantané : pas de fête en cours pour Récolte/Repos)`, (nom === 'Recolte' || nom === 'Repos' ? !s.fete : s.fete?.id === id) && s.fetes[id] === 1, JSON.stringify({ fete: s.fete, f: s.fetes[id] }));
    ok(`${nom} : bouton retiré après la fête (une seule par passage)`, !(await p.vue()));
    ok(`${nom} : SUC-41 Premier bal`, s.succes.includes('SUC-41'));
    if (nom === 'Semis') ok('Semis : production ×2 (affichée)', Math.abs(pps1 / pps0 - 2) < 0.15, `${pps0} → ${pps1}`);
    if (nom === 'Semis' || nom === 'Pousse') { const fin = s.fete.fin - s.temps; ok(`${nom} : durée ≈ 45 s`, fin > 35 && fin <= 46, fin.toFixed(1)); const cd = (await p.textContent('#fete')) || ''; ok(`${nom} : compte à rebours affiché`, /\d/.test(cd), cd.trim()); }
    if (nom === 'Recolte') ok('Récolte : 90 s de production offerts', s.patates - pat0 > 80 * pps0 * 0.9, `+${Math.round(s.patates - pat0)} vs pps ${pps0}`);
    if (nom === 'Repos') ok('Repos : recharges des mini-jeux remises à zéro', Object.values(s.mj2).every((v) => v <= s.temps), JSON.stringify(s.mj2) + ' temps=' + s.temps.toFixed(0));
    ok(`${nom} : pas de débordement`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
    ok(`${nom} : après rechargement, pas de 2e fête dans le même passage`, !(await p.vue()));
    await p.context().close();
  }
  // clic sans fête (référence Pousse)
  let p = await ouvrir(base({ temps: 200, feteSaison: Math.floor(200 / 180) }));
  const clic4 = async (p) => { const r = []; for (let i = 0; i < 4; i++) { const a = (await p.lire()).patates; await p.click('#btn-recolter'); r.push((await p.lire()).patates - a); } return Math.min(...r); };
  const gain1 = await clic4(p);
  ok('Pousse déjà fêtée : pas de bouton', !(await p.vue()));
  await p.context().close();
  p = await ouvrir(base({ temps: 200 })); await p.click('#btn-fete'); await p.waitForTimeout(200);
  const g2 = await clic4(p);
  ok('Pousse : clic en fête ≈ 3× le clic normal', gain1 > 0 && Math.abs(g2 / gain1 - 3) < 0.1, `normal +${gain1.toFixed(2)} / fête +${g2.toFixed(2)} (min de 4 clics, hors tick de production)`); await p.context().close();
  // cycle suivant (12 min) : feteSaison ancien -> disponible
  p = await ouvrir(base({ temps: 740, feteSaison: 0 })); ok('cycle suivant : fête de nouveau disponible', await p.vue()); await p.context().close();
  // sans Arrosoir : pas de fête
  p = await ouvrir(base({ temps: 10, objets: { 'OBJ-01': 0 } })); ok('sans 1er Arrosoir : pas de bouton', !(await p.vue())); await p.context().close();
  // aberrante + ancienne
  p = await ouvrir(base({ fetes: { 'FET-01': -3, 'FET-02': 1e15, 'ZZ': 4 }, feteSaison: 'x', fete: { id: 'XXX', fin: 1e12 } })); let s = await p.lire();
  ok('sauvegarde aberrante bornée', s.fetes['FET-01'] >= 0 && s.fetes['FET-02'] <= 1e9 && !('ZZ' in s.fetes) && (!s.fete || (s.fete.id in { 'FET-01': 1, 'FET-02': 1, 'FET-03': 1, 'FET-04': 1 } && s.fete.fin <= s.temps + 61)), JSON.stringify({ f: s.fetes, fete: s.fete, fs: s.feteSaison }).slice(0, 220)); await p.context().close();
  p = await ouvrir(base({})); s = await p.lire(); ok('ancienne sauvegarde : chargée, fêtes à 0', Object.values(s.fetes || {}).every((v) => v === 0)); await p.context().close();
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
