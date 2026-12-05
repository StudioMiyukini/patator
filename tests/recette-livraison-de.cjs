// Livraisons D (défi infini, classement, événements de ferme) et E (maîtrises, respec) — navigateur, 390 et 1366.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist'); const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
let ko = 0; const ok = (c, m) => { console.log((c ? 'OK ' : 'KO ') + m); if (!c) ko++; };
const SAVE = { v: 1, t: 0, temps: 9000, patates: 5e5, cumul: 2e6, clics: 300, tuto: 9, xp: 5e5, objets: { 'OBJ-01': 20, 'OBJ-02': 10, 'OBJ-03': 5 }, vus: ['planter', 'eclair', 'nuit', 'rpg'], evtProchain: 1e9, contratProchain: 1e9 };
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
  const fermer = (page) => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  for (const [vp, w, h] of [['mobile', 390, 844], ['PC', 1366, 768]]) {
    const page = await nav.newPage({ viewport: { width: w, height: h } });
  await page.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    page.on('dialog', (d) => d.accept());
    // ===== D : défi infini
    await charger(page, SAVE);
    await page.click('#btn-defis'); await page.waitForTimeout(300);
    ok(await page.locator('#classement').count() === 1, `${vp} classement présent`);
    ok(/aucun|vide|pas encore/i.test(await txt(page, '#classement')), `${vp} classement vide au départ : « ${await txt(page, '#classement')} »`);
    await page.screenshot({ path: path.join(CAP, `livD-defis-${vp}.png`) });
    await page.click('#defis-liste button[data-action="infini"]'); await page.waitForTimeout(600);
    const band = await txt(page, '#defi');
    ok(/♾|Palier|palier/i.test(band) && /1/.test(band), `${vp} bandeau infini palier 1 : « ${band} »`);
    // palier réussi : cible 1
    await page.reload();
    const cont0 = page.locator('button', { hasText: /Continuer/ });
    if (await cont0.count()) await cont0.first().click();
    await page.waitForTimeout(500);
    let s = await lire(page);
    ok(s.infini && s.infini.palier === 1, `${vp} défi infini conservé au rechargement (palier ${s.infini && s.infini.palier})`);
    await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('patator.save.v1')); x.infini.cible = 1; x.cumul += 100; localStorage.setItem('patator.save.v1', JSON.stringify(x)); });
    await charger(page, await lire(page)); await page.waitForTimeout(1500);
    const b2 = await txt(page, '#defi'); const sv2 = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')).savoir);
    ok(/Palier 2/.test(b2), `${vp} palier 1 réussi → bandeau « ${b2} » (savoir sauvé : ${sv2})`);
    // fin : temps écoulé, cible impossible
    await page.evaluate(() => { const x = JSON.parse(localStorage.getItem('patator.save.v1')); x.infini.palier = 4; x.infini.fin = x.temps - 1; x.infini.cible = 1e30; localStorage.setItem('patator.save.v1', JSON.stringify(x)); });
    await charger(page, await lire(page)); await page.waitForTimeout(1500);
    s = await lire(page);
    ok(!s.infini && s.classement.length === 1 && s.classement[0].score === 3, `${vp} fin : score 3 au classement (${JSON.stringify(s.classement)})`);
    ok(s.graines >= 1, `${vp} fin : 1 graine pour 3 paliers (${s.graines})`);
    ok(s.infiniProchain > s.temps + 3000, `${vp} recharge 1 h posée`);
    await page.click('#btn-defis'); await page.waitForTimeout(300);
    ok(await page.locator('#defis-liste button[data-action="infini"]').isDisabled(), `${vp} infini inactif en recharge`);
    ok(/3/.test(await txt(page, '#classement')), `${vp} classement affiche 3 : « ${await txt(page, '#classement')} »`);
    await fermer(page);
    // ===== D : événements de ferme
    await charger(page, { ...SAVE, evtProchain: 0 });
    let t = ''; for (let i = 0; i < 16 && !(await page.locator('#evt').isVisible()) && !/ : /.test(await page.evaluate(() => document.querySelector('#toasts')?.textContent || '')); i++) await page.waitForTimeout(250);
    ok((await page.locator('#evt').isVisible()) || / : /.test(await txt(page, '#toasts')), `${vp} événement de ferme déclenché : « ${await txt(page, '#evt')} » / toast « ${await txt(page, '#toasts')} »`);
    await page.screenshot({ path: path.join(CAP, `livD-evt-${vp}.png`) });
    for (const id of ['EVT-01', 'EVT-02', 'EVT-03', 'EVT-04']) {
      const sv = await lire(page);
      await charger(page, { ...SAVE, evt: { id, fin: SAVE.temps + 30 }, evtProchain: 1e9 });
      await page.waitForTimeout(500);
      ok(await page.locator('#evt').isVisible(), `${vp} ${id} : bouton visible « ${await txt(page, '#evt')} »`);
      if (id === 'EVT-04') {
        await page.click('#evt'); await page.waitForTimeout(400);
        ok(await page.locator('#evt').isHidden(), `${vp} EVT-04 taupes chassées d'un toucher`);
      }
    }
    // ===== E : maîtrises
    await charger(page, { ...SAVE, savoir: 3, graines: 5 });
    await page.click('#btn-rpg'); await page.waitForTimeout(400);
    ok(await page.locator('#mai-liste button[data-action="mai"]').count() === 8, `${vp} 8 maîtrises listées`);
    ok(/3/.test(await txt(page, '#mai-points')), `${vp} points : « ${await txt(page, '#mai-points')} »`);
    await page.screenshot({ path: path.join(CAP, `livE-maitrises-${vp}.png`) });
    const etats = await page.$$eval('#mai-liste button[data-action="mai"]', (b) => b.map((x) => x.dataset.id + (x.disabled ? ':off' : ':on')));
    ok(etats.filter((x) => x.endsWith(':on')).length === 2, `${vp} rang 1 : 2 choix ouverts, rangs suivants bloqués (${etats.join(' ')})`);
    await page.locator('#mai-liste button[data-action="mai"]:not([disabled])').first().click(); await page.waitForTimeout(400);
    s = await lire(page);
    ok(s.maitrises.length === 1, `${vp} 1 maîtrise choisie : ${s.maitrises}`);
    const etats2 = await page.$$eval('#mai-liste button[data-action="mai"]', (b) => b.map((x) => x.dataset.id + (x.disabled ? ':off' : ':on')));
    ok(etats2.filter((x) => x.endsWith(':on')).length === 2, `${vp} rang 2 ouvert (coût 2, points restants 2) : ${etats2.join(' ')}`);
    await page.locator('#mai-liste button[data-action="mai"]:not([disabled])').first().click(); await page.waitForTimeout(400);
    s = await lire(page);
    ok(s.maitrises.length === 2, `${vp} 2 maîtrises : ${s.maitrises}`);
    await page.reload();
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    await page.waitForTimeout(400); await fermer(page);
    s = await lire(page);
    ok(s.maitrises.length === 2, `${vp} maîtrises conservées au rechargement`);
    await page.click('#btn-rpg'); await page.waitForTimeout(400);
    console.log('INFO respec', await page.locator('#mai-respec').isDisabled(), await txt(page, '#mai-respec'), await txt(page, '#mai-points'));
    let confirms = 0; page.removeAllListeners('dialog'); page.on('dialog', (d) => { confirms++; d.accept(); });
    await page.click('#mai-respec'); await page.waitForTimeout(300);
    ok(await page.locator('#dlg-confirmer').evaluate((d) => d.open), `${vp} confirmation du jeu ouverte : « ${await txt(page, '#confirmer-texte')} »`);
    await page.click('#confirmer-oui'); await page.waitForTimeout(700);
    s = await lire(page);
    console.log('INFO après respec', JSON.stringify(s.maitrises), s.graines, await txt(page, '#mai-points'), await txt(page, '#mai-respec'));
    ok(s.maitrises.length === 0 && s.graines === 2, `${vp} Tout redistribuer : maîtrises 0, graines 5 → ${s.graines}`);
    await page.close();
  }
  ok(erreurs.length === 0, `0 erreur console ${JSON.stringify(erreurs.slice(0, 3))}`);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
