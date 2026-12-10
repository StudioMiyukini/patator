// Recette carte de ferme : export PNG à 390×844 et 1366×768, FR/EN, partie neuve et avancée. node tests/carte-recette.cjs <url>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const res = {};
  const saves = { avancee: { v: 1, t: Date.now() + 6e5, temps: 9000, patates: 2e6, cumul: 3e6, clics: 900, nuits: 6, saisonsJouees: 3, graines: 42, succes: ['SUC-01'], objets: { 'OBJ-01': 30, 'OBJ-02': 12, 'OBJ-03': 5 }, tuto: 9 }, neuve: { v: 1, t: Date.now() + 6e5, temps: 5, patates: 5, cumul: 5, clics: 2, objets: { 'OBJ-01': 1 }, tuto: 9 } };
  for (const [vp, w, h] of [['mob', 390, 844], ['pc', 1366, 768]]) for (const lg of ['fr', 'en']) for (const [sn, s] of Object.entries(saves)) {
    const p = await (await nav.newContext({ viewport: { width: w, height: h }, acceptDownloads: true })).newPage(); const err = []; p.on('pageerror', (x) => err.push(String(x)));
    await p.goto(url); await p.evaluate(([s, lg]) => localStorage.setItem('patator.save.v1', JSON.stringify({ ...s, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'], reglages: { langue: lg } })), [s, lg]); await p.reload(); await p.waitForTimeout(500);
    const c = p.locator('button', { hasText: /Continue|Continuer/ }); if (await c.count()) await c.first().click();
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await p.waitForTimeout(300);
    await p.click('#btn-reglages'); await p.click('#r-stats'); await p.waitForTimeout(300);
    const bouton = await p.textContent('#btn-carte-stats'); await p.evaluate(() => document.querySelector('#btn-carte-stats').click()); await p.waitForTimeout(700);
    const ap = await p.$eval('#carte-apercu', (c) => { const r = c.getBoundingClientRect(); return { w: c.width, h: c.height, cssW: Math.round(r.width), dans: r.left >= 0 && r.right <= innerWidth + 1 }; });
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btn-carte-telecharger')]);
    const f = `captures/carte-${vp}-${lg}-${sn}.png`; await dl.saveAs(f); const b = fs.readFileSync(f);
    res[`${vp}-${lg}-${sn}`] = { bouton: bouton.trim(), apercu: ap, png: b.slice(1, 4).toString() === 'PNG', dim: [b.readUInt32BE(16), b.readUInt32BE(20)], ko: Math.round(b.length / 1024), nom: dl.suggestedFilename(), err };
    await p.close();
  }
  console.log(JSON.stringify(res, null, 1)); await nav.close();
})();
