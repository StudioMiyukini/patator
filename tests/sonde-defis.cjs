const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 1366, height: 768 } });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() - 1000, temps: 9000, patates: 1e6, cumul: 2e6, clics: 300, tuto: 9, objets: { 'OBJ-01': 20, 'OBJ-02': 10, 'OBJ-03': 3 }, vus: ['planter'] })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(500);
  const c = await page.$('#champ'); const b = await c.boundingBox();
  const lire = () => page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  const nb=()=>page.textContent('#nb-patates'); const a0=await nb(); const own=()=>page.textContent('#liste li:has(button[data-id="OBJ-01"])').then(t=>t.replace(/\s+/g,' ').slice(0,90));console.log('carte',await own());
  for (let i = 0; i < 5; i++) await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42);
  await page.waitForTimeout(300);
  console.log('patates DOM', a0, await nb());
  console.log('boutons liste:', await page.$$eval('#liste button[data-id]', (x) => x.slice(0, 4).map((y) => y.dataset.id + (y.disabled ? '(off)' : ''))));
  await page.locator('#liste button[data-id="OBJ-01"]').first().click();
  await page.waitForTimeout(300);
  console.log('carte après achat', await own(), await nb());
  await nav.close(); srv.close();
})();
