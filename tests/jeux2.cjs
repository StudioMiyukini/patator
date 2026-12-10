// Fumée T284 : mini-jeux MJ-06 Tri, MJ-07 Mémoire, MJ-08 Pesée joués jusqu'au bout, puis quête QUO-03 réclamée.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/jeux2.cjs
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
    objets: { 'OBJ-01': 3, 'OBJ-02': 2, 'OBJ-03': 1, 'OBJ-04': 1, 'OBJ-05': 1 }, tuto: 9,
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises', 'marche'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(600);
  const visibles = await page.$$eval('.mj-boutons button[data-mj2], #btn-quo', (bs) => bs.map((b) => `${b.id}:${b.hidden ? 'cache' : 'vu'}`));
  const retours = {};
  // MJ-06 : toujours « Garder »
  await page.click('#btn-mj06');
  for (let i = 0; i < 12; i++) { await page.click('#mj2-zone .ligne button:first-child'); await page.waitForTimeout(60); }
  retours.tri = await page.textContent('#mj2-retour');
  await page.screenshot({ path: path.join(CAP, 't284-tri.png'), fullPage: true });
  await page.click('#dlg-mj2 .fermer');
  // MJ-07 : mémoire du joueur-robot
  await page.click('#btn-mj07');
  const vu = {};
  const lire = (k) => page.textContent(`#mj2-zone button[data-k="${k}"]`);
  for (let tour = 0; tour < 40; tour++) {
    if ((await page.textContent('#mj2-retour')).length) break;
    const caches = [];
    for (let k = 0; k < 12; k++) if ((await lire(k)) === '?') caches.push(k);
    if (!caches.length) break;
    const a = caches[0];
    await page.click(`#mj2-zone button[data-k="${a}"]`);
    const va = await lire(a); vu[a] = va;
    let b = Object.keys(vu).map(Number).find((k) => k !== a && vu[k] === va && caches.includes(k));
    if (b === undefined) b = caches.find((k) => k !== a && vu[k] === undefined) ?? caches[1];
    await page.click(`#mj2-zone button[data-k="${b}"]`);
    vu[b] = await lire(b);
    await page.waitForTimeout(800);
  }
  retours.memoire = await page.textContent('#mj2-retour');
  await page.screenshot({ path: path.join(CAP, 't284-memoire.png'), fullPage: true });
  await page.click('#dlg-mj2 .fermer');
  // MJ-08 : trois premiers poids à chaque pesée
  await page.click('#btn-mj08');
  for (let m = 0; m < 3; m++) {
    for (let k = 1; k <= 3; k++) await page.click(`#mj2-zone .mj2-poids button:nth-child(${k})`);
    if (m === 2) await page.screenshot({ path: path.join(CAP, 't284-pesee.png'), fullPage: true });
    await page.click('#mj2-zone > button.gros');
    await page.waitForTimeout(100);
  }
  retours.pesee = await page.textContent('#mj2-retour');
  await page.click('#dlg-mj2 .fermer');
  await page.waitForTimeout(400);
  await page.click('#btn-quo');
  const quoAvant = await page.isDisabled('#quo-liste button[data-quo="QUO-03"]');
  await page.click('#quo-liste button[data-quo="QUO-03"]');
  await page.waitForTimeout(200);
  const quoApres = await page.textContent('#quo-liste button[data-quo="QUO-03"]');
  await page.screenshot({ path: path.join(CAP, 't284-quetes.png'), fullPage: true });
  await page.click('#dlg-quo .fermer');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ visibles, retours, quoAvant, quoApres, mjJoues: s.mjJoues, graines: s.graines, faites: s.quo && s.quo.faites, mj2: s.mj2, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
