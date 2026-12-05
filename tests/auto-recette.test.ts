// Recette W : AUT-04 (MOD-05), défi sans achat, durée avec achat auto vs manuel.
import { describe, expect, it } from 'vitest';
import { PRODUCTEURS } from '../src/donnees/contenu';
import { etatInitial, tick, acheter, acheterAmelioration, ameliorationsVisibles, ppsBase, pps } from '../src/logique/economie';
import { lancerDefi } from '../src/logique/defis';

const base = () => { const e = etatInitial(0, () => 0.5); e.saisonsJouees = 1; e.patates = 1e6; e.cumul = 1e6; e.objets['OBJ-01'] = 1; return e; };
const total = (e: ReturnType<typeof base>) => Object.values(e.objets).reduce((a, b) => a + b, 0);

describe('recette W', () => {
  it('AUT-04 : aucune amélioration sous MOD-05, producteurs toujours achetés', () => {
    const e = base(); e.mods = ['MOD-05']; e.auto.ameliorations = true; e.auto.producteurs = true;
    const n0 = total(e);
    for (let i = 0; i < 30; i++) tick(e, 1, () => 0.5);
    expect(e.ameliorations?.length ?? 0).toBe(0);
    expect(total(e)).toBeGreaterThan(n0);
  });
  it('AUT-04 : sans MOD-05 les améliorations sont achetées d\'abord', () => {
    const e = base(); e.auto.ameliorations = true; e.auto.producteurs = true;
    e.objets['OBJ-01'] = 10; e.objets['OBJ-02'] = 5; e.cumul = 1e7;
    const visibles = ameliorationsVisibles(e).filter((u) => u.cout <= e.patates).length;
    for (let i = 0; i < 5; i++) tick(e, 1, () => 0.5);
    expect(visibles).toBeGreaterThan(0);
    expect(e.ameliorations.length).toBeGreaterThan(0);
  });
  it('défi sans achat : rien d\'acheté', () => {
    const e = base(); e.auto.ameliorations = true; e.auto.producteurs = true;
    expect(lancerDefi(e, 'DEF-02', ppsBase(e))).toBe(true);
    const n0 = total(e), u0 = e.ameliorations.length;
    for (let i = 0; i < 20; i++) tick(e, 1, () => 0.5);
    expect(total(e)).toBe(n0); expect(e.ameliorations.length).toBe(u0);
  });
  it('durée : atteindre 1e9 cumulés, auto vs manuel expert (info)', () => {
    const cible = 1e9; const res: Record<string, number> = {};
    for (const mode of ['manuel', 'auto-rendement', 'auto-prix', 'auto-reserve50']) {
      const e = etatInitial(0, () => 0.5); e.saisonsJouees = 1; e.patates = 100; e.objets['OBJ-01'] = 1;
      if (mode !== 'manuel') { e.auto.producteurs = true; e.auto.ameliorations = true; e.auto.priorite = mode === 'auto-prix' ? 'prix' : 'rendement'; e.auto.reserve = mode === 'auto-reserve50' ? 50 : 0; }
      let der = 0;
      while (e.cumul < cible && e.temps < 6 * 3600) {
        tick(e, 0.5, () => 0.5);
        if (mode === 'manuel' && e.temps - der >= 5) { der = e.temps; for (const u of ameliorationsVisibles(e)) acheterAmelioration(e, u.id); for (const o of [...PRODUCTEURS].reverse()) acheter(e, o.id, 1); }
      }
      res[mode] = Math.round(e.temps / 6) / 10;
    }
    console.log('durée min jusqu\'à 1e9 :', JSON.stringify(res));
    expect(res['auto-rendement']).toBeLessThan(res['manuel'] * 1.5);
  });
});
