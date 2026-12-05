const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  const etats = [
    { clics: 0, objets: {} },
    { clics: 30, objets: {} },
    { clics: 30, objets: { 'OBJ-01': 5 } },
    { clics: 30, objets: { 'OBJ-01': 5 }, ameliorations: ['UPG-01'] },
    { clics: 30, objets: { 'OBJ-01': 5, 'OBJ-02': 1 }, ameliorations: ['UPG-01'] },
    { clics: 30, objets: { 'OBJ-01': 5, 'OBJ-02': 1, 'OBJ-03': 1 }, ameliorations: ['UPG-01'] },
  ];
  const r = [];
  for (const s of etats) {
    await p.goto(url);
    await p.evaluate((s) => localStorage.setItem('patator.save.v1', JSON.stringify(Object.assign({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 5, cumul: 5, tuto: 3, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] }, s))), s);
    await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.waitForTimeout(700);
    r.push(await p.evaluate(() => { const b = document.querySelector('#bulle'); return b.hidden ? null : b.textContent; }));
  }
  // Bravo : 6 s puis disparaît (partir de l'étape 5 puis finir)
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 10, patates: 5, cumul: 5, tuto: 3, clics: 30, objets: { 'OBJ-01': 5, 'OBJ-02': 1 }, ameliorations: ['UPG-01'], vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await p.waitForTimeout(500);
  const avantB = await p.evaluate(() => document.querySelector('#bulle').textContent);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Acheter/.test(x.textContent)); });
  await p.evaluate(() => localStorage.setItem('x', '1'));
  console.log(JSON.stringify({ etapes: r, avantB, err }, null, 1));
  await nav.close();
})();
