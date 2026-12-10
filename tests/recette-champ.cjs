const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const save = () => ({ v: 1, t: Date.now(), temps: 10, patates: 100, cumul: 100, tuto: 9, objets: { 'OBJ-01': 5, 'OBJ-02': 5 } });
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
  async function jouer(p, ms) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const pleines = await p.$$('.champ-case.pleine');
      for (const c of pleines) { const bb = await c.boundingBox(); if (bb) await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2).catch(() => {}); }
      await p.waitForTimeout(60);
    }
  }
  // MJ-02
  let p = await ouvrir(save());
  ok('MJ-02 bouton eclair visible (1 arrosoir)', await p.isVisible('#btn-eclair'));
  ok('MJ-03 bouton mildiou visible (1 Mamie)', await p.isVisible('#btn-mildiou'));
  await p.click('#btn-eclair'); await p.waitForTimeout(500);
  const nb = await p.locator('.champ-case').count();
  ok('MJ-02 grille 4x3 = 12 cases', nb === 12, nb + '');
  const tailles = await p.evaluate(() => [...document.querySelectorAll('.champ-case')].map((c) => Math.round(c.getBoundingClientRect().width) + 'x' + Math.round(c.getBoundingClientRect().height)));
  ok('MJ-02 cases >= 44 px', tailles.every((t) => t.split('x').every((v) => +v >= 44)), tailles[0]);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok('MJ-02 Echap bloque pendant la partie', await p.evaluate(() => document.querySelector('#dlg-champ').open));
  const av = (await lire(p)).patates;
  await jouer(p, 21000);
  await p.waitForTimeout(1200);
  ok('MJ-02 fin : Fermer visible', await p.isVisible('#champ-fermer'), (await p.textContent('#champ-retour')).slice(0, 100));
  await p.click('#champ-fermer'); await p.waitForTimeout(300);
  let s = await lire(p);
  ok('MJ-02 gain immediat en patates', s.patates > av + 1, `${av} -> ${s.patates}`);
  ok('MJ-02 bouton masque pendant la recharge', await p.isHidden('#btn-eclair'));
  ok('MJ-02 recharge enregistree', s.eclair && s.eclair.prochain > s.temps, JSON.stringify(s.eclair));
  await p.close();
  p = await ouvrir(save());
  await p.click('#btn-eclair'); await p.waitForTimeout(22000);
  const av2 = (await lire(p)).patates;
  if (await p.isVisible('#champ-fermer')) await p.click('#champ-fermer');
  s = await lire(p);
  ok('MJ-02 score 0 : aucune perte de patates', s.patates >= av2 - 0.001, `${av2} -> ${s.patates}`);
  await p.close();
  // MJ-03
  p = await ouvrir(save());
  await p.click('#btn-mildiou'); await p.waitForTimeout(500);
  const nm = await p.locator('.champ-case').count();
  ok('MJ-03 grille 4x4 = 16 cases', nm === 16, nm + '');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok('MJ-03 Echap bloque pendant la partie', await p.evaluate(() => document.querySelector('#dlg-champ').open));
  await jouer(p, 31000); await p.waitForTimeout(1200);
  const rm = await p.textContent('#champ-retour');
  ok('MJ-03 fin : Fermer visible', await p.isVisible('#champ-fermer'), rm.slice(0, 100));
  await p.click('#champ-fermer'); await p.waitForTimeout(300);
  s = await lire(p);
  ok('MJ-03 bonus de clic enregistre (mult>1)', s.mildiou && s.mildiou.mult > 1, JSON.stringify(s.mildiou));
  ok('MJ-03 bouton masque pendant la recharge', await p.isHidden('#btn-mildiou'));
  await p.reload(); await p.waitForTimeout(400); s = await lire(p);
  ok('MJ-03 etat conserve au rechargement', s.mildiou && s.mildiou.mult > 1 && !!s.eclair);
  await p.close();
  // glisser
  p = await ouvrir(save());
  await p.click('#btn-eclair'); await p.waitForTimeout(800);
  const g = await (await p.$('#champ-grille')).boundingBox();
  await p.mouse.move(g.x + 5, g.y + 5); await p.mouse.down(); await p.mouse.move(g.x + g.width - 5, g.y + g.height - 5, { steps: 20 }); await p.mouse.up();
  ok('0 erreur console (glisser inclus)', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})().catch((x) => { console.log(R.join('\n')); console.error(x.message.slice(0, 400)); process.exit(1); });
