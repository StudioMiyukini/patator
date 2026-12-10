import { describe, expect, it } from 'vitest';
import { CLIC } from '../donnees/clic';
import { cliquer, etatInitial, puissanceClic } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { pointsLibres } from './rpg';
import { RPG } from '../donnees/contenu';
import { apprendreCli, chanceCrit, cliSur, comboActuel, frapper } from './clic';

const sansCrit = () => { const e = etatInitial(0, () => 0); e.critGraine = 0; return e; };
describe('profondeur du clic (T294, GDD §31.1)', () => {
  it('combo : +2 % par clic rapproché, plafond ×1,5, retombe après 1 s', () => {
    const e = sansCrit();
    let m = 0;
    for (let i = 0; i < 40; i++) { m = frapper(e); e.temps += 0.2; if (e.clicInfo.crit) m /= CLIC.critMult; }
    expect(e.combo.n).toBe(CLIC.comboMax);
    expect(m).toBeCloseTo(1 + CLIC.comboPas * (CLIC.comboMax - 1));
    e.temps += 1.5;
    expect(comboActuel(e)).toBe(0);
    frapper(e);
    expect(e.combo.n).toBe(1);
  });
  it('critiques : fréquence ≈ 5 % (10 et 15 % avec CLI-03/04), reproductible', () => {
    const taux = (cli: string[]) => {
      const e = sansCrit(); e.cli = cli as never;
      let c = 0;
      for (let i = 0; i < 20000; i++) { e.temps += 5; frapper(e); if (e.clicInfo.crit) c++; }
      return c / 20000;
    };
    expect(taux([])).toBeCloseTo(0.05, 1);
    expect(taux(['CLI-03', 'CLI-04'])).toBeCloseTo(0.15, 1);
    expect(taux([])).toBe(taux([]));
  });
  it('cliquer : gain = puissance × multiplicateur ; critique ×10 (×20 avec CLI-05)', () => {
    const e = sansCrit();
    e.cli = ['CLI-05'];
    let vu = false;
    for (let i = 0; i < 200 && !vu; i++) {
      e.temps += 5;
      const p = puissanceClic(e);
      const g = cliquer(e);
      if (e.clicInfo.crit) { vu = true; expect(g).toBeCloseTo(p * 20); } else expect(g).toBeCloseTo(p);
    }
    expect(vu).toBe(true);
  });
  it('talents : 5 points le rang, rang 2 après le rang 1, points de fermier partagés', () => {
    const e = etatInitial(0, () => 0);
    e.xp = 12 * 12 * RPG.xpBase; // niveau 12
    expect(apprendreCli(e, 'CLI-02', pointsLibres(e))).toBe(false);
    expect(apprendreCli(e, 'CLI-01', pointsLibres(e))).toBe(true);
    expect(pointsLibres(e)).toBe(7);
    expect(apprendreCli(e, 'CLI-02', pointsLibres(e))).toBe(true);
    expect(apprendreCli(e, 'CLI-03', pointsLibres(e))).toBe(false);
    expect(chanceCrit(e)).toBe(CLIC.critChance);
  });
  it('sauvegarde : talents relus (liste blanche, prérequis) ; série et graine non sauvegardées', () => {
    const e = etatInitial(0, () => 0);
    e.xp = 100 * 100 * RPG.xpBase;
    e.cli = ['CLI-01', 'CLI-02'];
    e.combo = { n: 9, t: 0 };
    const r = deserialiser(serialiser(e), 0);
    expect(r.cli).toEqual(['CLI-01', 'CLI-02']);
    expect(r.combo.n).toBe(0);
    expect(cliSur(['CLI-02', 'CLI-06', 'X', 'CLI-05'])).toEqual(['CLI-05', 'CLI-06']);
    const pauvre = deserialiser(JSON.stringify({ v: 1, xp: 0, cli: ['CLI-01'] }), 0);
    expect(pauvre.cli).toEqual([]);
  });
});
