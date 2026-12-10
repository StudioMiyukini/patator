import { describe, expect, it } from 'vitest';
import { CONTRATS, PUREE } from '../donnees/vague5';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';
import { QUETES } from '../donnees/quetes';
import { etatInitial, finAtteinte, nouvelleSaison, pureeParS, tick } from './economie';
import { coursPuree, livrerContrat, majContrat, vendrePuree } from './puree';
import { deserialiser, serialiser } from './sauvegarde';

const etat = () => {
  const e = etatInitial(0, () => 0.5);
  e.objets['OBJ-04'] = 10;
  return e;
};

describe('T269 purée (RES-03)', () => {
  it('produite par OBJ-04..07 selon PUREE.parObjet, gardée au prestige', () => {
    const e = etat();
    expect(pureeParS(e)).toBeCloseTo(10 * PUREE.parObjet['OBJ-04']!);
    tick(e, 10, () => 0.99);
    expect(e.puree).toBeCloseTo(100 * PUREE.parObjet['OBJ-04']!);
    e.cumul = 1e6;
    nouvelleSaison(e);
    expect(e.puree).toBeGreaterThan(0);
    expect(pureeParS(etatInitial(0))).toBe(0);
  });
});

describe('T269 cours fluctuant de la purée', () => {
  it('déterministe, borné, et qui varie vraiment', () => {
    const vals = Array.from({ length: 200 }, (_, i) => coursPuree(i * 17));
    for (const v of vals) {
      expect(v).toBeGreaterThanOrEqual(PUREE.coursMin);
      expect(v).toBeLessThanOrEqual(PUREE.coursMax);
    }
    expect(Math.max(...vals) - Math.min(...vals)).toBeGreaterThan(0.8);
    expect(coursPuree(1234)).toBe(coursPuree(1234));
  });
  it('vendre : patates = quantité × prix × cours, ajoutées au cumul', () => {
    const e = etat();
    e.puree = 10;
    const g = vendrePuree(e, 4);
    expect(g).toBeCloseTo(4 * PUREE.prix * coursPuree(e.temps));
    expect(e.puree).toBe(6);
    expect(e.cumul).toBeCloseTo(g);
    expect(vendrePuree(e, 'tout')).toBeGreaterThan(0);
    expect(e.puree).toBe(0);
    expect(vendrePuree(e, 5)).toBe(0);
  });
});

describe('T269 contrats PNJ', () => {
  it('textes FR/EN ; aucun contrat sans production de purée', () => {
    expect(FR.contratTitre.length + EN.contratTitre.length).toBeGreaterThan(4);
    const e = etatInitial(0, () => 0.5);
    majContrat(e);
    expect(e.contrat).toBeNull();
  });
  it('contrat proposé : quantité ~ production × fenêtre, PNJ en rotation, délai', () => {
    const e = etat();
    expect(majContrat(e)).toBe('nouveau');
    const c = e.contrat!;
    expect(c.qte).toBe(Math.ceil(Math.max(CONTRATS.min, pureeParS(e) * CONTRATS.fenetreS)));
    expect(c.fin).toBe(e.temps + CONTRATS.delaiS);
    expect(c.pnj).toBe('rosalie');
  });
  it('livrer : purée retirée, graine + patates, compteur, pause avant le suivant', () => {
    const e = etat();
    majContrat(e);
    const q = e.contrat!.qte;
    e.puree = q - 1;
    expect(livrerContrat(e, 100)).toBe(false);
    e.puree = q + 5;
    expect(livrerContrat(e, 100)).toBe(true);
    expect(e.puree).toBe(5);
    expect(e.contrats).toBe(1);
    expect(e.graines).toBe(CONTRATS.graines);
    expect(e.patates).toBeCloseTo(100 * CONTRATS.ppsS);
    expect(e.contrat).toBeNull();
    expect(majContrat(e)).toBeNull();
    e.temps += CONTRATS.pauseS;
    expect(majContrat(e)).toBe('nouveau');
    expect(e.contrat!.pnj).toBe('bartholome');
    expect(e.contrat!.qte).toBeGreaterThan(q);
  });
  it('expiré à la fin du délai, sans récompense', () => {
    const e = etat();
    majContrat(e);
    e.temps += CONTRATS.delaiS;
    expect(majContrat(e)).toBe('expire');
    expect(e.contrats).toBe(0);
    expect(e.contrat).toBeNull();
  });
});

describe('T269 fin de V1 rééquilibrée', () => {
  it('nuit 10, ou 15 quêtes ET CONTRATS.pourFin contrats', () => {
    const e = etatInitial(0, () => 0);
    e.quetes = QUETES.slice(0, 15).map((q) => q.id);
    expect(finAtteinte(e)).toBe(false);
    e.contrats = CONTRATS.pourFin;
    expect(finAtteinte(e)).toBe(true);
    e.quetes = [];
    e.nuits = 10;
    expect(finAtteinte(e)).toBe(true);
  });
  it('sauvegarde : purée, contrat (PNJ en liste blanche, bornes), compteur', () => {
    const e = etat();
    majContrat(e);
    e.puree = 12.5; e.contrats = 3;
    const r = deserialiser(serialiser(e), 0);
    expect(r.puree).toBe(12.5);
    expect(r.contrats).toBe(3);
    expect(r.contrat).toEqual(e.contrat);
    const brut = JSON.parse(serialiser(e));
    brut.contrat = { k: 0, qte: 5, fin: 1e12, pnj: 'pirate' };
    brut.contrats = -4;
    const m = deserialiser(JSON.stringify(brut), 0);
    expect(m.contrat).toBeNull();
    expect(m.contrats).toBe(0);
  });
});
