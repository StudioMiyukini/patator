const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const NOTES = [0, 1, 2, 3, 4, 4.5, 5, 6, 7, 7.5];
const save = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 50, cumul: 50, tuto: 9, objets: { 'OBJ-01': 1 } }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const err = [];
  async function ouvrir(s) {
    const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); // T311 : raccourcis dépliés (le repli a sa fumée t311)
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, s);
    await p.goto(url); await p.click('#btn-jouer'); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const lire = (p) => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  // a : bouton masqué sans arrosoir
  let p = await ouvrir(save({ objets: {} }));
  ok('bouton Planter masqué sans arrosoir', await p.isHidden('#btn-planter')); await p.close();
  // b : zéro frappe
  p = await ouvrir(save());
  ok('bouton visible avec 1 arrosoir', await p.isVisible('#btn-planter'));
  await p.click('#btn-planter'); await p.waitForTimeout(300);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok('Échap bloqué pendant la partie', await p.evaluate(() => document.querySelector('#dlg-mj').open));
  await p.waitForTimeout(1500 + 7.5 * 600 + 1500);
  const fermer = await p.isVisible('#mj-fermer');
  ok('fin sans frappe : bouton Fermer', fermer, await p.textContent('#mj-retour'));
  if (fermer) await p.click('#mj-fermer');
  let s = await lire(p);
  ok('score 0 → mult ×1', s.culture && s.culture.mult === 1, JSON.stringify(s.culture));
  await p.close();
  // c : toucher la piste (tap) en rythme
  p = await ouvrir(save());
  await p.click('#btn-planter'); const t0 = Date.now();
  const bb = await (await p.$('#mj-piste')).boundingBox();
  for (const n of NOTES) { await p.waitForTimeout(Math.max(0, 1500 + n * 600 - (Date.now() - t0))); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
  await p.waitForTimeout(800);
  const rc = await p.textContent('#mj-retour');
  await p.click('#mj-fermer'); s = await lire(p);
  ok('tap sur la piste en rythme', s.culture && s.culture.mult > 1, 'mult=' + (s.culture && s.culture.mult) + ' ' + rc);
  ok('bouton Planter masqué pendant la recharge', await p.isHidden('#btn-planter'));
  ok('bandeau de culture affiché', (await p.textContent('#culture')).trim().length > 0);
  await p.reload(); await p.waitForTimeout(400);
  s = await lire(p);
  ok('culture conservée au rechargement', s.culture && s.culture.mult > 1, JSON.stringify(s.culture));
  await p.close();
  // d : spam espace (anti-triche) : 40 frappes d'affilée ne donnent pas ×2
  p = await ouvrir(save());
  await p.click('#btn-planter');
  for (let i = 0; i < 40; i++) { await p.keyboard.press(' '); await p.waitForTimeout(100); }
  await p.waitForTimeout(3000);
  if (await p.isVisible('#mj-fermer')) await p.click('#mj-fermer');
  s = await lire(p);
  ok('spam espace ne donne pas ×2', s.culture && s.culture.mult < 2, 'mult=' + (s.culture && s.culture.mult));
  // e : recharge écoulée → bouton revient
  s.culture.prochain = 0; s.t = Date.now();
  await p.close();
  p = await ouvrir(Object.assign(s, { culture: { fin: 0, mult: 1, prochain: 0 } }));
  ok('bouton revient après la recharge', await p.isVisible('#btn-planter'));
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})().catch((x) => { console.log(R.join('\n')); console.error(x.message.slice(0, 400)); process.exit(1); });
