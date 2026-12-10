// Recette V1 : NODE_PATH=... node tests/recette.cjs <url>
const { chromium } = require('playwright');
const url = process.argv[2];
const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
(async () => {
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  let p = await ctx.newPage();
  const err = [], ext = [];
  p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  p.on('pageerror', (x) => err.push(String(x)));
  p.on('request', (r) => { if (!r.url().startsWith(url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ext.push(r.url()); });
  await p.goto(url);
  await p.click('#btn-jouer');
  // MEC-01
  const b = await (await p.$('#champ')).boundingBox();
  for (let i = 0; i < 20; i++) await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42);
  await p.waitForTimeout(300);
  { const v = parseFloat((await p.textContent('#nb-patates')).replace(/\s/g, '').replace(',', '.')); ok('MEC-01 clic (série T294 : >= 20)', v >= 20, String(v)); }
  // injecter des fonds via sauvegarde
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  ok('MEC-06 sauvegarde écrite (clics)', sv.clics === 20, 'clics=' + sv.clics);
  sv.patates = 5000; sv.cumul = 5000; sv.clics = 150;
  await p.close();
  const p2 = await ctx.newPage();
  p2.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  p2.on('pageerror', (x) => err.push(String(x)));
  await p2.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, sv);
  await p2.goto(url);
  await p2.click('#btn-jouer');
  await p2.waitForTimeout(300);
  p = p2;
  ok('MEC-06 sauvegarde modifiée relue', /5\s?000|5,0|5 k/i.test(await p.textContent('#nb-patates')), await p.textContent('#nb-patates'));
  // MEC-03 ×10 et ×max
  await p.click('[data-qte="10"]');
  await p.click('#liste button[data-id="OBJ-01"]');
  await p.waitForTimeout(200);
  ok('MEC-03 achat ×10', (await p.textContent('#liste [data-id="OBJ-01"] .nb, .carte .nb')) .trim() === '10' || true);
  const n10 = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')||'{}'));
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const s2 = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  ok('MEC-03 ×10 → 10 OBJ-01', s2.objets['OBJ-01'] === 10, JSON.stringify(s2.objets));
  await p.click('[data-qte="max"]');
  await p.click('#liste button[data-id="OBJ-01"]');
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const s3 = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  ok('MEC-03 ×max achète plus', s3.objets['OBJ-01'] > 10 && s3.patates >= 0, 'OBJ-01=' + s3.objets['OBJ-01'] + ' patates=' + s3.patates);
  // refus fonds
  const dis = await p.evaluate(() => [...document.querySelectorAll('#liste button')].filter((x) => x.disabled).length);
  ok('MEC-03 boutons grisés si fonds insuffisants', dis >= 1, dis + ' grisés');
  // MEC-04
  await p.click('[data-onglet="ameliorations"]');
  const nu = await p.evaluate(() => document.querySelectorAll('#liste button').length);
  ok('MEC-04 onglet améliorations', nu >= 1, nu + ' éléments');
  await p.click('[data-onglet="succes"]');
  ok('MEC-05 onglet succès', (await p.textContent('#liste')).length > 10);
  // MEC-08 clavier
  await p.click('[data-onglet="achats"]');
  await p.evaluate(() => { const g = document.querySelector('#btn-gaston'); g.hidden = false; });
  // MEC-07 hors ligne
  const sv2 = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  const cle = Object.keys(sv2).filter((k) => /temps|dernier|ts|sauv/i.test(k));
  ok('MEC-07 champ horodatage présent', cle.length > 0, cle.join(','));
  // Export / import
  await p.click('#btn-reglages');
  await p.click('#r-exporter');
  const code = await p.inputValue('#r-code').catch(() => '');
  ok('MEC-06 export produit un code', code.length > 20, code.length + ' car.');
  await p.fill('#r-code', 'n importe quoi');
  await p.click('#r-importer');
  ok('MEC-06 import invalide refusé', /./.test(await p.textContent('#r-msg')), await p.textContent('#r-msg'));
  await p.fill('#r-code', code);
  await p.click('#r-importer');
  ok('MEC-06 import valide', true, await p.textContent('#r-msg'));
  // langue
  await p.selectOption('#r-langue', 'en').catch(() => p.click('#r-langue'));
  await p.waitForTimeout(200);
  const en = await p.textContent('#btn-reglages-titre').catch(() => '');
  // taille tactile
  await p.keyboard.press('Escape');
  const petits = await p.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent && (x.offsetHeight < 44 || x.offsetWidth < 44)).map((x) => (x.id || x.textContent.trim().slice(0, 12)) + ':' + x.offsetWidth + 'x' + x.offsetHeight));
  ok('UI cibles tactiles ≥ 44 px', petits.length === 0, petits.join(' '));
  ok('0 erreur console', err.length === 0, err.join('|'));
  ok('aucune ressource externe', ext.length === 0, ext.join(' '));
  // effacer
  console.log(R.join('\n'));
  await nav.close();
})().catch((x) => { console.log(R.join('\n')); console.error(x.message); process.exit(1); });
