// Fumée T295 Automatisation : bouton 🤖 après un prestige, réglages (AUT-01 prix, AUT-02 25 %, AUT-03 plafond 25, AUT-04), achats faits seuls en 5 s, sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/auto.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 1e6, cumul: 1e6, clics: 20, saisonsJouees: 1, graines: 2,
    objets: { 'OBJ-01': 2, 'OBJ-02': 1 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(600);
  const visible = await page.isVisible('#btn-auto');
  await page.click('#btn-auto');
  await page.waitForTimeout(200);
  await page.selectOption('#auto-form select[name="priorite"]', 'prix');
  await page.selectOption('#auto-form select[name="reserve"]', '25');
  await page.selectOption('#auto-form select[name="plafond"]', '25');
  await page.check('#auto-form input[name="ameliorations"]');
  await page.check('#auto-form input[name="producteurs"]');
  await page.screenshot({ path: path.join(CAP, 'auto-dialogue.png') });
  const avant = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(5500);
  const s = await page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  await page.screenshot({ path: path.join(CAP, 'auto-ferme.png'), clip: { x: 0, y: 0, width: 390, height: 520 } });
  const n = (x) => Object.values(x.objets).reduce((a, b) => a + b, 0);
  if (JSON.stringify(avant.auto && [avant.auto.producteurs, avant.auto.priorite, avant.auto.reserve, avant.auto.plafond, avant.auto.ameliorations]) !== JSON.stringify([true, 'prix', 25, 25, true])) erreurs.push('réglages non sauvegardés');
  if (n(s) <= n(avant)) erreurs.push('aucun achat automatique');
  console.log(JSON.stringify({ visible, auto: avant.auto, objetsAvant: n(avant), objetsApres: n(s), upg: s.ameliorations, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
