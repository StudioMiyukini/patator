import { describe, expect, it } from 'vitest';
import { SAISON_S } from '../donnees/contenu';
import { FETES } from '../donnees/vague5';
import { celebrerFete, etatInitial, feteActive, feteDisponible, pps, ppsBase, puissanceClic, verifierSucces } from './economie';
import { deserialiser, serialiser } from './sauvegarde';

const ferme = (saison = 0) => {
  const e = etatInitial(0);
  e.objets['OBJ-01'] = 10;
  e.temps = saison * SAISON_S + 5;
  return e;
};

describe('T285 fêtes de saison FET-01..04 (GDD §27.3)', () => {
  it('une fête par saison, une fois par passage ; revient au passage suivant', () => {
    const e = ferme(0);
    expect(feteDisponible(etatInitial(0))).toBeNull();
    expect(feteDisponible(e)).toBe('FET-01');
    expect(celebrerFete(e)).toBe('FET-01');
    expect(feteDisponible(e)).toBeNull();
    expect(celebrerFete(e)).toBeNull();
    e.temps = SAISON_S + 1;
    expect(feteDisponible(e)).toBe('FET-02');
    e.temps = 4 * SAISON_S + 1;
    expect(feteDisponible(e)).toBe('FET-01');
  });
  it('effets : production ×2 et clic ×3 pendant 45 s, cadeau 90 s, recharges remises à zéro', () => {
    const e = ferme(0);
    const p = pps(e);
    celebrerFete(e);
    expect(pps(e)).toBeCloseTo(p * 2);
    e.temps += FETES['FET-01'].dureeS;
    expect(feteActive(e)).toBeNull();
    const c = ferme(1);
    const k = puissanceClic(c);
    celebrerFete(c);
    expect(puissanceClic(c)).toBeCloseTo(k * 3);
    const r = ferme(2);
    const g = ppsBase(r) * 90;
    const p0 = r.patates;
    celebrerFete(r);
    expect(r.patates - p0).toBeCloseTo(g);
    const v = ferme(3);
    v.mj2['MJ-07'] = 9999; v.eclair.prochain = 9999; v.mildiou.prochain = 9999;
    celebrerFete(v);
    expect(v.mj2['MJ-07']).toBe(v.temps);
    expect(v.eclair.prochain).toBe(v.temps);
    expect(v.mildiou.prochain).toBe(v.temps);
  });
  it('succès SUC-41..44', () => {
    const e = ferme(0);
    celebrerFete(e);
    expect(verifierSucces(e)).toContain('SUC-41');
    e.fetes = { 'FET-01': 97, 'FET-02': 1, 'FET-03': 1, 'FET-04': 1 };
    const v = verifierSucces(e);
    for (const id of ['SUC-42', 'SUC-43', 'SUC-44']) expect(v).toContain(id);
  });
  it('sauvegarde : compteurs bornés, fête en cours en liste blanche', () => {
    const e = ferme(0);
    celebrerFete(e);
    const f = deserialiser(serialiser(e), 0);
    expect(f.fetes['FET-01']).toBe(1);
    expect(f.feteSaison).toBe(0);
    expect(f.fete?.id).toBe('FET-01');
    const t = JSON.parse(serialiser(e));
    t.fete = { id: 'FET-99', fin: 1e12 }; t.fetes = { 'FET-01': -5, x: 3 }; t.feteSaison = 'z';
    const g = deserialiser(JSON.stringify(t), 0);
    expect(g.fete).toBeNull();
    expect(g.fetes['FET-01']).toBe(0);
    expect(g.feteSaison).toBe(-1);
    t.fete = { id: 'FET-02', fin: 1e12 };
    expect(deserialiser(JSON.stringify(t), 0).fete!.fin).toBeLessThanOrEqual(t.temps + 60);
  });
});
