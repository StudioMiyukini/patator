// Bilan de Fin V1 : compte des variétés = hybrides + VAR + rares, sur /32.
const { chromium } = require('playwright');
(async () => { const n = await chromium.launch(); const err = [];
 const p = await n.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', (x) => err.push(String(x)));
 await p.goto(process.argv[2]);
 await p.evaluate(() => localStorage.setItem('patator.save.v1', JSON.stringify({ v: 1, t: Date.now() + 60000, temps: 10, patates: 5000, cumul: 9000, clics: 150, objets: { 'OBJ-01': 3, 'OBJ-02': 1, 'OBJ-03': 1 }, tuto: 9,
  varietes: ['soleil', 'minuit', 'aurore', 'menthe'], varietes2: ['VAR-01', 'VAR-02', 'VAR-03'], rares: ['rare-03'], nuits: 0, contrats: 11,
  quetes: Array.from({ length: 15 }, (_, i) => 'QUE-' + String(i + 1).padStart(2, '0')), vus: ['planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg'] })));
 await p.reload(); const c = p.locator('button', { hasText: /Continuer/ }); if (await c.count()) await c.first().click();
 await p.waitForTimeout(1800);
 console.log('fin ouverte', await p.isVisible('#dlg-fin'), JSON.stringify(await p.$$eval('#fin-stats div', (a) => a.map((d) => d.textContent))), 'attendu 8/32 (4+3+1)', 'erreurs', JSON.stringify(err)); await n.close(); })();
