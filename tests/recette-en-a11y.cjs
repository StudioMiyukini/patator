// Recette T226 : EN (aria-label, textes), accessibilité (nom accessible des boutons), Nuit au clavier.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const err = []; const p = await ctx.newPage();
  p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.addInitScript((s) => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('patator.save.v1', JSON.stringify(s)); } },
    { v: 1, t: Date.now(), temps: 10, patates: 5000, cumul: 8000, clics: 20, objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9, xp: 4600, reglages: { son: false, musique: false, animReduites: true, langue: 'en' } });
  await p.goto(url); await p.click('#btn-jouer'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  ok('html lang=en', (await p.getAttribute('html', 'lang')) === 'en');
  const sans = async () => p.$$eval('button, [role=button], input, canvas[role]', (a) => a.filter((b) => b.offsetParent && !(b.getAttribute('aria-label') || b.textContent.trim() || b.title)).map((b) => b.id || b.className));
  ok('boutons ferme sans nom accessible : aucun', (await sans()).length === 0, JSON.stringify(await sans()));
  const fr = await p.$$eval('[aria-label]', (a) => a.filter((b) => /Réglages|Fermer|Emplacement|Acheter|Planter|Quitter|Retour/i.test(b.getAttribute('aria-label'))).map((b) => b.getAttribute('aria-label')));
  ok('aucun aria-label FR en mode EN', fr.length === 0, JSON.stringify(fr));
  const frTxt = await p.evaluate(() => /Nouveau|Continuer|Réglages|Améliorations/.test(document.body.innerText));
  ok('pas de texte FR visible en EN (écran jeu)', !frTxt);
  // Nuit au clavier
  await p.click('#btn-nuit'); await p.waitForTimeout(400);
  const emp = await p.$$eval('#nuit-panneau button[aria-label]', (a) => a.map((b) => b.getAttribute('aria-label')));
  ok('rangée Emplacements présente, étiquettes EN', emp.filter((x) => /^Slot|^Spot|^Place|^Position/i.test(x)).length >= 8 || emp.length >= 8, JSON.stringify(emp.slice(0, 3)) + ' n=' + emp.length);
  ok('aucune étiquette FR Emplacement', !emp.some((x) => /Emplacement/.test(x)));
  const premier = p.locator('#nuit-panneau button[aria-label]').first();
  await premier.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const t = await p.$$eval('#nuit-panneau button[data-a="poser"]', (a) => a.length);
  ok('Entrée sur un emplacement ouvre le choix de tour', t >= 1, 'boutons tour=' + t);
  if (t) { await p.focus('#nuit-panneau button[data-a="poser"]:not([disabled])'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('patator.save.v1')));
  ok('tour posée au clavier seul', s.defense && s.defense.filter(Boolean).length === 1, JSON.stringify(s.defense));
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
