import { describe, expect, it } from 'vitest';
import { PRODUCTEURS } from '../donnees/contenu';
import { etatInitial, tick } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { autoAcheter, autoDebloque, autoSur } from './auto';

const riche = () => {
  const e = etatInitial(0, () => 0);
  e.saisonsJouees = 1; e.patates = 1e6; e.cumul = 1e6;
  e.objets['OBJ-01'] = 1; e.objets['OBJ-02'] = 1; e.objets['OBJ-03'] = 1;
  return e;
};
describe('automatisation des achats (T295, GDD §31.2)', () => {
  it('fermée avant le 1er prestige, éteinte par défaut', () => {
    const e = etatInitial(0, () => 0);
    expect(autoDebloque(e)).toBe(false);
    e.auto.producteurs = true; e.patates = 1e6;
    expect(autoAcheter(e)).toBeNull();
    const r = riche();
    expect(autoAcheter(r)).toBeNull();
  });
  it('AUT-01 priorités : moins cher / plus récent / meilleur rendement', () => {
    const e = riche(); e.auto.producteurs = true;
    e.auto.priorite = 'prix';
    expect(autoAcheter(e)).toEqual({ type: 'objet', id: 'OBJ-01' });
    e.auto.priorite = 'recent';
    expect(autoAcheter(e)?.id).toBe('OBJ-04');
    e.auto.priorite = 'rendement';
    const id = autoAcheter(e)?.id;
    const p = PRODUCTEURS.find((x) => x.id === id)!;
    expect(p).toBeDefined();
  });
  it('AUT-02 réserve : garde la part choisie', () => {
    const e = riche(); e.auto.producteurs = true; e.auto.priorite = 'prix';
    const c = PRODUCTEURS[0].base * 1.15;
    e.patates = Math.ceil(c) + 1;
    e.auto.reserve = 75;
    expect(autoAcheter(e)).toBeNull();
    e.auto.reserve = 0;
    expect(autoAcheter(e)).not.toBeNull();
  });
  it('AUT-03 plafond par producteur', () => {
    const e = riche(); e.auto.producteurs = true; e.auto.priorite = 'prix'; e.auto.plafond = 10;
    e.objets['OBJ-01'] = 10;
    expect(autoAcheter(e)?.id).not.toBe('OBJ-01');
  });
  it('AUT-04 améliorations d\'abord (la moins chère), MOD-05 respecté', () => {
    const e = riche(); e.clics = 1e4; e.patates = 1e12; e.cumul = 1e12;
    e.auto.ameliorations = true;
    expect(autoAcheter(e)?.type).toBe('upg');
    e.mods = ['MOD-05'];
    expect(autoAcheter(e)).toBeNull();
  });
  it('tick : un achat par seconde de jeu au plus', () => {
    const e = riche(); e.auto.producteurs = true; e.auto.priorite = 'prix';
    const n0 = Object.values(e.objets).reduce((s, n) => s + n, 0);
    for (let i = 0; i < 50; i++) tick(e, 0.1, () => 0.99);
    const n = Object.values(e.objets).reduce((s, x) => s + x, 0) - n0;
    expect(n).toBeGreaterThanOrEqual(4);
    expect(n).toBeLessThanOrEqual(6);
  });
  it('sauvegarde : listes blanches', () => {
    const e = riche(); e.temps = 10; e.auto = { producteurs: true, priorite: 'prix', reserve: 50, plafond: 25, ameliorations: true, prochain: 3 };
    expect(deserialiser(serialiser(e), 0).auto).toEqual(e.auto);
    expect(autoSur({ producteurs: 'oui', priorite: 'x', reserve: 33, plafond: -1, prochain: 1e99 }, 10)).toEqual({ producteurs: false, priorite: 'rendement', reserve: 0, plafond: 0, ameliorations: false, prochain: 11 });
  });
});
