// Fumée T236 Mondes : Vallée aux Serres après 1 prestige, Four à gratin et Moulin à purée (achat, scène).
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/monde.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 9e7, cumul: 9e7, saisonsJouees: 1, graines: 3, clics: 20,
    objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4, 'OBJ-04': 3, 'OBJ-05': 2, 'OBJ-06': 1 }, tuto: 9, varietes: ['aurore', 'menthe'],
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.waitForTimeout(500);
  const moulin = page.locator('#liste button[data-action="objet"][data-id="OBJ-07"]');
  const vus = { four: await page.locator('#liste button[data-id="OBJ-06"]').count(), moulin: await moulin.count() };
  if (vus.moulin) await moulin.first().click();
  await page.waitForTimeout(400);
  const nbMoulin = await page.$eval('#liste button[data-id="OBJ-07"]', (b) => b.closest('li').querySelector('.nb')?.textContent);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(CAP, 'monde-vallee.png'), clip: { x: 0, y: 0, width: 390, height: 520 } });
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ vus, nbMoulin, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
