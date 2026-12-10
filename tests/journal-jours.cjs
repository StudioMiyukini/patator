const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(process.argv[2] || 'https://patator.miyukini.org');
  const journal = [{ t: 100, d: '2026-12-01', c: 'prestige', k: '', v: 2 }, { t: 200, d: '2026-12-01', c: 'nuit', k: '', v: 1 }, { t: 300, d: '2026-12-02', c: 'boss', k: '', v: 1 }, { t: 400, d: '2026-12-03', c: 'monde', k: '', v: 1 }];
  await p.evaluate((j) => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 500, patates: 50, cumul: 50, clics: 5, objets: { 'OBJ-01': 1 }, tuto: 9, journal: j, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })), journal);
  await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-reglages'); await p.click('#r-journal'); await p.waitForTimeout(400);
  console.log(await p.evaluate(() => [...document.querySelectorAll('#journal-liste > li')].map((x) => (x.classList.contains('journal-jour') ? '## ' : '- ') + x.innerText.replace(/\s+/g, ' ')).join('\n')));
  await p.screenshot({ path: 'captures/ux4-journal-jours.png' }); await nav.close();
})();
