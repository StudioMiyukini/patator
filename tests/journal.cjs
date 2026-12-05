// Fumée T297 Journal de ferme et raccourcis : entrées d'une sauvegarde, filtre, prestige noté en direct ; touches 1/2/R/J/S/? ; aide documentée.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/journal.cjs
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
    v: 1, t: Date.now() + 60000, temps: 4000, patates: 200000, cumul: 4.2e6, clics: 20, nuits: 3,
    objets: { 'OBJ-01': 10, 'OBJ-02': 10, 'OBJ-03': 5, 'OBJ-04': 2, 'OBJ-05': 2 }, tuto: 9,
    journal: [
      { t: 600, d: '2026-12-03', c: 'succes', k: 'SUC-01', v: 0 },
      { t: 1200, d: '2026-12-03', c: 'nuit', k: '', v: 1 },
      { t: 3000, d: '2026-12-04', c: 'boss', k: '', v: 1 },
    ],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
  // raccourcis : 2 = Améliorations, R = récolter
  const clics0 = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')).clics);
  await page.keyboard.press('2');
  await page.waitForTimeout(200);
  const onglet = await page.getAttribute('[data-onglet="ameliorations"]', 'aria-selected');
  for (let i = 0; i < 5; i++) await page.keyboard.press('r');
  // prestige depuis l'onglet Améliorations : noté au journal
  await page.click('button[data-action="saison"]');
  await page.waitForTimeout(300);
  await page.click('#voie-choix button[data-voie="VOI-02"]');
  await page.waitForTimeout(200);
  await page.click('#confirmer-oui'); // T310 : la nouvelle saison se confirme
  await page.waitForTimeout(400);
  await page.keyboard.press('j');
  await page.waitForTimeout(300);
  const tout = await page.$$eval('#journal-liste li:not(.journal-jour)', (l) => l.map((x) => x.textContent));
  await page.screenshot({ path: path.join(CAP, 'journal.png'), fullPage: true });
  await page.selectOption('#journal-filtre', 'nuit');
  await page.waitForTimeout(200);
  const nuits = await page.$$eval('#journal-liste li:not(.journal-jour)', (l) => l.length);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.keyboard.press('?');
  await page.waitForTimeout(300);
  const aide = await page.textContent('#dlg-aide');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.keyboard.press('s');
  await page.waitForTimeout(300);
  const stats = await page.evaluate(() => document.querySelector('#dlg-stats').open);
  // T265 (WCAG 2.1.4) : option pour couper les raccourcis à une touche
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.click('#btn-reglages');
  await page.uncheck('#r-raccourcis');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.keyboard.press('j');
  await page.waitForTimeout(300);
  const coupe = !(await page.evaluate(() => document.querySelector('#dlg-journal').open));
  if (!coupe) erreurs.push('raccourcis encore actifs après désactivation');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  if (s.reglages.raccourcis !== false) erreurs.push('option non sauvegardée');
  if (onglet !== 'true') erreurs.push('touche 2 sans effet');
  if (!(s.clics > clics0)) erreurs.push('touche R sans effet');
  if (!tout.slice(0, 5).some((t) => /Nouvelle saison/.test(t))) erreurs.push('prestige absent des entrées récentes');
  if (tout.length < 4) erreurs.push('entrées : ' + tout.length);
  if (nuits !== 1) erreurs.push('filtre nuits : ' + nuits);
  if (!/Raccourcis clavier/.test(aide)) erreurs.push('aide sans raccourcis');
  if (!stats) erreurs.push('touche S sans effet');
  console.log(JSON.stringify({ onglet, tout, nuits, stats, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
