// Fumée T294 Profondeur du clic : série affichée en cliquant vite, critique vu, talents de clic dans le dialogue du fermier (apprentissage, prérequis), sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/clic.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 1e6, cumul: 1e7, clics: 20, xp: 2000 * 30 * 30,
    objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(500);
  const textes = new Set();
  for (let i = 0; i < 60; i++) {
    await page.click('#btn-recolter');
    const t = await page.textContent('#combo');
    if (t) textes.add(t.replace(/[\d,.]+/g, '#'));
    if (i === 30) await page.screenshot({ path: path.join(CAP, 'clic-serie.png'), clip: { x: 0, y: 0, width: 390, height: 520 } });
  }
  const serie = await page.textContent('#combo');
  await page.click('#btn-rpg');
  await page.waitForTimeout(300);
  const requis = await page.textContent('#cli-liste button[data-cli="CLI-02"]');
  await page.click('#cli-liste button[data-cli="CLI-01"]');
  await page.waitForTimeout(200);
  await page.click('#cli-liste button[data-cli="CLI-02"]');
  await page.waitForTimeout(200);
  await page.locator('#cli-liste').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(CAP, 'clic-talents.png') });
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  if (JSON.stringify(s.cli) !== JSON.stringify(['CLI-01', 'CLI-02'])) erreurs.push('cli : ' + JSON.stringify(s.cli));
  if (![...textes].some((t) => /Série/.test(t))) erreurs.push('série jamais affichée');
  console.log(JSON.stringify({ textes: [...textes], serie, requis, cli: s.cli, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
