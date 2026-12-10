// Fumée boss (T232) : nuit 5, défense sauvegardée, Mildiou-roi en vague 10, captures boss-*.png. Argument 6 : nuit 7 (Lune rouge, rat-garou).
// Fumée d'origine ECR-05 Nuit : entre dans la nuit, pose des tours par tap sur le canvas, lance, attend le bilan, revient à la ferme.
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
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.evaluate((nuits) => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 2000, cumul: 3000, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9, nuits,
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'],
    defense: [['poule', 2], ['arroseur', 2], ['poule', 2], ['piege', 1], ['epouvantail', 1], ['arroseur', 1], ['poule', 2], ['epouvantail', 1]].map(([id, niveau]) => ({ id, niveau, paye: 100 })),
  })), Number(process.argv[2] || 4));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.click('#btn-nuit');
  await page.waitForTimeout(300);
  await page.click('#nuit-panneau button[data-a="lancer"]');
  for (let i = 0; i < 300 && !/Vague 10\/10/.test(await page.textContent('#nuit-panneau')); i++) await page.waitForTimeout(1000);
  const phases = [];
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(CAP, `boss-${i}.png`) });
  }
  await page.waitForSelector('#nuit-panneau button[data-a="retour"]', { timeout: 300000 });
  const bilan = await page.textContent('#nuit-panneau');
  await page.screenshot({ path: path.join(CAP, 'nuit-bilan.png') });
  await page.click('#nuit-panneau button[data-a="retour"]');
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ bilan, nuits: s.nuits, patates: Math.round(s.patates), fermeVisible: await page.isVisible('#ecr-jeu'), erreurs }, null, 1));
  await nav.close(); srv.close();
})();
