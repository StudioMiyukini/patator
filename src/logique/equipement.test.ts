import { describe, expect, it } from 'vitest';
import { EQUIPEMENTS, EQP_IDS, SLOTS } from '../donnees/quetes';
import { etatInitial, pps, puissanceClic } from './economie';
import { bonusEquipement, equiper, porteSur, remiseTotale } from './equipement';
import { deserialiser, serialiser } from './sauvegarde';

describe('équipement (T234, MEC-15)', () => {
  it('8 pièces : 4 emplacements × (commun, rare), bonus de 2 à 8 %, rare > commun', () => {
    expect(EQP_IDS).toHaveLength(8);
    for (const s of SLOTS) {
      const [c, r] = EQP_IDS.filter((id) => EQUIPEMENTS[id].slot === s);
      expect([EQUIPEMENTS[c].rare, EQUIPEMENTS[r].rare]).toEqual([false, true]);
      expect(EQUIPEMENTS[r].bonus).toBeGreaterThan(EQUIPEMENTS[c].bonus);
    }
    for (const id of EQP_IDS) {
      expect(EQUIPEMENTS[id].bonus).toBeGreaterThanOrEqual(0.02);
      expect(EQUIPEMENTS[id].bonus).toBeLessThanOrEqual(0.08);
    }
  });

  it('on ne porte que ce qu\'on possède, une pièce par emplacement ; re-cliquer retire', () => {
    const e = etatInitial(0, () => 0);
    expect(equiper(e, 'EQP-01')).toBe(false);
    e.equipement = ['EQP-01', 'EQP-05'];
    expect(equiper(e, 'EQP-01')).toBe(true);
    expect(e.porte.chapeau).toBe('EQP-01');
    expect(equiper(e, 'EQP-05')).toBe(true);
    expect(e.porte.chapeau).toBe('EQP-05');
    expect(porteSur(e)).toEqual(['EQP-05']);
    expect(equiper(e, 'EQP-05')).toBe(true);
    expect(e.porte.chapeau).toBeUndefined();
  });

  it('bonus portés seulement : clic, production, défense', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-01'] = 10;
    const [p0, c0] = [pps(e), puissanceClic(e)];
    e.equipement = [...EQP_IDS];
    expect(pps(e)).toBeCloseTo(p0); // possédé mais pas porté : rien
    for (const id of ['EQP-05', 'EQP-06', 'EQP-07', 'EQP-08'] as const) equiper(e, id);
    const b = bonusEquipement(e);
    expect(puissanceClic(e)).toBeCloseTo(c0 * (1 + b.clic));
    expect(pps(e)).toBeCloseTo(p0 * (1 + b.pps));
    expect(b.clic).toBeGreaterThan(0);
    expect(b.pps).toBeGreaterThan(0);
    expect(b.defense).toBeGreaterThan(0);
    expect(remiseTotale(e)).toBeCloseTo(b.defense);
  });

  it('sauvegarde : porté relu seulement si possédé et à la bonne place', () => {
    const e = etatInitial(0, () => 0);
    e.equipement = ['EQP-01', 'EQP-06'];
    equiper(e, 'EQP-01'); equiper(e, 'EQP-06');
    expect(deserialiser(serialiser(e), 0).porte).toEqual({ chapeau: 'EQP-01', bottes: 'EQP-06' });
    const b = deserialiser(JSON.stringify({ v: 1, equipement: ['EQP-01'], porte: { chapeau: 'EQP-05', bottes: 'EQP-01', sac: 'x' } }), 0);
    expect(b.porte).toEqual({});
  });
});
