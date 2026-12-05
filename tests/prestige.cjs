// Fumée MEC-10 + T267 (synergies, choix de voie) : partie avancée injectée, carte « Nouvelle saison », replantation. NODE_PATH=… node tests/prestige.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  page.on('dialog', (d) => d.accept());
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 200000, cumul: 4.2e6, clics: 20,
    objets: { 'OBJ-01': 10, 'OBJ-02': 10, 'OBJ-03': 5, 'OBJ-04': 2, 'OBJ-05': 2 }, tuto: 9,
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const achats = await page.locator('#liste h3').allTextContents();
  const synergies = await page.locator('#liste li[data-syn]').evaluateAll((ls) => ls.map((l) => `${l.dataset.syn} ${l.querySelector('.nb').textContent}`));
  await page.locator('#liste li[data-syn]').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(__dirname, '..', 'captures', 't267-synergies.png') });
  await page.screenshot({ path: path.join(__dirname, '..', 'captures', 'usine.png') });
  await page.click('[data-onglet="ameliorations"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove()));
  await page.locator('button[data-action="saison"]').locator('xpath=..').screenshot({ path: path.join(__dirname, '..', 'captures', 'prestige.png') });
  await page.click('button[data-action="saison"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, '..', 'captures', 't267-voie.png') });
  await page.click('#voie-choix button[data-voie="VOI-02"]');
  await page.waitForTimeout(200);
  await page.click('#confirmer-oui'); // T310 : la nouvelle saison se confirme
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ achats, synergies, voie: s.voie, voies: s.voies, graines: s.graines, saisons: s.saisonsJouees, patates: s.patates, obj4: s.objets['OBJ-04'], erreurs }, null, 1));
  await nav.close(); srv.close();
})();
