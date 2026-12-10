// T300 revue UX premières minutes. node tests/ux-debut.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch();
  for (const [nom, w, h] of [['mob', 390, 844], ['pc', 1366, 768]]) {
    const p = await (await nav.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 })).newPage();
    await p.goto(url); await p.waitForTimeout(800);
    await p.screenshot({ path: `captures/ux-${nom}-1-titre.png` });
    const boutons = await p.$$eval('button:not([hidden])', (b) => b.filter((x) => x.offsetParent).map((x) => x.textContent.trim().slice(0, 25)));
    console.log(nom, 'titre boutons:', JSON.stringify(boutons));
    const nv = p.locator('button', { hasText: /Nouvelle|Jouer|Commencer/ }); if (await nv.count()) await nv.first().click();
    await p.waitForTimeout(800);
    await p.screenshot({ path: `captures/ux-${nom}-2-debut.png` });
    console.log(nom, 'dialogues ouverts:', await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id + ':' + d.textContent.trim().replace(/\s+/g, ' ').slice(0, 160))));
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    for (let i = 0; i < 40; i++) { await p.mouse.click(w / 2, h * 0.4).catch(() => {}); }
    await p.waitForTimeout(500);
    await p.screenshot({ path: `captures/ux-${nom}-3-clics.png` });
    const petits = await p.$$eval('button, [role=tab], a', (b) => b.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return { t: (x.textContent || x.getAttribute('aria-label') || x.id).trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44));
    console.log(nom, 'cibles <44px:', JSON.stringify(petits));
    const txt = await p.$$eval('body *', (n) => { const s = new Set(); n.forEach((x) => { if (x.children.length === 0 && x.textContent.trim() && x.offsetParent) s.add(parseFloat(getComputedStyle(x).fontSize)); }); return [...s].sort((a, b) => a - b); });
    console.log(nom, 'tailles de police:', JSON.stringify(txt));
    console.log(nom, 'texte écran:', (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 500));
  }
  await nav.close();
})();
