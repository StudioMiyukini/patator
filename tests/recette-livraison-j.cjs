// Livraison J (T279) : tour Ruche (pose, amélioration, revente, sauvegarde) + mutateurs de nuit (bascule, multiplicateur, session).
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const EMP = [{ x: 60, y: 94 }, { x: 170, y: 91 }, { x: 225, y: 91 }, { x: 320, y: 106 }];
const SAVE = { v: 1, t: Date.now() + 60000, temps: 10, patates: 50000, cumul: 60000, clics: 20, objets: { 'OBJ-01': 3, 'OBJ-02': 1 }, tuto: 9 };
(async () => {
  const nav = await chromium.launch(); const err = [];
  for (const [nom, vp] of [['390', { width: 390, height: 844 }], ['PC', { width: 1366, height: 768 }]]) {
    const ctx = await nav.newContext({ viewport: vp }); const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, SAVE);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    await p.click('#btn-nuit'); await p.waitForTimeout(300);
    const box = await p.locator('#nuit-canvas').boundingBox(); const k = box.width / 390;
    const clic = async (i) => { await p.mouse.click(box.x + EMP[i].x * k, box.y + EMP[i].y * k); await p.waitForTimeout(150); };
    const lire = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    await clic(1);
    ok(`${nom} bouton Ruche proposé`, (await p.locator('#nuit-panneau button[data-t="ruche"]').count()) === 1);
    const p0 = await p.textContent('#nuit-patates');
    await p.click('#nuit-panneau button[data-t="ruche"]'); await p.waitForTimeout(200);
    await clic(0); await p.click('#nuit-panneau button[data-t="poule"]'); await p.waitForTimeout(150);
    await clic(1);
    const panneau = await p.textContent('#nuit-panneau');
    ok(`${nom} ruche posée : panneau d'amélioration/revente`, /Vendre/.test(panneau) && /Améliorer|niveau/i.test(panneau), panneau.replace(/\s+/g, ' ').slice(0, 130));
    // amélioration
    const up = p.locator('#nuit-panneau button', { hasText: /Améliorer/ });
    if (await up.count()) { await up.first().click(); await p.waitForTimeout(200); }
    let s = await lire(); const ruche = (s.defense || []).find((t) => t && t.id === 'ruche');
    ok(`${nom} ruche en défense, niveau 2 après amélioration`, !!ruche && ruche.niveau === 2, JSON.stringify(ruche));
    // revente
    await clic(1);
    await p.locator('#nuit-panneau button', { hasText: /Vendre/ }).first().click(); await p.waitForTimeout(200);
    s = await lire();
    ok(`${nom} revente : ruche retirée de la défense`, !(s.defense || []).some((t) => t && t.id === 'ruche'), JSON.stringify(s.defense));
    ok(`${nom} revente : patates rendues (> 0)`, s.patates > 0, 'patates=' + Math.round(s.patates));
    // repose pour la sauvegarde
    await clic(1); await p.click('#nuit-panneau button[data-t="ruche"]'); await p.waitForTimeout(200);
    s = await lire(); ok(`${nom} ruche reposée sauvegardée`, (s.defense || []).some((t) => t && t.id === 'ruche'));
    // mutateurs
    const titre = async () => ((await p.textContent('#nuit-panneau')) || '').match(/butin ×\s*([\d,.]+)/)?.[1];
    await clic(0);
    ok(`${nom} mutateurs : butin ×1 au départ`, (await titre()) === '1', await titre());
    const mut = (m) => p.locator(`#nuit-panneau button[data-t="${m}"]`);
    await mut('MUT-01').click(); await p.waitForTimeout(100); const t1 = await titre();
    await mut('MUT-02').click(); await p.waitForTimeout(100);
    await mut('MUT-03').click(); await p.waitForTimeout(100); const t3 = await titre();
    ok(`${nom} multiplicateur affiché : 1,5 puis 2,73`, t1 === '1,5' && /^2,73/.test(t3), `${t1} → ${t3}`);
    ok(`${nom} 3 mutateurs aria-pressed`, (await p.$$eval('#nuit-panneau button[data-t^="MUT-"]', (a) => a.filter((b) => b.getAttribute('aria-pressed') === 'true').length)) === 3);
    await mut('MUT-02').click(); await p.waitForTimeout(100);
    ok(`${nom} bascule : MUT-02 retiré → 1,95`, (await titre()) === '1,95', await titre());
    ok(`${nom} pas de débordement`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (nom === '390') {
      await p.click('#nuit-panneau button[data-a="lancer"]');
      await p.waitForSelector('#nuit-panneau button[data-a="retour"]', { timeout: 240000 });
      const bilan = await p.textContent('#nuit-panneau');
      ok('390 nuit jouée avec ruche + 2 mutateurs : bilan affiché', /patates/.test(bilan), bilan.replace(/\s+/g, ' ').slice(0, 160));
      await p.click('#nuit-panneau button[data-a="retour"]'); await p.waitForTimeout(300);
      s = await lire(); ok('390 sauvegarde après nuit : défense avec ruche conservée', (s.defense || []).some((t) => t && t.id === 'ruche'));
      await p.reload(); await p.locator('#btn-jouer').click(); await p.waitForTimeout(300);
      s = await lire(); ok('390 rechargement : ruche toujours là', (s.defense || []).some((t) => t && t.id === 'ruche'));
    }
    await ctx.close();
  }
  ok('0 erreur console', err.length === 0, JSON.stringify(err).slice(0, 300));
  console.log(R.join('\n')); await nav.close();
})();
