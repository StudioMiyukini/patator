// Test de fumée navigateur : NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/fumee.cjs [url]
// Sans url : sert dist/ sur un port local. Vérifie : 0 erreur console, pas de défilement horizontal, clic, achat, sauvegarde.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };

async function main() {
  let url = process.argv[2];
  let srv;
  if (!url) {
    srv = http.createServer((q, r) => {
      const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    }).listen(0);
    url = `http://127.0.0.1:${srv.address().port}/`;
  }
  const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const erreurs = [];
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('requestfailed', (r) => erreurs.push('requête échouée ' + r.url()));
  await page.goto(url);
  await page.screenshot({ path: path.join(__dirname, '..', 'captures', 'titre.png') });
  await page.click('#btn-jouer');
  const c = await page.$('#champ');
  const b = await c.boundingBox();
  for (let i = 0; i < 30; i++) await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42);
  await page.waitForTimeout(300);
  const patates = await page.textContent('#nb-patates');
  await page.click('#liste button[data-id="OBJ-01"]');
  await page.waitForTimeout(1500);
  const apres = await page.evaluate(() => ({
    nb: document.querySelector('.carte .nb')?.textContent,
    pps: document.querySelector('#nb-pps')?.textContent,
    debord: document.documentElement.scrollWidth > window.innerWidth,
  }));
  await page.screenshot({ path: path.join(__dirname, '..', 'captures', 'jeu.png') });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.reload();
  const sauve = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1') || 'null'));
  await nav.close();
  srv?.close();
  const ok = Number(String(patates).replace(',', '.').replace(/[^0-9.]/g, '')) >= 30 && apres.nb === '1' && !apres.debord && sauve?.objets?.['OBJ-01'] === 1 && erreurs.length === 0;
  console.log(JSON.stringify({ ok, patates, ...apres, sauve: sauve && sauve.clics, erreurs }, null, 1));
  process.exit(ok ? 0 : 1);
}
main().catch((x) => { console.error(x); process.exit(1); });
