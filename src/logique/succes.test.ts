import { describe, expect, it } from 'vitest';
import { mesureSucces, SUCCES } from '../donnees/contenu';
import { SUCCES_V3 } from '../donnees/v3';
import { EN } from '../donnees/lang-en';
import { FR } from '../donnees/lang-fr';
import { appliquerNuit, etatInitial, verifierSucces } from './economie';
import { deserialiser, serialiser } from './sauvegarde';

describe('succès (T236 : +20, dont 5 cachés)', () => {
  it('54 succès uniques (T258 : +10 cachés, T280 et T285 : +4 dont 1 caché chacun, T299 : +10 cachés), 27 cachés avec icône, textes FR et EN', () => {
    expect(SUCCES).toHaveLength(54);
    expect(new Set(SUCCES.map((s) => s.id)).size).toBe(54);
    const caches = SUCCES.filter((s) => s.cache);
    expect(caches).toHaveLength(27);
    expect(new Set(caches.map((s) => s.icone)).size).toBe(5);
    for (const s of SUCCES) for (const L of [FR, EN]) {
      expect(L.SUC[s.id][0].length).toBeGreaterThan(0);
      expect(L.SUC[s.id][1].length).toBeGreaterThan(0);
    }
  });
  it('fiches v3 : chaque mesure est comprise par le moteur (dont les 5 nouvelles)', () => {
    const e = etatInitial(0, () => 0);
    expect(verifierSucces(e)).toEqual([]);
    e.equipement = ['EQP-01', 'EQP-02', 'EQP-03', 'EQP-04', 'EQP-05', 'EQP-06', 'EQP-07', 'EQP-08'];
    e.quetes = Array.from({ length: 15 }, (_, i) => `QUE-${String(i + 1).padStart(2, '0')}`);
    e.bossTues = 1; e.saisonsJouees = 3;
    e.rares = ['rare-01', 'rare-02', 'rare-03', 'rare-04', 'rare-05', 'rare-06', 'rare-07', 'rare-08', 'rare-09', 'rare-10', 'rare-11', 'rare-12'];
    const n = verifierSucces(e);
    for (const id of ['SUC-09', 'SUC-20', 'SUC-21', 'SUC-22', 'SUC-23', 'SUC-24', 'SUC-25', 'SUC-26']) expect(n).toContain(id);
    for (const f of SUCCES_V3) expect(mesureSucces({ ...e, objets: { ...e.objets } }, f.condition.mesure), f.id).toBeGreaterThanOrEqual(0);
  });
  it('boss vaincu compté par appliquerNuit, même en cas de défaite', () => {
    const e = etatInitial(0, () => 0);
    appliquerNuit(e, { victoire: false, vol: 0, gain: 0, graines: 0, boss: 1 });
    expect(e.bossTues).toBe(1);
  });
  it('sauvegarde : tous les identifiants connus relus, les autres ignorés', () => {
    const e = etatInitial(0, () => 0);
    e.succes = ['SUC-01', 'SUC-26'];
    expect(deserialiser(serialiser(e), 0).succes).toEqual(['SUC-01', 'SUC-26']);
    expect(deserialiser(JSON.stringify({ v: 1, succes: ['SUC-99', 'SUC-07', 'SUC-07', 'x'] }), 0).succes).toEqual(['SUC-07']);
  });
});
