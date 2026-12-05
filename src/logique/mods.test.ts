import { describe, expect, it } from 'vitest';
import { PRODUCTEURS } from '../donnees/contenu';
import { acheter, acheterAmelioration, ameliorationsVisibles, etatInitial, grainesGagnables, nouvelleSaison, ppsBase, puissanceClic } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { bonusChoix, bonusMods, modsSur } from './mods';

const pret = () => {
  const e = etatInitial(0, () => 0);
  e.cumul = 4e12; e.patates = 1e6; e.temps = 1000;
  e.objets['OBJ-01'] = 10;
  return e;
};
describe('modificateurs de partie (T292, GDD §30.1)', () => {
  it('choisis au prestige : actifs la saison suivante, début noté, liste blanche', () => {
    const e = pret();
    expect(nouvelleSaison(e, null, ['MOD-02', 'MOD-01', 'HACK' as never, 'MOD-02'])).toBeGreaterThan(0);
    expect(e.mods).toEqual(['MOD-01', 'MOD-02']);
    expect(e.modsDebut).toBe(1000);
    e.cumul = 4e12;
    nouvelleSaison(e);
    expect(e.mods).toEqual([]);
  });
  it('MOD-01 / MOD-04 : clic ×0,5 / ×0 ; MOD-02 : production ×0,75', () => {
    const e = pret();
    const c0 = puissanceClic(e), p0 = ppsBase(e);
    e.mods = ['MOD-01'];
    expect(puissanceClic(e)).toBeCloseTo(c0 * 0.5);
    e.mods = ['MOD-04'];
    expect(puissanceClic(e)).toBe(0);
    e.mods = ['MOD-02'];
    expect(ppsBase(e)).toBeCloseTo(p0 * 0.75);
  });
  it('MOD-03 : producteurs 50 % plus chers', () => {
    const base = PRODUCTEURS[0].base;
    const e = pret();
    e.objets['OBJ-01'] = 0; e.patates = base * 1.4;
    e.mods = ['MOD-03'];
    expect(acheter(e, 'OBJ-01', 1)).toBe(0);
    e.patates = Math.ceil(base * 1.5);
    expect(acheter(e, 'OBJ-01', 1)).toBe(1);
  });
  it('MOD-05 : pas d\'amélioration', () => {
    const e = pret();
    e.patates = 1e12; e.clics = 1e4; e.cumul = 1e12;
    const a = ameliorationsVisibles(e)[0];
    expect(a).toBeDefined();
    e.mods = ['MOD-05'];
    expect(ameliorationsVisibles(e)).toEqual([]);
    expect(acheterAmelioration(e, a.id)).toBe(false);
  });
  it('bonus de graines : somme des mods ; MOD-06 perdu après 30 min de saison', () => {
    const e = pret();
    const g0 = grainesGagnables(e);
    e.mods = ['MOD-02', 'MOD-06']; e.modsDebut = 1000;
    expect(bonusMods(e)).toBeCloseTo(0.7);
    expect(grainesGagnables(e)).toBe(Math.floor(g0 * 1.7));
    e.temps = 1000 + 1801;
    expect(bonusMods(e)).toBeCloseTo(0.2);
    expect(bonusChoix(['MOD-01', 'MOD-02', 'MOD-03', 'MOD-04', 'MOD-05', 'MOD-06'])).toBeCloseTo(1.7);
  });
  it('sauvegarde : relue, liste blanche, début borné', () => {
    const e = pret();
    e.mods = ['MOD-03', 'MOD-05']; e.modsDebut = 500;
    const r = deserialiser(serialiser(e), 0);
    expect([r.mods, r.modsDebut]).toEqual([['MOD-03', 'MOD-05'], 500]);
    const s = deserialiser(JSON.stringify({ v: 1, temps: 10, mods: ['MOD-09', 'MOD-01', 3], modsDebut: 1e99 }), 0);
    expect(s.mods).toEqual(['MOD-01']);
    expect(s.modsDebut).toBeLessThanOrEqual(s.temps);
    expect(modsSur('x')).toEqual([]);
  });
});
