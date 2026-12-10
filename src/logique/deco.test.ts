import { describe, expect, it } from 'vitest';
import { DECO_EMPLACEMENTS, ORN_IDS } from '../donnees/deco';
import { etatInitial } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { decoSur, ornementDebloque, ornementsDebloques, placerOrnement } from './deco';

describe('décoration de la ferme (T291, GDD §29.5)', () => {
  it('rien au départ ; débloqués par succès, terroir et récompenses du boss-rush', () => {
    const e = etatInitial(0, () => 0);
    expect(ornementsDebloques(e)).toEqual([]);
    expect(e.deco).toEqual(DECO_EMPLACEMENTS.map(() => null));
    e.succes = Array.from({ length: 10 }, (_, i) => `SUC-${String(i + 1).padStart(2, '0')}`) as typeof e.succes;
    expect(ornementDebloque(e, 'ORN-01')).toBe(true);
    expect(ornementDebloque(e, 'ORN-02')).toBe(false);
    e.terroirs = 1;
    e.rush.recompenses = ['BRU-02'];
    expect(ornementsDebloques(e)).toEqual(['ORN-01', 'ORN-06', 'ORN-08']);
  });
  it('placer : seulement débloqué, un seul exemplaire (déplacé), retirer avec null, emplacement borné', () => {
    const e = etatInitial(0, () => 0);
    expect(placerOrnement(e, 0, 'ORN-08')).toBe(false);
    e.terroirs = 1;
    expect(placerOrnement(e, 0, 'ORN-08')).toBe(true);
    expect(placerOrnement(e, 2, 'ORN-08')).toBe(true);
    expect(e.deco).toEqual([null, null, 'ORN-08', null]);
    expect(placerOrnement(e, 2, null)).toBe(true);
    expect(e.deco.every((x) => x === null)).toBe(true);
    expect(placerOrnement(e, 9, 'ORN-08')).toBe(false);
    expect(placerOrnement(e, -1, null)).toBe(false);
  });
  it('sauvegarde : relue, liste blanche, sans doublon, longueur fixe', () => {
    const e = etatInitial(0, () => 0);
    e.terroirs = 1;
    placerOrnement(e, 1, 'ORN-08');
    expect(deserialiser(serialiser(e), 0).deco).toEqual([null, 'ORN-08', null, null]);
    expect(decoSur(['ORN-01', 'HACK', 'ORN-01', 'ORN-02', 'ORN-03', 'ORN-04'])).toEqual(['ORN-01', null, null, 'ORN-02']);
    expect(decoSur('x')).toEqual([null, null, null, null]);
    expect(ORN_IDS).toHaveLength(8);
  });
});
