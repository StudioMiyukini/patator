import { describe, expect, it } from 'vitest';
import { EVENEMENTS, VERMINES, evenementDe, vagues } from '../donnees/nuit';
import { QUETES } from '../donnees/quetes';
import { SUCCES, mesureSucces } from '../donnees/contenu';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';
import { etatInitial } from './economie';
import { finirNuit, nouvelleNuit, tickNuit } from './nuit';
import { mesurer } from './quetes';

describe('T258 nuits-événements', () => {
  it('Corbeaux aux nuits 4, 9, 14 ; Lune rouge aux nuits 7, 12 ; nuits 1-3, 5, 10 normales', () => {
    expect([1, 2, 3, 5, 6, 8, 10].map(evenementDe)).toEqual([null, null, null, null, null, null, null]);
    expect([4, 9, 14].map(evenementDe)).toEqual(['corbeaux', 'corbeaux', 'corbeaux']);
    expect([7, 12].map(evenementDe)).toEqual(['lune-rouge', 'lune-rouge']);
    expect(nouvelleNuit(7, 10).evenement).toBe('lune-rouge');
    expect(nouvelleNuit(6, 10).evenement).toBeNull();
  });
  it('chaque événement a son boss en vague 10, jamais le Mildiou-roi', () => {
    for (const n of [4, 7, 9]) {
      const ev = evenementDe(n)!;
      const v10 = vagues(n).at(-1)!.map((g) => g.v);
      expect(v10).toContain(EVENEMENTS[ev].boss);
      expect(v10).not.toContain('mildiou');
      expect(VERMINES[EVENEMENTS[ev].boss].boss).toBe(true);
    }
    expect(EVENEMENTS['lune-rouge'].boss).not.toBe(EVENEMENTS.corbeaux.boss);
  });
  it('Nuit des corbeaux : plus de corbeaux, moins de doryphores', () => {
    const compte = (n: number, v: string, ev: ReturnType<typeof evenementDe>) =>
      vagues(n, ev).flat().filter((g) => g.v === v).reduce((s, g) => s + g.nb, 0);
    expect(compte(4, 'corbeau', 'corbeaux')).toBeGreaterThan(2 * compte(4, 'corbeau', null));
    expect(compte(4, 'doryphore', 'corbeaux')).toBeLessThan(compte(4, 'doryphore', null));
  });
  it('Lune rouge : vermines plus robustes et butin doublé', () => {
    const pv = (ev: boolean) => {
      const nu = nouvelleNuit(7, 10);
      if (!ev) nu.evenement = null;
      tickNuit(nu, nu.file[0].t + 0.01);
      return nu.vermines[0].pvMax;
    };
    expect(pv(true)).toBeGreaterThan(pv(false));
    const nu = nouvelleNuit(7, 10);
    nu.butin = 10;
    const sans = { ...nu, evenement: null };
    expect(finirNuit(nu, 0, 10).gain).toBe(2 * finirNuit(sans, 0, 10).gain);
  });
  it('textes FR/EN des événements et des boss', () => {
    for (const L of [FR, EN]) for (const ev of Object.keys(EVENEMENTS)) { expect(L.evenement[ev as keyof typeof EVENEMENTS].length).toBeGreaterThan(0); expect(L.evenementTitre[ev as keyof typeof EVENEMENTS].length).toBeGreaterThan(0); }
  });
});

describe('T258 succès cachés et quêtes de fin', () => {
  it('SUC-27..36 cachés, avec textes FR/EN et icône', () => {
    const v4 = SUCCES.filter((s) => Number(s.id.slice(4)) >= 27 && Number(s.id.slice(4)) <= 36);
    expect(v4.map((s) => s.id)).toEqual(Array.from({ length: 10 }, (_, i) => `SUC-${27 + i}`));
    for (const s of v4) {
      expect(s.cache).toBe(true);
      expect(s.icone).toMatch(/^ui\/succes-rare-0\d\.png$/);
      expect(FR.SUC[s.id][0].length).toBeGreaterThan(0);
      expect(EN.SUC[s.id][1].length).toBeGreaterThan(0);
    }
  });
  it('mesures nouvelles : gastons et album complet', () => {
    const e = etatInitial(0, () => 0.5);
    e.gastons = 4; e.varietes = ['soleil']; e.rares = ['rare-01', 'rare-02'];
    expect(mesureSucces(e, 'gastons')).toBe(4);
    expect(mesureSucces(e, 'album')).toBe(3);
  });
  it('QUE-16..21 : 2 par PNJ, après les 15 premières, mesures lisibles', () => {
    const fin = QUETES.slice(15);
    expect(fin.map((q) => q.id)).toEqual(['QUE-16', 'QUE-17', 'QUE-18', 'QUE-19', 'QUE-20', 'QUE-21']);
    const e = etatInitial(0, () => 0.5);
    e.rares = ['rare-01']; e.bossTues = 2;
    expect(mesurer(e, 'rares')).toBe(1);
    expect(mesurer(e, 'bossTues')).toBe(2);
    for (const q of fin) expect(q.recompense.eqp).toBeUndefined();
  });
});
