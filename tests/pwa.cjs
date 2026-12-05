// Fumée T257 : PWA (manifest, service worker, rechargement hors ligne), écran Statistiques, téléchargement de la sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/pwa.cjs
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 4000, patates: 5000, cumul: 9000, clics: 20, xp: 50000, nuits: 2,
    objets: { 'OBJ-01': 3 }, tuto: 9, varietes: ['aurore', 'menthe'], vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
  })));
  const manifeste = await page.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json());
  // service worker installé (préchargement de dist/ terminé) puis contrôle de la page
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  let controle = false;
  for (let i = 0; i < 20 && !controle; i++) { controle = await page.evaluate(() => !!navigator.serviceWorker.controller); if (!controle) await page.waitForTimeout(250); }
  const enCache = await page.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; });
  // Statistiques
  await page.click('#btn-reglages-titre');
  await page.click('#r-stats');
  const stats = await page.$$eval('#stats-liste dt', (l) => l.length);
  const temps = await page.$eval('#stats-liste', (l) => l.textContent);
  await page.screenshot({ path: path.join(CAP, 'stats.png') });
  await page.click('#dlg-stats .fermer');
  // Téléchargement
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#r-telecharger')]);
  const code = fs.readFileSync(await dl.path(), 'utf-8');
  await page.setInputFiles('#r-fichier-choix', await dl.path());
  await page.waitForTimeout(300);
  const importFichier = await page.$eval('#r-msg', (m) => m.textContent);
  await page.click('#dlg-reglages .fermer');
  // Hors ligne
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForTimeout(800);
  const horsLigne = await page.$eval('#btn-jouer', (b) => !b.hidden && b.textContent.length > 0);
  const logo = await page.$eval('#titre-logo', (i) => i.complete && i.naturalWidth > 0).catch(() => false);
  await page.screenshot({ path: path.join(CAP, 'hors-ligne.png') });
  console.log(JSON.stringify({ manifeste: manifeste.name, icones: manifeste.icons.length, controle, enCache, stats, tempsOk: temps.includes('1 h 06 min'),
    telecharge: dl.suggestedFilename(), codeLong: code.length, importFichier, horsLigne, logo, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
