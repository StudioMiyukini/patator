import { describe, expect, it } from 'vitest';
import {
  acheter, acheterAmelioration, ameliorationsVisibles, cliquer, cout, etatInitial, horsLigne,
  grainesGagnables, maxAchetable, nouvelleSaison, objetsVisibles, pps, puissanceClic, saisonCourante, tick, toucherGaston, verifierSucces,
} from './economie';

describe('coûts (GDD §5)', () => {
  it('coût unitaire = ceil(base × 1,15^n)', () => {
    expect(cout(15, 0)).toBe(15);
    expect(cout(15, 1)).toBe(18); // 17,25 → 18
    expect(cout(100, 10)).toBe(Math.ceil(100 * 1.15 ** 10));
  });
  it('achat ×k = somme géométrique arrondie au sup.', () => {
    expect(cout(15, 0, 10)).toBe(Math.ceil((15 * (1.15 ** 10 - 1)) / 0.15));
  });
  it('×max = plus grand k payable', () => {
    expect(maxAchetable(15, 0, 14)).toBe(0);
    expect(maxAchetable(15, 0, 15)).toBe(1);
    const k = maxAchetable(15, 0, 1000);
    expect(cout(15, 0, k)).toBeLessThanOrEqual(1000);
    expect(cout(15, 0, k + 1)).toBeGreaterThan(1000);
  });
});

describe('clic, achat, production', () => {
  it('clic = 1 au départ, gants ×2, engrais +1 par arrosoir', () => {
    const e = etatInitial(0);
    expect(cliquer(e)).toBe(1);
    expect(e.patates).toBe(1);
    expect(e.clics).toBe(1);
    e.ameliorations.push('UPG-01');
    expect(puissanceClic(e)).toBe(2);
    e.objets['OBJ-01'] = 5;
    e.ameliorations.push('UPG-02');
    expect(puissanceClic(e)).toBe(12); // (1 + 5 arrosoirs) × 2
  });
  it('acheter refuse si fonds insuffisants, débite sinon', () => {
    const e = etatInitial(0);
    expect(acheter(e, 'OBJ-01', 1)).toBe(0);
    e.patates = 100;
    expect(acheter(e, 'OBJ-01', 1)).toBe(1);
    expect(e.patates).toBe(85);
    expect(e.objets['OBJ-01']).toBe(1);
    expect(acheter(e, 'OBJ-01', 'max')).toBeGreaterThan(1);
  });
  it('PPS = Σ prod × mult ; tick ajoute PPS × dt', () => {
    const e = etatInitial(0);
    e.objets['OBJ-01'] = 10;
    e.objets['OBJ-02'] = 2;
    expect(pps(e)).toBeCloseTo(9);
    e.ameliorations.push('UPG-03');
    expect(pps(e)).toBeCloseTo(12);
    tick(e, 0.1);
    expect(e.patates).toBeCloseTo(1.2);
    expect(e.cumul).toBeCloseTo(1.2);
  });
  it('déblocage des producteurs et améliorations', () => {
    const e = etatInitial(0);
    expect(objetsVisibles(e).map((p) => p.id)).toEqual(['OBJ-01']);
    e.cumul = 15;
    expect(objetsVisibles(e).map((p) => p.id)).toEqual(['OBJ-01', 'OBJ-02']);
    expect(ameliorationsVisibles(e)).toEqual([]);
    e.clics = 10;
    expect(ameliorationsVisibles(e).map((a) => a.id)).toEqual(['UPG-01']);
    e.patates = 100;
    expect(acheterAmelioration(e, 'UPG-01')).toBe(true);
    expect(acheterAmelioration(e, 'UPG-01')).toBe(false);
    expect(ameliorationsVisibles(e)).toEqual([]);
  });
});

