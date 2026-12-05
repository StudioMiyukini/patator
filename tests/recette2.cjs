const { chromium } = require('playwright');
const url = process.argv[2];
(async () => {
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  let p = await ctx.newPage();
  const err = []; p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.goto(url); await p.click('#btn-jouer');
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  sv.objets['OBJ-01'] = 10; sv.objets['OBJ-02'] = 2; sv.patates = 0; sv.t = Date.now() - 3600e3;
  await p.close();
  p = await ctx.newPage();
  await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, sv);
  await p.goto(url); await p.click('#btn-jouer'); await p.waitForTimeout(500);
  const dlg = await p.evaluate(() => ({ open: document.querySelector('#dlg-retour').open, gain: document.querySelector('#gain-retour').textContent }));
  console.log('hors ligne 1 h, PPS=(10×0,1×3?+2×1×3?) :', JSON.stringify(dlg));
  await p.click('#dlg-retour .fermer').catch(() => {});
  // Gaston : attendre apparition (max 90 s)
  let vu = false;
  for (let i = 0; i < 100 && !vu; i++) { vu = await p.evaluate(() => !document.querySelector('#btn-gaston').hidden); if (!vu) await p.waitForTimeout(1000); }
  console.log('Gaston apparaît :', vu);
  if (vu) { await p.focus('#btn-gaston'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    console.log('festin :', await p.evaluate(() => ({ festin: document.querySelector('#festin').textContent, hidden: document.querySelector('#festin').hidden, gaston: document.querySelector('#btn-gaston').hidden }))); }
  await p.click('#btn-reglages'); await p.selectOption('#r-langue', 'en'); await p.waitForTimeout(200);
  console.log('EN :', await p.textContent('#r-exporter'));
  console.log('erreurs', err);
  await nav.close();
})();
