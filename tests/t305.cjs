// Fumée T305 (UX-T303) : sauvegarde illisible, retour avec suggestions, Gaston/Récolter, paysage, PC collant.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/t305.cjs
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
    if (save) await page.addInitScript((x) => { if (!sessionStorage.getItem('fait')) { localStorage.clear(); localStorage.setItem('patator.save.v1', typeof x === 'string' ? x : JSON.stringify(x)); sessionStorage.setItem('fait', '1'); } }, save);
    await page.goto(url);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  };
  const res = {};
  const vp = async (w, h) => page.setViewportSize({ width: w, height: h });
  // n° 1 : sauvegarde corrompue
  await charger('{pas du json');
  res.corrompue = { alerte: await page.isVisible('#titre-alerte'), dansEcran: await page.$eval('#titre-alerte', (x) => x.getBoundingClientRect().bottom <= innerHeight) };
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-corrompue')]);
  res.corrompue.fichier = dl.suggestedFilename();
  res.corrompue.contenu = fs.readFileSync(await dl.path(), 'utf8');
  await page.screenshot({ path: path.join(CAP, 't305-corrompue.png') });
  // n° 6 : retour avec suggestions (3 h d'absence, défi du jour dispo, saison replantable)
  const save = { v: 1, t: Date.now() - 3 * 3600e3, temps: 7200, patates: 5e5, cumul: 4e12, clics: 800, nuits: 4, saisonsJouees: 1, objets: { 'OBJ-01': 20, 'OBJ-02': 15, 'OBJ-03': 8, 'OBJ-04': 3 }, tuto: 9 };
  await charger(save);
  await page.click('#btn-jouer'); await page.waitForTimeout(600);
  res.retour = await page.$$eval('#retour-sugg li', (l) => l.map((x) => x.textContent));
  await page.screenshot({ path: path.join(CAP, 't305-retour.png') });
  await page.keyboard.press('Escape');
  // n° 3 : Gaston ne chevauche plus Récolter (360x640)
  await vp(360, 640); await page.waitForTimeout(300);
  await page.evaluate(() => { document.querySelector('#btn-gaston').hidden = false; });
  const bx = async (q) => page.$eval(q, (x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const [g, r] = [await bx('#btn-gaston'), await bx('#btn-recolter')];
  res.gastonChevauche = !(g[2] <= r[0] || r[2] <= g[0] || g[3] <= r[1] || r[3] <= g[1]);
  await page.screenshot({ path: path.join(CAP, 't305-360.png') });
  await page.evaluate(() => { document.querySelector('#btn-gaston').hidden = true; });
  // n° 2 : paysage 740x360
  await vp(740, 360); await page.waitForTimeout(400);
  await page.waitForTimeout(1500);
  res.bandeauDiag = await page.$eval('.bandeau', (b) => ({ h: b.offsetHeight, sh: b.scrollHeight, gs: getComputedStyle(b).height, pos: getComputedStyle(b).position, enfants: [...b.children].filter((c) => c.offsetParent).map((c) => [c.id, c.offsetTop, c.offsetHeight, getComputedStyle(c).position]) }));
  res.paysage = { bandeau: await bx('.bandeau'), onglets: await bx('.onglets'), scene: await bx('.scene'), panneau: await bx('#panneau'), debordement: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) };
  await page.screenshot({ path: path.join(CAP, 't305-paysage.png') });
  // n° 5 : PC, ferme collante quand on défile la boutique
  await vp(1920, 1080); await page.waitForTimeout(300);
  await page.mouse.wheel(0, 800); await page.waitForTimeout(300);
  res.pcSceneTop = (await bx('.scene'))[1];
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
