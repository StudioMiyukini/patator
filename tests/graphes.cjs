// Fumée T293 Statistiques graphiques : historique simulé (4 h, 5 prestiges), dialogue Statistiques, deux canvas dessinés, résumé ; puis haut contraste.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/graphes.cjs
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
  await page.evaluate(() => {
    const histo = Array.from({ length: 240 }, (_, i) => ({ t: i * 60, p: Math.round(10 * Math.exp(i / 30) * (1 + ((i % 48) / 48))) }));
    const histoPrestiges = [48, 96, 144, 192, 230].map((i, k) => ({ t: i * 60, g: 2 + k * 3 }));
    localStorage.setItem('patator.save.v1', JSON.stringify({
      v: 1, t: Date.now() + 60000, temps: 240 * 60, patates: 1e6, cumul: 1e7, clics: 20, histo, histoPrestiges,
      objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9,
    }));
  });
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(500);
  const ouvrir = async () => {
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.click('#btn-reglages');
    await page.click('#r-stats');
    await page.waitForTimeout(400);
  };
  await ouvrir();
  const encre = await page.evaluate(() => ['#stats-courbe', '#stats-prestiges'].map((s) => {
    const c = document.querySelector(s); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n;
  }));
  const resume = await page.textContent('#stats-resume');
  await page.locator('#dlg-stats').screenshot({ path: path.join(CAP, 'graphes.png') });
  await page.locator('#stats-courbe').screenshot({ path: path.join(CAP, 'graphes-courbe.png') });
  if (encre.some((n) => n < 500)) erreurs.push('canvas vide : ' + encre);
  if (!/5 prestige/.test(resume)) erreurs.push('résumé : ' + resume);
  console.log(JSON.stringify({ encre, resume, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
