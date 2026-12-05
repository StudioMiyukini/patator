import { describe, it, expect } from 'vitest';
import { regrouper } from '../src/logique/regroupement';

const ic = (n: number, prio: number[] = []) => Array.from({ length: n }, (_, i) => ({ id: `b${i}`, prio: prio.includes(i) }));

describe('T311 regroupement des icônes', () => {
  it('peu d’icônes : tout est montré, pas de bouton de repli', () => {
    expect(regrouper(ic(5), true)).toEqual({ montres: ['b0', 'b1', 'b2', 'b3', 'b4'], caches: 0, repliable: false });
  });
  it('replié : les 4 premières restent, le reste est compté', () => {
    const r = regrouper(ic(9), true);
    expect(r.montres).toEqual(['b0', 'b1', 'b2', 'b3']);
    expect(r.caches).toBe(5);
    expect(r.repliable).toBe(true);
  });
  it('déplié : tout est montré mais le repli reste proposé', () => {
    const r = regrouper(ic(9), false);
    expect(r.montres).toHaveLength(9);
    expect(r.repliable).toBe(true);
    expect(r.caches).toBe(5);
  });
  it('les icônes prioritaires ne sont jamais cachées et gardent l’ordre', () => {
    const r = regrouper(ic(10, [7, 9]), true);
    expect(r.montres).toEqual(['b0', 'b1', 'b7', 'b9']);
    expect(r.caches).toBe(6);
    const r2 = regrouper(ic(10, [5, 6, 7, 8, 9]), true);
    expect(r2.montres).toEqual(['b5', 'b6', 'b7', 'b8', 'b9']);
  });
});
