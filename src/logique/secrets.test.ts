import { describe, expect, it } from 'vitest';
import { etatInitial, verifierSucces } from './economie';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';

const SECRETS = ['SUC-45', 'SUC-46', 'SUC-47', 'SUC-48', 'SUC-49', 'SUC-50', 'SUC-51', 'SUC-52', 'SUC-53', 'SUC-54'];

describe('succès secrets des nouveautés (T299, GDD §33.2)', () => {
  it('aucun au départ, chacun obtenu par sa mécanique', () => {
    const e = etatInitial(0, () => 0);
    verifierSucces(e);
    expect(e.succes.filter((s) => SECRETS.includes(s))).toEqual([]);
    e.saisonsJouees = 3; e.nuits = 5;
    e.combo = { n: 25, t: 0 };
    e.auto.producteurs = true; e.auto.ameliorations = true;
    e.deco = e.deco.map(() => 'ORN-01') as typeof e.deco;
    e.mods = ['MOD-01', 'MOD-02', 'MOD-03'] as typeof e.mods;
    e.journal = Array.from({ length: 50 }, () => ({ t: 0, d: '', c: 'nuit' as const, k: '', v: 1 }));
    e.rush.semaines = 1;
    e.contrats = 20;
    e.voies = { 'VOI-01': 1, 'VOI-02': 1, 'VOI-03': 1 } as typeof e.voies;
    e.defisFaits = { 'DEF-01': 1, 'DEF-02': 1, 'DEF-03': 1, 'DEF-04': 1 };
    verifierSucces(e);
    expect(SECRETS.filter((s) => !e.succes.includes(s as never))).toEqual([]);
  });
  it('un seuil manqué ne débloque pas', () => {
    const e = etatInitial(0, () => 0);
    e.combo = { n: 24, t: 0 }; e.contrats = 19; e.journal = []; e.auto.producteurs = true;
    verifierSucces(e);
    for (const s of ['SUC-46', 'SUC-47', 'SUC-52']) expect(e.succes).not.toContain(s);
  });
  it('indices dans l\'Aide, FR et EN', () => {
    for (const L of [FR, EN]) {
      const sec = L.aide.find(([t]) => /secret/i.test(t));
      expect(sec?.[1].split(' · ')).toHaveLength(10);
    }
  });
});
