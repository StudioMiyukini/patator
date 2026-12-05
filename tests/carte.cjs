// Fumée T308 carte de ferme partageable : ouverture depuis Statistiques, aperçu 1200x630, PNG téléchargé, libellé EN.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/carte.cjs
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
  await charger({ v: 1, t: Date.now() + 60000, temps: 9000, patates: 2e6, cumul: 3e6, clics: 900, nuits: 6, saisonsJouees: 3, graines: 42, objets: { 'OBJ-01': 30, 'OBJ-02': 20, 'OBJ-03': 10 }, tuto: 9, defisFaits: { 'DEF-01': 1, 'DEF-02': 0, 'DEF-03': 0, 'DEF-04': 0 }, titre: 'TIT-01' });
  await page.click('#btn-jouer'); await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.querySelector('#r-stats').click()); await page.waitForTimeout(300);
  await page.click('#btn-carte-stats'); await page.waitForTimeout(800);
  res.dlg = await page.evaluate(() => document.querySelector('#dlg-carte').open);
  res.taille = await page.$eval('#carte-apercu', (c) => [c.width, c.height]);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-carte-telecharger')]);
  res.fichier = dl.suggestedFilename();
  const f = path.join(CAP, 't308-carte.png');
  await dl.saveAs(f);
  const b = fs.readFileSync(f);
  res.png = b.slice(1, 4).toString() === 'PNG'; res.octets = b.length;
  await page.screenshot({ path: path.join(CAP, 't308-dialogue.png') });
  // anglais
  await page.evaluate(() => document.querySelector('dialog[open]')?.close());
  await page.evaluate(() => { const s = document.querySelector('#r-langue'); s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('#r-stats').click()); await page.waitForTimeout(200);
  res.boutonEn = await page.textContent('#btn-carte-stats');
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
