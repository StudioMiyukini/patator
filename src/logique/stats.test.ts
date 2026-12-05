import { describe, expect, it } from 'vitest';
import { etatInitial } from './economie';
import { duree, statistiques } from './stats';

describe('statistiques', () => {
  it('formate une durée de jeu', () => {
    expect(duree(0)).toBe('0 min');
    expect(duree(59)).toBe('0 min');
    expect(duree(125 * 60 + 30)).toBe('2 h 05 min');
  });
  it('liste les compteurs avec les totaux', () => {
    const e = etatInitial(0, () => 0.5);
    e.cumul = 1500; e.xp = 8000; e.clics = 42; e.nuits = 3; e.bossTues = 1; e.marches = 2;
    e.varietes = ['soleil', 'aurore']; e.rares = ['rare-01']; e.quetes = ['QUE-01']; e.saisonsJouees = 2; e.temps = 3600;
    const s = Object.fromEntries(statistiques(e, 'fr').map((l) => [l.cle, l.valeur]));
    expect(s.cumul).toMatch(/^1\s500$/);
    expect(s.clics).toBe('42');
    expect(s.temps).toBe('1 h 00 min');
    expect(s.nuits).toBe('3');
    expect(s.boss).toBe('1');
    expect(s.album).toBe('3 / 32');
    expect(s.quetes).toMatch(/^1 \/ \d+$/);
    expect(s.succes).toMatch(/^0 \/ \d+$/);
    expect(s.saisons).toBe('2');
    expect(s.niveau).toBe('2');
  });
});
