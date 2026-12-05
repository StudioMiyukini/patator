import { describe, expect, it } from 'vitest';
import { EVENEMENTS_FERME, EVT_IDS, INFINI } from '../donnees/vague5';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';
import { cliquer, etatInitial, pps, puissanceClic } from './economie';
import { infiniDisponible, lancerInfini, majInfini, paramsPalier } from './infini';
import { chasserEvenement, majEvenement } from './evenements';
import { lancerDefi } from './defis';
import { vendrePuree } from './puree';
import { deserialiser, serialiser } from './sauvegarde';

const etat = () => {
  const e = etatInitial(0, () => 0.5);
  e.objets['OBJ-03'] = 2;
  return e;
};

describe('T271 défi infini (GDD §24.1)', () => {
  it('paliers : cible croissante, contrainte en rotation', () => {
    const p1 = paramsPalier(1, 10), p2 = paramsPalier(2, 10), p4 = paramsPalier(4, 10);
    expect(p2.cible).toBeGreaterThan(p1.cible);
    expect(p1.contrainte).toBeNull();
    expect(p2.contrainte).toBe('sansClic');
    expect(paramsPalier(3, 10).contrainte).toBe('sansAchat');
    expect(p4.contrainte).toBeNull();
    expect(p1.cible).toBeCloseTo(10 * INFINI.dureeS * INFINI.facteur0);
  });
  it('palier réussi → suivant ; échec → fin, score, classement trié (5 max), graines', () => {
    const e = etat();
    expect(lancerInfini(e, 10, '2026-12-04')).toBe(true);
    expect(lancerDefi(e, 'DEF-01', 10)).toBe(false);
    for (let i = 0; i < 4; i++) {
      e.cumul += e.infini!.cible;
      expect(majInfini(e, 10)).toEqual({ type: 'palier', palier: i + 1 });
    }
    expect(e.infini!.palier).toBe(5);
    e.temps = e.infini!.fin;
    const r = majInfini(e, 10)!;
    expect(r).toEqual({ type: 'fin', score: 4, graines: Math.floor(4 / INFINI.grainesTous), rang: 1 });
    expect(e.infini).toBeNull();
    expect(e.classement[0]).toEqual({ score: 4, date: '2026-12-04' });
    expect(infiniDisponible(e)).toBe(false);
    for (const s of [1, 7, 2, 9, 3]) e.classement = [...e.classement, { score: s, date: 'x' }];
    e.temps += INFINI.rechargeS;
    lancerInfini(e, 10, '2026-12-05');
    e.temps = e.infini!.fin;
    majInfini(e, 10);
    expect(e.classement.map((c) => c.score)).toEqual([9, 7, 4, 3, 2]);
  });
  it('la contrainte du palier s’applique (palier 2 sans clic)', () => {
    const e = etat();
    lancerInfini(e, 10, 'j');
    e.cumul += e.infini!.cible;
    majInfini(e, 10);
    expect(cliquer(e)).toBe(0);
  });
});

describe('T271 événements de ferme EVT-01..06', () => {
  it('6 événements, textes FR/EN', () => {
    expect(EVT_IDS).toHaveLength(6);
    for (const id of EVT_IDS) expect(FR.EVT[id][0].length + EN.EVT[id][0].length).toBeGreaterThan(4);
  });
  it('rien avant le délai ; puis un événement tiré au hasard, durée et prochain délai', () => {
    const e = etat();
    expect(majEvenement(e, () => 0)).toBeNull();
    e.temps = e.evtProchain;
    const id = majEvenement(e, () => 0)!;
    expect(id).toBe(EVT_IDS[0]);
    expect(e.evt!.fin).toBe(e.temps + EVENEMENTS_FERME[id].dureeS);
    expect(majEvenement(e, () => 0)).toBeNull();
    e.temps = e.evt!.fin;
    majEvenement(e, () => 0.5);
    expect(e.evt).toBeNull();
    expect(e.evtProchain).toBeGreaterThan(e.temps);
  });
  it('effets : PPS, clic, cours de la purée, malus chassable, cadeau immédiat', () => {
    const e = etat();
    const p0 = pps(e), c0 = puissanceClic(e);
    e.evt = { id: 'EVT-01', fin: 60 };
    expect(pps(e)).toBeCloseTo(p0 * EVENEMENTS_FERME['EVT-01'].pps!);
    e.evt = { id: 'EVT-02', fin: 60 };
    expect(puissanceClic(e)).toBeCloseTo(c0 * EVENEMENTS_FERME['EVT-02'].clic!);
    e.evt = { id: 'EVT-04', fin: 60 };
    expect(pps(e)).toBeCloseTo(p0 * EVENEMENTS_FERME['EVT-04'].pps!);
    expect(chasserEvenement(e)).toBe(true);
    expect(e.evt).toBeNull();
    e.puree = 10;
    const sansEvt = vendrePuree({ ...e, puree: 10 }, 10);
    e.evt = { id: 'EVT-03', fin: 60 };
    expect(vendrePuree(e, 10)).toBeCloseTo(sansEvt * EVENEMENTS_FERME['EVT-03'].cours!);
    const f = etat();
    f.temps = f.evtProchain;
    majEvenement(f, () => 5 / 6 + 0.01);
    expect(f.evt).toBeNull();
    expect(f.patates).toBeGreaterThan(0);
  });
  it('sauvegarde : défi infini, classement (5, dates strictes), événement en liste blanche', () => {
    const e = etat();
    lancerInfini(e, 10, '2026-12-04');
    e.classement = [{ score: 3, date: '2026-12-03' }];
    e.evt = { id: 'EVT-02', fin: 30 };
    const r = deserialiser(serialiser(e), 0);
    expect(r.infini).toEqual(e.infini);
    expect(r.classement).toEqual(e.classement);
    expect(r.evt).toEqual(e.evt);
    const brut = JSON.parse(serialiser(e));
    brut.evt = { id: 'EVT-66', fin: 1 };
    brut.classement = Array.from({ length: 9 }, () => ({ score: 1, date: '<b>' }));
    const m = deserialiser(JSON.stringify(brut), 0);
    expect(m.evt).toBeNull();
    expect(m.classement).toHaveLength(5);
    expect(m.classement[0].date).toBe('');
  });
});
