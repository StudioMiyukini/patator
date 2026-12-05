// T310 : confirmation d'un achat important (≥ moitié du stock et ≥ 10 min de production) ; annuler = rien acheté ; confirmer = acheté.
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } }); const err = []; p.on('pageerror', (x) => err.push(String(x)));
  const seed = async (patates) => { await p.goto(url); await p.evaluate((n) => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 900, patates: n, cumul: 30000, clics: 300, objets: { 'OBJ-01': 1 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })), patates); await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click(); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); };
  const r = {};
  await seed(5000); // gros stock : l'achat d'OBJ-03 ne dépasse pas la moitié
  const prix3 = await p.textContent('button[data-id="OBJ-01"]'); r.prix3 = prix3.trim();
  await p.click('button[data-id="OBJ-01"]'); await p.waitForTimeout(300); r.petitAchatSansConfirm = !(await p.evaluate(() => document.querySelector('#dlg-confirmer').open));
  await seed(300000); await p.click('[data-qte="max"], button:has-text("×max")');
  const prix = Number((await p.textContent('button[data-id="OBJ-01"]')).replace(/[^0-9]/g, '').slice(0, 5));
  await p.click('button[data-id="OBJ-01"]').catch(() => {}); await p.waitForTimeout(300);
  r.grosAchat = await p.evaluate(() => ({ dialogue: document.querySelector('#dlg-confirmer').open, texte: document.querySelector('#confirmer-texte').textContent }));
  if (r.grosAchat.dialogue) {
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    r.annulerGarde = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')).objets['OBJ-01'] ?? 0; });
    await p.click('button[data-id="OBJ-01"]'); await p.waitForTimeout(200); await p.click('#confirmer-oui'); await p.waitForTimeout(300);
    r.confirmerAchete = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')).objets['OBJ-01']; });
  }
  r.err = err; console.log(JSON.stringify(r)); await nav.close();
})();
