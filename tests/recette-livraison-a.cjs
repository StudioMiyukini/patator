// Livraison A : synergies SYN-01..06 (onglet Achats) et voies de prestige VOI-01..03 (Nouvelle saison), sauvegarde de la voie.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const DIST = path.join(__dirname, '..', 'dist'); const CAP = path.join(__dirname, '..', 'captures');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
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
  for (const [vp, w, h] of [['mobile', 390, 844], ['PC', 1366, 768]]) {
    const page = await nav.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', (x) => erreurs.push(String(x)));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
    await page.goto(base);
    await page.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({
      v: 1, t: Date.now() - 1000, temps: 9000, patates: 1e9, cumul: 5e6, clics: 300, tuto: 9,
      objets: { 'OBJ-01': 12, 'OBJ-02': 11, 'OBJ-03': 2 }, vus: ['planter', 'eclair', 'nuit'],
    })));
    await page.reload();
    const cont = page.locator('button', { hasText: /Continuer/ });
    if (await cont.count()) await cont.first().click();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await page.locator('button, [role=tab]', { hasText: /^Achats$/ }).first().click();
    await page.waitForTimeout(500);
    const syn = await page.$$eval('[data-syn]', (l) => l.map((x) => ({ id: x.dataset.syn, ok: x.classList.contains('synergie-ok'), txt: x.textContent.replace(/\s+/g, ' ').slice(0, 120) })));
    ok(syn.length >= 2, `${vp} synergies listées (${syn.map((s) => s.id).join(',')})`);
    const s1 = syn.find((s) => s.id === 'SYN-01');
    ok(!!s1 && s1.ok, `${vp} SYN-01 active avec 12 Arrosoirs + 11 Tonton : ${s1 && s1.txt}`);
    const s2 = syn.find((s) => s.id === 'SYN-02');
    ok(!s2 || !s2.ok, `${vp} SYN-02 inactive (2 Tracteurs) : ${s2 && s2.txt}`);
    await page.screenshot({ path: path.join(CAP, `livA-synergies-${vp}.png`) });
    await page.locator("button, [role=tab]", { hasText: /^Améliorations$/ }).first().click(); await page.waitForTimeout(400);
    const btn = page.locator('button[data-action="saison"]');
    ok(await btn.count() > 0, `${vp} bouton Nouvelle saison présent`);
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(300);
      const voies = await page.$$eval('#voie-choix button[data-voie]', (b) => b.map((x) => x.dataset.voie));
      ok(voies.join() === 'VOI-01,VOI-02,VOI-03', `${vp} 3 voies proposées (${voies.join(',')})`);
      await page.screenshot({ path: path.join(CAP, `livA-voies-${vp}.png`) });
      const rang1 = await page.textContent('#voie-choix button[data-voie="VOI-01"]');
      ok(/1/.test(rang1), `${vp} rang 1 affiché : ${rang1.replace(/\s+/g, ' ').slice(0, 80)}`);
      await page.click('#voie-choix button[data-voie="VOI-01"]'); await page.click('#confirmer-oui', { timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(500);
      let s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
      ok(s.voies && s.voies['VOI-01'] === 1 && s.graines > 0, `${vp} voie VOI-01 rang 1 sauvée, graines ${s.graines}`);
      await page.reload();
      if (await cont.count()) await cont.first().click();
      s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
      ok(s.voies && s.voies['VOI-01'] === 1, `${vp} voie conservée après rechargement`);
      // 2e saison, même voie -> rang 2
      const sv = await page.evaluate(() => localStorage.getItem('patator.save.v1')); await page.goto('about:blank'); await page.goto(base);
      await page.evaluate((x) => { const s = JSON.parse(x); s.cumul = 5e7; s.t = Date.now() - 1000; localStorage.setItem('patator.save.v1', JSON.stringify(s)); }, sv);
      await page.reload();
      if (await cont.count()) await cont.first().click();
      await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
      await page.locator('button, [role=tab]', { hasText: /^Améliorations$/ }).first().click(); await page.waitForTimeout(400);
      const b2 = page.locator('button[data-action="saison"]');
      if (await b2.count()) {
        await b2.first().click();
        await page.waitForTimeout(300);
        const t = await page.textContent('#voie-choix button[data-voie="VOI-01"]');
        ok(/2/.test(t), `${vp} même voie proposée au rang 2 : ${t.replace(/\s+/g, ' ').slice(0, 80)}`);
        await page.click('#voie-choix button[data-voie="VOI-01"]'); await page.click('#confirmer-oui', { timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(400);
        s = await page.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
        ok(s.voies['VOI-01'] === 2, `${vp} rang 2 sauvé`);
      } else ok(false, `${vp} 2e saison : bouton absent`);
    }
    await page.close();
  }
  ok(erreurs.length === 0, `0 erreur console ${JSON.stringify(erreurs.slice(0, 3))}`);
  await nav.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