describe('succès, Gaston, hors ligne, saisons', () => {
  it('succès débloqués une fois, ×1,01 chacun', () => {
    const e = etatInitial(0);
    e.objets['OBJ-02'] = 1;
    e.cumul = 1;
    expect(verifierSucces(e).sort()).toEqual(['SUC-01', 'SUC-03']);
    expect(verifierSucces(e)).toEqual([]);
    expect(pps(e)).toBeCloseTo(3 * 1.01 ** 2);
  });
  it('Gaston apparaît, se touche dans les 6 s, festin ×7 pendant 30 s', () => {
    const e = etatInitial(0, () => 0); // prochain à 45 s
    e.objets['OBJ-02'] = 1;
    tick(e, 44.9);
    expect(e.gaston.visible).toBe(false);
    tick(e, 0.2);
    expect(e.gaston.visible).toBe(true);
    expect(toucherGaston(e)).toBe(true);
    expect(e.gaston.visible).toBe(false);
    expect(pps(e)).toBeCloseTo(21);
    tick(e, 30.1);
    expect(pps(e)).toBeCloseTo(3); // festin fini (succès attribués par verifierSucces seulement)
    expect(e.gastons).toBe(1);
  });
  it('Gaston repart s\'il n\'est pas touché', () => {
    const e = etatInitial(0, () => 0);
    tick(e, 45.1);
    expect(e.gaston.visible).toBe(true);
    tick(e, 6.1);
    expect(e.gaston.visible).toBe(false);
    expect(toucherGaston(e)).toBe(false);
  });
  it('hors ligne : min(écart, 4 h) × 50 % × PPS', () => {
    const e = etatInitial(0);
    e.objets['OBJ-02'] = 1;
    e.t = 0;
    expect(horsLigne(e, 100_000)).toBeCloseTo(150);
    e.t = 0;
    expect(horsLigne(e, 10 * 3600 * 1000)).toBeCloseTo(4 * 3600 * 0.5 * 3);
    expect(e.horsLigne).toBe(2);
  });
  it('saisons de 3 min : Récolte clic ×2, Repos PPS ×1,25', () => {
    expect(saisonCourante(0)).toBe(0);
    expect(saisonCourante(180 * 2 + 1)).toBe(2);
    const e = etatInitial(0);
    e.temps = 180 * 2 + 1;
    expect(puissanceClic(e)).toBe(2);
    e.temps = 180 * 3 + 1;
    e.objets['OBJ-02'] = 1;
    expect(pps(e)).toBeCloseTo(3.75);
  });
});

describe('OBJ-05 Usine Gratin et prestige MEC-10 (RES-02)', () => {
  it('OBJ-05 débloquée par OBJ-04 ≥ 1, coût 130 000, prod 780/s', () => {
    const e = etatInitial(0, () => 0);
    expect(objetsVisibles(e).some((p) => p.id === 'OBJ-05')).toBe(false);
    e.objets['OBJ-04'] = 1;
    expect(objetsVisibles(e).some((p) => p.id === 'OBJ-05')).toBe(true);
    e.patates = 130000;
    expect(acheter(e, 'OBJ-05', 1)).toBe(1);
    expect(e.patates).toBe(0);
  });
  it('graines gagnables = ⌊√(cumul / 1 M)⌋', () => {
    const e = etatInitial(0, () => 0);
    e.cumul = 999_999;
    expect(grainesGagnables(e)).toBe(0);
    e.cumul = 1e6;
    expect(grainesGagnables(e)).toBe(1);
    e.cumul = 9e6;
    expect(grainesGagnables(e)).toBe(3);
  });
  it('nouvelle saison refusée sans graine à gagner', () => {
    const e = etatInitial(0, () => 0);
    e.cumul = 5e5;
    expect(nouvelleSaison(e)).toBe(0);
    expect(e.saisonsJouees).toBe(0);
  });
  it('nouvelle saison : remet à zéro la partie, garde succès, réglages et graines', () => {
    const e = etatInitial(0, () => 0);
    e.cumul = 4e6; e.patates = 3e6; e.clics = 50;
    e.objets['OBJ-03'] = 7; e.ameliorations.push('UPG-01'); e.succes.push('SUC-01');
    e.reglages.langue = 'en'; e.graines = 1;
    expect(nouvelleSaison(e)).toBe(2);
    expect(e.graines).toBe(3);
    expect(e.saisonsJouees).toBe(1);
    expect(e.patates).toBe(0);
    expect(e.cumul).toBe(0);
    expect(e.objets['OBJ-03']).toBe(0);
    expect(e.ameliorations).toEqual([]);
    expect(e.succes).toEqual(['SUC-01']);
    expect(e.reglages.langue).toBe('en');
  });
  it('chaque graine d\'or : +5 % de PPS et de clic', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-02'] = 1;
    const p0 = pps(e); const c0 = puissanceClic(e);
    e.graines = 4;
    expect(pps(e)).toBeCloseTo(p0 * 1.2);
    expect(puissanceClic(e)).toBeCloseTo(c0 * 1.2);
  });
});
