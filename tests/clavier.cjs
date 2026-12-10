// Recette X (T297) : raccourcis clavier + filtre du journal. node tests/clavier.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://patator.miyukini.org';
  const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 1280, height: 800 } });
  const err = []; p.on('pageerror', (x) => err.push(String(x)));
  await p.goto(url);
  await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 6e5, temps: 4000, patates: 1e6, cumul: 1e6, clics: 20, saisonsJouees: 1, graines: 2, objets: { 'OBJ-01': 3 }, tuto: 9, vus: ['planter','eclair','mildiou','croisement','nuit','rpg'] })));
  await p.reload();
  const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const r = {};
  const actif = () => p.evaluate(() => document.querySelector('[data-onglet][aria-selected="true"], [data-onglet].actif, [data-onglet].on')?.getAttribute('data-onglet') || null);
  const ouv = () => p.evaluate(() => document.querySelector('dialog[open]')?.id || null);
  await p.keyboard.press('2'); r.k2 = await actif();
  await p.keyboard.press('3'); r.k3 = await actif();
  await p.keyboard.press('1'); r.k1 = await actif();
  await p.keyboard.press('a'); r.a = await ouv(); await p.keyboard.press('Escape');
  await p.keyboard.press('j'); r.j = await ouv();
  const opts = await p.$$eval('#journal-filtre option', (o) => o.map((x) => x.value));
  r.filtres = opts;
  const total = await p.$$eval('#journal-liste li:not(.journal-jour)', (l) => l.length);
  if (opts.length > 1) { await p.selectOption('#journal-filtre', opts[1]); r.filtre1 = [opts[1], await p.$$eval('#journal-liste li:not(.journal-jour)', (l) => l.length), total]; }
  // dialogue ouvert : 2 ne change rien
  const avant = await actif(); await p.keyboard.press('2'); r.dialogueBloque = (await actif()) === avant;
  await p.keyboard.press('Escape');
  await p.keyboard.press('?'); r.aide = await ouv();
  r.aideRacc = await p.evaluate(() => /Raccourcis clavier/i.test(document.querySelector('dialog[open]')?.textContent || ''));
  await p.keyboard.press('Escape');
  await p.keyboard.press('s'); r.s = await ouv(); await p.keyboard.press('Escape');
  // saisie : un champ de texte ne déclenche rien
  await p.evaluate(() => { const i = document.createElement('input'); i.id = 'zz'; document.body.appendChild(i); i.focus(); });
  await p.keyboard.press('j'); r.saisieBloque = (await ouv()) === null;
  r.erreurs = err;
  console.log(JSON.stringify(r, null, 1)); await nav.close();
})();
