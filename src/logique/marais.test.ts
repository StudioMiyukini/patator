/**
@id patator.logique.marais.test
@do Vérifie les nuits des Marais brumeux (T289) : vermines propres, pression proche des nuits ordinaires, grenouille insensible au ralenti, bestiaire sauvegardé.
@role test
@layer domaine
*/
import { describe, expect, it } from 'vitest';
import { VERMINES, VERMINE_IDS, vagues, type VermineId } from '../donnees/nuit';
import { nouvelleNuit, poserTour, tickNuit } from './nuit';
import { etatInitial } from './economie';
import { deserialiser, serialiser } from './sauvegarde';

const pvTotal = (n: number, marais: boolean) => vagues(n, null, marais).flat().reduce((s, g) => s + VERMINES[g.v].pv * g.nb, 0);
const especes = (n: number, marais: boolean) => new Set(vagues(n, null, marais).flat().map((g) => g.v));

describe('Marais brumeux : nuits (T289, GDD §29.2)', () => {
  it('grenouilles et moustiques seulement au marais ; plus de corbeaux', () => {
    for (let n = 1; n <= 12; n++) {
      expect(especes(n, false).has('grenouille')).toBe(false);
      expect(especes(n, false).has('moustique')).toBe(false);
      expect(especes(n, true).has('corbeau')).toBe(false);
    }
    expect(especes(1, true).has('grenouille')).toBe(true);
    expect(especes(3, true).has('moustique')).toBe(true);
  });

  it('pression (PV totaux) à ±15 % des nuits ordinaires, nuits 1 à 15', () => {
    for (let n = 1; n <= 15; n++) {
      const r = pvTotal(n, true) / pvTotal(n, false);
      expect(r, `nuit ${n}`).toBeGreaterThan(0.85);
      expect(r, `nuit ${n}`).toBeLessThan(1.15);
    }
  });

  it('nouvelleNuit(…, marais) : la file contient les vermines du marais ; défaut inchangé', () => {
    const m = nouvelleNuit(4, 10, [], 0, [], true);
    expect(m.marais).toBe(true);
    expect(m.file.some((f) => f.v === 'grenouille')).toBe(true);
    expect(nouvelleNuit(4, 10).file.some((f) => f.v === 'grenouille' || f.v === 'moustique')).toBe(false);
  });

  it('épouvantail : ralentit le doryphore, pas la grenouille (bonds)', () => {
    const ralenti = (v: VermineId) => {
      const n = nouvelleNuit(1, 10);
      n.file = [{ v, t: 0 }];
      for (let e = 0; e < 8; e++) poserTour(n, { patates: 1e12 }, e, 'epouvantail');
      let lent = false;
      for (let i = 0; i < 200 && !lent; i++) { tickNuit(n, 0.05); lent = n.vermines.some((m) => n.t < m.ralentiFin); }
      return lent;
    };
    expect(ralenti('doryphore')).toBe(true);
    expect(ralenti('grenouille')).toBe(false);
  });

  it('bestiaire : les deux espèces existent, à 0 au départ, et passent la sauvegarde', () => {
    expect(VERMINE_IDS.slice(-2)).toEqual(['grenouille', 'moustique']);
    const e = etatInitial(0, () => 0);
    expect([e.bestiaire.grenouille, e.bestiaire.moustique]).toEqual([0, 0]);
    e.bestiaire.grenouille = 12; e.bestiaire.moustique = 3;
    const r = deserialiser(serialiser(e), 0);
    expect([r.bestiaire.grenouille, r.bestiaire.moustique]).toEqual([12, 3]);
  });
});
