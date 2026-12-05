const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  for (const langue of ['fr', 'en']) {
    await p.goto(url);
    await p.evaluate((l) => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 50, cumul: 50, clics: 5, saisonsJouees: 1, objets: { 'OBJ-01': 1 }, tuto: 9, reglages: { langue: l }, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })), langue);
    await p.reload();
    const c = p.locator('button', { hasText: /Continue|Continuer/ }); if (await c.count()) await c.first().click();
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.waitForTimeout(400);
    const aria = await p.getAttribute('#compagnon', 'aria-label');
    const av = await p.evaluate(() => document.body.innerText.length);
    await p.click('#compagnon'); await p.waitForTimeout(200);
    let t; for (let i = 0; i < 12 && !t; i++) { await p.waitForTimeout(700); t = await p.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map((x) => x.textContent).find((x) => /«|“/.test(x))); }
    console.log(langue, aria, '|', t);
  }
  console.log(JSON.stringify(err)); await nav.close();
})();
