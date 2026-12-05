// Fumée T311 : écran de chargement, repli des raccourcis, une main sur mobile (onglets bas, feuille basse), état vide.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/t311.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const SAVE = {
  v: 1, t: Date.now() + 60000, temps: 4000, patates: 1e7, cumul: 1e8, clics: 500, saisonsJouees: 2, graines: 5,
  objets: { 'OBJ-01': 20, 'OBJ-02': 10, 'OBJ-03': 5, 'OBJ-04': 2 }, tuto: 9,
};
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const erreurs = [];
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const res = {};
  // 1. écran de chargement : visible tant que le script n'a pas tourné (script bloqué ici)
  const p0 = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p0.route('**/*.js', (r) => r.abort());
  await p0.goto(url); await p0.waitForTimeout(300);
  res.chargementSansJs = await p0.isVisible('#chargement');
  await p0.screenshot({ path: path.join(CAP, 't311-chargement.png') });
  await p0.close();
  const page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await page.addInitScript((x) => { if (!sessionStorage.getItem('fait')) { localStorage.clear(); localStorage.setItem('patator.save.v1', JSON.stringify(x)); sessionStorage.setItem('fait', '1'); } }, SAVE);
  await page.goto(url); await page.waitForTimeout(800);
  res.chargementRetire = await page.evaluate(() => !document.getElementById('chargement'));
  await page.click('#btn-jouer'); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(1200);
  const icones = () => page.$$eval('.mj-boutons .btn-planter:not(#btn-mj-plus)', (l) => l.filter((b) => b.offsetParent).length);
  res.repliees = await icones();
  res.plus = await page.isVisible('#btn-mj-plus') ? await page.textContent('#btn-mj-plus') : null;
  await page.screenshot({ path: path.join(CAP, 't311-replie.png') });
  if (res.plus) {
    await page.click('#btn-mj-plus'); await page.waitForTimeout(300);
    res.depliees = await icones();
    res.moins = await page.textContent('#btn-mj-plus');
    res.cle = await page.evaluate(() => localStorage.getItem('patator.raccourcis'));
    await page.screenshot({ path: path.join(CAP, 't311-deplie.png') });
    await page.reload(); await page.waitForTimeout(600);
    await page.click('#btn-jouer'); await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    res.depliesApresRechargement = (await icones()) === res.depliees;
  }
  // 2. une main : onglets en barre basse, dialogue en feuille basse
  res.onglets = await page.$eval('.onglets', (n) => ({ pos: getComputedStyle(n).position, bas: Math.round(n.getBoundingClientRect().bottom) }));
  await page.click('[data-onglet="ameliorations"]'); await page.waitForTimeout(200);
  await page.click('button[data-action="saison"]', { timeout: 5000 }).then(() => { res.saisonCliquable = true; }, (x) => { res.saisonCliquable = String(x).split('\n').filter((l) => /intercept|not visible|waiting for/.test(l)).slice(0, 3); });
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.click('#btn-reglages'); await page.waitForTimeout(300);
  res.feuille = await page.$eval('#dlg-reglages', (d) => Math.round(d.getBoundingClientRect().bottom));
  await page.screenshot({ path: path.join(CAP, 't311-feuille.png') });
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  // 3. état vide soigné : classement des défis sans score
  if (await page.isVisible('#btn-defis')) {
    await page.click('#btn-defis'); await page.waitForTimeout(300);
    res.videDefis = await page.$$eval('#classement li.vide', (l) => l.map((x) => x.textContent));
    await page.screenshot({ path: path.join(CAP, 't311-vide.png') });
  }
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
  const ok = res.chargementSansJs && res.chargementRetire && res.plus && res.depliees > res.repliees && res.moins === '−' && res.cle === 'deplie'
    && res.depliesApresRechargement && res.onglets.pos === 'fixed' && res.onglets.bas >= 840 && res.feuille >= 840 && res.saisonCliquable && !erreurs.length;
  process.exit(ok ? 0 : 1);
})();
