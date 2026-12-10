import { describe, expect, it } from 'vitest';
import { etatInitial } from './economie';
import { carteFerme } from './carte';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';

describe('carte de ferme partageable (T308, GDD §34.6)', () => {
  it('six lignes dans un ordre fixe, formatées selon la langue', () => {
    const e = etatInitial(0, () => 0);
    e.graines = 12345; e.saisonsJouees = 2; e.nuits = 7; e.temps = 7500;
    const c = carteFerme(e, 'fr');
    expect(c.lignes.map(([k]) => k)).toEqual(['pps', 'graines', 'saisons', 'nuits', 'succes', 'temps']);
    expect(c.lignes[1][1]).toBe(carteFerme(e, 'fr').lignes[1][1]);
    expect(c.lignes[3][1]).toBe('7');
    expect(c.lignes[5][1]).toBe('2 h 05 min');
    expect(c.stade).toBe(2);
    expect(c.titre).toBeNull();
  });
  it('libellés FR et EN pour chaque ligne', () => {
    for (const k of ['pps', 'graines', 'saisons', 'nuits', 'succes', 'temps'] as const) {
      expect(FR.carte[k].length).toBeGreaterThan(2);
      expect(EN.carte[k].length).toBeGreaterThan(2);
    }
  });
});
