import { describe, expect, it } from 'vitest';
import { etatInitial, nouvelleSaison, tick } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { HISTO, cadrer, echantillonner, histoSur, noterPrestige } from './histo';

describe('historique des statistiques (T293, GDD §30.2)', () => {
  it('un point par minute de jeu via tick', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-01'] = 3;
    for (let i = 0; i < 1810; i++) tick(e, 0.1, () => 0.99);
    expect(e.histo.length).toBe(4);
    expect(e.histo[1].t - e.histo[0].t).toBeCloseTo(60, 0);
    expect(e.histo[3].p).toBeGreaterThan(0);
  });
  it('borné : au-delà de max, un point sur deux, pas doublé ensuite', () => {
    const e = { temps: 0, histo: [] as { t: number; p: number }[], histoPrestiges: [] };
    for (let k = 0; k < 2000; k++) { e.temps = k * 60; echantillonner(e, () => k); }
    expect(e.histo.length).toBeLessThanOrEqual(HISTO.max);
    expect(e.histo[e.histo.length - 1].t).toBeGreaterThan(1990 * 60 - 1000);
    expect(e.histo[1].t - e.histo[0].t).toBeGreaterThan(60);
  });
  it('prestige noté (temps, graines), 100 au plus', () => {
    const e = etatInitial(0, () => 0);
    e.cumul = 4e12; e.temps = 500;
    const g = nouvelleSaison(e);
    expect(e.histoPrestiges).toEqual([{ t: 500, g }]);
    for (let i = 0; i < 150; i++) noterPrestige(e, 1);
    expect(e.histoPrestiges.length).toBe(HISTO.maxPrestiges);
  });
  it('sauvegarde relue et nettoyée', () => {
    const e = etatInitial(0, () => 0);
    e.temps = 1000; e.histo = [{ t: 0, p: 1 }, { t: 60, p: 5 }]; e.histoPrestiges = [{ t: 900, g: 3 }];
    const r = deserialiser(serialiser(e), 0);
    expect([r.histo, r.histoPrestiges]).toEqual([e.histo, e.histoPrestiges]);
    expect(histoSur([{ t: 1, p: -1 }, { t: 'x', p: 1 }, null, { t: 5e9, p: 2 }], 100)).toEqual([{ t: 100, p: 2 }]);
  });
  it('cadrer : échelle log, dans le cadre', () => {
    const c = cadrer([{ t: 0, p: 1 }, { t: 10, p: 100 }], 100, 50, 5);
    expect(c[0]).toEqual({ x: 5, y: 45 });
    expect(c[1]).toEqual({ x: 95, y: 5 });
    expect(cadrer([], 1, 1)).toEqual([]);
  });
});
