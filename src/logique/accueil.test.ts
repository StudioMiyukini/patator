import { describe, expect, it } from 'vitest';
import { etatInitial } from './economie';
import { GUIDE_ETAPES, astuceDuJour, defiDuJourEtat, etapeGuide, progressionAccueil, resumeAccueil, suggestionsRetour } from './accueil';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';

describe('écran d\'accueil (T302, GDD §34)', () => {
  it('résumé de ferme depuis l\'état', () => {
    const e = etatInitial(0, () => 0);
    e.patates = 1234; e.graines = 5; e.saisonsJouees = 2; e.nuits = 4; e.temps = 3600;
    const r = resumeAccueil(e, '2026-12-04');
    expect(r).toMatchObject({ patates: 1234, graines: 5, saisons: 2, nuits: 4, tempsJeu: 3600, stade: 2 });
    expect(r.pps).toBe(0);
  });
  it('défi du jour : verrouillé, dispo, en cours, fait', () => {
    const e = etatInitial(0, () => 0);
    expect(defiDuJourEtat(e, '2026-12-04')).toBe('verrouille');
    e.objets['OBJ-03'] = 1;
    expect(defiDuJourEtat(e, '2026-12-04')).toBe('dispo');
    e.defi = { id: 'DEF-01', debut: 0, fin: 60, cible: 1, depart: 0 } as unknown as typeof e.defi;
    expect(defiDuJourEtat(e, '2026-12-04')).toBe('occupe');
    e.defi = null; e.quotidien = '2026-12-04';
    expect(defiDuJourEtat(e, '2026-12-04')).toBe('fait');
    expect(defiDuJourEtat(e, '2026-12-05')).toBe('dispo');
  });
  it('suggestions au retour : nuit, défi, saison, deux au plus', () => {
    const e = etatInitial(0, () => 0);
    expect(suggestionsRetour(e, '2026-12-04', false)).toEqual([]);
    e.objets['OBJ-03'] = 1; e.cumul = 4e12;
    expect(suggestionsRetour(e, '2026-12-04', false)).toEqual(['defi', 'saison']);
    expect(suggestionsRetour(e, '2026-12-04', true)).toEqual(['nuit', 'defi']);
    e.quotidien = '2026-12-04';
    expect(suggestionsRetour(e, '2026-12-04', false)).toEqual(['saison']);
    expect(Object.keys(FR.retourSugg)).toEqual(Object.keys(EN.retourSugg));
  });
  it('textes d\'accueil FR et EN alignés', () => {
    expect(FR.accueilNouv.length).toBe(EN.accueilNouv.length);
    expect(FR.accueilNouv.length).toBeGreaterThanOrEqual(3);
    expect(Object.keys(FR.accueilDefi)).toEqual(Object.keys(EN.accueilDefi));
  });
  it('T306 astuce du jour stable et dans les bornes, textes alignés', () => {
    expect(astuceDuJour('2026-12-04', FR.astuces.length)).toBe(astuceDuJour('2026-12-04', FR.astuces.length));
    const vus = new Set(Array.from({ length: 30 }, (_, i) => astuceDuJour(`2026-12-${String(i + 1).padStart(2, '0')}`, FR.astuces.length)));
    expect(vus.size).toBeGreaterThan(3);
    for (const i of vus) expect(i).toBeLessThan(FR.astuces.length);
    expect(FR.astuces.length).toBe(EN.astuces.length);
    expect(FR.guide.length).toBe(GUIDE_ETAPES);
    expect(EN.guide.length).toBe(GUIDE_ETAPES);
  });
  it('T306 progression : objectifs et collection bornés', () => {
    const e = etatInitial(0, () => 0);
    e.cumul = 5e6; e.nuits = 3;
    const r = progressionAccueil(e);
    expect(r.objectifs[0]).toEqual({ cle: 'saison', v: 1e6, max: 1e6 });
    expect(r.objectifs[1]).toEqual({ cle: 'nuits', v: 3, max: 10 });
    expect(r.collection.map((x) => x.cle)).toEqual(['varietes', 'ornements', 'titres']);
    for (const x of [...r.objectifs, ...r.collection]) expect(x.v).toBeLessThanOrEqual(x.max);
  });
  it('T306 guide des débuts : étapes dans l\'ordre, absent après le tutoriel ou une saison', () => {
    const e = etatInitial(0, () => 0);
    expect(etapeGuide(e)).toBeNull();
    e.tuto = 3;
    expect(etapeGuide(e)).toBe(0);
    e.clics = 30; expect(etapeGuide(e)).toBe(1);
    e.objets['OBJ-01'] = 5; expect(etapeGuide(e)).toBe(2);
    e.objets['OBJ-02'] = 1; expect(etapeGuide(e)).toBe(3);
    e.objets['OBJ-03'] = 1; expect(etapeGuide(e)).toBe(4);
    e.ameliorations.push('UPG-01'); expect(etapeGuide(e)).toBeNull();
    e.ameliorations.length = 0; e.saisonsJouees = 1; expect(etapeGuide(e)).toBeNull();
  });
});
