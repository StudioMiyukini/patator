const { chromium } = require('playwright');
const VUS = ['planter','eclair','mildiou','croisement','nuit','rpg','synergies','defis','puree','voies','maitrises','marche'];
(async () => {
  const nav = await chromium.launch(); const p = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await p.addInitScript(() => localStorage.setItem('patator.raccourcis', 'deplie')); 
  await p.addInitScript((s) => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('patator.save.v1', JSON.stringify(s)); } }, { v: 1, t: Date.now() + 600000, temps: 10, patates: 200000, cumul: 4.2e6, clics: 20, succes: Array.from({ length: 12 }, (_, i) => `SUC-${String(i + 1).padStart(2, '0')}`), deco: ['ORN-01', null, 'ORN-08', null], objets: { 'OBJ-01': 10, 'OBJ-02': 5, 'OBJ-03': 5, 'OBJ-04': 2, 'OBJ-05': 0 }, tuto: 9, vus: VUS });
  await p.goto(process.argv[2]); await p.locator('#btn-jouer').click(); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.click('[data-onglet="ameliorations"]');

  p.on('dialog', (d) => d.accept()); await p.locator('button[data-action="saison"]').scrollIntoViewIfNeeded(); await p.locator('button[data-action="saison"]').click({ force: true }); await p.waitForTimeout(800); await p.click('#voie-choix button'); await p.waitForTimeout(500); if (await p.isVisible('#confirmer-oui')) await p.click('#confirmer-oui');
  const s = await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('patator.save.v1')); });
  console.log(await p.$$eval('button[data-action="saison"]', (b) => b.map((x) => x.disabled + x.textContent)), await p.isVisible('#confirmer-oui'));
  console.log(JSON.stringify({ graines: s.graines, patates: s.patates, deco: s.deco, deco_visible: await p.isVisible('#btn-deco') }));
  await nav.close();
})();
