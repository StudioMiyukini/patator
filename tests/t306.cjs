// Fumée T306 : astuce du jour, progression (objectifs + collection), guide des débuts, micro-interactions.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/t306.cjs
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
  const erreurs = [];
  const url = `http://127.0.0.1:${srv.address().port}/`;
  let page;
  const charger = async (save) => {
    if (page) await page.close();
    page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    if (save) await page.addInitScript((x) => { if (!sessionStorage.getItem('fait')) { localStorage.clear(); localStorage.setItem('patator.save.v1', typeof x === 'string' ? x : JSON.stringify(x)); sessionStorage.setItem('fait', '1'); } }, save);
    await page.goto(url);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  };
  const res = {};
  // nouveau joueur : astuce du jour, pas de progression
  await charger(null);
  res.nouveau = { astuce: await page.textContent('#accueil-astuce'), progres: await page.isVisible('#accueil-progres'), nouv: await page.$$eval('#accueil-nouv li', (l) => l.length) };
  // partie en cours : progression
  await charger({ v: 1, t: Date.now() + 60000, temps: 7300, patates: 2000, cumul: 4e5, clics: 300, nuits: 4, saisonsJouees: 1, objets: { 'OBJ-01': 10, 'OBJ-02': 5 }, tuto: 9, rares: ['rare-01', 'rare-02'], succes: Array.from({ length: 12 }, (_, i) => `SUC-${String(i + 1).padStart(2, '0')}`) });
  res.partie = { barres: await page.$$eval('#accueil-progres progress', (l) => l.map((b) => `${b.value}/${b.max}`)), libelles: await page.$$eval('#accueil-progres .progres span', (l) => l.map((x) => x.textContent)), galerie: await page.$$eval('#galerie li', (l) => l.length) };
  await page.screenshot({ path: path.join(CAP, 't306-accueil.png'), fullPage: true });
  // débutant après le tutoriel : guide dans la bulle, achat qui flashe, Pépin qui saute
  await charger({ v: 1, t: Date.now() + 60000, temps: 200, patates: 500, cumul: 600, clics: 12, objets: { 'OBJ-01': 1 }, tuto: 3 });
  await page.click('#btn-jouer'); await page.waitForTimeout(800);
  res.guide1 = await page.textContent('#bulle');
  await page.click('#liste button[data-action="objet"]'); await page.waitForTimeout(60);
  res.flash = await page.$eval('#liste li', (x) => x.classList.contains('achete'));
  await page.click('#compagnon'); await page.waitForTimeout(60);
  res.saut = await page.$eval('#compagnon svg', (x) => x.classList.contains('saute'));
  const box = await page.locator('#champ').boundingBox();
  for (let k = 0; k < 20; k++) await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.45);
  await page.waitForTimeout(500);
  res.guide2 = await page.textContent('#bulle');
  res.rentable = await page.$$eval('#liste li.rentable', (l) => l.map((x) => x.dataset.badge + ' ' + x.querySelector('button').dataset.id));
  res.bulleCachee = await page.$eval('#bulle', (b) => getComputedStyle(b).visibility);
  await page.screenshot({ path: path.join(CAP, 't306-guide.png') });
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
