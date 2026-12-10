// Fumée T300 frictions 1-3 : clic hors patate, astuces Récolter/série, deux colonnes sur PC 1366.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/ux300.cjs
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
    if (save) await page.addInitScript((x) => localStorage.setItem('patator.save.v1', JSON.stringify(x)), save);
    await page.goto(url);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  };
  const res = {};
  await charger({ v: 1, t: Date.now() + 60000, temps: 900, patates: 300, cumul: 400, clics: 30, objets: { 'OBJ-01': 2 }, tuto: 9 });
  await page.click('#btn-jouer'); await page.waitForTimeout(600);
  // clic hors patate (coin haut droit du champ, sous les boutons)
  const box = await page.locator('#champ').boundingBox();
  res.cible = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return el.id || el.className; }, [box.x + 20, box.y + box.height - 20]);
  await page.mouse.click(box.x + 20, box.y + box.height - 20); await page.waitForTimeout(150);
  res.cumulApres = await page.evaluate(() => document.querySelector('#combo').hidden);
  res.horsPatate = await page.textContent('#combo');
  // série puis astuces
  for (let i = 0; i < 12; i++) { await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.37); await page.waitForTimeout(60); }
  res.toasts1 = await page.textContent('#toasts');
  const vus = new Set();
  for (let i = 0; i < 24; i++) { vus.add(await page.textContent('#toasts')); await page.waitForTimeout(500); }
  res.toasts = [...vus].filter(Boolean);
  res.astuces = res.toasts.some((t) => t.includes('Récolter')) && res.toasts.some((t) => t.includes('série'));
  await page.screenshot({ path: path.join(CAP, 'ux300-mobile.png') });
  await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(400);
  res.pc = await page.evaluate(() => ['.scene', '#panneau', '.onglets'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [q, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));
  await page.screenshot({ path: path.join(CAP, 'ux300-pc.png') });
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
