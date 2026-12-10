// Fumée T258 : nuits-événements (Nuit des corbeaux = nuit 4, Lune rouge = nuit 7), titre, ambiance, boss variante, bilan, sans erreur.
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
  const res = {};
  for (const [nuits, nom] of (process.argv[2] === 'lune' ? [[6, 'lune-rouge']] : [[3, 'corbeaux'], [6, 'lune-rouge']])) {
    await page.goto(base);
    await page.evaluate((nuits) => localStorage.setItem('patator.save.v1', JSON.stringify({
      v: 1, t: Date.now() + 60000, temps: 5000, patates: 1e9, cumul: 1e9, clics: 20, nuits, xp: 1e9,
      objets: { 'OBJ-01': 30, 'OBJ-02': 10, 'OBJ-03': 5 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
      defense: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: ['poule', 'arroseur', 'piege', 'epouvantail'][i % 4], niveau: 2 + (i % 3), paye: 100 })),
    })), nuits);
    await page.reload();
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.waitForTimeout(300);
    await page.click('#btn-nuit');
    await page.waitForTimeout(400);
    const titre = await page.textContent('#nuit-titre');
    await page.click('#nuit-panneau button[data-a="lancer"]');
    await page.waitForTimeout(8000);
    await page.screenshot({ path: path.join(CAP, `evenement-${nom}.png`), clip: { x: 0, y: 0, width: 390, height: 420 } });
    let boss = 0;
    for (let i = 0; i < 40; i++) {
      if (await page.locator('#nuit-panneau button[data-a="retour"]').count()) break;
      await page.waitForTimeout(5000);
      if (i >= 11 && boss < 3) { await page.screenshot({ path: path.join(CAP, `evenement-${nom}-boss-${boss}.png`), clip: { x: 0, y: 0, width: 390, height: 420 } }); boss++; }
    }
    const bilan = await page.textContent('#nuit-panneau');
    await page.click('#nuit-panneau button[data-a="retour"]');
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
    res[nom] = { titre, bilan: bilan.slice(0, 120), nuits: s.nuits, bossTues: s.bossTues };
  }
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
