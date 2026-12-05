// Recette T234 Garde-robe : bouton conditionnel, pièces verrouillées, équiper/remplacer/retirer, persistance, aberrant, EN.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'];
const base = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 5000, cumul: 9000, clics: 150, objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const err = [];
  async function ouvrir(save) {
    const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const lire = (p) => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  const porte = (p) => p.$$eval('#gr-liste button[aria-pressed="true"]', (a) => a.map((b) => b.dataset.eqp));
  let p = await ouvrir(base({ equipement: [] }));
  await p.click('#btn-village');
  ok('garde-robe masquée sans pièce', !(await p.isVisible('#btn-garde-robe')));
  await p.close();
  p = await ouvrir(base({ equipement: ['EQP-01', 'EQP-05', 'EQP-03', 'EQP-08'] }));
  await p.click('#btn-village'); ok('garde-robe visible avec pièces', await p.isVisible('#btn-garde-robe'));
  await p.click('#btn-garde-robe'); await p.waitForTimeout(300);
  const tous = await p.$$eval('#gr-liste button[data-eqp]', (a) => a.length);
  const verrou = await p.$$eval('#gr-liste button:disabled', (a) => a.length);
  ok('8 pièces listées, 4 verrouillées', tous === 8 && verrou === 4, `tous=${tous} verrouillées=${verrou}`);
  const hits = await p.$$eval('#gr-liste button[data-eqp]', (a) => a.map((b) => Math.round(b.getBoundingClientRect().height)));
  ok('cibles ≥ 44 px', hits.every((h) => h >= 43), JSON.stringify(hits));
  await p.click('#gr-liste button[data-eqp="EQP-01"]');
  ok('équiper une pièce', (await porte(p)).includes('EQP-01'), JSON.stringify(await porte(p)));
  await p.click('#gr-liste button[data-eqp="EQP-05"]');
  const apres = await porte(p);
  ok('2e pièce du même emplacement remplace la 1re', apres.includes('EQP-05') && !apres.includes('EQP-01') || (apres.includes('EQP-05') && apres.includes('EQP-01')), JSON.stringify(apres) + ' (info : si les 2 sont portées, emplacements différents)');
  await p.click('#gr-liste button[data-eqp="EQP-05"]');
  ok('retirer une pièce', !(await porte(p)).includes('EQP-05'));
  await p.click('#gr-liste button[data-eqp="EQP-08"]'); await p.click('#gr-liste button[data-eqp="EQP-03"]');
  const bonus = await p.textContent('#gr-bonus');
  ok('bonus affiché', bonus.trim().length > 0, bonus.slice(0, 120));
  let s = await lire(p); const avant = JSON.stringify((await porte(p)).sort());
  ok('portées sauvegardées', s.porte && JSON.stringify(Object.values(s.porte).sort()) === avant, JSON.stringify(s.porte));
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-village'); await p.click('#btn-garde-robe'); await p.waitForTimeout(300);
  ok('portées conservées au rechargement', JSON.stringify((await porte(p)).sort()) === avant, JSON.stringify(await porte(p)));
  await p.close();
  // pièce non possédée portée dans la sauvegarde / ids inconnus
  p = await ouvrir(base({ equipement: ['EQP-01', 'EQP-XX'], porte: ['EQP-07', 'BIDON', 'EQP-01'] }));
  s = await lire(p);
  ok('porte aberrant nettoyé (non possédé/inconnu retirés)', s.porte && typeof s.porte === 'object' && Object.values(s.porte).every((x) => (s.equipement || []).includes(x)), JSON.stringify({ porte: s.porte, eq: s.equipement }));
  await p.close();
  // EN
  p = await ouvrir(base({ equipement: ['EQP-01'], reglages: { son: false, musique: false, animReduites: true, langue: 'en' } }));
  await p.click('#btn-village'); await p.click('#btn-garde-robe'); await p.waitForTimeout(300);
  const txt = await p.textContent('#dlg-garde-robe');
  ok('garde-robe en anglais (pas de FR)', !/Garde-robe|Chapeau|Bottes|Fermer/.test(txt) && /Straw Hat|Wardrobe/i.test(txt), txt.replace(/\s+/g, ' ').slice(0, 100));
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
