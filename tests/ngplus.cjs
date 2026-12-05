// Fumée T287 : écran de fin (épilogue, bilan), Nouvelle partie+ avec un trophée, nouvelle ferme.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/ngplus.cjs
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
  const page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 7300, patates: 5e8, cumul: 9e8, clics: 2000, nuits: 10, finVue: true, succes: ['SUC-01', 'SUC-02'],
    objets: { 'OBJ-01': 30, 'OBJ-02': 20, 'OBJ-03': 10 }, tuto: 9, voies: { 'VOI-03': 2 }, quetes: ['QUE-01'],
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises', 'marche'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('#btn-fin-revoir').click());
  await page.waitForTimeout(300);
  const epilogue = await page.$$eval('#fin-epilogue p', (ps) => ps.length);
  const ng = await page.isVisible('#fin-ngplus');
  await page.screenshot({ path: path.join(CAP, 't287-fin.png'), fullPage: true });
  await page.click('#fin-trophees button[data-tro="TRO-02"]');
  await page.click('#confirmer-oui');
  await page.waitForTimeout(500);
  const ouverts = await page.$$eval('dialog[open]', (d) => d.map((x) => x.id));
  const patates = await page.textContent('#nb-patates');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ epilogue, ng, ouverts, patates, ngPlus: s.ngPlus, trophees: s.trophees, nuits: s.nuits, succes: s.succes, finVue: s.finVue, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
