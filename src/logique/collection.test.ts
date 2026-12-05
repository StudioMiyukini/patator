import { describe, expect, it } from 'vitest';
import { VERMINE_IDS } from '../donnees/nuit';
import { TIT_IDS } from '../donnees/vague5';
import { appliquerNuit, etatInitial } from './economie';
import { ficheDecouverte, ficheEtudiee, multButinBestiaire, porterTitre, titreActif, titresObtenus } from './collection';
import { finirNuit, nouvelleNuit, tickNuit } from './nuit';
import { deserialiser, serialiser } from './sauvegarde';

const bilan = (tues: Record<string, number>) => ({ victoire: true, vol: 0, gain: 100, graines: 0, tues });

describe('T281 bestiaire et titres (GDD §26.4)', () => {
  it('une nuit compte les tuées par espèce, reportées au bestiaire', () => {
    const P = { id: 'poule' as const, niveau: 3, paye: 1 };
    const n = nouvelleNuit(2, 10, [P, P, P, P, P, P, P, P]);
    while (!n.finie) tickNuit(n, 0.05);
    const r = finirNuit(n, 0, 10);
    expect(Object.values(r.tues ?? {}).reduce((s, x) => s + x, 0)).toBe(n.tues);
    const e = etatInitial(0);
    appliquerNuit(e, r, () => 0.99);
    expect(e.bestiaire.doryphore).toBe(r.tues?.doryphore);
  });
  it('fiches : découverte à 10 (boss 1), étudiée à 50 (boss 3) ; +3 % de butin par espèce étudiée', () => {
    const e = etatInitial(0);
    appliquerNuit(e, bilan({ doryphore: 9, mildiou: 1 }), () => 0.99);
    expect(ficheDecouverte(e, 'doryphore')).toBe(false);
    expect(ficheDecouverte(e, 'mildiou')).toBe(true);
    appliquerNuit(e, bilan({ doryphore: 41, mildiou: 2 }), () => 0.99);
    expect(ficheEtudiee(e, 'doryphore')).toBe(true);
    expect(ficheEtudiee(e, 'mildiou')).toBe(true);
    expect(multButinBestiaire(e)).toBeCloseTo(1.06);
    const p0 = e.patates;
    appliquerNuit(e, bilan({}), () => 0.99);
    expect(e.patates - p0).toBeCloseTo(100 * 1.06);
  });
  it('titres : obtenus par les défis, portés seulement si obtenus', () => {
    const e = etatInitial(0);
    expect(titresObtenus(e)).toEqual([]);
    expect(porterTitre(e, 'TIT-01')).toBe(false);
    e.defisFaits['DEF-01'] = 3;
    expect(titresObtenus(e)).toEqual(['TIT-01', 'TIT-02']);
    expect(porterTitre(e, 'TIT-02')).toBe(true);
    expect(titreActif(e)).toBe('TIT-02');
    e.classement = [{ score: 5, date: 'x' }];
    expect(titresObtenus(e)).toContain('TIT-05');
    e.defisFaits['DEF-03'] = 22;
    expect(titresObtenus(e)).toContain('TIT-06');
    expect(porterTitre(e, null)).toBe(true);
    expect(titreActif(e)).toBeNull();
    expect(TIT_IDS).toHaveLength(6);
  });
  it('sauvegarde : bestiaire borné en liste blanche, titre en liste blanche', () => {
    const e = etatInitial(0);
    e.bestiaire.rat = 12; e.titre = 'TIT-03'; e.defisFaits['DEF-02'] = 3;
    const f = deserialiser(serialiser(e), 0);
    expect(f.bestiaire.rat).toBe(12);
    expect(f.titre).toBe('TIT-03');
    const t = JSON.parse(serialiser(e));
    t.bestiaire = { rat: -3, dragon: 5, taupe: 1e20 }; t.titre = 'TIT-99';
    const g = deserialiser(JSON.stringify(t), 0);
    expect(Object.keys(g.bestiaire)).toEqual(VERMINE_IDS);
    expect(g.bestiaire.rat).toBe(0);
    expect(g.bestiaire.taupe).toBe(1e9);
    expect(g.titre).toBeNull();
    // recette #2445 : un titre non obtenu n est pas gardé au chargement
    t.titre = 'TIT-04';
    expect(deserialiser(JSON.stringify(t), 0).titre).toBeNull();
    expect(titreActif(f)).toBe('TIT-03');
  });
});
