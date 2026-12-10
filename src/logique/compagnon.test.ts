import { describe, expect, it } from 'vitest';
import { etatInitial, ppsBase, puissanceClic } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { COMPAGNON, multCompagnon, stadeCompagnon, traitCompagnon } from './compagnon';

describe('compagnon de ferme (T298, GDD §33.1)', () => {
  it('stades : germe, pousse (1 saison ou 3 nuits), grand (3 saisons et 5 nuits ou 25 succès)', () => {
    const e = etatInitial(0, () => 0);
    expect(stadeCompagnon(e)).toBe(1);
    e.nuits = 3; expect(stadeCompagnon(e)).toBe(2);
    e.nuits = 0; e.saisonsJouees = 1; expect(stadeCompagnon(e)).toBe(2);
    e.saisonsJouees = 3; expect(stadeCompagnon(e)).toBe(2);
    e.nuits = 5; expect(stadeCompagnon(e)).toBe(3);
    e.nuits = 0; e.succes = Array(25).fill('SUC-01') as typeof e.succes; expect(stadeCompagnon(e)).toBe(3);
  });
  it('caractère : jardinier, cliqueur, gardien', () => {
    const e = etatInitial(0, () => 0);
    expect(traitCompagnon(e)).toBe('jardinier');
    e.clics = 1000; expect(traitCompagnon(e)).toBe('cliqueur');
    e.nuits = 5; expect(traitCompagnon(e)).toBe('gardien');
    e.clics = 1001; expect(traitCompagnon(e)).toBe('cliqueur');
  });
  it('bonus léger sur PPS et clic selon le stade', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-01'] = 10;
    const p1 = ppsBase(e), c1 = puissanceClic(e);
    expect(multCompagnon(e)).toBe(1);
    e.nuits = 3;
    expect(ppsBase(e) / p1).toBeCloseTo(COMPAGNON.mult[2], 9);
    expect(puissanceClic(e) / c1).toBeCloseTo(COMPAGNON.mult[2], 9);
    expect(COMPAGNON.mult[3]).toBeLessThanOrEqual(1.05);
  });
  it('rien en sauvegarde : le stade se recalcule après import', () => {
    const e = etatInitial(0, () => 0);
    e.nuits = 3;
    const r = deserialiser(serialiser(e), 0)!;
    expect(stadeCompagnon(r)).toBe(2);
    expect(serialiser(e)).not.toContain('compagnon');
  });
});
