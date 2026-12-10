import { describe, expect, it } from 'vitest';
import { MJ } from '../donnees/contenu';
import { appliquerCulture, etatInitial, mjDisponible, pps, ppsBase } from './economie';
import { PartieCulture, jugerFrappe, multiplicateurCulture } from './minijeu';

describe('MJ-01 Planter et arroser : jugement', () => {
  it('parfait ≤ 90 ms, bien ≤ 180 ms, sinon raté', () => {
    expect(jugerFrappe(0)).toBe('parfait');
    expect(jugerFrappe(-90)).toBe('parfait');
    expect(jugerFrappe(150)).toBe('bien');
    expect(jugerFrappe(-181)).toBe('rate');
  });
});

describe('MJ-01 : partie', () => {
  it('toutes les notes frappées pile = score max, multiplicateur ×2', () => {
    const p = new PartieCulture();
    for (const c of p.cibles) expect(p.frapper(c)).toBe('parfait');
    expect(p.finie(p.fin())).toBe(true);
    expect(p.score()).toBe(MJ.notes.length * 2);
    expect(multiplicateurCulture(p.score())).toBeCloseTo(MJ.multMax);
  });
  it('frappe hors fenêtre : rien ; notes dépassées : ratées', () => {
    const p = new PartieCulture();
    expect(p.frapper(p.cibles[0] - 500)).toBeNull();
    p.avancer(p.fin());
    expect(p.jugements.every((j) => j === 'rate')).toBe(true);
    expect(p.score()).toBe(0);
    expect(multiplicateurCulture(0)).toBe(1);
  });
  it('une note ne se juge qu\'une fois ; la frappe vise la note la plus proche', () => {
    const p = new PartieCulture();
    expect(p.frapper(p.cibles[0] + 100)).toBe('bien');
    expect(p.frapper(p.cibles[0] + 100)).toBeNull();
    expect(p.frapper(p.cibles[1] - 20)).toBe('parfait');
    expect(p.jugements.slice(0, 2)).toEqual(['bien', 'parfait']);
  });
});

describe('MJ-01 : effet sur la ferme', () => {
  it('indisponible sans arrosoir, puis disponible, puis en recharge', () => {
    const e = etatInitial(0, () => 0);
    expect(mjDisponible(e)).toBe(false);
    e.objets['OBJ-01'] = 1;
    expect(mjDisponible(e)).toBe(true);
    appliquerCulture(e, 0);
    expect(mjDisponible(e)).toBe(false);
    e.temps += MJ.rechargeS;
    expect(mjDisponible(e)).toBe(true);
  });
  it('bonus PPS pendant la durée, absent du hors ligne (ppsBase)', () => {
    const e = etatInitial(0, () => 0);
    e.temps = 2 * 180; // Récolte : saison sans effet de culture (T276)
    e.objets['OBJ-02'] = 2;
    const p0 = pps(e);
    appliquerCulture(e, MJ.notes.length * 2);
    expect(pps(e)).toBeCloseTo(p0 * MJ.multMax);
    expect(ppsBase(e)).toBeCloseTo(p0);
    e.temps += MJ.bonusS;
    expect(pps(e)).toBeCloseTo(p0);
  });
});
