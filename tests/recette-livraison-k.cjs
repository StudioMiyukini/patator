// Livraison K (T280) : méta-prestige Terroir (carte, seuils 50/100, fonder, achats TER, refus sans points, TER-05, succès, ancienne save, Aide).
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20, graines: 150, saisonsJouees: 5, objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, voie: 'VOI-02', voies: { 'VOI-02': 2 }, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 } }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.locator('button[data-onglet="ameliorations"]').click(); await p.waitForTimeout(300);
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    return p;
  }
  const carte = '#liste button[data-action="terroir"]';
  // seuils
  let p = await ouvrir(base({ graines: 49 }));
  ok('49 graines : pas de carte Terroir', (await p.locator(carte).count()) === 0); await p.close();
  p = await ouvrir(base({ graines: 60 }));
  ok('60 graines : carte visible', (await p.locator(carte).count()) === 1);
  await p.click(carte);
  ok('60 graines : Fonder impossible (désactivé ou message)', (await p.isDisabled('#terroir-fonder')) || /Il faut 100/.test((await p.textContent('#terroir-fonder')) + (await p.textContent('#terroir-etat'))), (await p.textContent('#terroir-fonder')).trim());
  const avant = await p.lire();
  await p.click('#terroir-fonder', { force: true, timeout: 2000 }).catch(() => {}); await p.waitForTimeout(200);
  const apres = await p.lire();
  ok('60 graines : rien n\'est consommé', apres.graines === 60 && !(apres.terroirs > 0), 'graines=' + apres.graines); await p.close();
  // fonder
  p = await ouvrir(base({}), { width: 1366, height: 768 });
  await p.click(carte);
  ok('150 graines : bouton « Fonder … +2 point(s) »', /\+2|2 point/.test(await p.textContent('#terroir-fonder')), (await p.textContent('#terroir-fonder')).trim());
  await p.click('#terroir-fonder'); await p.waitForTimeout(200);
  ok('confirmation demandée', await p.isVisible('#confirmer-oui'));
  await p.click('#confirmer-oui'); await p.waitForTimeout(300);
  let s = await p.lire();
  ok('fondé : 1 terroir, 2 points, graines 0, voie retirée, voies à 0', s.terroirs === 1 && s.pointsTerroir === 2 && s.graines === 0 && !s.voie && Object.values(s.voies || {}).every((v) => v === 0), JSON.stringify({ t: s.terroirs, p: s.pointsTerroir, g: s.graines, voie: s.voie, voies: s.voies }));
  ok('saison remise à zéro (patates/objets)', (s.objets['OBJ-02'] || 0) === 0 && s.patates < 5000, 'patates=' + Math.round(s.patates));
  ok('SUC-37 Retour à la terre', s.succes.includes('SUC-37'), JSON.stringify(s.succes.filter((x) => /SUC-3[6-9]|SUC-40/.test(x))));
  ok('état : 1 terroir · +10 %', /1 terroir/.test(await p.textContent('#terroir-etat')) && /10 %/.test(await p.textContent('#terroir-etat')), (await p.textContent('#terroir-etat')).trim());
  // achats
  await p.click('#terroir-bonus button[data-ter="TER-01"]'); await p.waitForTimeout(200);
  s = await p.lire(); ok('TER-01 niv. 1 (coût 1), 1 point restant', s.terroir['TER-01'] === 1 && s.pointsTerroir === 1, JSON.stringify(s.terroir) + ' pts=' + s.pointsTerroir);
  await p.click('#terroir-bonus button[data-ter="TER-01"]', { force: true, timeout: 2000 }).catch(() => {}); await p.waitForTimeout(200);
  s = await p.lire(); ok('TER-01 niv. 2 refusé (coût 2, 1 point)', s.terroir['TER-01'] === 1 && s.pointsTerroir === 1, JSON.stringify(s.terroir) + ' pts=' + s.pointsTerroir);
  await p.click('#terroir-bonus button[data-ter="TER-02"]'); await p.waitForTimeout(200);
  s = await p.lire(); ok('TER-02 niv. 1 acheté, 0 point', s.terroir['TER-02'] === 1 && s.pointsTerroir === 0);
  await p.click('#terroir-bonus button[data-ter="TER-03"]', { force: true, timeout: 2000 }).catch(() => {}); await p.waitForTimeout(200);
  s = await p.lire(); ok('sans point : TER-03 refusé', !(s.terroir['TER-03'] > 0));
  ok('pas de débordement PC', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300); s = await p.lire();
  ok('persistance au rechargement', s.terroirs === 1 && s.terroir['TER-01'] === 1 && s.terroir['TER-02'] === 1);
  await p.close();
  // TER-05 : pécule de début de saison
  p = await ouvrir(base({ graines: 0, terroirs: 1, pointsTerroir: 0, terroir: { 'TER-05': 1 }, patates: 0, cumul: 1e6 }));
  const b = p.locator('button[data-action="saison"]');
  if (await b.count()) { await b.first().click(); await p.waitForTimeout(300); const v = p.locator('#voie-choix button').first(); if (await v.count()) await v.click(); const ok2 = p.locator('#confirmer-oui'); if (await ok2.isVisible().catch(() => false)) await ok2.click(); await p.waitForTimeout(400); }
  s = await p.lire(); ok('TER-05 niv. 1 : nouvelle saison démarre avec ≥ 10 k patates', s.patates >= 10000 && s.patates < 1e6, 'patates=' + Math.round(s.patates) + ' saisonsJouees=' + s.saisonsJouees);
  await p.close();
  // ancienne sauvegarde (sans champs terroir) + sauvegarde aberrante
  p = await ouvrir(base({ graines: 10 })); s = await p.lire();
  ok('ancienne sauvegarde : chargée, terroirs 0', (s.terroirs || 0) === 0 && s.graines === 10); await p.close();
  p = await ouvrir(base({ terroirs: -5, pointsTerroir: 'x', terroir: { 'TER-01': 99, 'TER-99': 2, 'TER-02': -1 } })); s = await p.lire();
  ok('sauvegarde aberrante bornée', s.terroirs >= 0 && Number.isFinite(s.pointsTerroir) && s.terroir['TER-01'] <= 3 && !('TER-99' in s.terroir) && !(s.terroir['TER-02'] < 0), JSON.stringify({ t: s.terroirs, p: s.pointsTerroir, ter: s.terroir })); await p.close();
  // Aide
  p = await ouvrir(base({}));
  await p.click('#btn-reglages'); await p.click('#r-aide'); await p.waitForTimeout(300);
  ok('Aide : section Terroir', /terroir/i.test(await p.textContent('#aide-liste')));
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
