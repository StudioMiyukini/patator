// T259 : bannière d'événement (nuit 4 et 7), effacement 3 s après Lancer, animations réduites, 0 erreur.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
let ko = 0; const ok = (c, m) => { console.log((c ? 'OK ' : 'KO ') + m); if (!c) ko++; };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const erreurs = [];
  for (const reduit of [false, true]) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduit ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    for (const [nuits, ev] of [[0, null], [2, null], [3, 'corbeaux'], [6, 'lune-rouge']]) {
      const tag = `${reduit ? 'reduit ' : ''}nuit ${nuits + 1}`;
      await page.goto(base);
      await page.evaluate((nuits) => localStorage.setItem('patator.save.v1', JSON.stringify({
        v: 1, t: Date.now() + 60000, temps: 5000, patates: 1e9, cumul: 1e9, clics: 20, nuits, xp: 1e9,
        objets: { 'OBJ-01': 30, 'OBJ-02': 10, 'OBJ-03': 5 }, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'],
        defense: [0, 1, 2, 3].map((i) => ({ id: ['poule', 'arroseur', 'piege', 'epouvantail'][i], niveau: 4, paye: 100 })),
      })), nuits);
      await page.reload();
      const cont = page.locator('button', { hasText: /Continuer/ });
      if (await cont.count()) await cont.first().click();
      await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
      await page.click('#btn-nuit');
      await page.waitForTimeout(400);
      const visible = () => page.evaluate(() => { const b = document.querySelector('#nuit-banniere'); return !!b && !b.hidden && getComputedStyle(b).display !== 'none' && getComputedStyle(b).opacity !== '0'; });
      const av = await visible();
      ok(av === !!ev, `${tag} : bannière avant Lancer ${ev ? 'visible' : 'absente'}`);
      if (ev) {
        const t = await page.textContent('#nuit-banniere');
        ok(t.trim().length > 10, `${tag} : texte de bannière « ${t.trim().slice(0, 60)} »`);
        const box = await page.locator('#nuit-banniere').boundingBox();
        ok(box && box.x >= 0 && box.x + box.width <= 390, `${tag} : bannière dans l'écran 390 px`);
        if (!reduit) await page.screenshot({ path: path.join(CAP, `banniere-${ev}.png`), clip: { x: 0, y: 0, width: 390, height: 420 } });
      }
      await page.click('#nuit-panneau button[data-a="lancer"]');
      await page.waitForTimeout(4500);
      if (ev) ok(!(await visible()), `${tag} : bannière effacée 4,5 s après Lancer`);
      if (reduit && ev) {
        const anim = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
        console.log(`INFO ${tag} : ${anim} animation(s) CSS en cours`);
      }
    }
    await ctx.close();
  }
  ok(erreurs.length === 0, `0 erreur console ${JSON.stringify(erreurs.slice(0, 3))}`);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
