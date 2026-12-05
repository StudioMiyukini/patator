const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const EMP = [{ x: 60, y: 94 }, { x: 170, y: 91 }];
const save = () => ({ v: 1, t: Date.now(), temps: 10, patates: 5000, cumul: 8000, clics: 20, objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9 });
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const err = []; let p = await ctx.newPage();
  p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.addInitScript((s) => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save());
  await p.goto(url); await p.click('#btn-jouer'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  ok('bouton Nuit visible', await p.isVisible('#btn-nuit'));
  await p.click('#btn-nuit'); await p.waitForTimeout(300);
  const box = await p.locator('#nuit-canvas').boundingBox(); const k = box.width / 390;
  ok('canvas dans l\'écran mobile', box.x >= 0 && box.x + box.width <= 390.5, JSON.stringify(box));
  await p.mouse.click(box.x + EMP[0].x * k, box.y + EMP[0].y * k); await p.click('#nuit-panneau button[data-t="epouvantail"]');
  await p.mouse.click(box.x + EMP[1].x * k, box.y + EMP[1].y * k); await p.click('#nuit-panneau button[data-t="piege"]');
  let s = await lire();
  ok('2 tours posées, patates débitées', s.defense && s.defense.filter(Boolean).length === 2 && s.patates < 5000, `tours=${JSON.stringify(s.defense)} patates=${s.patates}`);
  // abandon avant lancement : sans pénalité
  const avant = s.patates;
  await p.click('#nuit-panneau button[data-a="abandonner"]'); await p.waitForTimeout(300);
  s = await lire();
  ok('abandon avant lancement : tours gardées, 0 nuit, pas de vol', s.defense.filter(Boolean).length === 2 && !s.nuits && s.patates >= avant, `nuits=${s.nuits} patates=${s.patates}`);
  ok('retour à la ferme', await p.isVisible('#ecr-jeu'));
  // rechargement : tours conservées
  await p.reload(); await p.waitForTimeout(300); s = await lire();
  ok('tours conservées au rechargement', s.defense && s.defense.filter(Boolean).length === 2);
  // lancer puis abandonner : défaite douce
  await p.click('#btn-jouer').catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('#btn-nuit'); await p.waitForTimeout(300);
  await p.click('#nuit-panneau button[data-a="lancer"]'); await p.waitForTimeout(4000);
  const av = (await lire()).patates;
  await p.click('#nuit-panneau button[data-a="abandonner"]'); await p.waitForTimeout(400);
  const bilan = await p.textContent('#nuit-panneau');
  ok('abandon en cours : bilan de défaite', /vol|Défaite|défaite/i.test(bilan), bilan.slice(0, 120));
  await p.click('#nuit-panneau button[data-a="retour"]'); await p.waitForTimeout(300);
  s = await lire();
  ok('défaite : patates ≥ 70 % du niveau d\'avant (jamais la progression)', s.patates >= av * 0.7 && s.cumul >= 8000, `${av} → ${s.patates}`);
  ok('défaite : 0 nuit gagnée, tours gardées', !s.nuits && s.defense.filter(Boolean).length === 2, `nuits=${s.nuits}`);
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})().catch((x) => { console.log(R.join('\n')); console.error(x.message.slice(0, 400)); process.exit(1); });
