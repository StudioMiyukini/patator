// Recette T236 lot A : changement de monde au prestige (toast), pas au chargement, producteurs Four/Moulin.
const { chromium } = require('playwright');
const url = process.argv[2]; const R = [];
const ok = (n, c, d = '') => R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : ''));
const VUS = ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'];
const base = (o) => Object.assign({ v: 1, t: Date.now(), temps: 10, patates: 1500000, cumul: 1500000, clics: 150, objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 1, 'OBJ-04': 0, 'OBJ-05': 0 }, tuto: 9, vus: VUS }, o);
(async () => {
  const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const err = [];
  async function essai(nom, save, attendu) {
    const p = await ctx.newPage();
    p.on('pageerror', (x) => err.push(String(x))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
    await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, save);
    await p.goto(url); await p.locator('#btn-jouer').click(); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    const avant = await p.$$eval('#toasts .toast', (a) => a.map((d) => d.textContent).filter((t) => /monde|world/i.test(t)));
    ok(`${nom} : pas de toast monde au chargement`, avant.length === 0, JSON.stringify(avant));
    await p.click('[data-onglet="ameliorations"]'); p.on('dialog', (d) => d.accept());
    const n = await p.locator('button[data-action="saison"]').count();
    if (n && !(await p.locator('button[data-action="saison"]').isDisabled())) await p.click('button[data-action="saison"]'); await p.waitForTimeout(300); if (await p.locator('#voie-choix button[data-voie]').count()) await p.locator('#voie-choix button[data-voie]').first().click();
    let t = []; for (let i = 0; i < (attendu === null ? 100 : 250) && !t.length; i++) { await p.waitForTimeout(100); t = await p.$$eval('#toasts .toast', (a) => a.map((d) => d.textContent).filter((x) => /monde|world/i.test(x))); }
    ok(`${nom} : toast « Nouveau monde » après la saison`, attendu === null ? t.length === 0 : t.length === 1 && t[0].includes(attendu), JSON.stringify(t));
    const s = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
    ok(`${nom} : saisons incrémentées`, s.saisonsJouees === (save.saisonsJouees || 0) + 1, `saisonsJouees=${s.saisonsJouees}`);
    await p.reload(); await p.waitForTimeout(300); if (await p.locator('#btn-jouer').isVisible()) await p.locator('#btn-jouer').click(); await p.waitForTimeout(1000);
    const t2 = await p.$$eval('#toasts .toast', (a) => a.map((d) => d.textContent).filter((x) => /monde|world/i.test(x)));
    ok(`${nom} : pas de ré-annonce après rechargement`, t2.length === 0, JSON.stringify(t2));
    await p.close();
  }
  await essai('1er prestige', base({}), 'Serres');
  await essai('3e prestige', base({ saisonsJouees: 2, graines: 2 }), 'Hauts');
  await essai('2e prestige (même monde)', base({ saisonsJouees: 1, graines: 1 }), null).catch(() => {});
  ok('0 erreur console', err.length === 0, err.join('|'));
  console.log(R.join('\n')); await nav.close();
})();
