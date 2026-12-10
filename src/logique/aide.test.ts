import { describe, expect, it } from 'vitest';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';
import { NOUVEAUTES, etatInitial } from './economie';
import { deserialiser, serialiser } from './sauvegarde';

describe('T273 découvrabilité', () => {
  it('nouveautés de la vague 5-6 annoncées, textes FR/EN pour chacune', () => {
    for (const k of ['defis', 'puree', 'synergies', 'voies', 'maitrises'] as const) expect(NOUVEAUTES).toContain(k);
    for (const k of NOUVEAUTES) {
      expect(FR.nouveau[k].length).toBeGreaterThan(10);
      expect(EN.nouveau[k].length).toBeGreaterThan(10);
    }
  });
  it('page Aide : mêmes sections en FR et EN, couvrant toutes les mécaniques', () => {
    expect(FR.aide.length).toBe(EN.aide.length);
    expect(FR.aide.length).toBeGreaterThanOrEqual(10);
    const tout = FR.aide.map(([t, d]) => `${t} ${d}`).join(' ').toLowerCase();
    for (const mot of ['synergie', 'voie', 'défi', 'infini', 'purée', 'contrat', 'maîtrise', 'événement', 'nuit', 'quête']) expect(tout).toContain(mot);
  });
  it('les nouveautés vues sont sauvegardées (liste blanche)', () => {
    const e = etatInitial(0);
    e.vus = ['defis', 'maitrises'];
    expect(deserialiser(serialiser(e), 0).vus).toEqual(['defis', 'maitrises']);
  });
});
