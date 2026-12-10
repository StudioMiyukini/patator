// Fumée T292 Modificateurs : choix de MOD-02 et MOD-05 au prestige, bonus affiché, sauvegarde, améliorations masquées, rappel sur la carte de prestige.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/mods.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 200000, cumul: 4.2e6, clics: 20,
    objets: { 'OBJ-01': 10, 'OBJ-02': 10, 'OBJ-03': 5, 'OBJ-04': 2, 'OBJ-05': 2 }, tuto: 9,
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.click('[data-onglet="ameliorations"]');
  await page.waitForTimeout(300);
  await page.click('button[data-action="saison"]');
  await page.waitForTimeout(300);
  await page.click('#voie-mods button[data-mod="MOD-02"]');
  await page.click('#voie-mods button[data-mod="MOD-05"]');
  await page.waitForTimeout(200);
  const bonus = await page.textContent('#mods-bonus');
  await page.screenshot({ path: path.join(CAP, 'mods-dialogue.png'), fullPage: true });
  await page.click('#voie-choix button[data-voie="VOI-02"]');
  await page.waitForTimeout(200);
  await page.click('#confirmer-oui'); // T310 : la nouvelle saison se confirme
  await page.waitForTimeout(800);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  if (JSON.stringify(s.mods) !== JSON.stringify(['MOD-02', 'MOD-05'])) erreurs.push('mods : ' + JSON.stringify(s.mods));
  if (!/\+60/.test(bonus)) erreurs.push('bonus : ' + bonus);
  await page.click('[data-onglet="ameliorations"]');
  await page.waitForTimeout(500);
  const upg = await page.locator('#liste button[data-action="upg"]').count();
  if (upg) erreurs.push('améliorations visibles malgré MOD-05 : ' + upg);
  const carte = await page.locator('button[data-action="saison"]').locator('xpath=..').textContent();
  if (!/Sécheresse/.test(carte)) erreurs.push('rappel des règles absent');
  console.log(JSON.stringify({ bonus, mods: s.mods, modsDebut: s.modsDebut, graines: s.graines, upg, carte, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
