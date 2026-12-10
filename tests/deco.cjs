// Fumée T291 Décoration : bouton 🎀, dialogue, pose de 3 ornements (succès, terroir, boss-rush), rendu ferme, sauvegarde, verrouillés listés.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/deco.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 1e6, cumul: 1e7, clics: 20, terroirs: 1,
    succes: Array.from({ length: 12 }, (_, i) => `SUC-${String(i + 1).padStart(2, '0')}`),
    rush: { semaine: 1, grainesSemaine: 0, semaines: 1, derniere: 1, recompenses: ['BRU-01'], classement: [] },
    objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(800);
  const visible = await page.isVisible('#btn-deco');
  await page.click('#btn-deco');
  await page.waitForTimeout(300);
  for (const [i, id] of [[0, 'ORN-01'], [2, 'ORN-08'], [3, 'ORN-05']]) {
    await page.selectOption(`#deco-liste select[data-i="${i}"]`, id);
    await page.waitForTimeout(200);
  }
  const verrou = await page.$$eval('#deco-verrou li', (l) => l.length);
  await page.screenshot({ path: path.join(CAP, 'deco-dialogue.png'), fullPage: true });
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(CAP, 'deco-ferme.png'), clip: { x: 0, y: 0, width: 390, height: 520 } });
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  if (JSON.stringify(s.deco) !== JSON.stringify(['ORN-01', null, 'ORN-08', 'ORN-05'])) erreurs.push('deco sauvegardée : ' + JSON.stringify(s.deco));
  if (verrou !== 5) erreurs.push('verrouillés : ' + verrou);
  console.log(JSON.stringify({ visible, verrou, deco: s.deco, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
