// T307 : parcours EN : texte visible + aria-label/title/placeholder contenant du français. node tests/i18n-ecran.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 7300, patates: 5e6, cumul: 5e6, clics: 800, saisonsJouees: 2, graines: 120, nuits: 4, succes: ['SUC-01'], objets: { 'OBJ-01': 12, 'OBJ-02': 6, 'OBJ-03': 4, 'OBJ-04': 2, 'OBJ-05': 1 }, tuto: 9, reglages: { langue: 'en' }, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload(); await p.waitForTimeout(500);
  const FR = /[éèêàçùôîâû]|\b(le|la|les|des|une|du|et|ou|pour|avec|dans|est|sont|pas|plus|ton|ta|tes|tu|vous|achète|clique|touche|ferme|saison|patates|nuit|réglages|aide|succès|défi|jouer|fermer|retour)\b/i;
  const rep = {};
  const scan = async (nom) => { const r = await p.evaluate(() => {
    const out = []; const vis = (x) => x.offsetParent !== null || x.closest('dialog[open]');
    document.querySelectorAll('body *').forEach((x) => { if (!vis(x)) return; if (x.children.length === 0 && x.textContent.trim()) out.push(x.textContent.trim()); ['aria-label', 'title', 'placeholder', 'alt'].forEach((a) => { const v = x.getAttribute(a); if (v) out.push(`[${a}] ${v}`); }); });
    return [...new Set(out)]; });
    const bad = r.filter((t) => FR.test(t)); if (bad.length) rep[nom] = bad.map((t) => t.slice(0, 90)); };
  await scan('titre');
  const c = p.locator('button', { hasText: /Continue|Continuer/ }); if (await c.count()) await c.first().click();
  await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await scan('jeu');
  for (const o of ['ameliorations', 'succes', 'achats']) { await p.click(`[data-onglet="${o}"]`).catch(() => {}); await p.waitForTimeout(200); await scan('onglet-' + o); }
  const ouvrir = async (nom, sel, pre) => { try { await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); if (pre) await p.click(pre, { timeout: 800 }); await p.evaluate((q) => { const b = document.querySelector(q); if (!b) throw new Error('absent ' + q); b.hidden = false; b.click(); }, sel); await p.waitForTimeout(350); await scan(nom); } catch (e) { rep[nom + ' (non ouvert)'] = [String(e.message).slice(0, 60)]; } };
  await ouvrir('reglages', '#btn-reglages');
  for (const [n, s] of [['stats', '#r-stats'], ['journal', '#r-journal'], ['aide', '#r-aide']]) await ouvrir(n, s, '#btn-reglages');
  for (const [n, s] of [['nuit', '#btn-nuit'], ['defis', '#btn-defis'], ['rpg', '#btn-rpg'], ['auto', '#btn-auto'], ['deco', '#btn-deco'], ['quo', '#btn-quo'], ['puree', '#btn-puree'], ['village', '#btn-village']]) await ouvrir(n, s);
  console.log(JSON.stringify({ rep, err }, null, 1)); await nav.close();
})();
