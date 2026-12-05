import { describe, expect, it } from 'vitest';
import { DEFIS, DEF_IDS, QUOTIDIEN } from '../donnees/vague5';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';
import { acheter, cliquer, etatInitial, nouvelleSaison } from './economie';
import { cibleDefi, dateDuJour, defiDisponible, defiDuJour, lancerDefi, majDefi, quotidienDisponible } from './defis';
import { deserialiser, serialiser } from './sauvegarde';

const etat = () => {
  const e = etatInitial(0, () => 0.5);
  e.objets['OBJ-03'] = 1;
  e.patates = 1e6;
  return e;
};

describe('T268 défis chronométrés (GDD §23.3)', () => {
  it('4 défis DEF-01..04 avec textes FR/EN', () => {
    expect(DEF_IDS).toEqual(['DEF-01', 'DEF-02', 'DEF-03', 'DEF-04']);
    for (const d of DEF_IDS) expect(FR.DEF[d][0].length + EN.DEF[d][0].length).toBeGreaterThan(4);
  });
  it('cible = PPS de base × durée × facteur (plancher 100)', () => {
    const d = DEFIS['DEF-01'];
    expect(cibleDefi(10, d)).toBe(10 * d.duree * d.facteur);
    expect(cibleDefi(0, d)).toBe(100);
  });
  it('verrouillé avant le Tracteur-Pomme ; un seul défi à la fois', () => {
    const e = etatInitial(0, () => 0.5);
    expect(defiDisponible(e, 'DEF-01')).toBe(false);
    const f = etat();
    expect(lancerDefi(f, 'DEF-01', 10)).toBe(true);
    expect(lancerDefi(f, 'DEF-02', 10)).toBe(false);
  });
  it('DEF-01 sans clic : le clic ne rapporte rien ; DEF-02 sans achat : achat refusé', () => {
    const e = etat();
    lancerDefi(e, 'DEF-01', 10);
    expect(cliquer(e)).toBe(0);
    e.defi = null;
    lancerDefi(e, 'DEF-02', 10);
    expect(acheter(e, 'OBJ-01', 1)).toBe(0);
    expect(cliquer(e)).toBeGreaterThan(0);
  });
  it('réussi dès que la cible est atteinte : graines, compteur, recharge', () => {
    const e = etat();
    lancerDefi(e, 'DEF-03', 10);
    expect(majDefi(e)).toBeNull();
    e.cumul += e.defi!.cible;
    expect(majDefi(e)).toEqual({ id: 'DEF-03', reussi: true, graines: DEFIS['DEF-03'].graines, quotidien: false });
    expect(e.defi).toBeNull();
    expect(e.graines).toBe(DEFIS['DEF-03'].graines);
    expect(e.defisFaits['DEF-03']).toBe(1);
    expect(defiDisponible(e, 'DEF-03')).toBe(false);
    e.temps += DEFIS['DEF-03'].recharge;
    expect(defiDisponible(e, 'DEF-03')).toBe(true);
  });
  it('échoué à la fin du temps, sans récompense', () => {
    const e = etat();
    lancerDefi(e, 'DEF-01', 10);
    e.temps += DEFIS['DEF-01'].duree;
    expect(majDefi(e)).toEqual({ id: 'DEF-01', reussi: false, graines: 0, quotidien: false });
    expect(e.graines).toBe(0);
  });
  it('replanter abandonne le défi en cours', () => {
    const e = etat();
    lancerDefi(e, 'DEF-03', 10);
    e.cumul = 1e6;
    nouvelleSaison(e);
    expect(e.defi).toBeNull();
  });
});

describe('T268 défi du jour à graine fixe', () => {
  it('même date = même défi et même facteur ; dates différentes varient', () => {
    expect(defiDuJour('2026-12-04')).toEqual(defiDuJour('2026-12-04'));
    const tous = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(defiDuJour(`2026-12-${String(i + 1).padStart(2, '0')}`))));
    expect(tous.size).toBeGreaterThan(3);
    const j = defiDuJour('2026-12-04');
    expect(j.facteur).toBeGreaterThanOrEqual(QUOTIDIEN.facteurMin);
    expect(j.facteur).toBeLessThanOrEqual(QUOTIDIEN.facteurMax);
  });
  it('dateDuJour au format AAAA-MM-JJ (heure locale)', () => {
    expect(dateDuJour(new Date(2026, 11, 4, 23, 30).getTime())).toBe('2026-12-04');
  });
  it('une tentative par jour, bonus de graines si réussi, ignore la recharge', () => {
    const e = etat();
    const jour = '2026-12-04';
    const { id, facteur } = defiDuJour(jour);
    e.defisProchain[id] = 1e9;
    expect(quotidienDisponible(e, jour)).toBe(true);
    expect(lancerDefi(e, id, 10, jour)).toBe(true);
    expect(e.defi!.cible).toBeCloseTo(cibleDefi(10, DEFIS[id]) * facteur);
    expect(quotidienDisponible(e, jour)).toBe(false);
    e.cumul += e.defi!.cible;
    const r = majDefi(e)!;
    expect(r.quotidien).toBe(true);
    expect(r.graines).toBe(DEFIS[id].graines + QUOTIDIEN.bonus);
    expect(quotidienDisponible(e, '2026-12-05')).toBe(true);
  });
  it('sauvegarde : défi en cours, compteurs et date gardés ; valeurs invalides rejetées', () => {
    const e = etat();
    expect(lancerDefi(e, defiDuJour('2026-12-04').id, 10, '2026-12-04')).toBe(true);
    const r = deserialiser(serialiser(e), 0);
    expect(r.defi).toEqual(e.defi);
    expect(r.quotidien).toBe('2026-12-04');
    const brut = JSON.parse(serialiser(e));
    brut.defi = { id: 'DEF-99', debut: 0, fin: 1, cumul0: 0, cible: 1, quotidien: false };
    brut.quotidien = '<script>';
    brut.defisFaits = { 'DEF-01': -1, 'DEF-02': 1e9 };
    const m = deserialiser(JSON.stringify(brut), 0);
    expect(m.defi).toBeNull();
    expect(m.quotidien).toBe('');
    expect(m.defisFaits).toEqual({ 'DEF-01': 0, 'DEF-02': 9999, 'DEF-03': 0, 'DEF-04': 0 });
  });
});
