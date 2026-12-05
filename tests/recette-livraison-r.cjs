const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const def = ['poule','arroseur','poule','piege','poule','arroseur','poule','epouvantail'].map((id) => ({ id, niveau: 4, paye: 100 }));
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 10, patates: 1e6, cumul: 1e7, clics: 20, nuits: 6, graines: 5, objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9, vus: VUS, defense: def }, o);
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
  let p = await ouvrir(base({ nuits: 4, defense: [] })); await p.click('#btn-defis').catch(() => {}); await p.waitForTimeout(300);
  ok('< 5 nuits : bouton rush désactivé', await p.locator('#defis-liste button[data-action="rush"]').isDisabled()); await p.context().close();
  const sem = Math.floor((Date.now() / 86400000 + 3) / 7);
  p = await ouvrir(base({ nuits: 6, rush: { semaine: sem, grainesSemaine: 3, semaines: 1, derniere: sem, recompenses: ['BRU-01', 'BRU-02'], classement: [{ score: 100, date: '2026-12-01' }] } }));
  const s0 = await p.lire(); const rech0 = s0.rechargeNuit ?? s0.nuitRecharge ?? null;
  await p.click('#btn-defis'); await p.click('#defis-liste button[data-action="rush"]'); await p.click('#nuit-panneau button[data-a="lancer"]');
  await p.waitForSelector('#nuit-panneau button[data-a="retour"]', { timeout: 300000 });
  const bilan = await p.textContent('#nuit-panneau'); await p.click('#nuit-panneau button[data-a="retour"]'); await p.waitForTimeout(500);
  const s = await p.lire();
  ok('2e rush même semaine : graines inchangées (5)', s.graines === 5 && s.rush.grainesSemaine === 3, 'graines ' + s.graines);
  ok('compteur de nuits inchangé', s.nuits === 6);
  ok('recharge inchangée', JSON.stringify(Object.fromEntries(Object.entries(s).filter(([k]) => /rech/i.test(k)))) === JSON.stringify(Object.fromEntries(Object.entries(s0).filter(([k]) => /rech/i.test(k)))));
  ok('classement 2 entrées triées/bornées', s.rush.classement.length === 2, JSON.stringify(s.rush.classement));
  ok('pas de récompense unique redonnée', !/Récompense unique/.test(bilan), bilan.slice(0, 120));
  await p.reload(); await p.waitForTimeout(500); const s2 = await p.lire(); ok('rush tient un rechargement', s2.rush?.classement.length === 2);
  ok('aucune erreur JS', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
