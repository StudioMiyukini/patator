// Fumée MJ-04 Croisement (ECR-09) : choix de 2 parents au clic et au clavier, découverte, recharge, sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/croisement.cjs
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
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  const visible = await page.isVisible('#btn-croisement');
  await page.click('#btn-croisement');
  // T275 : argument « gen2 » = croiser deux hybrides connus (aurore × menthe → VAR-02)
  const gen2 = process.argv[2] === 'gen2';
  const [z, p1, p2] = gen2 ? ['#crois-parents2', 'aurore', 'menthe'] : ['#crois-bases', 'doree', 'rouge'];
  await page.click(`${z} button[data-base="${p1}"]`);
  // second parent au clavier
  await page.focus(`${z} button[data-base="${p2}"]`);
  await page.keyboard.press('Enter');
  const avant = await page.textContent('#crois-go');
  await page.click('#crois-go');
  await page.waitForTimeout(200);
  const retour = await page.textContent('#crois-retour');
  const apres = { go: await page.textContent('#crois-go'), desactive: await page.isDisabled('#crois-go'), bonus: await page.textContent('#crois-bonus') };
  await page.screenshot({ path: path.join(CAP, gen2 ? 'croisement-gen2.png' : 'croisement.png'), fullPage: true });
  await page.click('#dlg-croisement .fermer');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  console.log(JSON.stringify({ visible, avant, retour, apres, varietes: s.varietes, varietes2: s.varietes2, croisement: s.croisement, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
