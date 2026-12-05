const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now(), temps: 10, graines: 2, tuto: 9, objets: {} })); } });
  await p.goto(process.argv[2]); await p.click('#btn-jouer'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const b = await (await p.$('#champ')).boundingBox();
  for (let i = 0; i < 10; i++) await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42);
  await p.waitForTimeout(400);
  console.log(await p.textContent('#nb-patates'), await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); const s = JSON.parse(localStorage.getItem('patator.save.v1')); return [s.patates, s.clics, s.graines, s.temps]; }));
  await nav.close();
})();
