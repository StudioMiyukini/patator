const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 7300, patates: 300, cumul: 5e6, clics: 800, saisonsJouees: 1, graines: 7, objets: { 'OBJ-01': 5, 'OBJ-02': 1 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('[data-onglet="ameliorations"]');
  await p.waitForFunction(() => document.querySelector('#toasts .toast'), null, { timeout: 15000 }).catch(() => {});
  const r = await p.evaluate(() => { const t = document.querySelector('#toasts')?.getBoundingClientRect(); const s = document.querySelector('#saison')?.getBoundingClientRect(); const sc = document.querySelector('#scene, #ferme')?.getBoundingClientRect(); const b = [...document.querySelectorAll('#panneau-ameliorations button, [data-upg] button, button')].filter((x) => /Acheter/.test(x.textContent) && x.closest('li, article, div')).map((x) => ({ t: x.textContent.trim().slice(0, 40), prog: getComputedStyle(x).getPropertyValue('--prog') || x.style.getPropertyValue('--prog'), dis: x.disabled || x.getAttribute('aria-disabled'), title: x.title })); return { toasts: t && [t.left, t.top, t.width, t.height].map(Math.round), saison: s && [s.left, s.top, s.width, s.height].map(Math.round), b: b.slice(0, 8) }; });
  console.log(JSON.stringify(r)); await p.screenshot({ path: 'captures/ux3-toast-pc.png' }); await nav.close();
})();
