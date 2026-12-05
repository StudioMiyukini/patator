// Fumée T280 Terroir : carte dans Améliorations, fonder (confirmation), acheter un bonus, sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/terroir.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20, graines: 150, saisonsJouees: 5,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, voie: 'VOI-02', voies: { 'VOI-02': 2 },
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.click('button[data-onglet="ameliorations"]');
  await page.waitForTimeout(300);
  const carte = await page.textContent('#liste button[data-action="terroir"]');
  await page.click('#liste button[data-action="terroir"]');
  const fonder = await page.textContent('#terroir-fonder');
  await page.click('#terroir-fonder');
  await page.click('#confirmer-oui');
  await page.waitForTimeout(300);
  await page.click('#terroir-bonus button[data-ter="TER-01"]');
  await page.waitForTimeout(200);
  const etat = await page.textContent('#terroir-etat');
  await page.screenshot({ path: path.join(CAP, 'terroir.png'), fullPage: true });
  await page.click('#dlg-terroir .fermer');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ carte, fonder, etat, graines: s.graines, voie: s.voie, terroirs: s.terroirs, pointsTerroir: s.pointsTerroir, terroir: s.terroir, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
