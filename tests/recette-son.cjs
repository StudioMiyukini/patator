// Recette T237 son : pas d'AudioContext avant interaction, volumes séparés, coupures mémorisées au rechargement.
// NODE_PATH=/srv/app/TSSR/miyukini-cms/node_modules node tests/recette-son.cjs <url>
const { chromium } = require('playwright');
const base = process.argv[2] || 'https://patator.miyukini.org';
let ko = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'KO'} ${n}${d ? ' — ' + d : ''}`); if (!c) ko++; };
(async () => {
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); const err = [];
  p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.addInitScript(() => {
    window.__ctx = 0; const A = window.AudioContext;
    window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctx++; } };
  });
  await p.goto(base); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1200);
  ok('aucun AudioContext avant interaction', (await p.evaluate(() => window.__ctx)) === 0);
  await p.click('#btn-jouer'); await p.waitForTimeout(800);
  ok('AudioContext créé après la 1re interaction', (await p.evaluate(() => window.__ctx)) >= 1, String(await p.evaluate(() => window.__ctx)));
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-reglages');
  const fixer = (sel, v) => p.$eval(sel, (el, x) => { el.value = x; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  await fixer('#r-vol-son', '30'); await fixer('#r-vol-musique', '70');
  await p.uncheck('#r-musique'); await p.waitForTimeout(500);
  const lire = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('patator.save.v1') || '{}'); return s.reglages; });
  let r = await lire();
  ok('volumes indépendants (son 0,3 / musique 0,7)', r && Math.abs(r.volSon - 0.3) < 0.01 && Math.abs(r.volMusique - 0.7) < 0.01, JSON.stringify(r));
  ok('musique coupée mémorisée, effets restent actifs', r && r.musique === false && r.son === true);
  await p.reload(); await p.waitForTimeout(800); await p.click('#btn-jouer').catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-reglages');
  ok('coupure + volumes conservés après rechargement', (await p.$eval('#r-musique', (e) => e.checked)) === false && (await p.$eval('#r-vol-son', (e) => e.value)) === '30' && (await p.$eval('#r-vol-musique', (e) => e.value)) === '70');
  await p.uncheck('#r-son'); await p.waitForTimeout(400); r = await lire();
  ok('effets coupés mémorisés', r && r.son === false);
  ok('0 erreur console', err.length === 0, err.join('|'));
  await nav.close(); process.exit(ko ? 1 : 0);
})();
