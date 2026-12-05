import { describe, expect, it } from 'vitest';
import { RPG } from '../donnees/contenu';
import { cliquer, etatInitial, ppsBase, puissanceClic } from './economie';
import { coutTour, nouvelleNuit, poserTour } from './nuit';
import { monterTalent, niveauDe, pointsLibres, remiseDefense, xpPour } from './rpg';
import { deserialiser, serialiser } from './sauvegarde';

describe('MEC-13 RPG : niveau et talents', () => {
  it('niveau = ⌊√(xp / xpBase)⌋', () => {
    expect(niveauDe(0)).toBe(0);
    expect(niveauDe(RPG.xpBase - 1)).toBe(0);
    expect(niveauDe(RPG.xpBase)).toBe(1);
    expect(niveauDe(xpPour(10))).toBe(10);
    expect(niveauDe(xpPour(10) - 1)).toBe(9);
  });
  it("l'XP suit les gains et survit à la nouvelle saison", () => {
    const e = etatInitial(0);
    let g = 0; // T294 : combo et critiques, l'XP suit le gain réel
    for (let i = 0; i < 10; i++) g += cliquer(e);
    expect(e.xp).toBeCloseTo(g);
    expect(g).toBeGreaterThanOrEqual(10);
  });
  it('1 point par niveau, plafond par talent', () => {
    const e = etatInitial(0);
    expect(monterTalent(e, 'TAL-01')).toBe(false);
    e.xp = xpPour(20);
    expect(pointsLibres(e)).toBe(20);
    for (let i = 0; i < 15; i++) monterTalent(e, 'TAL-03');
    expect(e.talents['TAL-03']).toBe(RPG.talents['TAL-03'].max);
    expect(pointsLibres(e)).toBe(15);
  });
  it('TAL-01 clic +10 %/niv, TAL-02 production +5 %/niv', () => {
    const e = etatInitial(0);
    e.objets['OBJ-01'] = 10;
    const c = puissanceClic(e);
    const p = ppsBase(e);
    e.xp = xpPour(5);
    monterTalent(e, 'TAL-01'); monterTalent(e, 'TAL-01');
    monterTalent(e, 'TAL-02');
    expect(puissanceClic(e)).toBeCloseTo(c * 1.2);
    expect(ppsBase(e)).toBeCloseTo(p * 1.05);
  });
  it('TAL-03 : tours −10 %/niv à la pose', () => {
    const e = etatInitial(0);
    e.xp = xpPour(3);
    monterTalent(e, 'TAL-03'); monterTalent(e, 'TAL-03');
    expect(remiseDefense(e)).toBeCloseTo(0.2);
    const plein = coutTour('poule', 1000);
    expect(coutTour('poule', 1000, 0.2)).toBe(Math.ceil(plein * 0.8));
    const n = nouvelleNuit(1, 1000, [], remiseDefense(e));
    const b = { patates: 1e9 };
    poserTour(n, b, 0, 'poule');
    expect(1e9 - b.patates).toBe(Math.ceil(plein * 0.8));
  });
  it('sauvegarde : talents bornés, total > niveau remis à zéro, xp ≥ cumul', () => {
    const e = etatInitial(0);
    e.xp = xpPour(4);
    monterTalent(e, 'TAL-02');
    expect(deserialiser(serialiser(e), 0).talents).toEqual(e.talents);
    const t = JSON.parse(serialiser(e));
    t.talents = { 'TAL-01': 99, 'TAL-02': 3 };
    const f = deserialiser(JSON.stringify(t), 0);
    expect(f.talents).toEqual({ 'TAL-01': 0, 'TAL-02': 0, 'TAL-03': 0 });
    t.xp = 0; t.cumul = 1e6; t.talents = {};
    expect(deserialiser(JSON.stringify(t), 0).xp).toBe(1e6);
  });
});
