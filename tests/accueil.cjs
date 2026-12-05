// Fumée T302 écran d'accueil : nouveau joueur (nouveautés, aide), partie en cours (résumé, défi du jour, journal, stats), pps masqué, toasts en haut sur PC.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/accueil.cjs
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
  // nouveau joueur
  await charger(null);
  res.nouveau = {
    accueil: await page.isVisible('#accueil'), nouv: await page.$$eval('#accueil-nouv li', (l) => l.length),
    journal: await page.isVisible('#btn-journal-titre'), aide: await page.isVisible('#btn-aide-titre'),
  };
  await page.click('#btn-aide-titre'); await page.waitForTimeout(200);
  res.nouveau.dlgAide = await page.evaluate(() => document.querySelector('#dlg-aide').open);
  await page.keyboard.press('Escape');
  await page.screenshot({ path: path.join(CAP, 'accueil-nouveau.png'), fullPage: true });
  await page.click('#btn-jouer'); await page.waitForTimeout(400);
  res.nouveau.ppsCache = !(await page.isVisible('#nb-pps'));
  res.nouveau.ongletsCaches = !(await page.isVisible('[data-onglet="succes"]'));
  await page.screenshot({ path: path.join(CAP, 'accueil-novice-jeu.png') });
  res.nouveau.titreAcheter = await page.getAttribute('#liste button[data-action="objet"]', 'title');
  // partie en cours, défi du jour disponible
  await charger({ v: 1, t: Date.now() + 60000, temps: 7300, patates: 123456, cumul: 5e6, clics: 300, nuits: 4, saisonsJouees: 1, graines: 7, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 2 }, tuto: 9 });
  res.partie = {
    resume: await page.$$eval('#accueil-resume dt, #accueil-resume dd', (l) => l.map((x) => x.textContent).join(' | ')),
    defi: await page.textContent('#accueil-defi'), btnDefi: await page.isVisible('#btn-defi-titre'),
    journal: await page.isVisible('#btn-journal-titre'), stats: await page.isVisible('#btn-stats-titre'),
  };
  await page.setViewportSize({ width: 360, height: 640 });
  res.partie.acces360 = await page.$$eval('.accueil-acces button:not([hidden])', (l) => l.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; }));
  await page.screenshot({ path: path.join(CAP, 'accueil-partie.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#btn-stats-titre'); await page.waitForTimeout(300);
  res.partie.dlgStats = await page.evaluate(() => document.querySelector('#dlg-stats').open);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.click('#btn-journal-titre'); await page.waitForTimeout(300);
  res.partie.dlgJournal = await page.evaluate(() => document.querySelector('#dlg-journal').open);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.click('#btn-defi-titre'); await page.waitForTimeout(500);
  res.partie.enJeu = await page.isVisible('#ecr-jeu');
  res.partie.dlgDefis = await page.evaluate(() => document.querySelector('#dlg-defis').open);
  res.partie.ppsVisible = await page.isVisible('#nb-pps');
  // PC 1366x768 : toasts en haut
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.keyboard.press('Escape');
  res.pc = { toastsTop: await page.$eval('#toasts', (x) => getComputedStyle(x).top) };
  console.log(JSON.stringify({ res, erreurs }, null, 1));
  await nav.close(); srv.close();
})();
