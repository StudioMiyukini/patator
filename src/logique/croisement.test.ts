import { describe, expect, it } from 'vitest';
import { BASES, CROISEMENT } from '../donnees/contenu';
import { etatInitial, nouvelleSaison, ppsBase } from './economie';
import { croisementPret, croiser, gen2Debloquee, HYBRIDE_IDS, hybrideDe, multVarietes, VAR2_IDS, var2De } from './croisement';
import { multSynergie } from './vague5';
import { VARIETES2 } from '../donnees/contenu';
import { pagesAlbum } from './album';
import { deserialiser, serialiser } from './sauvegarde';

const pret = () => {
  const e = etatInitial(0);
  e.objets['OBJ-03'] = 1;
  return e;
};

describe('MJ-04 Croisement de variétés', () => {
  it('table : 12 hybrides distincts, ordre des parents indifférent, 3 paires stériles', () => {
    expect(HYBRIDE_IDS).toHaveLength(12);
    const vus = new Set<string>();
    let steriles = 0;
    for (let i = 0; i < BASES.length; i++) for (let j = i + 1; j < BASES.length; j++) {
      const h = hybrideDe(BASES[i], BASES[j]);
      expect(hybrideDe(BASES[j], BASES[i])).toBe(h);
      if (h) vus.add(h); else steriles++;
    }
    expect(vus.size).toBe(12);
    expect(steriles).toBe(3);
  });
  it('débloqué au Tracteur-Pomme ; même parent deux fois = invalide', () => {
    const e = etatInitial(0);
    expect(croisementPret(e)).toBe(false);
    expect(croiser(e, 'doree', 'rouge')).toEqual({ r: 'attente' });
    e.objets['OBJ-03'] = 1;
    expect(croiser(e, 'doree', 'doree')).toEqual({ r: 'invalide' });
  });
  it('nouvel hybride : ajouté, recharge 5 min ; déjà connu : n’use pas l’essai', () => {
    const e = pret();
    expect(croiser(e, 'rouge', 'doree')).toEqual({ r: 'nouveau', h: 'soleil' });
    expect(e.varietes).toEqual(['soleil']);
    expect(croiser(e, 'doree', 'violette')).toEqual({ r: 'attente' });
    e.temps += CROISEMENT.rechargeS;
    expect(croiser(e, 'doree', 'rouge')).toEqual({ r: 'connu', h: 'soleil' });
    expect(croisementPret(e)).toBe(true);
    expect(croiser(e, 'rouge', 'verte')).toEqual({ r: 'sterile' });
    expect(croisementPret(e)).toBe(false);
  });
  it('+1 % de production par hybride, plafonné à +12 %, gardé au prestige', () => {
    const e = pret();
    e.objets['OBJ-01'] = 10;
    const p = ppsBase(e);
    e.varietes = ['soleil', 'aurore', 'creme'];
    expect(ppsBase(e)).toBeCloseTo(p * 1.03);
    expect(multVarietes({ varietes: new Array(50).fill('x') })).toBeCloseTo(1.12);
    e.cumul = 4e6;
    nouvelleSaison(e);
    expect(e.varietes).toHaveLength(3);
    expect(croisementPret(e)).toBe(true); // reste accessible sans tracteur
  });
  it('sauvegarde : liste blanche, sans doublon', () => {
    const e = pret();
    croiser(e, 'doree', 'rouge');
    const f = deserialiser(serialiser(e), 0);
    expect(f.varietes).toEqual(['soleil']);
    expect(f.croisement).toEqual(e.croisement);
    const t = JSON.parse(serialiser(e));
    t.varietes = ['soleil', 'soleil', 'pirate', 42];
    expect(deserialiser(JSON.stringify(t), 0).varietes).toEqual(['soleil']);
  });
});

describe('T275 croisements de 2e génération (VAR-01..08)', () => {
  it('table : 8 variétés, paires d’hybrides distinctes, ordre indifférent', () => {
    expect(VAR2_IDS).toHaveLength(8);
    const paires = new Set(VAR2_IDS.map((v) => [...VARIETES2[v].parents].sort().join('+')));
    expect(paires.size).toBe(8);
    for (const v of VAR2_IDS) {
      const [a, b] = VARIETES2[v].parents;
      expect(HYBRIDE_IDS).toContain(a);
      expect(var2De(b, a)).toBe(v);
    }
  });
  it('2 hybrides connus requis ; base × hybride invalide ; essai partagé avec la 1re génération', () => {
    const e = pret();
    e.varietes = ['soleil'];
    expect(gen2Debloquee(e)).toBe(false);
    expect(croiser(e, 'soleil', 'minuit')).toEqual({ r: 'invalide' });
    e.varietes.push('minuit');
    expect(croiser(e, 'soleil', 'doree')).toEqual({ r: 'invalide' });
    expect(croiser(e, 'minuit', 'soleil')).toEqual({ r: 'nouveau', h: 'VAR-01' });
    expect(e.varietes2).toEqual(['VAR-01']);
    expect(croiser(e, 'doree', 'violette')).toEqual({ r: 'attente' });
    e.temps += CROISEMENT.rechargeS;
    expect(croiser(e, 'soleil', 'minuit')).toEqual({ r: 'connu', h: 'VAR-01' });
    e.varietes.push('aurore');
    expect(croiser(e, 'soleil', 'aurore')).toEqual({ r: 'sterile' });
    expect(croisementPret(e)).toBe(false);
  });
  it('bonus : +2 % de production chacune, +0,1 au multiplicateur de sa synergie active', () => {
    const e = pret();
    e.objets['OBJ-01'] = 10; e.objets['OBJ-02'] = 10; e.objets['OBJ-03'] = 0;
    const s0 = multSynergie(e, 'OBJ-01', false);
    expect(s0).toBeCloseTo(1.5);
    e.varietes2 = ['VAR-01'];
    expect(multSynergie(e, 'OBJ-01', false)).toBeCloseTo(1.6);
    expect(multSynergie(e, 'OBJ-03', false)).toBeCloseTo(1);
    expect(multVarietes(e)).toBeCloseTo(1.02);
    e.varietes2 = [...VAR2_IDS];
    expect(multVarietes(e)).toBeCloseTo(1.16);
  });
  it('album : 5e page de 8, sauvegarde en liste blanche, gardées au prestige', () => {
    const e = pret();
    e.varietes2 = [...VAR2_IDS];
    expect(pagesAlbum(e)).toBe(1);
    const t = JSON.parse(serialiser(e));
    t.varietes2 = ['VAR-02', 'VAR-02', 'VAR-99', 7];
    expect(deserialiser(JSON.stringify(t), 0).varietes2).toEqual(['VAR-02']);
    expect(deserialiser(serialiser(e), 0).varietes2).toEqual(VAR2_IDS);
    expect(etatInitial(0).varietes2).toEqual([]);
    delete t.varietes2; // ancienne sauvegarde sans le champ
    expect(deserialiser(JSON.stringify(t), 0).varietes2).toEqual([]);
    e.cumul = 4e6;
    nouvelleSaison(e);
    expect(e.varietes2).toHaveLength(8);
  });
});
