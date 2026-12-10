import { describe, expect, it } from 'vitest';
import { MARCHE } from '../donnees/contenu';
import { appliquerMarche, etatInitial, marcheDisponible, pps } from './economie';
import { PartieMarche, precision } from './marche';
import { deserialiser, serialiser } from './sauvegarde';

describe('MJ-05 Marché aux enchères', () => {
  it('précision : exacte = 1, écart linéaire, jamais négative', () => {
    expect(precision(20, 20)).toBe(1);
    expect(precision(20, 15)).toBeCloseTo(0.75);
    expect(precision(20, 25)).toBeCloseTo(0.75);
    expect(precision(10, 40)).toBe(0);
  });

  it('5 lots tirés dans les bornes, une estimation par lot, puis fin', () => {
    const p = new PartieMarche(() => 0.5);
    expect(p.lots).toHaveLength(MARCHE.lots);
    for (const n of p.lots) expect(n).toBeGreaterThanOrEqual(MARCHE.min);
    for (const n of p.lots) expect(n).toBeLessThanOrEqual(MARCHE.max);
    for (let i = 0; i < MARCHE.lots; i++) {
      expect(p.fini).toBe(false);
      p.estimer(p.lots[p.index]);
    }
    expect(p.fini).toBe(true);
    expect(p.score).toBeCloseTo(MARCHE.lots);
    p.estimer(3); // ignoré après la fin
    expect(p.precisions).toHaveLength(MARCHE.lots);
  });

  it('estimations bornées et entières', () => {
    const p = new PartieMarche(() => 0);
    p.estimer(-50);
    expect(p.estimations[0]).toBe(0);
    p.estimer(1e9);
    expect(p.estimations[1]).toBe(MARCHE.max * 2);
    p.estimer(Number.NaN);
    expect(p.estimations[2]).toBe(0);
  });

  it('débloqué au premier OBJ-02, gain = PPS × gainS × multMax × score/lots, puis recharge', () => {
    const e = etatInitial();
    expect(marcheDisponible(e)).toBe(false);
    e.objets['OBJ-02'] = 1;
    expect(marcheDisponible(e)).toBe(true);
    const v = pps(e);
    const avant = e.patates;
    const g = appliquerMarche(e, MARCHE.lots);
    expect(g).toBeCloseTo(v * MARCHE.gainS * MARCHE.multMax);
    expect(e.patates).toBeCloseTo(avant + g);
    expect(marcheDisponible(e)).toBe(false);
    expect(appliquerMarche(e, 5)).toBe(0);
    e.temps += MARCHE.rechargeS;
    expect(marcheDisponible(e)).toBe(true);
  });

  it('score hors bornes ramené dans [0, lots]', () => {
    const e = etatInitial();
    e.objets['OBJ-02'] = 1;
    expect(appliquerMarche(e, 99)).toBeCloseTo(pps(e) * MARCHE.gainS * MARCHE.multMax);
  });

  it('recharge sauvegardée et relue', () => {
    const e = etatInitial();
    e.marche = { prochain: 1234 };
    expect(deserialiser(serialiser(e))!.marche.prochain).toBe(1234);
  });
});
