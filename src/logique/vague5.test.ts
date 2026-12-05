import { describe, expect, it } from 'vitest';
import { SYNERGIES, VOIE_IDS } from '../donnees/vague5';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';
import { appliquerNuit, etatInitial, nouvelleSaison, pps, prodObjet, puissanceClic } from './economie';
import { NUIT } from '../donnees/nuit';
import { multSynergie, rangVoie, synergiesActives } from './vague5';
import { deserialiser, serialiser } from './sauvegarde';

const etat = () => etatInitial(0, () => 0.5);

describe('T267 synergies (GDD §23.1)', () => {
  it('6 synergies SYN-01..06, textes FR et EN', () => {
    expect(SYNERGIES.map((s) => s.id)).toEqual(['SYN-01', 'SYN-02', 'SYN-03', 'SYN-04', 'SYN-05', 'SYN-06']);
    for (const s of SYNERGIES) {
      expect(FR.SYN[s.id][0].length).toBeGreaterThan(2);
      expect(EN.SYN[s.id][0].length).toBeGreaterThan(2);
    }
  });
  it('inactive sous le seuil, active au seuil, multiplie la production ciblée', () => {
    const e = etat();
    e.objets['OBJ-01'] = 10;
    e.objets['OBJ-02'] = 9;
    expect(synergiesActives(e)).toEqual([]);
    const avant = prodObjet(e, 'OBJ-01');
    e.objets['OBJ-02'] = 10;
    expect(synergiesActives(e).map((s) => s.id)).toEqual(['SYN-01']);
    expect(multSynergie(e, 'OBJ-01', false)).toBeCloseTo(1.5);
    expect(prodObjet(e, 'OBJ-01', false)).toBeCloseTo((avant / 10) * 10 * 1.5);
    expect(multSynergie(e, 'OBJ-03')).toBe(1);
  });
  it('SYN-06 ferme complète : un de chaque producteur, ×1,1 sur tous', () => {
    const e = etat();
    for (const k of Object.keys(e.objets) as (keyof typeof e.objets)[]) e.objets[k] = 1;
    expect(synergiesActives(e).map((s) => s.id)).toEqual(['SYN-06']);
    expect(multSynergie(e, 'OBJ-07')).toBeCloseTo(1.1);
  });
});

describe('T267 voies de prestige (GDD §23.2)', () => {
  it('3 voies exclusives, textes FR et EN', () => {
    expect(VOIE_IDS).toEqual(['VOI-01', 'VOI-02', 'VOI-03']);
    for (const v of VOIE_IDS) expect(FR.VOI[v][0].length + EN.VOI[v][0].length).toBeGreaterThan(4);
  });
  it('replanter avec une voie : voie active, rang qui monte à chaque choix (max 3), autre voie = remplace', () => {
    const e = etat();
    e.cumul = 4e6;
    expect(nouvelleSaison(e, 'VOI-01')).toBe(2);
    expect(e.voie).toBe('VOI-01');
    expect(rangVoie(e)).toBe(1);
    for (let i = 0; i < 4; i++) { e.cumul = 1e6; nouvelleSaison(e, 'VOI-01'); }
    expect(rangVoie(e)).toBe(3);
    e.cumul = 1e6;
    nouvelleSaison(e, 'VOI-02');
    expect(e.voie).toBe('VOI-02');
    expect(rangVoie(e)).toBe(1);
    expect(e.voies['VOI-01']).toBe(5);
  });
  it('VOI-01 clic ×(1+rang), VOI-02 PPS ×(1+0,15·rang), VOI-03 butin et recharge de nuit', () => {
    const e = etat();
    e.objets['OBJ-01'] = 5;
    const clic = puissanceClic(e), prod = pps(e);
    e.voie = 'VOI-01'; e.voies['VOI-01'] = 2;
    expect(puissanceClic(e)).toBeCloseTo(clic * 3);
    expect(pps(e)).toBeCloseTo(prod);
    e.voie = 'VOI-02'; e.voies['VOI-02'] = 1;
    expect(pps(e)).toBeCloseTo(prod * 1.15);
    expect(puissanceClic(e)).toBeCloseTo(clic);
    e.voie = 'VOI-03'; e.voies['VOI-03'] = 2;
    appliquerNuit(e, { victoire: false, vol: 0, gain: 100, graines: 0 });
    expect(e.patates).toBeCloseTo(150);
    expect(e.nuitProchaine).toBeCloseTo(e.temps + NUIT.rechargeS * 0.8);
  });
  it('audit #2265 : voie inconnue ignorée ; ancienne sauvegarde sans voie = défauts', () => {
    const e = etat();
    e.cumul = 1e6;
    expect(nouvelleSaison(e, 'VOI-99' as never)).toBe(1);
    expect(e.voie).toBeNull();
    expect(Object.values(e.voies).every((n) => n === 0)).toBe(true);
    const brut = JSON.parse(serialiser(etat()));
    delete brut.voie; delete brut.voies;
    const m = deserialiser(JSON.stringify(brut), 0);
    expect(m.voie).toBeNull();
    expect(m.voies).toEqual({ 'VOI-01': 0, 'VOI-02': 0, 'VOI-03': 0 });
  });
  it('sans voie choisie, refus si pas de graine ; la sauvegarde garde voie et rangs (liste blanche, bornes)', () => {
    const e = etat();
    expect(nouvelleSaison(e, 'VOI-02')).toBe(0);
    expect(e.voie).toBeNull();
    e.voie = 'VOI-03'; e.voies['VOI-03'] = 2;
    const r = deserialiser(serialiser(e), 0);
    expect(r.voie).toBe('VOI-03');
    expect(r.voies['VOI-03']).toBe(2);
    const brut = JSON.parse(serialiser(e));
    brut.voie = 'VOI-99'; brut.voies = { 'VOI-01': 1e9, 'VOI-02': -3, x: 4 };
    const m = deserialiser(JSON.stringify(brut), 0);
    expect(m.voie).toBeNull();
    expect(m.voies).toEqual({ 'VOI-01': 99, 'VOI-02': 0, 'VOI-03': 0 });
  });
});
