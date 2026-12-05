// Fumée MJ-05 Marché aux enchères (ECR-10) : 5 lots, estimation au curseur/clavier/boutons, gain, recharge, sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/marche.cjs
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
    v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, varietes: ['aurore', 'menthe'],
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  const visible = await page.isVisible('#btn-marche');
  const patatesAvant = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')).patates);
  await page.click('#btn-marche');
  const vus = [];
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector('#marche-tas .marche-patate', { timeout: 3000 });
    const n = await page.locator('#marche-tas .marche-patate').count();
    if (i === 0) await page.screenshot({ path: path.join(CAP, 'marche-tas.png') });
    await page.waitForSelector('#marche-ok:not([disabled])', { timeout: 4000 });
    if (i === 0) await page.screenshot({ path: path.join(CAP, 'marche-caisse.png') });
    // lot 1 : curseur posé exactement ; lot 2 : clavier ; lot 3 : bouton + ; autres : tel quel
    if (i === 0) await page.$eval('#marche-curseur', (c, v) => { c.value = String(v); c.dispatchEvent(new Event('input')); }, n);
    if (i === 1) { await page.focus('#marche-curseur'); await page.keyboard.press('ArrowRight'); }
    if (i === 2) await page.click('#marche-plus');
    vus.push([n, await page.textContent('#marche-val')]);
    await page.click('#marche-ok');
    await page.waitForTimeout(100);
    vus[i].push(await page.textContent('#marche-retour'));
  }
  await page.waitForSelector('#marche-fermer:not([hidden])', { timeout: 3000 });
  const fin = { info: await page.textContent('#marche-info'), retour: await page.textContent('#marche-retour') };
  await page.screenshot({ path: path.join(CAP, 'marche-fin.png') });
  await page.click('#marche-fermer');
  await page.waitForTimeout(1200);
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  const cache = await page.isHidden('#btn-marche');
  console.log(JSON.stringify({ visible, vus, fin, gain: s.patates > patatesAvant, marche: s.marche, temps: s.temps, boutonCacheEnRecharge: cache, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
