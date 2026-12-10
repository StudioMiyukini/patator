// Fumée T268 défis : dialogue, défi du jour, lancement DEF-01 (sans clic), bandeau. NODE_PATH=… node tests/defis.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  page.on('dialog', (d) => d.accept());
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 200000, cumul: 4.2e6, clics: 20,
    objets: { 'OBJ-01': 10, 'OBJ-02': 10, 'OBJ-03': 5 }, tuto: 9,
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const CAP = path.join(__dirname, '..', 'captures');
  const visible = await page.isVisible('#btn-defis');
  await page.click('#btn-defis');
  await page.waitForTimeout(300);
  const cartes = await page.locator('#defis-liste h3').allTextContents();
  await page.screenshot({ path: path.join(CAP, 't268-defis.png') });
  await page.click('#defis-liste button[data-action="defi"][data-id="DEF-01"]');
  await page.waitForTimeout(500);
  const avant = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')).clics);
  for (let i = 0; i < 5; i++) await page.click('#btn-recolter');
  await page.waitForTimeout(1500);
  const bandeau = await page.textContent('#defi');
  await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await page.screenshot({ path: path.join(CAP, 't268-bandeau.png'), clip: { x: 0, y: 0, width: 390, height: 200 } });
  await page.click('#btn-defis');
  await page.waitForTimeout(300);
  const boutons = await page.locator('#defis-liste button').allTextContents();
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ visible, cartes, bandeau, boutons, defi: s.defi && s.defi.id, clicsAvant: avant, clicsApres: s.clics, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
