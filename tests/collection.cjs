// Fumée T281 : titres de ferme (défis → porter, bandeau, fanion), bestiaire (fiches, bonus), sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/collection.cjs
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
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, defisFaits: { 'DEF-01': 3, 'DEF-02': 0, 'DEF-03': 1, 'DEF-04': 0 },
    bestiaire: { doryphore: 60, rat: 12, limace: 3, mildiou: 1 },
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.click('#btn-defis');
  await page.click('#btn-titres');
  const titres = await page.$$eval('#titres-liste button', (bs) => bs.map((b) => `${b.dataset.tit}:${b.disabled ? 'off' : 'on'}`));
  await page.click('#titres-liste button[data-tit="TIT-02"]');
  const porte = await page.getAttribute('#titres-liste button[data-tit="TIT-02"]', 'aria-pressed');
  await page.screenshot({ path: path.join(CAP, 't281-titres.png'), fullPage: true });
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(1200);
  const bandeau = await page.textContent('#titre-ferme');
  await page.screenshot({ path: path.join(CAP, 't281-ferme.png'), clip: { x: 0, y: 0, width: 390, height: 420 } });
  await page.evaluate(() => document.querySelector('#dlg-album .btn-bestiaire').click());
  await page.waitForTimeout(300);
  const bonus = await page.textContent('#bestiaire-bonus');
  const fiches = await page.$$eval('#bestiaire-liste li', (ls) => ls.map((l) => l.className));
  await page.screenshot({ path: path.join(CAP, 't281-bestiaire.png'), fullPage: true });
  await page.click('#dlg-bestiaire .fermer');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ titres, porte, bandeau, bonus, fiches, titre: s.titre, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
