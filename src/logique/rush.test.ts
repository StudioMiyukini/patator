import { describe, expect, it } from 'vitest';
import { RUSH } from '../donnees/rush';
import { etatInitial } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { appliquerRush, nouveauRush, ordreBoss, rushDisponible, scoreRush, semaineDe } from './rush';
import { tickNuit } from './nuit';

const LUNDI = Date.UTC(2026, 10, 30, 12); // lundi 30/11/2026
describe('boss-rush hebdomadaire (T290, GDD §29.4)', () => {
  it('semaine : change le lundi, pas le dimanche', () => {
    const s = semaineDe(LUNDI);
    expect(semaineDe(LUNDI + 6 * 86400000)).toBe(s);
    expect(semaineDe(LUNDI + 7 * 86400000)).toBe(s + 1);
    expect(semaineDe(LUNDI - 86400000)).toBe(s - 1);
  });
  it('ordre des 3 boss : fixé par la semaine, permutation complète', () => {
    const o = ordreBoss(2900);
    expect(o).toEqual(ordreBoss(2900));
    expect([...o].sort()).toEqual([...RUSH.boss].sort());
    const ordres = new Set(Array.from({ length: 20 }, (_, i) => ordreBoss(i).join()));
    expect(ordres.size).toBeGreaterThan(1);
  });
  it('ouvert après la nuit 5', () => {
    const e = etatInitial(0, () => 0);
    expect(rushDisponible(e)).toBe(false);
    e.nuits = 5;
    expect(rushDisponible(e)).toBe(true);
  });
  it('file : un boss par « vague », espacés, PV à l\'échelle des nuits du joueur', () => {
    const n = nouveauRush(2900, 8, 100);
    expect(n.rush).toBe(true);
    expect(n.file.map((f) => f.v)).toEqual(ordreBoss(2900));
    expect(n.file.map((f) => f.vague)).toEqual([1, 2, 3]);
    expect(n.file[1].t - n.file[0].t).toBe(RUSH.espacementS);
    expect(n.n).toBe(8);
    expect(nouveauRush(2900, 1, 100).n).toBe(RUSH.nuitsMin);
  });
  it('sans tour : les boss passent, score plancher 0, finit', () => {
    const n = nouveauRush(1, 5, 10);
    for (let i = 0; i < 40000 && !n.finie; i++) tickNuit(n, 0.1);
    expect(n.finie).toBe(true);
    expect(n.fuites).toBeGreaterThan(0);
    expect(scoreRush(n)).toBeGreaterThanOrEqual(0);
  });
  it('score = 1000/boss + 10/vermine − 100/fuite', () => {
    const n = nouveauRush(1, 5, 10);
    n.bossTues = 2; n.tues = 7; n.fuites = 1;
    expect(scoreRush(n)).toBe(2000 + 70 - 100);
  });
  it('appliquer : graines ≤ 3 par semaine, classement top 5, récompenses uniques une fois, semaines complètes', () => {
    const e = etatInitial(0, () => 0);
    const n = nouveauRush(10, 5, 10);
    n.bossTues = 3; n.tues = 3;
    const r1 = appliquerRush(e, n, 10, '2026-12-04');
    expect(r1.graines).toBe(3);
    expect(e.graines).toBe(3);
    expect(r1.nouvelles).toEqual(['BRU-01', 'BRU-02']);
    expect(r1.rang).toBe(1);
    const r2 = appliquerRush(e, n, 10, '2026-12-04');
    expect([r2.graines, r2.nouvelles.length]).toEqual([0, 0]);
    expect(e.rush.semaines).toBe(1);
    appliquerRush(e, n, 11, '2026-12-11');
    const r3 = appliquerRush(e, n, 12, '2026-12-18');
    expect(r3.nouvelles).toEqual(['BRU-03']);
    expect(e.rush.semaines).toBe(3);
    for (let i = 0; i < 6; i++) appliquerRush(e, { ...n, bossTues: 0, tues: i }, 12, 'x');
    expect(e.rush.classement).toHaveLength(RUSH.classement);
    expect(e.rush.classement[0].score).toBe(3030);
  });
  it('sauvegarde : relue, bornée, liste blanche des récompenses', () => {
    const e = etatInitial(0, () => 0);
    const n = nouveauRush(10, 5, 10);
    n.bossTues = 3;
    appliquerRush(e, n, 10, '2026-12-04');
    const r = deserialiser(serialiser(e), 0);
    expect(r.rush).toEqual(e.rush);
    const sale = deserialiser(JSON.stringify({ v: 1, rush: { semaine: 'x', grainesSemaine: 99, semaines: -4, derniere: 1e99, recompenses: ['BRU-02', 'HACK', 'BRU-02'], classement: [{ score: 1e309, date: 5 }, 7] } }), 0);
    expect(sale.rush.grainesSemaine).toBe(RUSH.grainesSemaine);
    expect(sale.rush.semaines).toBe(0);
    expect(sale.rush.recompenses).toEqual(['BRU-02']);
    expect(sale.rush.classement).toHaveLength(1);
    expect(Number.isFinite(sale.rush.classement[0].score)).toBe(true);
  });
});
