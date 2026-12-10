// Fumée ECR-05 Nuit : entre dans la nuit, pose des tours par tap sur le canvas, lance, attend le bilan, revient à la ferme.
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
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 2000, cumul: 3000, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9,
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.click('#btn-nuit');
  await page.waitForTimeout(300);
  const box = await page.locator('#nuit-canvas').boundingBox();
  const k = box.width / 390;
  for (const [i, p] of EMP.entries()) {
    await page.mouse.click(box.x + p.x * k, box.y + p.y * k);
    await page.waitForTimeout(150);
    // T279 : une ruche (soutien) au 2e emplacement
    await page.click(`#nuit-panneau button[data-t="${i === 1 ? 'ruche' : 'poule'}"]`);
    await page.waitForTimeout(150);
  }
  await page.mouse.click(box.x + EMP[0].x * k, box.y + EMP[0].y * k);
  await page.waitForTimeout(150);
  // T279 : mutateur Brouillard
  await page.click('#nuit-panneau button[data-t="MUT-02"]');
  await page.waitForTimeout(150);
  const mutateur = await page.getAttribute('#nuit-panneau button[data-t="MUT-02"]', 'aria-pressed');
  await page.screenshot({ path: path.join(CAP, 'nuit-prep.png'), fullPage: true });
  await page.click('#nuit-panneau button[data-a="lancer"]');
  await page.waitForTimeout(9000);
  await page.screenshot({ path: path.join(CAP, 'nuit.png') });
  await page.waitForSelector('#nuit-panneau button[data-a="retour"]', { timeout: 240000 }); // T232 : 10 vagues, ~75 s
  const bilan = await page.textContent('#nuit-panneau');
  await page.screenshot({ path: path.join(CAP, 'nuit-bilan.png') });
  await page.click('#nuit-panneau button[data-a="retour"]');
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  // GDD §21.1 : après la nuit, bouton grisé avec compte à rebours
  await page.waitForTimeout(400);
  const recharge = { grise: await page.isDisabled('#btn-nuit'), texte: await page.textContent('#btn-nuit'), prochaine: s.nuitProchaine };
  if (!recharge.grise || !/\d:\d\d/.test(recharge.texte)) erreurs.push('recharge de nuit absente : ' + JSON.stringify(recharge));
  await page.screenshot({ path: path.join(CAP, 'nuit-recharge.png'), clip: { x: 0, y: 0, width: 390, height: 300 } });
  console.log(JSON.stringify({ mutateur, bilan, nuits: s.nuits, patates: Math.round(s.patates), fermeVisible: await page.isVisible('#ecr-jeu'), recharge, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
