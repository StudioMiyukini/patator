// Livraison L (T281) : Bestiaire (comptage, paliers, bonus, accès) + titres de ferme (porter/retirer, refus, bandeau, sauvegarde).
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const EMP = [{ x: 60, y: 94 }, { x: 170, y: 91 }, { x: 225, y: 91 }, { x: 320, y: 106 }];
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises'];
const base = (o) => Object.assign({ v: 1, t: Date.now() + 60000, temps: 10, patates: 20000, cumul: 30000, clics: 20, objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const err = [];
  async function ouvrir(save, vp) {
    const ctx = await nav.newContext({ viewport: vp || { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    p.lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    p.fermer = () => p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  // ---- Titres (390 puis PC)
  for (const [nom, vp] of [['390', { width: 390, height: 844 }], ['PC', { width: 1366, height: 768 }]]) {
    const p = await ouvrir(base({ defisFaits: { 'DEF-01': 3, 'DEF-02': 0, 'DEF-03': 1, 'DEF-04': 0 } }), vp);
    await p.click('#btn-defis'); await p.click('#btn-titres');
    const t = await p.$$eval('#titres-liste button', (bs) => bs.map((b) => `${b.dataset.tit}:${b.disabled ? 'off' : 'on'}`));
    ok(`${nom} titres : 6 listés`, t.length === 6, t.join(' '));
    const on = t.filter((x) => x.endsWith(':on')).map((x) => x.slice(0, 6)), off = t.filter((x) => x.endsWith(':off')).map((x) => x.slice(0, 6));
    ok(`${nom} titres : au moins un obtenu et un verrouillé`, on.length >= 1 && off.length >= 1, `on=${on} off=${off}`);
    const cible = on[0]; const verrou = off[off.length - 1];
    await p.click(`#titres-liste button[data-tit="${cible}"]`); await p.waitForTimeout(200);
    ok(`${nom} porter ${cible} : aria-pressed`, (await p.getAttribute(`#titres-liste button[data-tit="${cible}"]`, 'aria-pressed')) === 'true');
    let s = await p.lire(); ok(`${nom} titre sauvegardé`, s.titre === cible, '' + s.titre);
    await p.click(`#titres-liste button[data-tit="${verrou}"]`, { force: true, timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200);
    s = await p.lire(); ok(`${nom} titre non obtenu (${verrou}) refusé`, s.titre === cible, '' + s.titre);
    await p.fermer(); await p.waitForTimeout(1200);
    const band = (await p.textContent('#titre-ferme')) || '';
    ok(`${nom} bandeau affiche le titre`, band.trim().length > 0 && (await p.isVisible('#titre-ferme')), band.trim());
    ok(`${nom} pas de débordement`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.click('#btn-defis'); await p.click('#btn-titres'); await p.click(`#titres-liste button[data-tit="${cible}"]`); await p.waitForTimeout(200);
    s = await p.lire(); ok(`${nom} retirer le titre`, !s.titre, '' + s.titre);
    await p.fermer(); await p.waitForTimeout(300);
    ok(`${nom} bandeau masqué après retrait`, !(await p.isVisible('#titre-ferme')));
    await p.context().close();
  }
  // titre non obtenu injecté dans la sauvegarde : ignoré
  let p = await ouvrir(base({ titre: 'TIT-06' })); await p.waitForTimeout(1200); let s = await p.lire();
  ok('sauvegarde avec titre non obtenu : non affiché (valeur brute conservée : '+s.titre+')', !(await p.isVisible('#titre-ferme'))); await p.context().close();
  p = await ouvrir(base({ titre: 'XXX', bestiaire: { rat: -4, doryphore: 'a', zzz: 5, limace: 1e12 } })); s = await p.lire();
  ok('titre/bestiaire aberrants nettoyés', !s.titre && !('zzz' in (s.bestiaire || {})) && Object.values(s.bestiaire || {}).every((v) => v >= 0 && v <= 1e9), JSON.stringify({ t: s.titre, b: s.bestiaire })); await p.context().close();
  // ---- Bestiaire : paliers, bonus, accès (Album et préparation de nuit)
  p = await ouvrir(base({ bestiaire: { doryphore: 60, rat: 12, limace: 3, mildiou: 1 } }));
  await p.evaluate(() => document.querySelector('#dlg-album .btn-bestiaire').click()); await p.waitForTimeout(300);
  const fiches = await p.$$eval('#bestiaire-liste li', (ls) => ls.map((l) => l.className + '|' + l.textContent.replace(/\s+/g, ' ').slice(0, 50)));
  ok('bestiaire via Album : 8 fiches', fiches.length === 8, fiches.join(' ; '));
  const bonus = (await p.textContent('#bestiaire-bonus')) || '';
  ok('bonus de butin affiché (1 espèce étudiée = +3 %)', /3 ?%/.test(bonus), bonus.trim());
  ok('classes distinctes (étudiée / dévoilée / inconnue)', new Set(fiches.map((f) => f.split('|')[0])).size >= 3, [...new Set(fiches.map((f) => f.split('|')[0]))].join(','));
  await p.fermer(); await p.context().close();
  // accès depuis la préparation de nuit + comptage après une nuit
  p = await ouvrir(base({ bestiaire: {} }));
  await p.click('#btn-nuit'); await p.waitForTimeout(300);
  const box = await p.locator('#nuit-canvas').boundingBox(); const k = box.width / 390;
  for (const i of [0, 1, 2, 3]) { await p.mouse.click(box.x + EMP[i].x * k, box.y + EMP[i].y * k); await p.waitForTimeout(120); await p.click('#nuit-panneau button[data-t="poule"]'); await p.waitForTimeout(120); }
  const btnB = p.locator('#ecr-nuit .btn-bestiaire, #nuit-panneau .btn-bestiaire');
  ok('bouton Bestiaire dans la préparation de nuit', (await btnB.count()) >= 1);
  if (await btnB.count()) { await btnB.first().click(); await p.waitForTimeout(250); ok('bestiaire ouvert depuis la nuit', await p.isVisible('#dlg-bestiaire')); await p.fermer(); }
  await p.click('#nuit-panneau button[data-a="lancer"]');
  await p.waitForSelector('#nuit-panneau button[data-a="retour"]', { timeout: 240000 });
  const bilan = (await p.textContent('#nuit-panneau')).replace(/\s+/g, ' ').slice(0, 120);
  await p.click('#nuit-panneau button[data-a="retour"]'); await p.waitForTimeout(300);
  s = await p.lire(); const tot = Object.values(s.bestiaire || {}).reduce((a, b) => a + b, 0);
  ok('comptage après une nuit : vermines vaincues > 0', tot > 0, JSON.stringify(s.bestiaire) + ' | ' + bilan);
  await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300); const s2 = await p.lire();
  ok('comptage conservé au rechargement', JSON.stringify(s2.bestiaire) === JSON.stringify(s.bestiaire));
  await p.context().close();
  // ancienne sauvegarde
  p = await ouvrir(base({})); s = await p.lire();
  ok('ancienne sauvegarde (sans bestiaire/titre) : chargée', !s.titre && Object.values(s.bestiaire || {}).every((v) => v === 0)); await p.context().close();
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
