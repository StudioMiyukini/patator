import { describe, expect, it } from 'vitest';
import { NUIT, type TourId } from '../donnees/nuit';
import { ameliorerTour, defenseDe, finirNuit, nouvelleNuit, poserTour, tickNuit, type Defense } from './nuit';

/** T226 : cibles d'équilibrage de la Nuit (chef #1762/#1786) */
const jouer = (n: ReturnType<typeof nouvelleNuit>) => { for (let t = 0; t < 20000 && !n.finie; t++) tickNuit(n, 0.1); };
function nuit(n: number, tours: [number, TourId, number][]) {
  const nu = nouvelleNuit(n, 10);
  const b = { patates: 1e12 };
  for (const [e, id, niv] of tours) {
    poserTour(nu, b, e, id);
    for (let k = 1; k < niv; k++) ameliorerTour(nu, b, e);
  }
  jouer(nu);
  return finirNuit(nu, 1000, 10).victoire;
}
const QUATRE = (niv: number): [number, TourId, number][] => [[0, 'poule', niv], [1, 'arroseur', niv], [2, 'piege', niv], [3, 'epouvantail', niv]];

describe('Nuit : équilibrage', () => {
  it('victoire tant que les fuites restent ≤ NUIT.fuitesTolerees', () => {
    const nu = nouvelleNuit(1, 10);
    nu.fuites = NUIT.fuitesTolerees;
    expect(finirNuit(nu, 1000, 10).victoire).toBe(true);
    nu.fuites++;
    expect(finirNuit(nu, 1000, 10)).toMatchObject({ victoire: false, vol: 200 });
  });
  it('nuit 1 : défaite sans tour, victoire avec 2 tours (poule + arroseur près du chemin)', () => {
    expect(nuit(1, [])).toBe(false);
    expect(nuit(1, [[0, 'poule', 1], [1, 'arroseur', 1]])).toBe(true);
    expect(nuit(1, [[6, 'poule', 1], [7, 'poule', 1]])).toBe(true);
  });
  it('nuit 5 (boss) : 4 tours niveau 1 perdent', () => {
    expect(nuit(5, QUATRE(1))).toBe(false);
  });

  /** T232 : campagne de 10 nuits ; PPS qui progresse, tours gardées, budget = budgetS s de PPS par nuit, améliorations jusqu'au niveau 4 */
  const PPS = [5, 30, 100, 400, 1500, 4000, 10000, 25000, 60000, 150000];
  const ordre: TourId[] = ['poule', 'arroseur', 'piege', 'epouvantail', 'poule', 'arroseur', 'poule', 'piege'];
  const emps = [0, 1, 2, 7, 6, 5, 3, 4];
  function campagne(budgetS: number, reessai = 0): boolean[] {
    let def: Defense = [];
    const r: boolean[] = [];
    PPS.forEach((pps0, i) => {
      for (let essai = 0; essai <= reessai; essai++) {
        const pps = pps0 * 1.5 ** essai; // la ferme a grandi entre deux essais
        const nu = nouvelleNuit(i + 1, pps, def);
        const b = { patates: pps * budgetS };
        emps.forEach((e, k) => { if (!nu.tours[e]) poserTour(nu, b, e, ordre[k]); });
        for (let rr = 0; rr < NUIT.niveauMax; rr++) for (const e of emps) ameliorerTour(nu, b, e);
        jouer(nu);
        def = defenseDe(nu);
        const v = finirNuit(nu, 1000, pps).victoire;
        if (v || essai === reessai) { r.push(v); break; }
      }
    });
    return r;
  }
  const perdues = (r: boolean[]) => r.map((v, i) => (v ? 0 : i + 1)).filter(Boolean);
  it('joueur raisonnable (4 min de PPS) : nuits 1-9 du premier coup (T238 : boss 5 adouci), la nuit 10 est le mur', () => {
    expect(perdues(campagne(240))).toEqual([10]);
  });
  it('défense maximale (8 tours niveau 4) : gagne jusqu\'à la nuit 14, perd la 15 (le défi continue, audit T255)', () => {
    const n4 = (n: number) => nuit(n, [...QUATRE(4), [4, 'poule', 4], [5, 'arroseur', 4], [6, 'poule', 4], [7, 'piege', 4]]);
    expect(n4(10)).toBe(true);
    expect(n4(14)).toBe(true);
    expect(n4(15)).toBe(false);
  });
  it('joueur pressé (2 min de PPS) : plusieurs nuits perdues, dont les deux boss', () => {
    const p = perdues(campagne(120));
    expect(p).toContain(5);
    expect(p).toContain(10);
  });
  it('joueur aisé (8 min de PPS) : les 10 nuits gagnées du premier coup', () => {
    expect(perdues(campagne(480))).toEqual([]);
  });
  it('une nuit dure de 1 à 4 min', () => {
    for (const n of [1, 5, 10]) {
      const nu = nouvelleNuit(n, 1e9);
      const b = { patates: 1e15 };
      emps.forEach((e, k) => { poserTour(nu, b, e, ordre[k]); for (let r = 1; r < NUIT.niveauMax; r++) ameliorerTour(nu, b, e); });
      let t = 0;
      for (; t < 6000 && !nu.finie; t++) tickNuit(nu, 0.1);
      expect(t / 10, `nuit ${n}`).toBeGreaterThan(60);
      expect(t / 10, `nuit ${n}`).toBeLessThan(240);
    }
  });
});
