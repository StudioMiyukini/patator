import { it, expect } from 'vitest';
import { nouvelleNuit, poserTour, tickNuit, finirNuit, vendreTour, ameliorerTour, defenseDe } from './nuit';
import { NUIT, VERMINES } from '../donnees/nuit';

const jouer = (n: any, max = 600) => { for (let t = 0; t < max * 10 && !n.finie; t++) tickNuit(n, 0.1); };
function sans(n: number, tours: string[], pps = 10) {
  const nu = nouvelleNuit(n, pps); const b = { patates: 1e9 };
  tours.forEach((id, i) => poserTour(nu, b, i, id as any));
  jouer(nu); return nu;
}
it('sans tour : tout fuit, défaite, vol = 20 % de la récolte', () => {
  const nu = sans(1, []); expect(nu.fuites).toBeGreaterThan(0);
  const bilan = finirNuit(nu, 1000, 10); expect(bilan.victoire).toBe(false); expect(bilan.vol).toBe(200); expect(bilan.graines).toBe(0);
});
it('récolte négative ou nulle : vol 0, jamais de nombre négatif', () => {
  const nu = sans(1, []); expect(finirNuit(nu, -50, 10).vol).toBe(0); expect(finirNuit(nu, 0, 10).vol).toBe(0);
});
it('taupe : seul le piège la touche', () => {
  for (const id of ['epouvantail', 'arroseur', 'poule']) {
    const nu = nouvelleNuit(1, 10); poserTour(nu, { patates: 1e9 }, 0, id as any);
    nu.vermines.push({ uid: 1, v: 'taupe', pv: 50, pvMax: 50, d: 0, ralentiFin: 0, lent: 0, invoque: Infinity, phase: 1 });
    nu.file = [];
    for (let i = 0; i < 20; i++) { nu.vermines.forEach((m) => (m.d = Math.min(m.d, 100))); tickNuit(nu, 0.5); }
    // aucune dégâts attendus
    const m = nu.vermines[0]; if (m) expect(m.pv).toBe(50);
  }
});
it('corbeau : épouvantail et poule seulement (pas arroseur ni piège)', () => {
  expect(VERMINES.corbeau.vole).toBe(true);
  for (const [id, touche] of [['arroseur', false], ['piege', false], ['epouvantail', true], ['poule', true]] as const) {
    let touche_ = false;
    for (let emp = 0; emp < 8 && !touche_; emp++) {
      const nu = nouvelleNuit(1, 10); poserTour(nu, { patates: 1e9 }, emp, id as any); nu.file = [];
      nu.vermines.push({ uid: 1, v: 'corbeau', pv: 20, pvMax: 20, d: 0, ralentiFin: 0, lent: 0, invoque: Infinity, phase: 1 });
      for (let i = 0; i < 300 && nu.vermines.length; i++) { tickNuit(nu, 0.1); if (nu.vermines[0] && nu.vermines[0].pv < 20) touche_ = true; }
      if (!nu.vermines.length && nu.fuites === 0) touche_ = true;
    }
    expect(touche_, id).toBe(touche);
  }
});
it('achat/vente/amélioration : bourse jamais négative, revente ≤ payé', () => {
  const nu = nouvelleNuit(1, 1); const b = { patates: 5000 };
  expect(poserTour(nu, b, 0, 'poule')).toBe(true); expect(poserTour(nu, b, 0, 'poule')).toBe(false);
  expect(poserTour(nu, { patates: 1 }, 1, 'poule')).toBe(false);
  for (let i = 0; i < 5; i++) ameliorerTour(nu, b, 0);
  expect(b.patates).toBeGreaterThanOrEqual(0); expect(nu.tours[0]!.niveau).toBeLessThanOrEqual(NUIT.niveauMax);
  const paye = nu.tours[0]!.paye; const rendu = vendreTour(nu, b, 0);
  expect(rendu).toBeLessThanOrEqual(paye); expect(poserTour(nu, b, 99, 'poule')).toBe(false); expect(poserTour(nu, b, -1, 'poule')).toBe(false);
  expect(defenseDe(nu)[0]).toBeNull();
});
it('équilibrage (indicatif) : 4 poules + 2 arroseurs, PPS 10 : nuits 1-10', () => {
  const r: string[] = [];
  for (let n = 1; n <= 10; n++) { const nu = sans(n, ['poule', 'poule', 'poule', 'poule', 'arroseur', 'arroseur'], 10 * n * n); r.push(`n${n}:${nu.fuites === 0 ? 'V' : 'D(' + nu.fuites + ')'}`); }
  console.log(r.join(' '));
});
it('équilibrage joueur raisonnable : budget = 4 min de PPS, achat glouton + améliorations', () => {
  const ordre = ['arroseur', 'poule', 'epouvantail', 'poule', 'arroseur', 'piege', 'poule', 'arroseur'] as const;
  const r: string[] = [];
  [[1, 5], [2, 30], [3, 100], [4, 400], [5, 1500], [6, 5000], [10, 20000]].forEach(([n, pps]) => {
    const nu = nouvelleNuit(n, pps); const b = { patates: pps * 900 };
    ordre.forEach((id, i) => poserTour(nu, b, i, id as any));
    for (let k = 0; k < 40; k++) for (let i = 0; i < 8; i++) ameliorerTour(nu, b, i);
    const pose = nu.tours.filter(Boolean).length; jouer(nu);
    r.push(`n${n}/PPS${pps}: ${pose} tours ${nu.fuites === 0 ? 'VICTOIRE' : 'défaite(' + nu.fuites + ' fuites)'}`);
  });
  console.log(r.join('\n'));
});
