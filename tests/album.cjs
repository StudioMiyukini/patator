// Fumée T236 Album (ECR-13) : accès par le village et le croisement, pages, bonus.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/album.cjs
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
  await page.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, varietes: ['soleil', 'aurore', 'creme', 'pomme', 'bronze', 'betterave', 'menthe'], rares: ['rare-01', 'rare-05', 'rare-12'], clics: 150,
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.waitForTimeout(600);
  await page.click('#btn-village');
  await page.click('#dlg-village .btn-album');
  await page.waitForTimeout(400);
  const enHaut = await page.$eval('#dlg-album', (d) => d.scrollTop === 0);
  const total = await page.textContent('#album-total');
  const pages = await page.$$eval('#album-pages h3', (a) => a.map((h) => h.textContent));
  const connues = await page.$$eval('#album-pages li.connu', (a) => a.length);
  await page.screenshot({ path: path.join(CAP, 'album.png') });
  await page.click('#dlg-album .fermer');
  await page.click('#dlg-village .fermer');
  await page.click('#btn-croisement');
  await page.click('#dlg-croisement .btn-album');
  const depuisCroisement = await page.isVisible('#dlg-album');
  console.log(JSON.stringify({ enHaut, total, pages, connues, depuisCroisement, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
