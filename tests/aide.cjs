// Fumée T273 découvrabilité : page Aide (Réglages), annonce et pastille des nouveautés. NODE_PATH=… node tests/aide.cjs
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
    objets: { 'OBJ-01': 10, 'OBJ-02': 10, 'OBJ-03': 5 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const CAP = path.join(__dirname, '..', 'captures');
  let annonces = [];
  for (let i = 0; i < 20 && annonces.length < 2; i++) {
    await page.waitForTimeout(1000);
    annonces = [...new Set([...annonces, ...(await page.locator('.toast').allTextContents()).filter((t) => t.startsWith('Nouveau'))])];
  }
  const pastilles = await page.locator('.nouveau').count();
  await page.click('#btn-reglages');
  await page.waitForTimeout(300);
  await page.click('#r-aide');
  await page.waitForTimeout(300);
  const sections = await page.locator('#aide-liste summary').allTextContents();
  await page.locator('#aide-liste summary').nth(1).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(CAP, 't273-aide.png') });
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ annonces, pastilles, sections: sections.length, vus: s.vus, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
