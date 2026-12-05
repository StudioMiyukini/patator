// Fumée T285 : fête de la saison (bouton du bandeau, compte à rebours, une fois par passage), sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/fetes.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9,
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(600);
  const bouton = await page.textContent('#btn-fete');
  const pps0 = await page.textContent('#nb-pps');
  await page.click('#btn-fete');
  await page.waitForTimeout(600);
  const pps1 = await page.textContent('#nb-pps');
  const enCours = await page.textContent('#fete');
  const encoreVisible = await page.isVisible('#btn-fete');
  await page.screenshot({ path: path.join(CAP, 't285-fete.png'), clip: { x: 0, y: 0, width: 390, height: 360 } });
  await page.waitForTimeout(1200);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ bouton, pps0, pps1, enCours, encoreVisible, fetes: s.fetes, feteSaison: s.feteSaison, fete: s.fete, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
