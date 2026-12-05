// T303 revue UX n°2. node tests/ux-retour.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch();
  const save = { v: 1, t: Date.now() - 3 * 3600e3, temps: 7300, patates: 123456, cumul: 5e6, clics: 800, saisonsJouees: 1, graines: 7, nuits: 4, objets: { 'OBJ-01': 12, 'OBJ-02': 6, 'OBJ-03': 2 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] };
  for (const [nom, w, h] of [['p360', 360, 640], ['paysage', 740, 360], ['pc1920', 1920, 1080]]) {
    const p = await (await nav.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 })).newPage();
    const err = []; p.on('pageerror', (x) => err.push(String(x)));
    await p.goto(url);
    await p.evaluate((s) => localStorage.setItem('patator.save.v1', JSON.stringify(s)), save); await p.reload(); await p.waitForTimeout(800);
    await p.screenshot({ path: `captures/ux2-${nom}-1-titre.png` });
    const titre = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 420));
    const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
    await p.waitForTimeout(800);
    const dlg = await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id + ':' + d.textContent.trim().replace(/\s+/g, ' ').slice(0, 140)));
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); await p.waitForTimeout(300);
    await p.screenshot({ path: `captures/ux2-${nom}-2-jeu.png` });
    const deb = await p.evaluate(() => ({ sx: document.documentElement.scrollWidth > innerWidth, sy: document.documentElement.scrollHeight > innerHeight }));
    const petits = await p.$$eval('button', (b) => b.filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return { t: (x.textContent || x.getAttribute('aria-label') || x.id).trim().slice(0, 18), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 40 || x.h < 40));
    const couvert = await p.evaluate(() => { const r = document.querySelector('#compagnon')?.getBoundingClientRect(); const rr = document.querySelector('#btn-recolter')?.getBoundingClientRect(); if (!r || !rr || document.querySelector('#compagnon').hidden) return null; return !(r.right < rr.left || r.left > rr.right || r.bottom < rr.top || r.top > rr.bottom); });
    const vides = {};
    for (const o of ['ameliorations', 'succes']) { await p.click(`[data-onglet="${o}"]`).catch(() => {}); await p.waitForTimeout(200); vides[o] = await p.evaluate(() => document.querySelector('[role=tabpanel]:not([hidden]), .panneau:not([hidden])')?.innerText.replace(/\s+/g, ' ').slice(0, 150)); await p.screenshot({ path: `captures/ux2-${nom}-3-${o}.png` }); }
    console.log(nom, JSON.stringify({ titre, dlg, deb, petits, pepinSurRecolter: couvert, vides, err }, null, 1));
  }
  // erreur : sauvegarde corrompue
  const p = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.goto(url); await p.evaluate(() => localStorage.setItem('patator.save.v1', '{pas du json')); await p.reload(); await p.waitForTimeout(800);
  console.log('corrompue', JSON.stringify(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300))));
  await p.screenshot({ path: 'captures/ux2-corrompue.png' });
  await nav.close();
})();
