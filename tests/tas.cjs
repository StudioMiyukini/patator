// Tas JS via CDP sous horloge simulée : node tests/tas.cjs <url> [minutes]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2], min = Number(process.argv[3] || 60);
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.clock.install(); await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 36e6, temps: 10, patates: 1e6, cumul: 1e6, clics: 20, saisonsJouees: 1, graines: 2, objets: { 'OBJ-01': 3 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload();
  const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
  const tas = async () => { await cdp.send('HeapProfiler.collectGarbage'); const m = (await cdp.send('Performance.getMetrics')).metrics; return Math.round(m.find((x) => x.name === 'JSHeapUsedSize').value / 1e5) / 10; };
  const r = [await tas()];
  for (let i = 0; i < 4; i++) { await p.clock.runFor(min * 15000); r.push(await tas()); }
  console.log(JSON.stringify({ minutes: min, tasMo: r }));
  await nav.close();
})();
