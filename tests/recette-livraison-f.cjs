// Livraison F (Aide, annonces « Nouveau ») + parcours Fin par quêtes (15) ET 11 contrats, avec vieilles sauvegardes.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist'); const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
let ko = 0; const ok = (c, m) => { console.log((c ? 'OK ' : 'KO ') + m); if (!c) ko++; };
const QUE15 = Array.from({ length: 15 }, (_, i) => 'QUE-' + String(i + 1).padStart(2, '0'));
const BASE = { v: 1, t: 0, temps: 9000, patates: 5e5, cumul: 2e6, clics: 300, tuto: 9, nuits: 3, objets: { 'OBJ-01': 20, 'OBJ-02': 10, 'OBJ-03': 5 }, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'], evtProchain: 1e9, contratProchain: 1e9 };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const erreurs = [];
  const charger = async (page, save, fermerDlg = true) => {
    await page.goto('about:blank'); await page.goto(base);
    await page.evaluate((s) => localStorage.setItem('patator.save.v1', JSON.stringify({ ...s, t: Date.now() + 60000 })), save);
    await page.reload();
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    if (fermerDlg) await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.waitForTimeout(400);
  };
  for (const [vp, w, h] of [['mobile', 390, 844], ['PC', 1366, 768]]) {
    const page = await nav.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    // ===== Aide
    await charger(page, BASE);
    await page.click('#btn-reglages'); await page.waitForTimeout(300);
    await page.click('#r-aide'); await page.waitForTimeout(300);
    const n = await page.locator('#aide-liste details').count();
    ok(n >= 12, `${vp} Aide : 12 sections repliables (${n})`);
    await page.locator('#aide-liste summary').first().click(); await page.waitForTimeout(200);
    ok(await page.locator('#aide-liste details').first().evaluate((d) => d.open), `${vp} section dépliable`);
    const debord = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    ok(!debord, `${vp} Aide : pas de débordement horizontal`);
    await page.screenshot({ path: path.join(CAP, `livF-aide-${vp}.png`) });
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.selectOption('#r-langue', 'en').catch(async () => { await page.click('#btn-reglages'); await page.selectOption('#r-langue', 'en'); });
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.click('#btn-reglages'); await page.click('#r-aide'); await page.waitForTimeout(300);
    const titre1 = await page.locator('#aide-liste summary').first().textContent();
    const n2 = await page.locator('#aide-liste details').count();
    ok(n2 >= 12 && !/[éèàç]/.test(titre1 || ''), `${vp} Aide en anglais : 12 sections, « ${titre1} »`);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    // ===== annonces « Nouveau » : défis (OBJ-03) et purée (OBJ-04) non encore vus
    await charger(page, { ...BASE, objets: { ...BASE.objets, 'OBJ-04': 2 }, vus: ['planter', 'eclair', 'nuit', 'rpg', 'mildiou', 'croisement', 'marche'] });
    let toasts = ''; let pastilles = 0;
    for (let i = 0; i < 60 && pastilles < 2; i++) { await page.waitForTimeout(500); toasts += await page.evaluate(() => document.querySelector('#toasts')?.textContent || ''); pastilles = await page.locator('.nouveau').count(); }
    ok(pastilles >= 2, `${vp} annonces « Nouveau » : ${pastilles} pastille(s), toasts « ${toasts.replace(/\s+/g, ' ').slice(0, 90)} »`);
    const s1 = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')).vus.length);
    // pas d'annonce « voies » avant qu'une graine soit gagnable (cumul 2e6 → vérifier l'onglet Améliorations)
    // ===== Fin par quêtes + contrats
    for (const [contrats, attendu] of [[10, false], [11, true]]) {
      await charger(page, { ...BASE, nuits: 0, quetes: QUE15, contrats, finVue: false }, false);
      await page.waitForTimeout(2500);
      const ouverte = await page.locator('#dlg-fin').evaluate((d) => d.open);
      ok(ouverte === attendu, `${vp} 15 quêtes + ${contrats} contrats : écran de fin ${ouverte ? 'ouvert' : 'absent'} (attendu ${attendu ? 'ouvert' : 'absent'})`);
      if (attendu) await page.screenshot({ path: path.join(CAP, `livF-fin-contrats-${vp}.png`) });
    }
    // vieille sauvegarde : 15 quêtes mais sans champ contrats → pas de fin (nouvelle règle), pas d'erreur
    await charger(page, { ...BASE, nuits: 0, quetes: QUE15 }, false);
    await page.waitForTimeout(2500);
    ok(!(await page.locator('#dlg-fin').evaluate((d) => d.open)), `${vp} vieille sauvegarde (15 quêtes, sans contrats) : pas de fin immédiate`);
    // vieille sauvegarde, nuit 10 : fin inchangée
    await charger(page, { ...BASE, nuits: 10, quetes: ['QUE-01'] }, false);
    await page.waitForTimeout(2500);
    ok(await page.locator('#dlg-fin').evaluate((d) => d.open), `${vp} vieille sauvegarde nuit 10 : fin toujours déclenchée`);
    await page.close();
  }
  ok(erreurs.length === 0, `0 erreur console ${JSON.stringify(erreurs.slice(0, 3))}`);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
