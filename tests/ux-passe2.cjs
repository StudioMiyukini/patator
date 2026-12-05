const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch();
  const save = { v: 1, t: Date.now() + 6e5, temps: 7300, patates: 5e5, cumul: 5e6, clics: 800, saisonsJouees: 2, graines: 7, nuits: 4, succes: ['SUC-01','SUC-02'], objets: { 'OBJ-01': 12, 'OBJ-02': 6, 'OBJ-03': 2 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'],
    journal: [{ t: 1, j: '2026-12-02', k: 'succes', x: 'SUC-01' }], histo: Array.from({ length: 30 }, (_, i) => ({ t: i * 60, pps: 1 + i * 3 })), histoPrestiges: [{ t: 600, g: 3 }] };
  for (const [nom, w, h] of [['360', 360, 640], ['390', 390, 844], ['pc', 1366, 768]]) {
    const p = await (await nav.newContext({ viewport: { width: w, height: h } })).newPage();
    const err = []; p.on('pageerror', (x) => err.push(String(x)));
    await p.goto(url); await p.evaluate((s) => localStorage.setItem('patator.save.v1', JSON.stringify(s)), save); await p.reload(); await p.waitForTimeout(600);
    const deb0 = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    await p.screenshot({ path: `captures/ux6-${nom}-titre.png`, fullPage: true });
    const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.click('#btn-reglages'); await p.click('#r-journal').catch(() => p.keyboard.press('j')); await p.waitForTimeout(500);
    const j = await p.evaluate(() => ({ jours: [...document.querySelectorAll('.journal-jour')].map((x) => x.textContent), n: document.querySelectorAll('#journal-liste li:not(.journal-jour)').length, deb: document.documentElement.scrollWidth > innerWidth }));
    await p.screenshot({ path: `captures/ux6-${nom}-journal.png` });
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.waitForTimeout(300); await p.click('#btn-reglages'); await p.click('#r-stats'); await p.waitForTimeout(500);
    await p.screenshot({ path: `captures/ux6-${nom}-stats.png` });
    const dl = await p.evaluate(() => { const d = document.querySelector('dialog[open]'); const r = d.getBoundingClientRect(); return { dansEcran: r.left >= 0 && r.right <= innerWidth + 1, deb: d.scrollWidth > d.clientWidth }; });
    console.log(nom, JSON.stringify({ deb0, j, dl, err }));
  }
  await nav.close();
})();
