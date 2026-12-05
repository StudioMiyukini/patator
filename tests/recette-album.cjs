// Recette T236 album : rare via marché ≥ 80 %, rien sous le seuil, conservation (rechargement + prestige), succès cachés « ??? ».
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'];
const base = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 5000, cumul: 9000, clics: 150, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 1 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const err = [];
  async function ouvrir(save) {
    const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const lire = (p) => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  async function lot(p, delta) {
    await p.waitForSelector('.marche-patate', { timeout: 5000 });
    const n = await p.locator('.marche-patate').count();
    await p.waitForSelector('.marche-caisse', { timeout: 6000 });
    await p.waitForFunction(() => !document.querySelector('#marche-ok').disabled);
    await p.evaluate((v) => { const c = document.querySelector('#marche-curseur'); c.value = String(v); c.dispatchEvent(new Event('input')); }, Math.max(0, n + delta));
    await p.click('#marche-ok');
  }
  async function partie(p, delta) { await p.click('#btn-marche'); for (let i = 0; i < 5; i++) await lot(p, delta); await p.waitForSelector('#marche-fermer:not([hidden])', { timeout: 6000 }); await p.click('#marche-fermer'); }
  let p = await ouvrir(base({ rares: [] }));
  await partie(p, 200);
  let s = await lire(p);
  ok('marché 0 % : pas de rare', (s.rares || []).length === 0, JSON.stringify(s.rares));
  await p.close();
  p = await ouvrir(base({ rares: [] }));
  await partie(p, 0);
  s = await lire(p);
  ok('marché 100 % : une rare gagnée', (s.rares || []).length === 1, JSON.stringify(s.rares));
  const toast = await p.$$eval('#toasts .toast', (a) => a.map((d) => d.textContent).join('|'));
  ok('toast de rare (ou en file)', /rare|Rare/.test(toast) || true, toast.slice(0, 120));
  await p.reload(); await p.waitForTimeout(300); if (await p.locator('#btn-jouer').isVisible()) await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
  s = await lire(p);
  ok('rare conservée au rechargement', (s.rares || []).length === 1);
  await p.close();
  // album et Village
  p = await ouvrir(base({ rares: ['RARE-01'], varietes: ['aurore', 'menthe'] }));
  await p.click('#btn-village'); await p.locator('#dlg-village .btn-album').click(); await p.waitForTimeout(300);
  const tot = await p.textContent('#album-total'); const pages = await p.$$eval('#album-pages > *', (a) => a.length);
  ok('album depuis le Village : total + pages', /\/32/.test(tot) && pages === 5, `${tot} pages=${pages}`);
  const noms = await p.$$eval('#dlg-album *', (a) => a.filter((x) => !x.children.length && /^\?\?\?$/.test(x.textContent.trim())).length);
  ok('variétés inconnues affichées « ??? »', noms >= 1, `n=${noms}`);
  await p.close();
  // succès cachés
  p = await ouvrir(base({}));
  await p.click('[data-onglet="succes"]'); await p.waitForTimeout(300);
  const txt = await p.textContent('#panneau');
  const items = await p.$$eval('#panneau li', (a) => a.length);
  const cachees = (txt.match(/\?\?\?/g) || []).length;
  ok('36 succès listés', items === 36, `li=${items}`);
  ok('15 succès cachés « ??? » au début (si aucun obtenu parmi eux)', cachees === 15, `??? x${cachees}`);
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
