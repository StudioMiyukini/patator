import { describe, expect, it } from 'vitest';
import { MUT_IDS, multMut, NUIT, TOU_IDS, TOURS } from '../donnees/nuit';
import { etatInitial } from './economie';
import { finirNuit, nouvelleNuit, soutienDe, tickNuit, type Defense } from './nuit';
import { deserialiser, serialiser } from './sauvegarde';

const ruche1: Defense = [null, { id: 'ruche', niveau: 1, paye: 100 }, { id: 'poule', niveau: 1, paye: 120 }];

describe('T279 défense approfondie (GDD §26)', () => {
  it('5 tours à id de fiche ; la ruche (soutien) ne tire jamais', () => {
    expect(Object.values(TOU_IDS)).toEqual(['TOU-01', 'TOU-02', 'TOU-03', 'TOU-04', 'TOU-05']);
    expect(TOURS.epouvantail.ralenti).toBeGreaterThan(0);
    expect(TOURS.arroseur.zone).toBe(true);
    const n = nouvelleNuit(1, 10, [null, { id: 'ruche', niveau: 1, paye: 100 }]);
    for (let i = 0; i < 300; i++) tickNuit(n, 0.1);
    expect(n.tours[1]?.tir).toBeUndefined();
  });
  it('soutien : +35 % de cadence à portée (+10 %/niveau), pas sur soi, pas hors portée', () => {
    const n = nouvelleNuit(1, 10, ruche1);
    expect(soutienDe(n, 2)).toBeCloseTo(0.35);
    expect(soutienDe(n, 0)).toBeCloseTo(0.35);
    expect(soutienDe(n, 1)).toBe(0);
    expect(soutienDe(n, 3)).toBe(0);
    n.tours[1]!.niveau = 3;
    expect(soutienDe(n, 2)).toBeCloseTo(0.35 + 2 * NUIT.soutienParNiveau);
    expect(soutienDe(nouvelleNuit(1, 10, [null, null, { id: 'poule', niveau: 1, paye: 1 }]), 2)).toBe(0);
  });
  it('soutien : la tour soutenue tire plus souvent', () => {
    const tirs = (def: Defense) => {
      const n = nouvelleNuit(3, 10, def);
      let k = 0; let dernier = -1;
      for (let i = 0; i < 1200 && !n.finie; i++) {
        tickNuit(n, 0.05);
        const t = n.tours[2]?.tir?.t;
        if (t !== undefined && t !== dernier) { k++; dernier = t; }
      }
      return k;
    };
    expect(tirs(ruche1)).toBeGreaterThan(tirs([null, null, ruche1[2]]));
  });
  it('mutateurs : cumulables, ordre canonique, effets PV, vitesse, butin', () => {
    expect(nouvelleNuit(1, 10, [], 0, ['MUT-03', 'MUT-01', 'X' as never]).mutateurs).toEqual(['MUT-01', 'MUT-03']);
    expect(multMut([], 'butin')).toBe(1);
    expect(multMut(MUT_IDS, 'butin')).toBeCloseTo(1.5 * 1.4 * 1.3);
    const a = nouvelleNuit(2, 10);
    const b = nouvelleNuit(2, 10, [], 0, ['MUT-01', 'MUT-03']);
    for (const n of [a, b]) tickNuit(n, NUIT.debutS + 0.5);
    expect(b.vermines[0].pvMax / a.vermines[0].pvMax).toBeCloseTo(1.3, 1);
    tickNuit(a, 0.5); tickNuit(b, 0.5);
    expect(b.vermines[0].d / a.vermines[0].d).toBeCloseTo(1.2, 1);
    const g0 = finirNuit({ ...a, butin: 10 }, 0, 10).gain;
    expect(finirNuit({ ...b, butin: 10 }, 0, 10).gain).toBeCloseTo(g0 * 1.5 * 1.3);
  });
  it('brouillard : cadence des tours ×0,8, la nuit reste gagnable', () => {
    expect(multMut(['MUT-02'], 'cadence')).toBeCloseTo(0.8);
    const P = { id: 'poule' as const, niveau: 1, paye: 1 };
    const n = nouvelleNuit(1, 10, [P, P, P, P], 0, ['MUT-02']);
    while (!n.finie) tickNuit(n, 0.05);
    expect(n.fuites).toBeLessThanOrEqual(NUIT.fuitesTolerees);
  });
  it('sauvegarde : la ruche est acceptée dans la défense', () => {
    const e = etatInitial(0);
    e.defense = [{ id: 'ruche', niveau: 2, paye: 200 }];
    expect(deserialiser(serialiser(e), 0).defense[0]?.id).toBe('ruche');
  });
});
