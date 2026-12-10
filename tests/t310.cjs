// Fumée T310 : glossaire et recherche dans l'Aide, confirmation d'Effacer, infobulles.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/t310.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const erreurs = [];
  const url = `http://127.0.0.1:${srv.address().port}/`;
  let page;
  const charger = async (save) => {
    if (page) await page.close();
    page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    if (save) await page.addInitScript((x) => { if (!sessionStorage.getItem('fait')) { localStorage.clear(); localStorage.setItem('patator.save.v1', typeof x === 'string' ? x : JSON.stringify(x)); sessionStorage.setItem('fait', '1'); } }, save);
    await page.goto(url);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  };
  const res = {};
  await charger({ v: 1, t: Date.now() + 60000, temps: 900, patates: 300, cumul: 400, clics: 30, objets: { 'OBJ-01': 2 }, tuto: 9 });
  await page.click('#btn-aide-titre'); await page.waitForTimeout(300);
  const visibles = () => page.$$eval('#aide-liste details', (l) => l.filter((d) => !d.hidden).map((d) => d.querySelector('summary').textContent));
  res.total = (await visibles()).length;
  res.glossaire = await page.$$eval('.glossaire dt', (l) => l.length);
  await page.fill('#aide-recherche', 'synergie'); await page.waitForTimeout(150);
  res.synergie = await visibles();
  await page.fill('#aide-recherche', 'graine d or'); await page.waitForTimeout(150);
  res.graine = (await visibles()).length;
  await page.fill('#aide-recherche', 'zzzz'); await page.waitForTimeout(150);
  res.aucun = await page.isVisible('#aide-aucun');
  await page.screenshot({ path: path.join(CAP, 't310-aide.png') });
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  res.aideFermee = await page.evaluate(() => !document.querySelector('#dlg-aide').open);
  await page.evaluate(() => document.querySelector('#dlg-aide').close());
  // Effacer : confirmation maison, Annuler garde la partie
  await page.click('#btn-reglages-titre'); await page.waitForTimeout(200);
  await page.click('#r-effacer'); await page.waitForTimeout(200);
  res.confirmeEffacer = await page.textContent('#confirmer-texte');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  res.partieGardee = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')).objets['OBJ-01']);
  await page.click('#btn-jouer'); await page.waitForTimeout(400);
    // amélioration à 250 000 (UPG-06) avec 0,3/s de production : seuils franchis quel que soit l'événement en cours
  await charger({ v: 1, t: Date.now() + 60000, temps: 900, patates: 300000, cumul: 300000, clics: 1200, objets: { 'OBJ-01': 1 }, tuto: 9 });
  await page.click('#btn-jouer'); await page.waitForTimeout(400);
  const avant = await page.evaluate(() => document.querySelector('#nb-patates').textContent);
  await page.click('[data-onglet="ameliorations"]'); await page.waitForTimeout(200);
  res.prixUpg6 = await page.textContent('button[data-id="UPG-06"]');
  await page.click('button[data-id="UPG-06"]'); await page.waitForTimeout(200);
  res.grosAchat = { dialogue: await page.evaluate(() => document.querySelector('#dlg-confirmer').open), texte: await page.textContent('#confirmer-texte') };
  await page.click('#confirmer-oui'); await page.waitForTimeout(300);
  res.grosAchat.apres = [avant, await page.evaluate(() => document.querySelector('#nb-patates').textContent)];
  res.infobulles = await page.evaluate(() => [document.querySelector('#nb-pps').parentElement.title, document.querySelector('[data-onglet="succes"]').title]);
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
