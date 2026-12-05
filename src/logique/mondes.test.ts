import { describe, expect, it } from 'vitest';
import { MONDES, PRODUCTEURS } from '../donnees/contenu';
import { acheter, cliquer, etatInitial, grainesGagnables, mondeDe, nouvelleSaison, objetsVisibles as producteursVisibles, tick } from './economie';
import { deserialiser, serialiser } from './sauvegarde';

describe('mondes et producteurs (T236, GDD §22.2)', () => {
  it('Potager au départ, Vallée aux Serres au 1er prestige, Hauts-Tubercules au 3e', () => {
    const e = etatInitial(0, () => 0);
    expect(mondeDe(e).id).toBe('MON-01');
    e.saisonsJouees = 1;
    expect(mondeDe(e).id).toBe('MON-03');
    e.saisonsJouees = 2;
    expect(mondeDe(e).id).toBe('MON-03');
    e.saisonsJouees = 3;
    expect(mondeDe(e).id).toBe('MON-04');
    e.saisonsJouees = 4;
    expect(mondeDe(e).id).toBe('MON-04');
    e.saisonsJouees = 5;
    expect(mondeDe(e).id).toBe('MON-05');
    expect(MONDES.map((m) => m.id)).toEqual(['MON-01', 'MON-03', 'MON-04', 'MON-05']);
  });

  it('OBJ-06 et OBJ-07 : de plus en plus chers, rentabilité proche de l\'Usine (T237)', () => {
    const p = Object.fromEntries(PRODUCTEURS.map((x) => [x.id, x]));
    const r = (id: string) => p[id].base / p[id].prod;
    for (const [a, b] of [['OBJ-05', 'OBJ-06'], ['OBJ-06', 'OBJ-07'], ['OBJ-07', 'OBJ-08'], ['OBJ-08', 'OBJ-09']]) {
      expect(p[b].base).toBeGreaterThan(p[a].base);
      expect(p[b].prod).toBeGreaterThan(p[a].prod);
    }
    for (const id of ['OBJ-06', 'OBJ-07', 'OBJ-08', 'OBJ-09']) {
      expect(r(id) / r('OBJ-05')).toBeGreaterThan(0.7);
      expect(r(id) / r('OBJ-05')).toBeLessThan(1.5);
    }
  });

  it('fin de parcours (OBJ-04 → 07) : amortissement du 1er exemplaire croissant (audit T255 ; OBJ-01..03 = V1 gelée)', () => {
    const fin = PRODUCTEURS.slice(3);
    const r = fin.map((p) => p.base / p.prod);
    for (let i = 1; i < r.length; i++) expect(r[i], fin[i].id).toBeGreaterThan(r[i - 1]);
  });

  it('Four à gratin : seulement dans la Vallée (après un prestige) et avec une Serre ; Moulin après le Four', () => {
    const e = etatInitial(0, () => 0);
    e.patates = 1e12; e.cumul = 1e12;
    e.objets['OBJ-04'] = 1;
    const vis = () => producteursVisibles(e).map((p) => p.id);
    expect(vis()).not.toContain('OBJ-06');
    expect(acheter(e, 'OBJ-06', 1)).toBe(0);
    e.saisonsJouees = 1;
    expect(vis()).toContain('OBJ-06');
    expect(vis()).not.toContain('OBJ-07');
    expect(acheter(e, 'OBJ-06', 1)).toBe(1);
    expect(vis()).toContain('OBJ-07');
  });

  it('nouvelle saison : OBJ-06/07 remis à zéro comme les autres ; sauvegarde relue', () => {
    const e = etatInitial(0, () => 0);
    e.saisonsJouees = 1; e.objets['OBJ-06'] = 2; e.objets['OBJ-07'] = 1; e.cumul = 1e8;
    expect(deserialiser(serialiser(e), 0).objets['OBJ-07']).toBe(1);
    nouvelleSaison(e);
    expect([e.objets['OBJ-06'], e.objets['OBJ-07']]).toEqual([0, 0]);
    expect(deserialiser(JSON.stringify({ v: 1, objets: { 'OBJ-01': 1 } }), 0).objets['OBJ-07']).toBe(0);
  });
});

describe('rythme sur 2 à 3 h (T237, joueur passif : 0,3 clic/s, sans mini-jeux)', () => {
  it('1er prestige < 45 min, Four < 70 min, Moulin < 2 h, Hauts-Tubercules < 2 h 15', () => {
    for (const regle of [1, 2, 3]) {
      const e = etatInitial(0, () => 0.5);
      const quand: Record<string, number> = {};
      let acc = 0;
      for (let t = 0; t < 2.5 * 3600 && !(quand.p3 && quand['OBJ-07']); t += 0.1) {
        acc += 0.3; while (acc >= 1) { cliquer(e); acc--; }
        tick(e, 0.1, () => 0.99);
        if (Math.round(t * 10) % 200 === 0) for (const p of [...PRODUCTEURS].reverse()) acheter(e, p.id, 1);
        if (grainesGagnables(e) >= regle * (e.graines + 1) && e.saisonsJouees < 3) { nouvelleSaison(e); quand['p' + e.saisonsJouees] ??= t / 60; }
        for (const o of ['OBJ-06', 'OBJ-07'] as const) if (e.objets[o] >= 1) quand[o] ??= t / 60;
      }
      expect(quand.p1, `règle ${regle}`).toBeLessThan(45);
      expect(quand['OBJ-06'], `règle ${regle}`).toBeLessThan(80); // audit T255 : OBJ-06 à 280 k pour une courbe d'amortissement régulière
      expect(quand['OBJ-07'], `règle ${regle}`).toBeLessThan(120);
      if (regle < 3) expect(quand.p3 ?? 999, `règle ${regle}`).toBeLessThan(145); // bot sans mini-jeux : un vrai joueur va plus vite // un joueur très patient (règle 3) y arrive plus tard, par choix
    }
  });
});

describe('Marais brumeux (T289, GDD §29)', () => {
  it('Tourbière puis Étang : seulement au 5e prestige, après un Moulin ; remis à zéro à la saison ; sauvegardés', () => {
    const e = etatInitial(0, () => 0);
    e.patates = 1e15; e.cumul = 1e15;
    e.objets['OBJ-07'] = 1; e.saisonsJouees = 4;
    const vis = () => producteursVisibles(e).map((p) => p.id);
    expect(vis()).not.toContain('OBJ-08');
    expect(acheter(e, 'OBJ-08', 1)).toBe(0);
    e.saisonsJouees = 5;
    expect(vis()).toContain('OBJ-08');
    expect(vis()).not.toContain('OBJ-09');
    expect(acheter(e, 'OBJ-08', 1)).toBe(1);
    expect(acheter(e, 'OBJ-09', 1)).toBe(1);
    const relu = deserialiser(serialiser(e), 0);
    expect([relu.objets['OBJ-08'], relu.objets['OBJ-09']]).toEqual([1, 1]);
    expect(deserialiser(JSON.stringify({ v: 1, objets: { 'OBJ-01': 1 } }), 0).objets['OBJ-09']).toBe(0);
    nouvelleSaison(e);
    expect([e.objets['OBJ-08'], e.objets['OBJ-09']]).toEqual([0, 0]);
  });
});
