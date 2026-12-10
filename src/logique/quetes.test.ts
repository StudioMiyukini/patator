import { describe, expect, it } from 'vitest';
import { RARES, HYBRIDES } from '../donnees/contenu';
import { PNJ, QUETES, type PnjId } from '../donnees/quetes';
import { EN } from '../donnees/lang-en';
import { FR } from '../donnees/lang-fr';
import { appliquerMarche, etatInitial, finAtteinte, pps } from './economie';
import { pnjVisible, progres, queteCourante, rendre, rendables } from './quetes';
import { deserialiser, serialiser } from './sauvegarde';

describe('quêtes (T233, GDD §22.3)', () => {
  it('21 quêtes (15 + 6 de fin T258) : 8 Rosalie, 6 Bartholomé, 7 Vieux Tubercule', () => {
    const nb = (p: PnjId) => QUETES.filter((q) => q.pnj === p).length;
    expect(QUETES).toHaveLength(21);
    expect([nb('rosalie'), nb('bartholome'), nb('vieux-tubercule')]).toEqual([8, 6, 7]);
    expect(new Set(QUETES.map((q) => q.id)).size).toBe(21);
  });

  it('dialogues FR et EN : ≤ 3 bulles de ≤ 80 caractères, pour chaque quête', () => {
    for (const L of [FR, EN]) {
      for (const p of PNJ) expect(L.PNJ[p].nom.length).toBeGreaterThan(0);
      for (const q of QUETES) {
        const d = L.QUETES[q.id];
        expect(d.demande.length).toBeGreaterThan(0);
        expect(d.demande.length + 1).toBeLessThanOrEqual(3);
        for (const b of [...d.demande, d.merci, d.objectif]) {
          expect(b.length, `${q.id} « ${b} »`).toBeLessThanOrEqual(80);
          expect(b.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('une quête à la fois par PNJ, dans l\'ordre ; rendue une seule fois', () => {
    const e = etatInitial(0, () => 0);
    const q1 = queteCourante(e, 'rosalie')!;
    expect(q1.id).toBe('QUE-01');
    expect(rendre(e, 'rosalie')).toBeNull(); // objectif non atteint
    e.clics = q1.cible;
    expect(progres(e, q1)).toBe(1);
    expect(rendables(e)).toContain('rosalie');
    const avant = e.patates;
    const r = rendre(e, 'rosalie');
    expect(r?.quete.id).toBe('QUE-01');
    expect(e.patates).toBeGreaterThan(avant);
    expect(e.quetes).toEqual(['QUE-01']);
    expect(queteCourante(e, 'rosalie')!.id).toBe('QUE-02');
    expect(rendre(e, 'rosalie')).toBeNull();
  });

  it('récompenses : patates = PPS × s (min 100), graines, équipement sans doublon', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-01'] = 20; e.objets['OBJ-02'] = 6; e.objets['OBJ-03'] = 5;
    for (const q of QUETES) {
      const g = { p: e.patates, gr: e.graines, eq: e.equipement.length };
      e.quetes = QUETES.slice(0, QUETES.indexOf(q)).map((x) => x.id); // force l'ordre
      // objectif atteint artificiellement
      e.clics = 1e9; e.cumul = 1e15; e.nuits = 99; e.marches = 99; e.saisonsJouees = 99; e.xp = 1e15;
      e.varietes = Object.keys(HYBRIDES) as typeof e.varietes;
      e.rares = [...RARES]; e.bossTues = 99;
      if (queteCourante(e, q.pnj)?.id !== q.id) continue;
      const v = pps(e);
      expect(rendre(e, q.pnj)).not.toBeNull();
      const R = q.recompense;
      if (R.secondesPPS) expect(e.patates - g.p).toBeCloseTo(Math.max(100, v * R.secondesPPS));
      if (R.graines) expect(e.graines - g.gr).toBe(R.graines);
      if (R.eqp) expect(e.equipement).toContain(R.eqp);
      expect(new Set(e.equipement).size).toBe(e.equipement.length);
    }
    expect(e.quetes).toHaveLength(21);
    expect(QUETES.filter((q) => q.recompense.eqp).map((q) => q.recompense.eqp).sort())
      .toEqual(['EQP-01', 'EQP-02', 'EQP-03', 'EQP-04', 'EQP-05', 'EQP-06', 'EQP-07', 'EQP-08']);
  });

  it('PNJ visibles : Rosalie d\'emblée, Bartholomé avec le marché, Vieux Tubercule au Tracteur-Pomme ou après un prestige', () => {
    const e = etatInitial(0, () => 0);
    expect(PNJ.filter((p) => pnjVisible(e, p))).toEqual(['rosalie']);
    e.objets['OBJ-02'] = 1;
    expect(pnjVisible(e, 'bartholome')).toBe(true);
    expect(pnjVisible(e, 'vieux-tubercule')).toBe(false);
    e.saisonsJouees = 1;
    expect(pnjVisible(e, 'vieux-tubercule')).toBe(true);
  });

  it('marchés joués comptés', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-02'] = 1;
    appliquerMarche(e, 3);
    expect(e.marches).toBe(1);
  });

  it('sauvegarde : quêtes, marchés et équipement relus en liste blanche', () => {
    const e = etatInitial(0, () => 0);
    e.quetes = ['QUE-01', 'QUE-02']; e.marches = 4; e.equipement = ['EQP-01'];
    const r = deserialiser(serialiser(e), 0);
    expect([r.quetes, r.marches, r.equipement]).toEqual([['QUE-01', 'QUE-02'], 4, ['EQP-01']]);
    const b = deserialiser(JSON.stringify({ v: 1, quetes: ['QUE-01', 'QUE-01', 'pirate', 3], marches: -2, equipement: ['EQP-09', 'EQP-02', 'EQP-02'] }), 0);
    expect([b.quetes, b.marches, b.equipement]).toEqual([['QUE-01'], 0, ['EQP-02']]);
  });
});

describe('fin de V1 (T254)', () => {
  it('atteinte à la nuit 10 ou à la 15e quête ; « déjà vue » sauvegardée', () => {
    const e = etatInitial(0, () => 0);
    expect(finAtteinte(e)).toBe(false);
    e.nuits = 10;
    expect(finAtteinte(e)).toBe(true);
    e.nuits = 0; e.quetes = QUETES.map((q) => q.id);
    expect(finAtteinte(e)).toBe(false); // T269 : contrats requis en plus
    e.contrats = 99;
    expect(finAtteinte(e)).toBe(true);
    e.finVue = true;
    expect(deserialiser(serialiser(e), 0).finVue).toBe(true);
    expect(deserialiser(JSON.stringify({ v: 1, finVue: 'oui' }), 0).finVue).toBe(false);
  });
});
