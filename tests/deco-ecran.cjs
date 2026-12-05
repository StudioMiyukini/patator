const { chromium } = require('playwright');
const url = process.argv[2];
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
const suc = Array.from({ length: 12 }, (_, i) => `SUC-${String(i + 1).padStart(2, '0')}`);
(async () => {
  const nav = await chromium.launch();
  for (const [nom, vp] of [['mobile', { width: 390, height: 844 }], ['pc', { width: 1366, height: 768 }]]) {
    const ctx = await nav.newContext({ viewport: vp }); const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, { v: 1, t: Date.now() + 600000, temps: 10, patates: 5e6, cumul: 1e7, clics: 20, succes: suc, terroirs: 1, deco: ['ORN-01', null, null, null], objets: { 'OBJ-01': 12, 'OBJ-02': 8, 'OBJ-03': 4 }, tuto: 9, vus: VUS });
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.screenshot({ path: `captures/deco-sans-${nom}.png`, clip: { x: 0, y: 0, width: vp.width, height: Math.min(vp.height, 520) } });
    await p.click('#btn-deco');
    for (let i = 0; i < 4; i++) { const o = await p.$$eval(`#deco-liste select[data-i="${i}"] option`, (x) => x.filter((y) => y.value && !y.disabled).map((y) => y.value)); if (o.length) await p.selectOption(`#deco-liste select[data-i="${i}"]`, o[Math.min(i, o.length - 1)]); }
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await p.waitForTimeout(800);
    await p.screenshot({ path: `captures/deco-avec-${nom}.png`, clip: { x: 0, y: 0, width: vp.width, height: Math.min(vp.height, 520) } });
    const s = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')).deco; });
    console.log(nom, JSON.stringify(s)); await ctx.close();
  }
  await nav.close();
})();
