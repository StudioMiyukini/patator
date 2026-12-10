// Fumée T272 maîtrises : section du dialogue des talents, choix, respécialisation. NODE_PATH=… node tests/maitrises.cjs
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
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  page.on('dialog', (d) => d.accept());
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 200000, cumul: 4.2e6, clics: 20,
    objets: { 'OBJ-01': 10, 'OBJ-02': 10, 'OBJ-03': 5 }, tuto: 9, savoir: 5, graines: 4, xp: 5e7,
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const CAP = path.join(__dirname, '..', 'captures');
  await page.waitForTimeout(500);
  await page.click('#btn-rpg');
  await page.waitForTimeout(400);
  await page.click('#mai-liste button[data-id="MAI-02"]');
  await page.waitForTimeout(300);
  await page.click('#mai-liste button[data-id="MAI-03"]');
  await page.waitForTimeout(300);
  const points = await page.textContent('#mai-points');
  const etats = await page.locator('#mai-liste button').allTextContents();
  await page.locator('#mai-points').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await page.screenshot({ path: path.join(CAP, 't272-maitrises.png') });
  await page.click('#mai-respec');
  await page.waitForTimeout(300);
  await page.click('#confirmer-oui');
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ points, etats, apresRespec: s.maitrises, graines: s.graines, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
