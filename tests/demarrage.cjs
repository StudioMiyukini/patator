// T307 : démarrage à froid / hors ligne (mobile émulé, CPU x4, réseau 4G lente). node tests/demarrage.cjs <url>
const { chromium, devices } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ ...devices['Pixel 5'] });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', (x) => err.push(String(x)));
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
  let octets = 0, reqs = 0; cdp.on('Network.loadingFinished', (e) => { octets += e.encodedDataLength; reqs++; });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: 'commit' });
  await p.waitForSelector('button:has-text("Jouer"), button:has-text("Continuer")', { state: 'visible', timeout: 60000 });
  const interactif = Date.now() - t0;
  await p.waitForLoadState('load'); const charge = Date.now() - t0;
  const nav1 = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: fcp && Math.round(fcp.startTime) }; });
  const sw = await p.evaluate(async () => { await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 70000))]); const r = await navigator.serviceWorker?.getRegistration(); return !!(r && r.active); }).catch(() => false);
  console.log('froid', JSON.stringify({ interactifMs: interactif, chargeMs: charge, ...nav1, ko: Math.round(octets / 1024), requetes: reqs, sw }));
  // 2e visite (cache/SW) puis hors ligne
  const tSW = Date.now(); await p.evaluate(() => navigator.serviceWorker.ready).catch(() => 0); console.log('SW prêt après (ms)', Date.now() - tSW);
  const t1 = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('button:has-text("Jouer"), button:has-text("Continuer")', { state: 'visible', timeout: 60000 });
  console.log('2e visite interactifMs', Date.now() - t1);
  await ctx.setOffline(true);
  let hors = 'ok'; try { await p.reload({ timeout: 20000 }); await p.waitForSelector('button:has-text("Jouer"), button:has-text("Continuer")', { state: 'visible', timeout: 10000 }); await p.click('button:has-text("Jouer"), button:has-text("Continuer")'); await p.waitForTimeout(800); hors = await p.evaluate(() => /patates/.test(document.body.innerText) ? 'ok jeu' : 'jeu vide'); } catch (e) { hors = 'KO ' + String(e.message).slice(0, 80); }
  console.log('hors ligne', hors, JSON.stringify(err));
  await nav.close();
})();
