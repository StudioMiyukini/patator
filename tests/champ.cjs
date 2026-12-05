// Fumée MJ-02 « Récolte éclair » + MJ-03 « Mildiou » : joue les deux parties à la souris (touche + glisser), vérifie récompenses et sauvegarde.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/champ.cjs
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
  await page.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
  const erreurs = [];
  page.on('pageerror', (x) => erreurs.push(String(x)));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
    v: 1, t: Date.now() + 60000, temps: 10, patates: 50, cumul: 100, clics: 20,
    objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9,
  })));
  await page.reload();
  const cont = page.locator('button', { hasText: /Continuer/ });
  if (await cont.count()) await cont.first().click();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(CAP, 'champ-boutons.png') });
  const boutons = { eclair: await page.isVisible('#btn-eclair'), mildiou: await page.isVisible('#btn-mildiou') };

  /** joue pendant dureeMs en cliquant les cases dont l'image contient `cible` ; glisse une fois sur une rangée */
  async function jouer(bouton, cible, dureeMs, capture) {
    const patatesAvant = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')).patates);
    await page.click(bouton);
    const t0 = Date.now();
    let capt = false; let glisse = false;
    while (Date.now() - t0 < dureeMs) {
      const pts = await page.evaluate((c) => [...document.querySelectorAll('.champ-case')]
        .filter((b) => { const i = b.querySelector('img'); return !b.disabled && i && !i.hidden && i.src.includes(c); })
        .map((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), cible);
      for (const [x, y] of pts) await page.mouse.click(x, y);
      if (!glisse && Date.now() - t0 > 3000) {
        glisse = true;
        const r = await page.locator('#champ-grille').boundingBox();
        await page.mouse.move(r.x + 10, r.y + r.height / 2); await page.mouse.down();
        await page.mouse.move(r.x + r.width - 10, r.y + r.height / 2, { steps: 8 }); await page.mouse.up();
      }
      if (!capt && Date.now() - t0 > 4000) { capt = true; await page.screenshot({ path: path.join(CAP, capture) }); }
      await page.waitForTimeout(120);
    }
    await page.waitForSelector('#champ-fermer:not([hidden])', { timeout: 5000 });
    const retour = await page.textContent('#champ-retour');
    await page.screenshot({ path: path.join(CAP, capture.replace('.png', '-fin.png')) });
    await page.click('#champ-fermer');
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
    return { retour, patatesAvant, patatesApres: s.patates, eclair: s.eclair, mildiou: s.mildiou, boutonCache: await page.isHidden(bouton) };
  }
  const eclair = await jouer('#btn-eclair', 'recolte', 20500, 'eclair.png');
  const mildiou = await jouer('#btn-mildiou', '/tache', 30500, 'mildiou.png');
  const bandeau = await page.textContent('#culture');
  console.log(JSON.stringify({ boutons, eclair, mildiou, bandeau, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
