import { describe, expect, it } from 'vitest';
import { acheter, cliquer, etatInitial } from './economie';
import { CLE, CLE_CORROMPUE, charger, deserialiser, exporter, serialiser, importer, sauver, type Stockage } from './sauvegarde';

const memoire = (): Stockage & { d: Record<string, string> } => {
  const d: Record<string, string> = {};
  return { d, getItem: (k) => d[k] ?? null, setItem: (k, v) => void (d[k] = v) };
};

describe('sauvegarde (MEC-06, §13)', () => {
  it('aller-retour conserve l\'état', () => {
    const s = memoire();
    const e = etatInitial(0);
    for (let i = 0; i < 20; i++) { cliquer(e); e.temps += 5; } // T294 : clics espacés (pas de combo)
    e.patates = 20;
    acheter(e, 'OBJ-01', 1);
    e.ameliorations.push('UPG-01');
    e.reglages.langue = 'en';
    sauver(s, e, 1234);
    const { etat } = charger(s, 9999);
    expect(etat).toMatchObject({ patates: 5, clics: 20, t: 1234, ameliorations: ['UPG-01'] });
    expect(etat!.temps).toBe(100);
    expect(etat!.objets['OBJ-01']).toBe(1);
    expect(etat!.reglages.langue).toBe('en');
  });
  it('aucune sauvegarde → null', () => {
    expect(charger(memoire())).toEqual({ etat: null, corrompue: false });
  });
  it('JSON corrompu → ignoré et copié de côté', () => {
    const s = memoire();
    s.setItem(CLE, '{pas du json');
    expect(charger(s)).toEqual({ etat: null, corrompue: true });
    expect(s.d[CLE_CORROMPUE]).toBe('{pas du json');
  });
  it('valeurs aberrantes nettoyées', () => {
    const s = memoire();
    s.setItem(CLE, JSON.stringify({ v: 1, patates: -5, clics: 'x', objets: { 'OBJ-01': 3.7 }, ameliorations: ['UPG-01', 'HACK'] }));
    const { etat } = charger(s);
    expect(etat!.patates).toBe(0);
    expect(etat!.clics).toBe(0);
    expect(etat!.objets['OBJ-01']).toBe(3);
    expect(etat!.ameliorations).toEqual(['UPG-01']);
  });
  it('nombres excessifs bornés, doublons retirés', () => {
    const s = memoire();
    s.setItem(CLE, JSON.stringify({ v: 1, patates: 1e308, cumul: 'NaN', clics: null, succes: ['SUC-01', 'SUC-01', 'SUC-02'] }));
    const { etat } = charger(s);
    expect(etat!.patates).toBe(1e300);
    expect(Number.isFinite(etat!.cumul)).toBe(true);
    expect(etat!.clics).toBe(0);
    expect(etat!.succes).toEqual(['SUC-01', 'SUC-02']);
  });
  it('export/import texte', () => {
    const e = etatInitial(0);
    e.patates = 42;
    expect(importer(exporter(e)).patates).toBe(42);
    expect(() => importer('n\'importe quoi')).toThrow();
  });
});

describe('sauvegarde du prestige', () => {
  it('conserve graines et saisons, borne les valeurs invalides', () => {
    const e = etatInitial(0);
    e.graines = 7; e.saisonsJouees = 2; e.objets['OBJ-05'] = 3;
    e.defense = [null, { id: 'poule', niveau: 2, paye: 450 }];
    const r = deserialiser(serialiser(e), 0);
    expect(r.graines).toBe(7);
    expect(r.saisonsJouees).toBe(2);
    expect(r.objets['OBJ-05']).toBe(3);
    expect(r.defense).toEqual([null, { id: 'poule', niveau: 2, paye: 450 }]);
    expect(deserialiser(JSON.stringify({ v: 1, defense: [{ id: 'canon', niveau: 9 }, { id: 'poule', niveau: 9, paye: -1 }] }), 0).defense)
      .toEqual([null, { id: 'poule', niveau: 4, paye: 0 }]);
    const b = deserialiser(JSON.stringify({ v: 1, graines: -5, saisonsJouees: 'x' }), 0);
    expect(b.graines).toBe(0);
    expect(b.saisonsJouees).toBe(0);
  });
});

describe('réglages T237 : volumes et secousse', () => {
  it('relus dans 0..1, valeurs par défaut si absents ou invalides', () => {
    const e = etatInitial(0, () => 0);
    e.reglages.volSon = 0.3; e.reglages.volMusique = 0; e.reglages.secousse = 1;
    expect(deserialiser(serialiser(e), 0).reglages).toMatchObject({ volSon: 0.3, volMusique: 0, secousse: 1 });
    const b = deserialiser(JSON.stringify({ v: 1, reglages: { volSon: 7, volMusique: -1, secousse: 'x' } }), 0).reglages;
    expect(b).toMatchObject({ volSon: 1, volMusique: 0, secousse: 0.6 });
    expect(deserialiser(JSON.stringify({ v: 1, reglages: { son: true } }), 0).reglages).toMatchObject({ volSon: 0.8, volMusique: 0.5 });
  });
});
