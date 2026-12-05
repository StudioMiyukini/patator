// Mesure perf mobile (polish) : images/s avec CPU ralenti ×4, ferme puis nuit 7 en cours. Critère indicatif ≥ 45 i/s.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/nuit.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const EMP = [{ x: 60, y: 94 }, { x: 170, y: 91 }, { x: 225, y: 91 }, { x: 320, y: 106 }]; // = EMPLACEMENTS[0..3]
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
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const fps = () => page.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 5000, patates: 1e9, cumul: 1e9, clics: 20, nuits: 6, xp: 1e9,
    objets: { 'OBJ-01': 30, 'OBJ-02': 10, 'OBJ-03': 5, 'OBJ-04': 3 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
    defense: [0, 1, 2, 3].map((i) => ({ id: ['poule', 'arroseur', 'piege', 'epouvantail'][i], niveau: 1, paye: 100 })),
  })));
  const t0 = Date.now(); await page.reload(); await page.waitForLoadState('load'); const charge = Date.now() - t0;
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(500);
  const ferme = await fps();
  for (let i = 0; i < 30; i++) await page.click('#btn-recolter');
  const fermeClics = await fps();
  await page.click('#btn-nuit'); await page.waitForTimeout(300);
  await page.click('#nuit-panneau button[data-a="lancer"]');
  await page.waitForTimeout(25000);
  const nuit = await fps();
  const tas = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null);
  console.log(JSON.stringify({ chargeMs: charge, ferme, fermeClics, nuit, tasMo: tas, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
