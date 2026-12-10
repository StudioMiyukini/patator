// Simulation indicative de difficulté des nuits (non bloquante) : fuites selon la défense.
import { it } from 'vitest';
import type { TourId } from '../src/donnees/nuit';
import { ameliorerTour, nouvelleNuit, poserTour, tickNuit } from '../src/logique/nuit';

const MIX: TourId[] = ['poule', 'arroseur', 'epouvantail', 'piege', 'poule', 'epouvantail', 'piege', 'arroseur'];
it('courbe des nuits', () => {
  const lignes: string[] = [];
  for (const [nom, nb, niv] of [['4 tours niv1', 4, 1], ['8 tours niv1', 8, 1], ['8 tours niv2', 8, 2], ['8 tours niv3', 8, 3]] as const) {
    const r: number[] = [];
    for (let n = 1; n <= 12; n++) {
      const nuit = nouvelleNuit(n, 0);
      const b = { patates: 1e12 };
      for (let i = 0; i < nb; i++) { poserTour(nuit, b, i, MIX[i]); for (let k = 1; k < niv; k++) ameliorerTour(nuit, b, i); }
      for (let t = 0; t < 900 && !nuit.finie; t += 0.1) tickNuit(nuit, 0.1);
      r.push(nuit.fuites);
    }
    lignes.push(`${nom.padEnd(14)} fuites nuits 1-12 : ${r.join(' ')}`);
  }
  console.log(lignes.join('\n'));
});
