// Fumée T290 Boss-rush : carte dans les Défis, rush lancé avec une défense niveau 4, bilan (score, classement, récompense), sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/rush.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 1e6, cumul: 1e7, clics: 20, nuits: 6, graines: 0,
    objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
    defense: ['poule', 'arroseur', 'poule', 'piege', 'poule', 'arroseur', 'poule', 'epouvantail'].map((id) => ({ id, niveau: 4, paye: 100 })),
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(500);
  await page.click('#btn-defis');
  await page.waitForTimeout(300);
  const carte = await page.textContent('#defis-liste li:nth-child(2)');
  await page.screenshot({ path: path.join(CAP, 'rush-defis.png'), fullPage: true });
  await page.click('#defis-liste button[data-action="rush"]');
  await page.waitForTimeout(300);
  const titre = await page.textContent('#nuit-titre');
  await page.click('#nuit-panneau button[data-a="lancer"]');
  await page.waitForTimeout(25000);
  await page.screenshot({ path: path.join(CAP, 'rush-nuit.png') });
  await page.waitForSelector('#nuit-panneau button[data-a="retour"]', { timeout: 300000 });
  const bilan = await page.textContent('#nuit-panneau');
  await page.screenshot({ path: path.join(CAP, 'rush-bilan.png') });
  await page.click('#nuit-panneau button[data-a="retour"]');
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  if (s.nuits !== 6) erreurs.push('le rush a compté une nuit : ' + s.nuits);
  if (!s.rush || !s.rush.classement.length) erreurs.push('classement du rush absent');
  console.log(JSON.stringify({ carte, titre, bilan, rush: s.rush, graines: s.graines, nuits: s.nuits, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
