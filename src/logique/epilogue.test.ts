import { describe, expect, it } from 'vitest';
import { TRO_IDS } from '../donnees/vague5';
import { appliquerNuit, etatInitial, ppsBase, puissanceClic } from './economie';
import { HYBRIDE_IDS } from './croisement';
import { epilogue, ngPlusPossible, nouvellePartiePlus, tropheesDisponibles } from './epilogue';
import { deserialiser, serialiser } from './sauvegarde';

const finie = () => {
  const e = etatInitial(0);
  e.nuits = 10; e.finVue = true;
  e.succes = ['SUC-01', 'SUC-05'];
  e.reglages.langue = 'en'; e.reglages.texte = 1.15;
  e.patates = 1e9; e.graines = 50; e.objets['OBJ-01'] = 40; e.voies['VOI-02'] = 2;
  return e;
};

describe('T287 épilogue et Nouvelle partie+ (GDD §28.3)', () => {
  it('épilogue composé selon la partie', () => {
    const e = finie();
    expect(epilogue(e)).toEqual(['ouverture', 'nuits', 'VOI-02', 'fermeture']);
    e.nuits = 3; e.terroirs = 1; e.ngPlus = 2; e.voies['VOI-02'] = 0;
    expect(epilogue(e)).toEqual(['ouverture', 'village', 'terroir', 'ngplus', 'fermeture']);
  });
  it('NG+ seulement après la fin ; nouvelle ferme ; gardés : réglages, succès, NG+, trophées', () => {
    const a = etatInitial(0);
    expect(ngPlusPossible(a)).toBe(false);
    expect(nouvellePartiePlus(a, 'TRO-01', 0)).toBeNull();
    const e = finie();
    const n = nouvellePartiePlus(e, 'TRO-01', 0)!;
    expect(n).toMatchObject({ ngPlus: 1, trophees: ['TRO-01'], patates: 0, graines: 0, nuits: 0, finVue: false, succes: ['SUC-01', 'SUC-05'] });
    expect(n.reglages).toMatchObject({ langue: 'en', texte: 1.15 });
    expect(n.objets['OBJ-01']).toBe(0);
    expect(tropheesDisponibles(n)).toHaveLength(TRO_IDS.length - 1);
    n.nuits = 10; n.finVue = true;
    expect(nouvellePartiePlus(n, 'TRO-01', 0)).toBeNull();
    const m = nouvellePartiePlus(n, 'TRO-04', 0)!;
    expect(m.trophees).toEqual(['TRO-01', 'TRO-04']);
    expect(m.varietes).toEqual(HYBRIDE_IDS);
  });
  it('effets des trophées : production ×1,5, clic ×2, 10 graines, butin ×1,5', () => {
    const e = etatInitial(0);
    e.objets['OBJ-01'] = 10;
    const p = ppsBase(e); const c = puissanceClic(e);
    e.trophees = ['TRO-01', 'TRO-02'];
    expect(ppsBase(e) / p).toBeCloseTo(1.5);
    expect(puissanceClic(e) / c).toBeCloseTo(2);
    const n = nouvellePartiePlus(finie(), 'TRO-03', 0)!;
    expect(n.graines).toBe(10);
    const b = etatInitial(0);
    const bilan = { victoire: false, vol: 0, gain: 100, graines: 0 };
    appliquerNuit(b, bilan, () => 0.99);
    const g0 = b.patates;
    b.trophees = ['TRO-05'];
    appliquerNuit(b, bilan, () => 0.99);
    expect(b.patates - g0).toBeCloseTo(g0 * 1.5);
  });
  it('sauvegarde : trophées en liste blanche, NG+ borné', () => {
    const n = nouvellePartiePlus(finie(), 'TRO-02', 0)!;
    expect(deserialiser(serialiser(n), 0)).toMatchObject({ ngPlus: 1, trophees: ['TRO-02'] });
    const t = JSON.parse(serialiser(n));
    t.trophees = ['TRO-02', 'TRO-02', 'TRO-77', 3]; t.ngPlus = -4;
    expect(deserialiser(JSON.stringify(t), 0)).toMatchObject({ ngPlus: 0, trophees: ['TRO-02'] });
  });
});
