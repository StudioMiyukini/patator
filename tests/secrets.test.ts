// Recette T299 : succès secrets SUC-45..54 (obtention, masquage, FR/EN, pas d'obtention prématurée).
import { describe, expect, it } from 'vitest';
import { etatInitial, verifierSucces } from '../src/logique/economie';
import { SUCCES } from '../src/donnees/contenu';
import fiches from '../src/donnees/succes-v4.json';

const ids = Array.from({ length: 10 }, (_, i) => `SUC-${45 + i}`);
const a = (e: any, id: string) => (verifierSucces(e) as string[]).includes(id) || e.succes.includes(id);
const avec = (patch: (e: any) => void) => { const e: any = etatInitial(0, () => 0.5); patch(e); return e; };

describe('succès secrets T299', () => {
  it('10 fiches FR+EN, cachés', () => {
    const f = (fiches as any[]).filter((x) => ids.includes(x.id));
    expect(f.length).toBe(10);
    for (const x of f) { expect(x.fr.nom).toBeTruthy(); expect(x.en.nom).toBeTruthy(); expect(x.fr.description).toBeTruthy(); expect(x.en.description).toBeTruthy(); }
    for (const id of ids) expect(SUCCES.find((s) => s.id === id)?.cache).toBe(true);
  });
  it('aucun obtenu sur partie neuve', () => { const e: any = etatInitial(0, () => 0.5); verifierSucces(e); for (const id of ids) expect(e.succes).not.toContain(id); });
  const cas: [string, (e: any) => void][] = [
    ['SUC-45', (e) => { e.saisonsJouees = 3; e.nuits = 5; }],
    ['SUC-46', (e) => { e.combo = { n: 25 }; }],
    ['SUC-47', (e) => { e.auto.producteurs = true; e.auto.ameliorations = true; }],
    ['SUC-48', (e) => { e.deco = ['a', 'b', 'c', 'd']; }],
    ['SUC-49', (e) => { e.mods = ['MOD-01', 'MOD-02', 'MOD-03']; }],
    ['SUC-50', (e) => { e.journal = Array.from({ length: 50 }, (_, i) => ({ i })); }],
    ['SUC-51', (e) => { e.rush = { ...e.rush, semaines: 3 }; }],
    ['SUC-52', (e) => { e.contrats = 20; }],
    ['SUC-53', (e) => { e.voies = { a: 1, b: 1, c: 1 }; }],
    ['SUC-54', (e) => { e.defisFaits = { 'DEF-01': 1, 'DEF-02': 1, 'DEF-03': 1, 'DEF-04': 1 }; }],
  ];
  for (const [id, p] of cas) it(`${id} obtenu à la condition`, () => { expect(a(avec(p), id)).toBe(true); });
  it('SUC-47 non obtenu avec un seul réglage', () => { const e = avec((x) => { x.auto.producteurs = true; }); verifierSucces(e); expect(e.succes).not.toContain('SUC-47'); });
});
