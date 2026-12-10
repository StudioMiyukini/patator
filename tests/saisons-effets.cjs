// Effets chiffrés des saisons en production : rapport de PPS affiché entre saisons (SYN +0,1, Repos x1,25) et clic x2 en Récolte.
const { chromium } = require('playwright');
const url = process.argv[2];
const T = { Semis: 10, Pousse: 200, Recolte: 380, Repos: 560 };
(async () => { const n = await chromium.launch(); const err = [];
 async function lire(objets, temps) {
  const c = await n.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); p.on('pageerror', (x) => err.push(String(x)));
  await p.addInitScript((s) => localStorage.setItem('patator.save.v1', JSON.stringify(s)), { v: 1, t: Date.now() + 60000, temps, patates: 0, cumul: 1e9, clics: 20, objets, tuto: 9, vus: ['planter', 'eclair', 'mildiou', 'croisement', 'nuit', 'rpg'] });
  await p.goto(url); await p.click('#btn-jouer'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const o = await p.evaluate(() => ({ s: document.querySelector('#saison').textContent, pps: document.querySelector('#nb-pps').textContent }));
  await c.close(); return o; }
 const num = (t) => parseFloat(t.replace(/\s/g, '').replace(',', '.'));
 const cas = { 'SYN-01 (OBJ-01+02=100)': { 'OBJ-01': 100, 'OBJ-02': 100 }, 'SYN-03 (OBJ-03+04=100)': { 'OBJ-03': 100, 'OBJ-04': 100 }, 'SYN-02 (OBJ-02+03=100)': { 'OBJ-02': 100, 'OBJ-03': 100 } };
 for (const [nom, ob] of Object.entries(cas)) { const r = {}; for (const [s, t] of Object.entries(T)) { const o = await lire(ob, t); r[s] = o.pps; }
  const v = Object.fromEntries(Object.entries(r).map(([k, x]) => [k, num(x)]));
  console.log(nom, JSON.stringify(r), 'Semis/Pousse=' + (v.Semis / v.Pousse).toFixed(4), 'Pousse/Recolte=' + (v.Pousse / v.Recolte).toFixed(4), 'Repos/Recolte=' + (v.Repos / v.Recolte).toFixed(4)); }
 console.log('erreurs', JSON.stringify(err)); await n.close(); })();
