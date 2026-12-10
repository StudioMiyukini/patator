// Variante T269 : Fin V1 par 15 quêtes + 11 contrats (sans nuit 10). // Fumée T254 Fin de V1 : affichée une fois à la nuit 10, statistiques, revisible depuis les Crédits ; pictos de succès et de quêtes.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/fin.cjs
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
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, varietes: ['aurore', 'menthe'], clics: 150, nuits: 0, contrats: 11, quetes: ['QUE-01','QUE-02','QUE-03','QUE-04','QUE-05','QUE-06','QUE-07','QUE-08','QUE-09','QUE-10','QUE-11','QUE-12','QUE-13','QUE-14','QUE-15'], rares: ['rare-03'],
    vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'],
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  // (les dialogues ne sont pas fermés ici : la fin de V1 doit s'ouvrir seule)
  await page.waitForTimeout(300);
  await page.waitForTimeout(1500);
  const ouvert = await page.isVisible('#dlg-fin');
  const stats = await page.$$eval('#fin-stats div', (a) => a.map((d) => d.textContent));
  await page.screenshot({ path: path.join(CAP, 'fin-v1.png') });
  await page.click('#dlg-fin .fermer');
  await page.waitForTimeout(800);
  const rouvert = await page.isVisible('#dlg-fin');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  await page.click('#btn-village');
  const iconeQuete = await page.$$eval('#village-liste .village-icone', (a) => a.length);
  await page.click('#dlg-village .fermer');
  await page.click('[role="tab"]:nth-child(3), #onglet-succes').catch(() => {});
  // bouton « Bilan de la V1 » des Crédits (écran titre) : rouvre la fin
  await page.reload();
  await page.waitForTimeout(500);
  await page.click('#btn-credits');
  const bilanVisible = await page.isVisible('#btn-fin-revoir');
  if (bilanVisible) await page.click('#btn-fin-revoir');
  await page.waitForTimeout(300);
  const revu = await page.isVisible('#dlg-fin');
  if (!bilanVisible || !revu) erreurs.push('bilan V1 inaccessible depuis les Crédits');
  console.log(JSON.stringify({ ouvert, stats, rouvert, finVue: s.finVue, iconeQuete, bilanVisible, revu, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
