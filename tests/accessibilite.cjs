// Fumée T286 : texte très grand + haut contraste + repères daltoniens ; réglages, bilan enrichi, mini-jeu Tri.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/accessibilite.cjs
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
    objets: { 'OBJ-01': 3, 'OBJ-02': 2, 'OBJ-03': 1 }, tuto: 9,
    reglages: { son: false, musique: false, texte: 1.3, contraste: true, daltonien: true },
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises', 'marche'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(500);
  const etat = await page.evaluate(() => ({ taille: document.documentElement.style.fontSize, classes: document.body.className }));
  await page.screenshot({ path: path.join(CAP, 't286-ferme.png'), clip: { x: 0, y: 0, width: 390, height: 600 } });
  await page.click('#btn-reglages');
  await page.waitForTimeout(200);
  const reglages = await page.evaluate(() => ({ texte: document.querySelector('#r-texte').value, contraste: document.querySelector('#r-contraste').checked, daltonien: document.querySelector('#r-daltonien').checked }));
  await page.screenshot({ path: path.join(CAP, 't286-reglages.png'), fullPage: true });
  await page.click('#r-stats');
  await page.waitForTimeout(200);
  const lignes = await page.$$eval('#stats-liste dt', (d) => d.length);
  await page.screenshot({ path: path.join(CAP, 't286-bilan.png'), fullPage: true });
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.click('#btn-mj06');
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(CAP, 't286-tri.png'), clip: { x: 0, y: 0, width: 390, height: 600 } });
  console.log(JSON.stringify({ etat, reglages, lignes, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
