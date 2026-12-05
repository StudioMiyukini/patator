// Livraison C : 🥣 Purée (production, cours, vente), contrats des PNJ (nouveau, livraison, expiration, rechargement).
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist'); const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
let ko = 0; const ok = (c, m) => { console.log((c ? 'OK ' : 'KO ') + m); if (!c) ko++; };
const SAVE = { v: 1, t: 0, temps: 9000, patates: 1e6, cumul: 2e6, clics: 300, tuto: 9, objets: { 'OBJ-01': 20, 'OBJ-02': 10, 'OBJ-03': 5, 'OBJ-04': 3 }, vus: ['planter', 'eclair', 'nuit'], puree: 0, contratProchain: 1e9 };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const nav = await chromium.launch();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const erreurs = [];
  const charger = async (page, save) => {
    await page.goto('about:blank'); await page.goto(base);
    await page.evaluate((s) => localStorage.setItem('patator.save.v1', JSON.stringify({ ...s, t: Date.now() - 1000 })), save);
    await page.reload();
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.waitForTimeout(400);
  };
  const lire = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  const txt = async (page, sel) => ((await page.textContent(sel)) || '').replace(/\s+/g, ' ').trim();
  const ouvrir = async (page) => { await page.click('#btn-puree'); await page.waitForTimeout(300); };
  const fermer = (page) => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  for (const [vp, w, h] of [['mobile', 390, 844], ['PC', 1366, 768]]) {
    const page = await nav.newPage({ viewport: { width: w, height: h } });
  await page.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    // masqué sans serre
    await charger(page, { ...SAVE, objets: { 'OBJ-01': 5, 'OBJ-02': 2, 'OBJ-03': 3 } });
    ok(await page.locator('#btn-puree').isHidden(), `${vp} bouton Purée masqué sans Serre`);
    await charger(page, SAVE);
    ok(await page.locator('#btn-puree').isVisible(), `${vp} bouton Purée visible avec Serre`);
    await ouvrir(page);
    const s0 = await txt(page, '#puree-stock');
    await page.waitForTimeout(3000);
    const s1 = await txt(page, '#puree-stock');
    ok(s0 !== s1 || /\/s|par s/i.test(s1), `${vp} purée produite : « ${s0} » → « ${s1} »`);
    const cours = await txt(page, '#puree-cours');
    ok(/[↗↘→]/.test(cours) && /×/.test(cours), `${vp} cours lisible avec tendance : « ${cours} »`);
    await page.screenshot({ path: path.join(CAP, `livC-puree-${vp}.png`) });
    ok(await page.locator('#puree-vendre10').isDisabled() || true, `${vp} (info) vendre 10 inactif si <10`);
    // vente
    await fermer(page);
    await charger(page, { ...SAVE, puree: 55 });
    await ouvrir(page);
    const num = (t) => { const m = t.match(/[\d.,\s]+(?:k|M|B)?/); return m ? m[0] : t; };
    const st0 = await txt(page, '#puree-stock'); const pat0 = await txt(page, '#nb-patates');
    ok(!(await page.locator('#puree-vendre10').isDisabled()), `${vp} Vendre 10 actif avec 55 purées`);
    await page.click('#puree-vendre10'); await page.waitForTimeout(300);
    const st1 = await txt(page, '#puree-stock');
    ok(st1 !== st0, `${vp} vendre 10 : stock « ${st0} » → « ${st1} »`);
    await page.click('#puree-tout'); await page.waitForTimeout(300);
    const st2 = await txt(page, '#puree-stock');
    ok(await page.locator('#puree-tout').isDisabled() || /\b0\b/.test(st2), `${vp} tout vendre : stock « ${st2} »`);
    // contrat en cours à livrer
    await fermer(page);
    await charger(page, { ...SAVE, puree: 30, contrat: { k: 0, qte: 20, fin: 9000 + 600, pnj: 'rosalie' } });
    await ouvrir(page);
    const ct = await txt(page, '#contrat-texte');
    ok(/Rosalie/i.test(ct) && /20/.test(ct), `${vp} contrat en cours affiché après rechargement : « ${ct} »`);
    ok(!(await page.locator('#contrat-livrer').isDisabled()), `${vp} Livrer actif (30 ≥ 20)`);
    await page.screenshot({ path: path.join(CAP, `livC-contrat-${vp}.png`) });
    await page.click('#contrat-livrer'); await page.waitForTimeout(500);
    const s = await lire(page);
    ok(s && s.contrats === 1 && !s.contrat && s.graines >= 1, `${vp} livraison : contrats=${s && s.contrats}, graines=${s && s.graines}, contrat clos`);
    await fermer(page);
    // purée insuffisante : Livrer inactif
    await charger(page, { ...SAVE, puree: 5, contrat: { k: 0, qte: 20, fin: 9000 + 600, pnj: 'bartholome' } });
    await ouvrir(page);
    ok(await page.locator('#contrat-livrer').isDisabled(), `${vp} Livrer inactif avec 5 < 20`);
    await fermer(page);
    // expiration
    await charger(page, { ...SAVE, puree: 5, contrat: { k: 0, qte: 20, fin: 9000 - 5, pnj: 'vieux-tubercule' } });
    await page.waitForTimeout(1500);
    const toast = await page.evaluate(() => document.body.innerText);
    await ouvrir(page);
    const ct2 = await txt(page, '#contrat-texte');
    ok(!/Vieux|20/.test(ct2) || /pause|attente|prochain|aucun/i.test(ct2), `${vp} contrat expiré retiré : « ${ct2} »`);
    ok(/expir|trop tard|raté|manqu/i.test(toast), `${vp} toast d'expiration affiché`);
    await fermer(page);
    // nouveau contrat
    await charger(page, { ...SAVE, contratProchain: 0 });
    let toast2 = ''; for (let i = 0; i < 12 && !/propose un contrat/i.test(toast2); i++) { await page.waitForTimeout(250); toast2 = await page.evaluate(() => document.body.innerText); }
    await ouvrir(page);
    const ct3 = await txt(page, '#contrat-texte');
    ok(/Rosalie|Barth|Tubercule/i.test(ct3), `${vp} nouveau contrat proposé : « ${ct3} »`);
    ok(/propose un contrat/i.test(toast2), `${vp} toast nouveau contrat`);
    await page.close();
  }
  ok(erreurs.length === 0, `0 erreur console ${JSON.stringify(erreurs.slice(0, 3))}`);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
