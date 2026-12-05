// Livraison M (T284) : mini-jeux MJ-06..08 + quêtes du jour / de la semaine QUO-01..06.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises', 'marche'];
const O5 = { 'OBJ-01': 3, 'OBJ-02': 2, 'OBJ-03': 1, 'OBJ-04': 1, 'OBJ-05': 1 };
const base = (o) => Object.assign({ v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20, objets: O5, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    p.fermer = () => p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.vus = () => p.$$eval('#btn-mj06,#btn-mj07,#btn-mj08,#btn-quo', (bs) => bs.map((b) => b.id.replace('btn-', '') + ':' + (b.hidden || b.offsetParent === null ? 'cache' : 'vu')).join(' '));
    return p;
  }
  // visibilité par palier
  const pal = async (obj, att) => { const p = await ouvrir(base({ objets: obj })); const v = await p.vus(); ok(`visibilité ${JSON.stringify(obj).slice(0, 60)}`, att.test(v), v); await p.context().close(); };
  await pal({ 'OBJ-01': 3, 'OBJ-02': 2 }, /mj06:cache mj07:cache mj08:cache/);
  await pal({ 'OBJ-01': 3, 'OBJ-02': 2, 'OBJ-03': 1 }, /mj06:vu mj07:cache mj08:cache/);
  await pal({ 'OBJ-01': 3, 'OBJ-02': 2, 'OBJ-03': 1, 'OBJ-04': 1 }, /mj06:vu mj07:vu mj08:cache/);
  await pal(O5, /mj06:vu mj07:vu mj08:vu/);
  // MJ-06 Tri express (390), fermeture en cours, jeu complet, recharge
  let p = await ouvrir(base({}));
  await p.click('#btn-mj06'); await p.click('#mj2-zone .ligne button:first-child'); await p.waitForTimeout(200);
  await p.click('#dlg-mj2 .fermer'); await p.waitForTimeout(300);
  let s = await p.lire();
  ok('MJ-06 fermé en cours : rien gagné, pas de recharge, non compté', (s.mjJoues || 0) === 0 && !(s.mj2 && s.mj2['MJ-06'] > s.temps), JSON.stringify({ mj: s.mjJoues, mj2: s.mj2, pat: Math.round(s.patates) }));
  const pat0 = s.patates;
  await p.click('#btn-mj06');
  for (let i = 0; i < 12; i++) { await p.click('#mj2-zone .ligne button:first-child'); await p.waitForTimeout(60); }
  const ret = (await p.textContent('#mj2-retour')) || '';
  ok('MJ-06 terminé : score et gain affichés', /Score \d+ %.*patates/.test(ret), ret);
  await p.click('#dlg-mj2 .fermer'); s = await p.lire();
  ok('MJ-06 : mjJoues 1, recharge ≈ 3 min, patates gagnées', s.mjJoues === 1 && s.mj2['MJ-06'] - s.temps > 150 && s.mj2['MJ-06'] - s.temps <= 181 && s.patates > pat0, `mj=${s.mjJoues} recharge=${(s.mj2['MJ-06'] - s.temps).toFixed(0)} +${Math.round(s.patates - pat0)}`);
  const etat = await p.$eval('#btn-mj06', (b) => b.disabled || b.hidden || b.classList.contains('recharge') || /\d:\d\d/.test(b.textContent));
  ok('MJ-06 : bouton indisponible pendant la recharge', etat === true || etat);
  await p.context().close();
  // clavier MJ-06
  p = await ouvrir(base({}));
  await p.click('#btn-mj06'); const avant = await p.textContent('#mj2-zone'); await p.focus('#mj2-zone .ligne button:first-child'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const apres = await p.textContent('#mj2-zone');
  ok('MJ-06 au clavier : Entrée sur Garder fait avancer la patate', avant !== apres, avant.replace(/\s+/g, ' ').slice(0, 40) + ' → ' + apres.replace(/\s+/g, ' ').slice(0, 40));
  await p.context().close();
  // MJ-07 robot + MJ-08 + QUO-03 (3 mini-jeux finis)
  p = await ouvrir(base({}), { width: 1366, height: 768 });
  await p.click('#btn-mj06'); for (let i = 0; i < 12; i++) { await p.click('#mj2-zone .ligne button:first-child'); await p.waitForTimeout(60); } await p.click('#dlg-mj2 .fermer');
  await p.click('#btn-mj07'); const vu = {}; const lire = (k) => p.textContent(`#mj2-zone button[data-k="${k}"]`);
  for (let t = 0; t < 40; t++) {
    if (((await p.textContent('#mj2-retour')) || '').length) break;
    const c = []; for (let k = 0; k < 12; k++) if ((await lire(k)) === '?') c.push(k); if (!c.length) break;
    const a = c[0]; await p.click(`#mj2-zone button[data-k="${a}"]`); vu[a] = await lire(a);
    let b = Object.keys(vu).map(Number).find((k) => k !== a && vu[k] === vu[a] && c.includes(k)); if (b === undefined) b = c.find((k) => k !== a && vu[k] === undefined) ?? c[1];
    await p.click(`#mj2-zone button[data-k="${b}"]`); vu[b] = await lire(b); await p.waitForTimeout(800);
  }
  const r7 = (await p.textContent('#mj2-retour')) || ''; ok('MJ-07 terminé : score affiché', /Score \d+ %/.test(r7), r7); await p.click('#dlg-mj2 .fermer');
  await p.click('#btn-mj08');
  for (let m = 0; m < 3; m++) { for (let k = 1; k <= 3; k++) await p.click(`#mj2-zone .mj2-poids button:nth-child(${k})`); await p.click('#mj2-zone > button.gros'); await p.waitForTimeout(100); }
  const r8 = (await p.textContent('#mj2-retour')) || ''; ok('MJ-08 terminé : score affiché', /Score \d+ %|précision/i.test(r8), r8); await p.click('#dlg-mj2 .fermer');
  s = await p.lire(); ok('3 mini-jeux comptés (mjJoues = 3)', s.mjJoues === 3, '' + s.mjJoues);
  await p.waitForTimeout(300);
  await p.click('#btn-quo');
  const g0 = s.graines || 0;
  await p.click('#quo-liste button[data-quo="QUO-02"]', { force: true, timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200);
  s = await p.lire(); ok('QUO-02 non terminée : refus (graines inchangées)', (s.graines || 0) === g0 && !s.quo.faites.includes('QUO-02'), 'graines=' + s.graines);
  await p.click('#quo-liste button[data-quo="QUO-03"]'); await p.waitForTimeout(250);
  s = await p.lire(); ok('QUO-03 (3 mini-jeux) réclamée : +1 graine, marquée faite', (s.graines || 0) === g0 + 1 && s.quo.faites.includes('QUO-03'), `graines=${s.graines} faites=${s.quo.faites}`);
  await p.click('#quo-liste button[data-quo="QUO-03"]', { force: true, timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200);
  s = await p.lire(); ok('QUO-03 : pas de double réclamation', (s.graines || 0) === g0 + 1, 'graines=' + s.graines);
  ok('PC : pas de débordement', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.context().close();
  // changement de jour / de semaine
  const aujourdhui = new Date().toISOString().slice(0, 10);
  p = await ouvrir(base({ quo: { jour: '2026-12-03', semaine: '2026-S49', baseJour: { xp: 0, clics: 0, mj: 0, nuits: 0, defis: 0 }, baseSemaine: { xp: 0, clics: 0, mj: 0, nuits: 0, defis: 0 }, cible: 1000, faites: ['QUO-02', 'QUO-04'] } }));
  await p.click('#btn-quo'); await p.waitForTimeout(300); s = await p.lire();
  ok('nouveau jour : quêtes du jour remises, hebdo conservée', s.quo.jour !== '2026-12-03' && !s.quo.faites.includes('QUO-02') && s.quo.faites.includes('QUO-04'), JSON.stringify({ j: s.quo.jour, f: s.quo.faites }));
  await p.context().close();
  p = await ouvrir(base({ quo: { jour: aujourdhui, semaine: '2026-S10', baseJour: { xp: 0, clics: 0, mj: 0, nuits: 0, defis: 0 }, baseSemaine: { xp: 0, clics: 0, mj: 0, nuits: 0, defis: 0 }, cible: 1000, faites: ['QUO-04', 'QUO-01'] } }));
  await p.click('#btn-quo'); await p.waitForTimeout(300); s = await p.lire();
  ok('nouvelle semaine : hebdo remises, quotidienne conservée', !s.quo.faites.includes('QUO-04') && s.quo.faites.includes('QUO-01') && s.quo.semaine !== '2026-S10', JSON.stringify({ sem: s.quo.semaine, f: s.quo.faites }));
  await p.context().close();
  // aberrante + ancienne
  p = await ouvrir(base({ mj2: { 'MJ-06': 'x', 'ZZ': 5 }, mjJoues: -3, quo: { jour: 'pas-une-date', semaine: 12, baseJour: { xp: -1 }, cible: 'a', faites: ['QUO-01', 'QUO-01', 'XXX', 9] } }));
  await p.click('#btn-quo'); await p.waitForTimeout(300); s = await p.lire();
  ok('sauvegarde aberrante (quo, mj2, mjJoues) nettoyée', s.mjJoues >= 0 && Array.isArray(s.quo.faites) && s.quo.faites.every((f) => /^QUO-0[1-6]$/.test(f)) && /^\d{4}-\d\d-\d\d$/.test(s.quo.jour), JSON.stringify({ q: s.quo, mj: s.mjJoues }).slice(0, 220));
  await p.context().close();
  p = await ouvrir(base({})); s = await p.lire(); ok('ancienne sauvegarde (sans quo/mj2) : chargée', !!s.quo && (s.mjJoues || 0) === 0); await p.context().close();
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
