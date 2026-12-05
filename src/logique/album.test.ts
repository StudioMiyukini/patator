import { describe, expect, it } from 'vitest';
import { ALBUM, HYBRIDES, RARES } from '../donnees/contenu';
import { EN } from '../donnees/lang-en';
import { FR } from '../donnees/lang-fr';
import { appliquerNuit, etatInitial, pps } from './economie';
import { gagnerRare, multAlbum, pagesAlbum, rareMarche } from './album';
import { deserialiser, serialiser } from './sauvegarde';

const TOUS_H = Object.keys(HYBRIDES) as (keyof typeof HYBRIDES)[];

describe('album de 24 variétés (T236, GDD §22.2)', () => {
  it('12 rares nommées en FR et EN ; 4 pages de 6', () => {
    expect(RARES).toHaveLength(12);
    for (const r of RARES) { expect(FR.RARES[r].length).toBeGreaterThan(0); expect(EN.RARES[r].length).toBeGreaterThan(0); }
    expect(ALBUM.pages).toHaveLength(5);
    expect(ALBUM.pages.flat()).toHaveLength(32);
  });

  it('pages complètes : +3 % de production chacune', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-01'] = 10;
    const p0 = pps(e);
    expect(pagesAlbum(e)).toBe(0);
    e.varietes = TOUS_H.slice(0, 6);
    expect(pagesAlbum(e)).toBe(1);
    e.rares = [...RARES];
    expect(pagesAlbum(e)).toBe(3);
    expect(multAlbum(e)).toBeCloseTo(1 + 3 * ALBUM.bonusPage);
    // pps inclut aussi +1 %/hybride (croisement)
    expect(pps(e)).toBeCloseTo(p0 * 1.06 * (1 + 3 * ALBUM.bonusPage));
  });

  it('gagner une rare : jamais un doublon, null quand tout est trouvé', () => {
    const e = etatInitial(0, () => 0);
    const vues = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const r = gagnerRare(e, () => 0.99);
      expect(r).not.toBeNull();
      vues.add(r!);
    }
    expect(vues.size).toBe(12);
    expect(gagnerRare(e, () => 0.5)).toBeNull();
  });

  it('marché : une rare si la précision moyenne atteint 80 %', () => {
    const e = etatInitial(0, () => 0);
    expect(rareMarche(e, 3.9, () => 0)).toBeNull();
    expect(rareMarche(e, 4, () => 0)).toBe(RARES[0]);
    expect(e.rares).toEqual([RARES[0]]);
  });

  it('nuit gagnée avec un boss vaincu : une rare', () => {
    const e = etatInitial(0, () => 0);
    appliquerNuit(e, { victoire: true, vol: 0, gain: 0, graines: 0 });
    expect(e.rares).toHaveLength(0);
    appliquerNuit(e, { victoire: true, vol: 0, gain: 0, graines: 1 }, () => 0);
    expect(e.rares).toEqual([RARES[0]]);
  });

  it('sauvegarde : rares en liste blanche, sans doublon', () => {
    const e = etatInitial(0, () => 0);
    e.rares = [RARES[2], RARES[5]];
    expect(deserialiser(serialiser(e), 0).rares).toEqual([RARES[2], RARES[5]]);
    expect(deserialiser(JSON.stringify({ v: 1, rares: [RARES[1], RARES[1], 'faux', 7] }), 0).rares).toEqual([RARES[1]]);
  });
});
