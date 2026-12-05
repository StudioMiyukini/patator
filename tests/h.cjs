const { chromium } = require('playwright');
(async () => { const n = await chromium.launch(); const p = await n.newPage({ viewport: { width: 1366, height: 768 } });
 await p.goto(process.argv[2]); await p.click('#btn-jouer'); await p.waitForTimeout(500);
 console.log(await p.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight, bsh: document.body.scrollHeight, big: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().bottom > innerHeight + 1 && e.offsetParent).slice(0, 5).map(e => e.id || e.className || e.tagName) })));
 await n.close(); })();
