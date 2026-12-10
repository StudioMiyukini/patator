// Recette T226 : annonces « Nouveau », halo, une fois, espacement 8 s, rechargement, emplacements Nuit.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const err = []; const p = await ctx.newPage();
  p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } },
    { v: 1, t: Date.now(), temps: 10, patates: 1e6, cumul: 1e6, clics: 20, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0 }, tuto: 9, xp: 4600 });
  await p.addInitScript(() => { window.__t = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.className === 'toast' && window.__t.push([Math.round(performance.now()), n.textContent.slice(0, 20)])))).observe(document, { childList: true, subtree: true }); });
  await p.goto(url); await p.locator('#btn-jouer').click();
  const noms = [];
  const vu = new Set(); let t0 = Date.now(); const temps = [];
  for (let i = 0; i < 450; i++) {
    const ts = await p.$$eval('#toasts .toast', (a) => a.map((d) => d.textContent));
    for (const t of ts) if (/Nouveau|New/i.test(t) && !vu.has(t)) { vu.add(t); temps.push(Date.now() - t0); noms.push(t.slice(0, 30)); }
    await p.waitForTimeout(100);
  }
  console.log(JSON.stringify(await p.evaluate(() => window.__t)));
  const halo = await p.$$eval('.nouveau', (a) => a.map((b) => b.id));
  ok('annonces affichées une fois chacune', noms.length >= 1 && new Set(noms).size === noms.length, JSON.stringify(noms));
  const ecarts = temps.slice(1).map((t, i) => t - temps[i]);
  ok('écart ≥ ~7,5 s entre annonces', ecarts.every((x) => x >= 7500), JSON.stringify(ecarts));
  ok('halo sur les boutons annoncés', halo.length >= 1, JSON.stringify(halo));
  if (halo.length) { await p.evaluate((id) => document.getElementById(id).dispatchEvent(new Event('click')), halo[0]); await p.waitForTimeout(200);
    ok('halo retiré au clic', !(await p.$$eval('.nouveau', (a) => a.map((b) => b.id))).includes(halo[0])); }
  await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); });
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  ok('annonces vues sauvegardées', Array.isArray(s.vus) && s.vus.length === noms.length, JSON.stringify(s.vus));
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(9000);
  const re = await p.$$eval('#toasts .toast', (a) => a.filter((d) => /Nouveau|New/i.test(d.textContent)).length);
  ok('pas de ré-annonce après rechargement des déjà vues', re <= 1, 'toasts=' + re);
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
