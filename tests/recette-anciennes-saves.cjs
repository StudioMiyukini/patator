// T269/T270 : sauvegardes anciennes (champs manquants) chargées sans perte ni erreur, à 390×844 et 1366×768.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/recette-anciennes-saves.cjs [url]
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
let ko = 0; const ok = (c, m) => { console.log((c ? 'OK ' : 'KO ') + m); if (!c) ko++; };
// Sauvegardes d'époques anciennes : champs récents absents.
const SAVES = {
  'V0 minimale': { v: 1, t: 0, temps: 600, patates: 12345, cumul: 50000, clics: 80 },
  'milieu (nuits, objets, sans RPG)': { v: 1, t: 0, temps: 3000, patates: 7e6, cumul: 2e7, clics: 400, nuits: 3, objets: { 'OBJ-01': 12, 'OBJ-02': 4 }, tuto: 9, vus: ['planter', 'nuit'] },
  'avancée (xp, succès v3)': { v: 1, t: 0, temps: 9000, patates: 3e9, cumul: 9e9, clics: 900, nuits: 8, xp: 4000, objets: { 'OBJ-01': 40, 'OBJ-02': 20, 'OBJ-03': 9 }, succes: ['SUC-01', 'SUC-07'], tuto: 9, vus: ['planter', 'eclair', 'nuit', 'rpg'] },
};
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const nav = await chromium.launch();
  const erreurs = [];
  for (const [vp, w, h] of [['mobile', 390, 844], ['PC', 1366, 768]]) {
    for (const [nom, save] of Object.entries(SAVES)) {
      const page = await nav.newPage({ viewport: { width: w, height: h } });
      page.on('pageerror', (x) => erreurs.push(`${nom}: ${x}`));
      page.on('console', (m) => m.type() === 'error' && erreurs.push(`${nom}: ${m.text()}`));
      await page.goto(base);
      await page.evaluate((s) => localStorage.setItem('patator.save.v1', JSON.stringify({ ...s, t: Date.now() - 1000 })), save);
      await page.reload();
      const cont = page.locator('button', { hasText: /Continuer/ });
      if (await cont.count()) await cont.first().click();
      await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
      await page.reload(); // la sauvegarde réécrite doit tenir un 2e chargement
      if (await cont.count()) await cont.first().click();
      await page.waitForTimeout(800);
      const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1') || 'null'));
      ok(!!s, `${vp} ${nom} : sauvegarde présente après rechargement`);
      if (s) {
        ok(s.cumul >= save.cumul, `${vp} ${nom} : cumul conservé (${s.cumul} ≥ ${save.cumul})`);
        ok((s.clics || 0) >= save.clics, `${vp} ${nom} : clics conservés`);
        ok((s.nuits || 0) >= (save.nuits || 0), `${vp} ${nom} : nuits conservées`);
        ok(!save.succes || save.succes.every((x) => (s.succes || []).includes(x)), `${vp} ${nom} : succès conservés`);
        ok(!save.objets || Object.entries(save.objets).every(([k, v]) => (s.objets || {})[k] >= v), `${vp} ${nom} : objets conservés`);
        ok(!save.xp || (s.xp || 0) >= save.xp, `${vp} ${nom} : xp conservée`);
      }
      const deb = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      ok(!deb, `${vp} ${nom} : pas de débordement horizontal`);
      await page.close();
    }
  }
  ok(erreurs.length === 0, `0 erreur console ${JSON.stringify(erreurs.slice(0, 3))}`);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
