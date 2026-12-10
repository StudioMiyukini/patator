const { chromium } = require('playwright');
(async () => { const nav = await chromium.launch(); const r = {};
for (const rm of ['no-preference', 'reduce']) {
  const p = await nav.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: rm });
  await p.goto(process.argv[2]); await p.waitForTimeout(1500);
  r[rm] = await p.evaluate(() => { let t = 0, a = 0; for (const e of document.querySelectorAll('*')) { const s = getComputedStyle(e);
    if (s.transitionDuration.split(',').some(d => parseFloat(d) > 0.01)) t++; if (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.01) a++; } return { transitions: t, animations: a }; });
  await p.close(); }
console.log(JSON.stringify(r)); await nav.close(); })();
