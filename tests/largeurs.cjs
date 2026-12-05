const { chromium } = require('playwright');
(async () => { const nav = await chromium.launch(); const U = process.argv[2]; const r = [];
for (const [w, h] of [[360, 740], [390, 844], [1366, 768]]) {
  const e = []; const p = await nav.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', x => e.push(x.message)); p.on('console', m => m.type() === 'error' && e.push(m.text()));
  await p.goto(U); await p.waitForTimeout(1500);
  const c = p.locator('button', { hasText: /Continuer|Jouer|Commencer/ }); if (await c.count()) await c.first().click().catch(() => {});
  for (let i = 0; i < 20; i++) await p.mouse.click(w / 2, h / 2).catch(() => {});
  r.push(await p.evaluate(([w]) => ({ w, debord: document.documentElement.scrollWidth > w, hors: [...document.querySelectorAll('button')].filter(b => { const q = b.getBoundingClientRect(); return q.width && (q.right > w + 1 || q.left < -1); }).length, chargement: !!document.querySelector('#chargement') }), [w]).then(x => ({ ...x, e })));
  await p.close(); }
console.log(JSON.stringify(r)); await nav.close(); })();
