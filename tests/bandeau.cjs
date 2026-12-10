// Fumée revue T245 : bandeau de saison Repos à 390 px, aucun libellé rogné.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/bandeau.cjs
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
    v: 1, t: Date.now() + 60000, temps: 560, patates: 5000, cumul: 9000, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, varietes: ['aurore', 'menthe'],
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.waitForTimeout(600);
  const rognes = await page.$$eval('.bandeau > span:not([hidden])', (a) => a.filter((s) => s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().right > document.documentElement.clientWidth + 1).map((s) => s.textContent));
  const deborde = await page.$eval('.bandeau', (b) => [...b.children].filter((s) => !s.hidden && s.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 1).map((s) => s.id));
  if (deborde.length) erreurs.push('libellé hors du bandeau : ' + deborde.join(','));
  const textes = await page.$$eval('.bandeau > span:not([hidden])', (a) => a.map((s) => s.textContent));
  await page.screenshot({ path: path.join(CAP, 'bandeau-repos.png'), clip: { x: 0, y: 0, width: 390, height: 200 } });
  const boites = await page.$$eval('.bandeau, .bandeau > span, .scene', (a) => a.map((x) => { const r = x.getBoundingClientRect(); return [x.className || x.id, Math.round(r.top), Math.round(r.bottom), getComputedStyle(x).display]; }));
  console.log(JSON.stringify({ textes, rognes, boites, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
