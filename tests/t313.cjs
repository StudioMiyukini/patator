// Fumée T313 : notes de version par thème sur l'accueil (FR/EN), prefers-reduced-motion sur les ajouts T311.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/t313.cjs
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
  const erreurs = [];
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const res = {};
  // 1. chargement figé en prefers-reduced-motion (script bloqué pour garder l'écran)
  const p0 = await nav.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await p0.route('**/*.js', (r) => r.abort());
  await p0.goto(url); await p0.waitForTimeout(300);
  res.chargementFige = await p0.evaluate(() => [...document.querySelectorAll('.chg-patate, .chg-points i')].every((n) => getComputedStyle(n).animationName === 'none'));
  res.secoursGarde = await p0.$eval('.chargement', (n) => getComputedStyle(n).animationName);
  await p0.close();
  // 2. notes de version, FR puis EN
  for (const langue of ['fr', 'en']) {
    const page = await nav.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    if (langue === 'en') await page.addInitScript(() => { if (!sessionStorage.getItem('fait')) { localStorage.clear(); localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 60000, temps: 60, patates: 10, cumul: 10, clics: 5, objets: {}, tuto: 9, reglages: { langue: 'en' } })); sessionStorage.setItem('fait', '1'); } });
    await page.goto(url); await page.waitForTimeout(700);
    await page.click('#accueil-notes summary'); await page.waitForTimeout(200);
    res[langue] = {
      resume: await page.textContent('#accueil-notes summary'),
      themes: await page.$$eval('#accueil-notes-corps h3', (l) => l.map((x) => x.textContent)),
      lignes: await page.$$eval('#accueil-notes-corps li', (l) => l.length),
    };
    await page.$eval('#accueil-notes', (n) => n.scrollIntoView());
    await page.screenshot({ path: path.join(CAP, `t313-notes-${langue}.png`) });
    await page.close();
  }
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
  const ok = res.chargementFige && res.secoursGarde === 'chg-secours' && res.fr.themes.length === 4 && res.fr.lignes >= 16
    && res.en.themes.length === 4 && res.en.themes[0] === 'Your farm' && !erreurs.length;
  process.exit(ok ? 0 : 1);
})();
