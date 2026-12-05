// T262 : captures de l'écran Succès (pictos) à 390×844 et 1366×768, avec une sauvegarde riche.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist'); const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  for (const [nom, w, h] of [['mobile', 390, 844], ['pc', 1366, 768]]) {
    const page = await nav.newPage({ viewport: { width: w, height: h } });
    const succes = Array.from({ length: 36 }, (_, i) => 'SUC-' + String(i + 1).padStart(2, '0'));
    await page.goto(base);
    await page.evaluate((succes) => localStorage.setItem('patator.save.v1', JSON.stringify({
      v: 1, t: Date.now() - 1000, temps: 9000, patates: 1e9, cumul: 1e10, clics: 900, nuits: 12, xp: 1e5, succes, tuto: 9,
      vus: ['planter', 'eclair', 'nuit', 'rpg', 'mildiou', 'croisement'],
    })), succes);
    await page.reload();
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    const onglet = page.locator('button, a, [role=tab]', { hasText: /Succ[eè]s|Album/ });
    console.log(nom, 'onglets Succès/Album :', await onglet.count());
    if (await onglet.count()) await onglet.first().click();
    await page.waitForTimeout(600);
    const icones = await page.evaluate(() => [...document.querySelectorAll('li')].filter((l) => l.classList.contains('succes-ok')).length);
    const trophees = await page.evaluate(() => [...document.querySelectorAll('.succes-ok')].filter((l) => l.textContent.includes('🏆')).length);
    console.log(nom, 'succès débloqués affichés :', icones, '; avec repli 🏆 :', trophees);
    await page.screenshot({ path: path.join(CAP, `art-succes-${nom}.png`) });
    await page.close();
  }
  await nav.close(); srv.close();
})();
