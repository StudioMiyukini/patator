// Livraison O (T286) : taille du texte, haut contraste, repères daltoniens, Statistiques enrichies, titre non obtenu remis à aucun.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises', 'marche'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 600000, temps: 10, patates: 20000, cumul: 30000, clics: 20, objets: { 'OBJ-01': 3, 'OBJ-02': 2, 'OBJ-03': 1 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    p.fermer = () => p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.regl = async (fn) => { await p.fermer(); await p.click('#btn-reglages'); await fn(); await p.waitForTimeout(250); await p.fermer(); };
    p.debord = () => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, vdebord: [...document.querySelectorAll('body *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('canvas,dialog:not([open])')).slice(0, 3).map((e) => e.id || e.className || e.tagName) }));
    return p;
  }
  // taille du texte
  let p = await ouvrir(base({}));
  const fs = () => p.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  const f0 = parseFloat(await fs());
  for (const [val, nom] of [['1.15', 'grande'], ['1.3', 'très grande']]) {
    await p.regl(async () => { await p.selectOption('#r-texte', val); });
    const f = parseFloat(await fs()); const s = await p.lire();
    ok(`texte ${nom} : police racine ×${val}`, Math.abs(f / f0 - Number(val)) < 0.02, `${f0} → ${f}`);
    ok(`texte ${nom} : sauvegardé`, s.reglages.texte === Number(val), '' + s.reglages.texte);
    const d = await p.debord(); ok(`texte ${nom} : ferme 390 px sans débordement`, d.sw <= d.iw && d.vdebord.length === 0, JSON.stringify(d));
    for (const onglet of ['achats', 'ameliorations']) { const b = p.locator(`button[data-onglet="${onglet}"]`); if (await b.count()) { await b.click(); await p.waitForTimeout(200); const d2 = await p.debord(); ok(`texte ${nom} : onglet ${onglet} sans débordement`, d2.sw <= d2.iw && d2.vdebord.length === 0, JSON.stringify(d2)); } }
    await p.click('#btn-reglages'); const d3 = await p.debord(); ok(`texte ${nom} : Réglages sans débordement`, d3.sw <= d3.iw, JSON.stringify(d3)); await p.fermer();
  }
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
  ok('texte très grand : conservé après rechargement', Math.abs(parseFloat(await fs()) / f0 - 1.3) < 0.02);
  await p.regl(async () => { await p.selectOption('#r-texte', '1'); }); ok('retour à la taille normale', Math.abs(parseFloat(await fs()) / f0 - 1) < 0.02);
  await p.context().close();
  // contraste
  p = await ouvrir(base({}), { width: 1366, height: 768 });
  const bg = () => p.evaluate(() => getComputedStyle(document.querySelector('.bandeau')).backgroundColor + ' | texte ' + getComputedStyle(document.querySelector('.bandeau')).color);
  await p.regl(async () => { await p.check('#r-contraste'); });
  ok('haut contraste : classe body.contraste, bandeau blanc / texte noir', (await p.evaluate(() => document.body.classList.contains('contraste'))) && /^rgb\(255, 255, 255\) \| texte rgb\(0, 0, 0\)/.test(await bg()), await bg());
  let s = await p.lire(); ok('haut contraste sauvegardé (booléen)', s.reglages.contraste === true);
  const d = await p.debord(); ok('haut contraste : pas de débordement PC', d.sw <= d.iw);
  await p.regl(async () => { await p.uncheck('#r-contraste'); }); ok('haut contraste retiré', !(await p.evaluate(() => document.body.classList.contains('contraste'))));
  await p.context().close();
  // daltonien : Tri, bestiaire, mutateurs, croisement
  p = await ouvrir(base({ objets: { 'OBJ-01': 3, 'OBJ-02': 2, 'OBJ-03': 1 }, bestiaire: { doryphore: 60, rat: 12 } }));
  await p.regl(async () => { await p.check('#r-daltonien'); });
  ok('daltonien : classe body.daltonien', await p.evaluate(() => document.body.classList.contains('daltonien'))); s = await p.lire(); ok('daltonien sauvegardé', s.reglages.daltonien === true);
  await p.click('#btn-mj06'); let marques = [];
  for (let i = 0; i < 12; i++) { marques.push(await p.evaluate(() => { const l = document.querySelector('#mj2-zone .mj2-lot'); return l ? { m: l.dataset.marque, after: getComputedStyle(l, '::after').content } : null; })); await p.click('#mj2-zone .ligne button:first-child'); await p.waitForTimeout(50); }
  const ab = marques.filter((x) => x && x.m === '✖');
  ok('daltonien : ✖ affiché (::after) sur les patates abîmées du Tri', ab.length >= 1 && ab.every((x) => /✖/.test(x.after)) && marques.filter((x) => x && x.m !== '✖').every((x) => !/✖/.test(x.after)), `abîmées=${ab.length}/12 ex=${JSON.stringify(ab[0])}`);
  await p.fermer();
  await p.evaluate(() => document.querySelector('#dlg-album .btn-bestiaire').click()); await p.waitForTimeout(250);
  const etoiles = await p.$$eval('#bestiaire-liste li', (a) => a.filter((l) => l.className.includes('etudiee')).map((l) => /★/.test(getComputedStyle(l.querySelector('strong'), '::after').content)));
  ok('daltonien : ★ sur les fiches étudiées', etoiles.length >= 1 && etoiles.every(Boolean), JSON.stringify(etoiles)); await p.fermer();
  await p.regl(async () => { await p.uncheck('#r-daltonien'); });
  await p.evaluate(() => document.querySelector('#dlg-album .btn-bestiaire').click()); await p.waitForTimeout(250);
  const sans = await p.$$eval('#bestiaire-liste li', (a) => a.filter((l) => l.querySelector('strong') && /★/.test(getComputedStyle(l.querySelector('strong'), '::after').content)).length); ok('sans daltonien : pas de ★', sans === 0, '' + sans); await p.fermer();
  await p.context().close();
  // Statistiques
  p = await ouvrir(base({ varietes: ['soleil', 'minuit'], varietes2: ['VAR-01'], rares: ['rare-03'], bestiaire: { doryphore: 60 }, terroirs: 1, mjJoues: 4 }));
  await p.click('#btn-reglages'); await p.click('#r-stats'); await p.waitForTimeout(300);
  const lignes = await p.$$eval('#stats-liste dt', (a) => a.map((x) => x.textContent.trim()));
  ok('Statistiques : ≥ 23 lignes (14 + 9)', lignes.length >= 23, lignes.length + ' lignes');
  const txt = (await p.textContent('#stats-liste')).replace(/\s+/g, ' ');
  for (const re of [/hybrides.*2\/12|2\s*\/\s*12/i, /1\s*\/\s*8/, /1\s*\/\s*12/]) ok(`Statistiques contient ${re}`, re.test(txt));
  ok('Statistiques : fêtes, terroirs, mini-jeux, titres, défis présents', ['fête', 'terroir', 'mini-jeu', 'titre', 'défi'].every((m) => new RegExp(m, 'i').test(txt)), lignes.slice(14).join(' ; '));
  const d4 = await p.debord(); ok('Statistiques : pas de débordement', d4.sw <= d4.iw);
  await p.context().close();
  // sauvegarde aberrante + titre non obtenu
  p = await ouvrir(base({ titre: 'TIT-06', reglages: { texte: 9, contraste: 'oui', daltonien: 1 } })); s = await p.lire();
  ok('titre non obtenu remis à aucun au chargement', !s.titre, '' + s.titre);
  ok('réglages aberrants normalisés', [1, 1.15, 1.3].includes(s.reglages.texte) && typeof s.reglages.contraste === 'boolean' && typeof s.reglages.daltonien === 'boolean', JSON.stringify({ t: s.reglages.texte, c: s.reglages.contraste, d: s.reglages.daltonien }));
  await p.context().close();
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
