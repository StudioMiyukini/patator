const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch();
  const out = [];
  for (const [w, h] of [[1920, 1080], [1366, 768], [768, 1024]]) {
    const p = await nav.newPage({ viewport: { width: w, height: h } });
    const err = [];
    p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    p.on('pageerror', (x) => err.push(String(x)));
    await p.goto(process.argv[2]);
    await p.click('#btn-jouer');
    const b = await (await p.$('#champ')).boundingBox();
    for (let i = 0; i < 20; i++) await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42);
    const r = await p.evaluate(() => ({ debord: document.documentElement.scrollWidth > innerWidth, vdebord: document.documentElement.scrollHeight > innerHeight, pat: document.querySelector('#nb-patates')?.textContent }));
    out.push({ w, h, ...r, err });
    await p.close();
  }
  console.log(JSON.stringify(out));
  await nav.close();
})();
