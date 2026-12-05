// Capture T259 : boss variantes (aura, couronne), bannière d'événement, lune pixel. Défense faible pour voir le boss. Arg : lune | corbeaux.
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
  const nom = process.argv[2] === 'corbeaux' ? 'corbeaux' : 'lune-rouge';
  await page.goto(base);
  await page.evaluate((nuits) => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 5000, patates: 0, cumul: 1e6, clics: 20, nuits, xp: 1e6,
    objets: { 'OBJ-01': 3 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
    defense: [{ id: 'epouvantail', niveau: 1, paye: 10 }],
  })), nom === 'corbeaux' ? 3 : 6);
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.click('#btn-nuit'); await page.waitForTimeout(500);
  const banniere = await page.$eval('#nuit-banniere', (b) => ({ visible: !b.hidden, texte: b.textContent }));
  await page.screenshot({ path: path.join(CAP, `t259/banniere-${nom}.png`), clip: { x: 0, y: 0, width: 390, height: 330 } });
  await page.click('#nuit-panneau button[data-a="lancer"]');
  await page.waitForTimeout(4500);
  const cachee = await page.$eval('#nuit-banniere', (b) => b.hidden);
  let panneau = '';
  for (let i = 0; i < 120; i++) { panneau = await page.textContent('#nuit-panneau'); if (/Vague 10\/10/.test(panneau)) break; await page.waitForTimeout(2000); }
  for (let k = 0; k < 8; k++) { await page.waitForTimeout(5000); await page.screenshot({ path: path.join(CAP, `t259/boss-${nom}-${k}.png`), clip: { x: 0, y: 0, width: 390, height: 330 } }); }
  erreurs.push = erreurs.push; console.log(panneau.slice(0, 60));
  console.log(JSON.stringify({ banniere, cacheeApresLancement: cachee, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
