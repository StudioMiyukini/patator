const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(process.argv[2]);
  await p.click('#btn-jouer');
  const b = await (await p.$('#champ')).boundingBox();
  const res = [];
  for (let i = 0; i < 20; i++) { await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42); }
  await p.waitForTimeout(300);
  res.push(await p.textContent('#nb-patates'), JSON.stringify(b), await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')||'{}').clics));
  const t = await p.evaluate(() => { const e = document.elementFromPoint(innerWidth/2, 300); return e && (e.id || e.className || e.tagName); });
  console.log(res, t);
  await nav.close();
})();
