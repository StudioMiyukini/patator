// Fumée T234 Garde-robe (ECR-11) : accès par le village, porter / changer / retirer, calques sur Patator, sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/garde-robe.cjs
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
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, varietes: ['aurore', 'menthe'], clics: 150, equipement: ['EQP-01', 'EQP-03', 'EQP-05', 'EQP-08'],
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.waitForTimeout(600);
  await page.click('#btn-village');
  const visible = await page.isVisible('#btn-garde-robe');
  await page.click('#btn-garde-robe');
  await page.waitForTimeout(400);
  const desactives = await page.$$eval('#gr-liste button:disabled', (a) => a.length);
  await page.click('#gr-liste button[data-eqp="EQP-01"]');
  await page.click('#gr-liste button[data-eqp="EQP-05"]'); // remplace le chapeau
  await page.focus('#gr-liste button[data-eqp="EQP-08"]'); await page.keyboard.press('Enter');
  await page.click('#gr-liste button[data-eqp="EQP-03"]');
  await page.click('#gr-liste button[data-eqp="EQP-03"]'); // retire l'écharpe
  await page.waitForTimeout(700);
  const portes = await page.$$eval('#gr-liste button[aria-pressed="true"]', (a) => a.map((b) => b.dataset.eqp));
  const bonus = await page.textContent('#gr-bonus');
  await page.screenshot({ path: path.join(CAP, 'garde-robe.png') });
  await page.click('#dlg-garde-robe .fermer');
  await page.click('#dlg-village .fermer');
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(CAP, 'garde-robe-scene.png'), clip: { x: 0, y: 160, width: 390, height: 300 } });
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ visible, desactives, portes, bonus, porte: s.porte, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
