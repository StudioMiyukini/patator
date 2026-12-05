// Fumée T233 Village (ECR-12) : PNJ visibles, dialogue, quête rendue (récompense, sauvegarde), bouton doré.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/village.cjs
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
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, varietes: ['aurore', 'menthe'], clics: 150,
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.waitForTimeout(600);
  const visible = await page.isVisible('#btn-village');
  const dore = await page.$eval('#btn-village', (b) => b.classList.contains('points'));
  await page.click('#btn-village');
  const pnj = await page.$$eval('#village-liste .village-pnj h3 span', (a) => a.map((x) => x.firstChild.textContent));
  const bulles = [await page.textContent('#village-liste .village-bulle')];
  await page.click('#village-liste button[data-pnj="rosalie"][data-a="parler"]');
  bulles.push(await page.textContent('#village-liste .village-bulle'));
  await page.keyboard.press('Enter'); // focus conservé sur « Suite »
  bulles.push(await page.textContent('#village-liste .village-bulle'));
  await page.screenshot({ path: path.join(CAP, 'village.png'), fullPage: true });
  const avant = await page.textContent('#nb-patates');
  await page.click('#village-liste button[data-pnj="rosalie"][data-a="rendre"]');
  await page.waitForTimeout(200);
  const merci = await page.textContent('#village-liste .village-bulle');
  const objectif = await page.textContent('#village-liste .village-objectif');
  await page.screenshot({ path: path.join(CAP, 'village-rendu.png') });
  await page.click('#dlg-village .fermer');
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ visible, dore, pnj, bulles, avant, apres: await page.textContent('#nb-patates'), merci, objectif, quetes: s.quetes, equipement: s.equipement, doreApres: await page.$eval('#btn-village', (b) => b.classList.contains('points')), erreurs }, null, 1));
  await nav.close(); srv.close();
})();
