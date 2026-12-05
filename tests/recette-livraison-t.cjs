const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 10, patates: 2e5, cumul: 4.2e6, clics: 20, objets: { 'OBJ-01': 10, 'OBJ-02': 10, 'OBJ-03': 5, 'OBJ-04': 2, 'OBJ-05': 2 }, tuto: 9, vus: VUS, voies: { 'VOI-02': 1 }, voie: 'VOI-02' }, o);
const num = (t) => parseFloat(t.replace(/\s/g, '').replace(',', '.'));
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x)));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    p.pps = async () => num(await p.textContent('#nb-pps'));
    p.gainClic = async () => { let m = 1e18; for (let i = 0; i < 4; i++) { const a = (await p.lire()).patates; const b = await (await p.$('#champ')).boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42); const c = (await p.lire()).patates; m = Math.min(m, c - a); await p.waitForTimeout(300); } return m; };
    p.cout = () => p.evaluate(() => (document.querySelector('#liste button[data-id="OBJ-01"]')?.textContent || ''));
    return p;
  }
  const clicSeul = async (mods) => { const p = await ouvrir(base({ mods, modsDebut: 0, objets: {}, patates: 100, cumul: 100 })); const a = (await p.lire()).patates; const b = await (await p.$('#champ')).boundingBox(); for (let i = 0; i < 10; i++) await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42); const c = (await p.lire()).patates; await p.context().close(); return (c - a) / 10; };
  const mesure = async (mods, extra) => { const p = await ouvrir(base({ mods, modsDebut: 0, ...(extra || {}) })); const r = { pps: await p.pps(), clic: await p.gainClic(), cout: await p.cout() }; await p.context().close(); return r; };
  const b = await mesure([]);
  const m1 = await mesure(['MOD-01']), m2 = await mesure(['MOD-02']), m3 = await mesure(['MOD-03']), m4 = await mesure(['MOD-04']);
  const c0 = await clicSeul([]), c1 = await clicSeul(['MOD-01']), c4 = await clicSeul(['MOD-04']);
  ok('MOD-01 clic ×0,5', c0 > 0 && Math.abs(c1 / c0 - 0.5) < 0.1, `${c1}/${c0}`);
  ok('MOD-02 prod ×0,75', Math.abs(m2.pps / b.pps - 0.75) < 0.05, `${m2.pps}/${b.pps}`);
  ok('MOD-03 prix +50 %', m3.cout !== b.cout, `${b.cout.replace(/\s+/g, ' ').slice(0, 60)} → ${m3.cout.replace(/\s+/g, ' ').slice(0, 60)}`);
  ok('MOD-04 clics nuls', c0 > 0 && c4 <= 0.0001, String(c4));
  // graines au prestige suivant
  async function prestige(save) { const p = await ouvrir(save); await p.click('[data-onglet="ameliorations"]'); await p.locator('button[data-action="saison"]').click({ force: true }); await p.waitForTimeout(500); await p.click('#voie-choix button[data-voie="VOI-02"]'); await p.click('#confirmer-oui', { timeout: 2000 }).catch(() => {}); await p.waitForTimeout(800); const s = await p.lire(); await p.context().close(); return s; }
  const sB = await prestige(base({ mods: [], modsDebut: 0 }));
  const sM = await prestige(base({ mods: ['MOD-02', 'MOD-05'], modsDebut: 0 }));
  ok('graines ×1,6 avec MOD-02+05', sM.graines > sB.graines && Math.abs(sM.graines / sB.graines - 1.6) <= 0.35, `${sM.graines} vs ${sB.graines}`);
  const sTard = await prestige(base({ mods: ['MOD-06'], modsDebut: 0, temps: 2000 }));
  const sTot = await prestige(base({ mods: ['MOD-06'], modsDebut: 0, temps: 1000 }));
  ok('MOD-06 : bonus perdu après 30 min', sTot.graines > sTard.graines && sTard.graines === sB.graines, `${sTot.graines} (<30 min) / ${sTard.graines} (>30 min) / base ${sB.graines}`);
  const a = await ouvrir(base({ mods: ['garbage', 'MOD-02', 'MOD-02'], modsDebut: 'x' })); const sa = await a.lire(); ok('sauvegarde aberrante bornée', Array.isArray(sa.mods || []) && (sa.mods || []).every((x) => /^MOD-0[1-6]$/.test(x)) && new Set(sa.mods).size === sa.mods.length, JSON.stringify(sa.mods));
  const o = await ouvrir(base({})); ok('ancienne sauvegarde sans mods', ((await o.lire()).mods || []).length === 0);
  ok('aucune erreur JS', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
