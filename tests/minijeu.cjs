// Fumée MJ-01 « Planter et arroser » : lance le mini-jeu, frappe en rythme à l'espace, vérifie récompense et sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/minijeu.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const NOTES = [0, 1, 2, 3, 4, 4.5, 5, 6, 7, 7.5]; // = MJ.notes ; approche 1500 ms, battement 600 ms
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 50, cumul: 100, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9,
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  const visible = await page.isVisible('#btn-planter');
  await page.click('#btn-planter');
  const t0 = Date.now();
  let capture = false;
  for (const b of NOTES) {
    const cible = 1500 + b * 600;
    await page.waitForTimeout(Math.max(0, cible - (Date.now() - t0)));
    await page.keyboard.press(' ');
    if (!capture && b >= 2) { capture = true; await page.screenshot({ path: path.join(CAP, 'minijeu.png') }); }
  }
  await page.waitForTimeout(700);
  const retour = await page.textContent('#mj-retour');
  await page.screenshot({ path: path.join(CAP, 'minijeu-fin.png') });
  await page.click('#mj-fermer');
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  const apres = { boutonCache: await page.isHidden('#btn-planter'), bandeau: await page.textContent('#culture') };
  console.log(JSON.stringify({ visible, retour, culture: s.culture, apres, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
