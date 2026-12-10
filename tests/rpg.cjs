// Fumée MEC-13 RPG (ECR-08) : bouton Niv., dépense de points, effet sur le clic, sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/rpg.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 50, cumul: 100, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9, xp: 18400, // niveau 3 avec xpBase 2000 (audit T255)
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  const bouton = await page.textContent('#btn-rpg');
  const qte = await page.$$eval('#qte button, .mj-boutons button:not([hidden]), #btn-rpg, #btn-nuit', (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().height) + 'x' + Math.round(b.getBoundingClientRect().width)));
  await page.screenshot({ path: path.join(CAP, 'rpg-bouton.png') });
  await page.click('#btn-rpg');
  await page.waitForTimeout(200);
  for (let i = 0; i < 2; i++) await page.click('#rpg-talents button[data-talent="TAL-01"]');
  await page.click('#rpg-talents button[data-talent="TAL-03"]');
  const desactives = await page.$$eval('#rpg-talents button', (bs) => bs.map((b) => b.disabled));
  await page.screenshot({ path: path.join(CAP, 'rpg.png') });
  await page.click('#dlg-rpg .fermer');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ qte, bouton, talents: s.talents, desactives, apres: await page.textContent('#btn-rpg'), erreurs }, null, 1));
  await nav.close(); srv.close();
})();
