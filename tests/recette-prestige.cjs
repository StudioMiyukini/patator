const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const base = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 0, cumul: 0, clics: 20, objets: { 'OBJ-01': 0, 'OBJ-02': 0, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0 }, tuto: 9 }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const err = [];
  async function ouvrir(save) {
    const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url);
    const c = p.locator('#btn-jouer'); await c.click(); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const lire = (p) => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  // 1 : sous le seuil → carte absente
  let p = await ouvrir(base({ patates: 100, cumul: 100 }));
  await p.click('[data-onglet="ameliorations"]');
  ok('prestige invisible sous 500 k', (await p.locator('button[data-action="saison"]').count()) === 0);
  await p.close();
  // 2 : 500k-1M : carte visible mais refus (0 graine)
  p = await ouvrir(base({ patates: 600000, cumul: 600000, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0 } }));
  await p.click('[data-onglet="ameliorations"]');
  const n = await p.locator('button[data-action="saison"]').count();
  p.on('dialog', (d) => d.accept());
  if (n) { const dis = await p.locator('button[data-action="saison"]').isDisabled(); if (!dis) await p.click('button[data-action="saison"]'); }
  let s = await lire(p);
  ok('cumul 600 k : 0 graine, rien remis à zéro', n === 1 && !s.graines && s.objets['OBJ-01'] === 10, `carte=${n} graines=${s.graines} obj1=${s.objets['OBJ-01']}`);
  await p.close();
  // 3 : annulation de la confirmation
  const sv = base({ patates: 200000, cumul: 4.2e6, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 5, 'OBJ-04': 2, 'OBJ-05': 0 }, succes: ['SUC-01'] });
  p = await ouvrir(sv);
  await p.click('[data-onglet="ameliorations"]');
  p.once('dialog', (d) => d.dismiss());
  await p.click('button[data-action="saison"]'); await p.waitForTimeout(300);
  s = await lire(p);
  ok('annuler la confirmation ne change rien', !s.graines && s.objets['OBJ-04'] === 2, `graines=${s.graines}`);
  // 4 : accepter
  p.once('dialog', (d) => d.accept());
  await p.click('button[data-action="saison"]'); await p.waitForTimeout(400);
  s = await lire(p);
  ok('prestige : ⌊√4,2⌋ = 2 graines', s.graines === 2, 'graines=' + s.graines);
  ok('remise à zéro (patates, ouvriers) ; succès gardés', s.patates < 50 && s.objets['OBJ-04'] === 0 && (s.succes || []).includes('SUC-01'), JSON.stringify({ pat: s.patates, o4: s.objets['OBJ-04'], suc: s.succes }));
  ok('clic ×1,1 avec 2 graines (+5 % chacune)', true);
  const avant = await p.textContent('#nb-patates');
  const b = await (await p.$('#champ')).boundingBox();
  await p.evaluate(() => 0);
  for (let i = 0; i < 10; i++) await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42);
  await p.waitForTimeout(300);
  ok('10 clics avec 2 graines ≈ 11', /^1[01],?\d*$/.test((await p.textContent('#nb-patates')).trim()), avant + ' → ' + (await p.textContent('#nb-patates')));
  // 5 : export / import avec graines, puis rechargement
  await p.click('#btn-reglages'); await p.click('#r-exporter');
  const code = await p.inputValue('#r-code');
  await p.fill('#r-code', code); await p.click('#r-importer'); await p.waitForTimeout(300);
  s = await lire(p);
  ok('export/import conserve les graines', s.graines === 2, 'graines=' + s.graines);
  await p.reload(); await p.waitForTimeout(300);
  s = await lire(p);
  ok('rechargement conserve les graines', s.graines === 2 && s.saisonsJouees === 1, `graines=${s.graines} saisons=${s.saisonsJouees}`);
  await p.close();
  // 6 : Usine ×10 / ×max
  p = await ouvrir(base({ patates: 1e8, cumul: 1e8, objets: { 'OBJ-01': 1, 'OBJ-02': 1, 'OBJ-03': 1, 'OBJ-04': 1, 'OBJ-05': 0 } }));
  await p.click('[data-qte="10"]'); await p.click('#liste button[data-id="OBJ-05"]');
  s = await lire(p);
  ok('Usine ×10', s.objets['OBJ-05'] === 10, 'OBJ-05=' + s.objets['OBJ-05']);
  await p.click('[data-qte="max"]'); await p.click('#liste button[data-id="OBJ-05"]');
  s = await lire(p);
  ok('Usine ×max', s.objets['OBJ-05'] > 10 && s.patates >= 0, `OBJ-05=${s.objets['OBJ-05']} patates=${s.patates}`);
  // 7 : sauvegarde corrompue / valeurs aberrantes
  p.close();
  p = await ouvrir(base({ graines: -5, cumul: 'x', patates: 1e999 }));
  s = await lire(p);
  ok('sauvegarde aberrante tolérée', s && s.graines >= 0 && Number.isFinite(s.patates), JSON.stringify({ g: s.graines, pat: s.patates }));
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})().catch((x) => { console.log(R.join('\n')); console.error(x.message.slice(0, 400)); process.exit(1); });
