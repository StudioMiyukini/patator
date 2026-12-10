// T309 : joueur pressé — 10 premières minutes sans Aide, retour après 1 h, erreurs de manipulation. node tests/ux-presse.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); const p = await ctx.newPage();
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  await p.clock.install(); await p.goto(url);
  const r = { jalons: [] };
  const etat = () => p.evaluate(() => ({ bulle: document.querySelector('#bulle')?.hidden ? null : document.querySelector('#bulle').textContent, pat: document.querySelector('#nb-patates, #patates')?.textContent, dlg: [...document.querySelectorAll('dialog[open]')].map((d) => d.id), onglets: ['achats', 'ameliorations', 'succes'].map((o) => { const b = document.querySelector(`[data-onglet="${o}"]`); return b && !b.hidden; }), boutons: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('dialog')).map((b) => b.textContent.trim().slice(0, 18)).filter(Boolean).slice(0, 14) }));
  await p.click('#btn-jouer'); await p.clock.runFor(1000);
  r.debut = await etat();
  const champ = await p.locator('#champ').boundingBox();
  // 10 minutes : 3 clics/s pendant 60 s puis achats naïfs (premier bouton Acheter actif) toutes les 10 s
  let achats = 0, premierAchat = null;
  for (let s = 0; s < 600; s++) {
    if (s < 90 || s % 3 === 0) await p.mouse.click(champ.x + champ.width / 2, champ.y + champ.height * 0.45);
    await p.clock.runFor(1000);
    if (s % 10 === 9) { const b = p.locator('button:has-text("Acheter"):not([disabled])'); if (await b.count()) { await b.first().click().catch(() => {}); achats++; if (premierAchat === null) premierAchat = s + 1; } }
    if ([29, 119, 299, 599].includes(s)) r.jalons.push({ t: s + 1, ...(await etat()) });
  }
  r.premierAchatS = premierAchat; r.achats = achats;
  await p.screenshot({ path: 'captures/ux7-10min.png' });
  // erreurs de manipulation
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const saison = p.locator('button[data-action="saison"]'); r.boutonSaisonVisible = await saison.count();
  await p.click('#btn-reglages'); await p.waitForTimeout(200);
  r.reglagesBoutons = await p.evaluate(() => [...document.querySelectorAll('dialog[open] button')].map((b) => b.textContent.trim().slice(0, 30)));
  const eff = p.locator('dialog[open] button', { hasText: /Effacer/ });
  if (await eff.count()) { await eff.first().click(); await p.waitForTimeout(300); r.effacer = await p.evaluate(() => ({ dlg: [...document.querySelectorAll('dialog[open]')].map((d) => d.id + ':' + d.innerText.replace(/\s+/g, ' ').slice(0, 160)), sauve: !!localStorage.getItem('patator.save.v1') })); }
  r.err = err; console.log(JSON.stringify(r, null, 1)); await nav.close();
})();
