// Fumée T298 compagnon Pépin : visible, stade (germe/pousse/grand) et caractère selon la sauvegarde, toast au clic.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/compagnon.cjs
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
  let page;
  const charger = async (save) => {
    if (page) await page.close();
    page = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    await page.addInitScript((x) => localStorage.setItem('patator.save.v1', JSON.stringify(x)), save);
    await page.goto(url);
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  };
  const base = { v: 1, t: Date.now() + 60000, temps: 4000, patates: 2000, cumul: 5000, objets: { 'OBJ-01': 3 }, tuto: 9 };
  const res = {};
  for (const [nom, extra] of [['germe', { clics: 20 }], ['pousse-cliqueur', { clics: 1500, nuits: 3 }], ['grand-gardien', { clics: 50, nuits: 6, saisonsJouees: 3 }]]) {
    await charger({ ...base, ...extra });
    const b = page.locator('#compagnon');
    const r = { visible: await b.isVisible(), aria: await b.getAttribute('aria-label'), classe: await page.getAttribute('#compagnon svg', 'class') };
    await b.click();
    await page.waitForTimeout(300);
    r.toast = await page.textContent('#toasts');
    await page.screenshot({ path: path.join(CAP, `compagnon-${nom}.png`) });
    res[nom] = r;
  }
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
