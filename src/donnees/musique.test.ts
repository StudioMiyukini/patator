import { describe, expect, it } from 'vitest';
import { MUSIQUES, evenements, frequence } from './musique';

describe('musiques originales MUS-01 / MUS-02 (T237)', () => {
  it('fréquences : La4 = 440 Hz, octaves justes', () => {
    expect(frequence('A4')).toBeCloseTo(440);
    expect(frequence('A5')).toBeCloseTo(880);
    expect(frequence('C4')).toBeCloseTo(261.63, 1);
    expect(frequence('F#3')).toBeCloseTo(185, 0);
    expect(frequence('Bb2')).toBeCloseTo(116.54, 1);
  });

  for (const id of ['potager', 'nuit', 'defi'] as const) {
    it(`${id} : boucle de 20 à 60 s, chaque voie remplit exactement la boucle`, () => {
      const m = MUSIQUES[id];
      const temps = 60 / m.tempo;
      const duree = m.mesures * 4 * temps;
      expect(duree).toBeGreaterThanOrEqual(20);
      expect(duree).toBeLessThanOrEqual(60);
      for (const v of m.voies) {
        const battues = v.notes.reduce((a, [, b]) => a + b, 0);
        expect(battues, `${id}/${v.nom}`).toBe(m.mesures * 4);
      }
      const ev = evenements(m);
      expect(ev.length).toBeGreaterThan(20);
      for (const e of ev) {
        expect(e.t).toBeGreaterThanOrEqual(0);
        expect(e.t + e.d).toBeLessThanOrEqual(duree + 1e-9);
        expect(e.f).toBeGreaterThan(40);
        expect(e.f).toBeLessThan(2000);
      }
    });
  }

  it('la nuit est plus lente et plus grave que le potager', () => {
    const moy = (id: 'potager' | 'nuit') => { const ev = evenements(MUSIQUES[id]); return ev.reduce((a, e) => a + e.f, 0) / ev.length; };
    expect(MUSIQUES.nuit.tempo).toBeLessThan(MUSIQUES.potager.tempo);
    expect(moy('nuit')).toBeLessThan(moy('potager'));
  });
});
