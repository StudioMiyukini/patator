const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(); const out = {};
  for (const reduit of [false, true]) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduit ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage(); const err = [];
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.goto(process.argv[2]); await p.waitForTimeout(800);
    const anims = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest('#ecr-titre')).length);
    const focus = [];
    for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); focus.push(await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'body'; const o = getComputedStyle(e); return (e.id || e.tagName) + ' outline=' + o.outlineStyle + ' ' + o.outlineWidth + ' shadow=' + (o.boxShadow !== 'none'); })); }
    await p.focus('#btn-jouer');
    await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const jeu = await p.isVisible('#ecr-jeu');
    const b = await (await p.$('#champ')).boundingBox();
    for (let i = 0; i < 15; i++) await p.mouse.click(b.x + b.width / 2, b.y + b.height * 0.42);
    const effets = await p.evaluate(() => document.querySelectorAll('.eclat, .flottant, [class*="plus"], [class*="eclat"]').length);
    out[reduit ? 'reduit' : 'normal'] = { animsTitre: anims, focus, jeuViaClavier: jeu, effetsAffiches: effets, debord: await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), err };
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await nav.close();
})();
