import { describe, expect, it } from 'vitest';
import { appliquerNuit, etatInitial, fonderTerroir, nouvelleSaison, verifierSucces } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { appliquerRush, nouveauRush } from './rush';
import { JOURNAL, daterJournal, filtrerJournal, journalSur, noterJournal } from './journal';

describe('journal de ferme (T297, GDD §32.1)', () => {
  it('prestige, monde, succès, nuit, boss, rush notés par la logique', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-01'] = 1;
    e.clics = 1; e.cumul = 1;
    expect(verifierSucces(e).length).toBeGreaterThan(0);
    expect(e.journal.some((x) => x.c === 'succes')).toBe(true);
    e.cumul = 4e12; e.temps = 100;
    const g = nouvelleSaison(e);
    expect(e.journal).toContainEqual({ t: 100, d: '', c: 'prestige', k: '', v: g });
    expect(e.journal).toContainEqual({ t: 100, d: '', c: 'monde', k: 'MON-03', v: 0 });
    appliquerNuit(e, { victoire: true, vol: 0, gain: 0, graines: 1, boss: 1 }, () => 0.99);
    expect(e.journal.filter((x) => x.c === 'nuit' || x.c === 'boss').map((x) => [x.c, x.v])).toEqual([['nuit', 1], ['boss', 1]]);
    const n = nouveauRush(1, 5, 10); n.bossTues = 2;
    appliquerRush(e, n, 1, '2026-12-04');
    expect(e.journal[e.journal.length - 1]).toMatchObject({ c: 'rush', v: 2000 });
  });
  it('terroir noté', () => {
    const e = etatInitial(0, () => 0);
    e.graines = 1e6;
    const p = fonderTerroir(e);
    expect(p).toBeGreaterThan(0);
    expect(e.journal[e.journal.length - 1]).toMatchObject({ c: 'terroir', v: p });
  });
  it('daté, filtré (récent d\'abord), borné', () => {
    const e = { temps: 0, journal: [] as ReturnType<typeof journalSur> };
    noterJournal(e, 'nuit', '', 1); e.temps = 5; noterJournal(e, 'prestige', '', 3);
    expect(daterJournal(e, '2026-12-04')).toBe(2);
    expect(daterJournal(e, '2026-12-05')).toBe(0);
    expect(filtrerJournal(e, null).map((x) => x.c)).toEqual(['prestige', 'nuit']);
    expect(filtrerJournal(e, 'nuit')).toHaveLength(1);
    for (let i = 0; i < 300; i++) noterJournal(e, 'succes', 'SUC-01');
    expect(e.journal).toHaveLength(JOURNAL.max);
  });
  it('sauvegarde relue et nettoyée', () => {
    const e = etatInitial(0, () => 0);
    e.temps = 50;
    noterJournal(e, 'monde', 'MON-05');
    daterJournal(e, '2026-12-04');
    expect(deserialiser(serialiser(e), 0).journal).toEqual(e.journal);
    expect(journalSur([{ t: 1, c: 'pirate' }, { t: 1e9, c: 'nuit', d: '<b>', k: '<img>', v: -2 }, 3], 10)).toEqual([{ t: 10, d: '', c: 'nuit', k: '', v: 0 }]);
  });
});

describe('option des raccourcis à une touche (T265, audit T297, WCAG 2.1.4)', () => {
  it('activés par défaut ; désactivation sauvegardée ; anciennes sauvegardes : activés', () => {
    const e = etatInitial(0, () => 0);
    expect(e.reglages.raccourcis).toBe(true);
    e.reglages.raccourcis = false;
    expect(deserialiser(serialiser(e), 0).reglages.raccourcis).toBe(false);
    expect(deserialiser(JSON.stringify({ v: 1, reglages: { son: true } }), 0).reglages.raccourcis).toBe(true);
  });
});
