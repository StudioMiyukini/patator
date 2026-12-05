import { it } from 'vitest';
import { etatInitial, cliquer, acheter, tick, ppsHorsSaison, cout } from '../src/logique/economie';
import { avanceeDefi, lancerDefi, majDefi } from '../src/logique/defis';
import { DEFIS } from '../src/donnees/vague5';
import { PRODUCTEURS } from '../src/donnees/contenu';
// Faisabilité des défis : base PPS donnée, joueur moyen (3 clics/s, achat toutes les 20 s si permis), sans bonus temporaires.
function essai(id: 'DEF-01' | 'DEF-02' | 'DEF-03' | 'DEF-04', cps: number, achats: boolean, nObj: number) {
  const e = etatInitial(0, () => 0.5);
  e.temps = 5000; e.patates = 1e7; e.cumul = 1e7;
  for (const p of PRODUCTEURS.slice(0, 4)) e.objets[p.id] = nObj;
  lancerDefi(e, id, ppsHorsSaison(e)); // lead T272 : cible hors bonus de saison, comme dans le jeu
  const d = DEFIS[id]; let acc = 0; let der = 0; let bilan = null; let part = 0;
  for (let t = 0; t < d.duree + 5 && !bilan; t += 0.1) {
    if (cps) { acc += cps / 10; while (acc >= 1) { cliquer(e); acc--; } }
    tick(e, 0.1, () => 0.99);
    if (achats && t - der >= 20) { der = t; for (const p of PRODUCTEURS) acheter(e, p.id, 1); }
    part = avanceeDefi(e)?.part ?? part;
    bilan = majDefi(e);
  }
  return bilan ? (bilan.reussi ? 'RÉUSSI' : `ÉCHOUÉ à ${Math.round(part * 100)} %`) : 'EN COURS';
}
it('faisabilité des défis', () => {
  for (const n of [10, 25, 50]) {
    console.log(`OBJ×${n}`, 'DEF-01 sans clic', essai('DEF-01', 0, true, n), '| DEF-01 sans achat/clic?', essai('DEF-01', 0, false, n),
      '| DEF-02 sans achat (3 clics/s)', essai('DEF-02', 3, false, n), '| DEF-03 libre', essai('DEF-03', 3, true, n), '| DEF-04 sans clic 30 min', essai('DEF-04', 0, true, n));
  }
});
