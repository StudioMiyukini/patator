// Livraison B : défis 🏁 (DEF-01..04 + défi du jour) : contraintes clic/achat, bandeau, bilan, rechargement en plein défi, recharge.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist'); const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
let ko = 0; const ok = (c, m) => { console.log((c ? 'OK ' : 'KO ') + m); if (!c) ko++; };
const SAVE = { v: 1, t: 0, temps: 9000, patates: 5e5, cumul: 2e6, clics: 300, tuto: 9, objets: { 'OBJ-01': 20, 'OBJ-02': 10, 'OBJ-03': 3 }, vus: ['planter', 'eclair', 'nuit'] };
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
    await page.waitForTimeout(300);
  };
  const lire = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  const possedes = async (page, id) => { const t = await page.textContent(`#liste li:has(button[data-id="${id}"])`); const m = t.replace(/\s+/g, ' ').match(/(\d+)\s*Acheter/); return m ? +m[1] : -1; };
  const nb = (page) => page.textContent('#nb-patates');
  for (const [vp, w, h] of [['mobile', 390, 844], ['PC', 1366, 768]]) {
    const page = await nav.newPage({ viewport: { width: w, height: h } });
  await page.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    // bouton masqué avant déblocage
    await charger(page, { ...SAVE, objets: { 'OBJ-01': 5 }, cumul: 1e4, patates: 1e4 });
    ok(await page.locator('#btn-defis').isHidden(), `${vp} bouton Défis masqué sans Tracteur-Pomme`);
    // débloqué
    await charger(page, SAVE);
    ok(await page.locator('#btn-defis').isVisible(), `${vp} bouton Défis visible avec 3 Tracteurs`);
    await page.click('#btn-defis'); await page.waitForTimeout(300);
    const cartes = await page.$$eval('#defis-liste button[data-action]', (b) => b.map((x) => x.dataset.action + ':' + x.textContent.trim().slice(0, 25)));
    ok(cartes.length === 6, `${vp} 6 cartes (infini + défi du jour + 4) : ${cartes.join(' | ')}`);
    await page.screenshot({ path: path.join(CAP, `livB-defis-${vp}.png`) });
    // DEF-01 sans clic
    await page.click('#defis-liste button[data-id="DEF-01"]'); await page.waitForTimeout(600);
    let s = await lire(page);
    ok(s.defi && s.defi.id === 'DEF-01', `${vp} DEF-01 lancé`);
    ok(await page.locator('#defi').isVisible(), `${vp} bandeau visible : ${(await page.textContent('#defi')).trim()}`);
    const c = await page.$('#champ'); const b = await c.boundingBox();
    const clic = async (n) => { for (let i = 0; i < n; i++) await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42); };
    const parse = (t) => { const m = t.replace(/\s/g, ' ').match(/([\d,]+)\s*(k|M|B)?/); return parseFloat(m[1].replace(',', '.')) * ({ k: 1e3, M: 1e6, B: 1e9 }[m[2]] || 1); };
    const p0 = parse(await nb(page)); await clic(20); await page.waitForTimeout(100); const p1 = parse(await nb(page));
    ok(p1 - p0 < 50, `${vp} sans clic : 20 clics sans gain notable (${p0} → ${p1})`);
    const o1 = await possedes(page, 'OBJ-01');
    await page.locator('#liste button[data-id="OBJ-01"]').first().click(); await page.waitForTimeout(300);
    ok((await possedes(page, 'OBJ-01')) === o1 + 1, `${vp} sans clic : achat autorisé (${o1} → ${await possedes(page, 'OBJ-01')})`);
    // rechargement en plein défi
    await page.reload();
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    await page.waitForTimeout(500);
    s = await lire(page);
    ok(s.defi && s.defi.id === 'DEF-01' && !s.defi.quotidien, `${vp} défi conservé après rechargement`);
    ok(await page.locator('#defi').isVisible(), `${vp} bandeau revenu après rechargement`);
    // échec : on force la fin dans le passé
    await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('patator.save.v1')); x.defi.fin = x.temps - 1; x.defi.cible = 1e30; localStorage.setItem('patator.save.v1', JSON.stringify(x)); });
    await charger(page, await lire(page));
    await page.waitForTimeout(1500);
    s = await lire(page);
    ok(!s.defi, `${vp} défi échoué : terminé`);
    ok(s.defisProchain['DEF-01'] > s.temps + 3000, `${vp} recharge ~1 h posée (${Math.round(s.defisProchain['DEF-01'] - s.temps)} s)`);
    ok(s.defisFaits['DEF-01'] === 0, `${vp} échec : pas compté réussi`);
    // DEF-02 sans achat
    await page.click('#btn-defis'); await page.waitForTimeout(300);
    const dis1 = await page.locator('#defis-liste button[data-id="DEF-01"]').isDisabled();
    ok(dis1, `${vp} DEF-01 en recharge (bouton inactif : ${(await page.locator('#defis-liste button[data-id="DEF-01"]').textContent()).trim()})`);
    await page.click('#defis-liste button[data-id="DEF-02"]'); await page.waitForTimeout(500);
    const o0 = await possedes(page, 'OBJ-01');
    await page.locator('#liste button[data-id="OBJ-01"]').first().click({ force: true }).catch(() => {});
    await page.waitForTimeout(300);
    ok((await possedes(page, 'OBJ-01')) === o0, `${vp} sans achat : achat bloqué (${o0} → ${await possedes(page, 'OBJ-01')})`);
    const q0 = parse(await nb(page)); await clic(20); await page.waitForTimeout(100); const q1 = parse(await nb(page));
    ok(q1 - q0 > (p1 - p0) + 10, `${vp} sans achat : clics productifs (${q0} → ${q1})`);
    // réussite : cible déjà atteinte
    await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('patator.save.v1')); x.defi.cible = 1; x.cumul += 10; localStorage.setItem('patator.save.v1', JSON.stringify(x)); });
    const g0 = (await lire(page)).graines;
    await charger(page, await lire(page));
    await page.waitForTimeout(1500);
    s = await lire(page);
    ok(!s.defi && s.defisFaits['DEF-02'] === 1 && s.graines === g0 + 1, `${vp} réussite DEF-02 : +1 graine (${g0} → ${s.graines}), compté ${s.defisFaits['DEF-02']}`);
    // défi du jour : 1 tentative
    await page.click('#btn-defis'); await page.waitForTimeout(300);
    const quot = page.locator('#defis-liste button[data-action="quotidien"]');
    ok(!(await quot.isDisabled()), `${vp} défi du jour disponible`);
    await quot.click(); await page.waitForTimeout(500);
    s = await lire(page);
    ok(s.defi && s.defi.quotidien, `${vp} défi du jour lancé`);
    await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('patator.save.v1')); x.defi.cible = 1; x.cumul += 10; localStorage.setItem('patator.save.v1', JSON.stringify(x)); });
    const g1 = (await lire(page)).graines;
    await charger(page, await lire(page)); await page.waitForTimeout(1500);
    s = await lire(page);
    ok(s.graines === g1 + s.defisFaits['DEF-01'] * 0 + (s.graines - g1) && s.graines - g1 >= 3, `${vp} défi du jour réussi : +${s.graines - g1} graines (attendu ≥ 3)`);
    await page.click('#btn-defis'); await page.waitForTimeout(300);
    ok(await page.locator('#defis-liste button[data-action="quotidien"]').isDisabled(), `${vp} défi du jour : 2e tentative refusée`);
    await page.close();
  }
  ok(erreurs.length === 0, `0 erreur console ${JSON.stringify(erreurs.slice(0, 3))}`);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
