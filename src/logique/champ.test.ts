import { describe, expect, it } from 'vitest';
import { ECLAIR, MILDIOU } from '../donnees/contenu';
import { appliquerEclair, appliquerMildiou, eclairDisponible, etatInitial, mildiouDisponible, pps, puissanceClic } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { CASES_ECLAIR, PartieEclair, PartieMildiou, facteurEclair, multMildiou } from './champ';

/** aléa déterministe */
const suite = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };

describe('MJ-02 Récolte éclair', () => {
  it('fait apparaître un objet par intervalle sur une case libre', () => {
    const p = new PartieEclair(suite(0.5, 0.9));
    p.avancer(ECLAIR.apparitionMs * 3);
    expect(p.objets).toHaveLength(4);
    expect(p.objets.every((o) => o.type === 'patate')).toBe(true);
    expect(new Set(p.objets.map((o) => o.cas)).size).toBe(4);
    expect(p.objets.every((o) => o.cas >= 0 && o.cas < CASES_ECLAIR)).toBe(true);
  });
  it('patate = +1, caillou = −2 s, case vide ou objet déjà pris = rien', () => {
    const p = new PartieEclair(suite(0, 0.9, 0, 0.1));
    p.avancer(ECLAIR.apparitionMs);
    const [a, b] = p.objets;
    expect(p.toucher(a.cas, ECLAIR.apparitionMs)).toBe('patate');
    expect(p.toucher(a.cas, ECLAIR.apparitionMs)).toBeNull();
    expect(p.score).toBe(1);
    expect(p.toucher(b.cas, ECLAIR.apparitionMs + 10)).toBe('caillou');
    expect(p.finMs()).toBe(ECLAIR.dureeMs - ECLAIR.penaliteMs);
  });
  it('un objet disparaît après vieMs', () => {
    const p = new PartieEclair(suite(0, 0.9));
    p.avancer(0);
    expect(p.toucher(p.objets[0].cas, ECLAIR.vieMs + 1)).toBeNull();
  });
  it('finit à 20 s, plus rien ne compte ensuite', () => {
    const p = new PartieEclair(suite(0.3, 0.9));
    expect(p.finie(ECLAIR.dureeMs - 1)).toBe(false);
    expect(p.finie(ECLAIR.dureeMs)).toBe(true);
    p.avancer(ECLAIR.dureeMs * 2);
    expect(p.objets.every((o) => o.nait < ECLAIR.dureeMs)).toBe(true);
    expect(p.toucher(0, ECLAIR.dureeMs)).toBeNull();
  });
  it('facteur = score/20 plafonné ×3', () => {
    expect(facteurEclair(0)).toBe(0);
    expect(facteurEclair(10)).toBe(0.5);
    expect(facteurEclair(40)).toBe(2);
    expect(facteurEclair(500)).toBe(3);
  });
  it('un joueur parfait atteint au moins ×2', () => {
    const p = new PartieEclair(suite(0.37, 0.71, 0.13, 0.55, 0.92));
    for (let t = 0; t < ECLAIR.dureeMs; t += 50) {
      p.avancer(t);
      for (const o of p.objets) if (o.type === 'patate' && !o.pris && o.nait <= t && t < o.meurt) p.toucher(o.cas, t);
    }
    expect(facteurEclair(p.score)).toBeGreaterThanOrEqual(2);
  });
  it('récompense : gain de 60 s de PPS × facteur, recharge', () => {
    const e = etatInitial(0);
    expect(eclairDisponible(e)).toBe(false);
    e.objets['OBJ-01'] = 10;
    expect(eclairDisponible(e)).toBe(true);
    const v = pps(e);
    const g = appliquerEclair(e, 40);
    expect(g).toBeCloseTo(v * 60 * 2);
    expect(e.patates).toBeCloseTo(g);
    expect(e.cumul).toBeCloseTo(g);
    expect(eclairDisponible(e)).toBe(false);
    e.temps += ECLAIR.rechargeS;
    expect(eclairDisponible(e)).toBe(true);
  });
});

describe('MJ-03 Lutte contre le mildiou', () => {
  it('tache nettoyée avant 3 s = +1, après = perdue', () => {
    const p = new PartieMildiou(suite(0));
    p.avancer(0);
    const x = p.taches[0];
    expect(p.toucher(x.cas, 2999)).toBe(true);
    expect(p.score()).toBe(1);
    p.avancer(MILDIOU.apparitionMs);
    const y = p.taches[1];
    expect(p.toucher(y.cas, y.nait + MILDIOU.vieMs)).toBe(false);
    expect(p.perdues(y.nait + MILDIOU.vieMs)).toBe(1);
  });
  it('grossit de 0 à 1 et ne déborde pas la grille 4×4', () => {
    const p = new PartieMildiou(suite(0.99));
    p.avancer(MILDIOU.dureeMs);
    expect(p.taches.every((x) => x.cas >= 0 && x.cas < 16)).toBe(true);
    expect(p.taille(p.taches[0], MILDIOU.vieMs / 2)).toBeCloseTo(0.5);
    expect(p.taille(p.taches[0], 1e9)).toBe(1);
    expect(p.finie(MILDIOU.dureeMs)).toBe(true);
  });
  it('bonus clic ×1 → ×2 pendant 2 min, sauvegardé et borné', () => {
    expect(multMildiou(0)).toBe(1);
    expect(multMildiou(MILDIOU.scoreRef * 5)).toBe(2);
    const e = etatInitial(0);
    e.objets['OBJ-02'] = 1;
    expect(mildiouDisponible(e)).toBe(true);
    const c = puissanceClic(e);
    expect(appliquerMildiou(e, MILDIOU.scoreRef)).toBe(2);
    expect(puissanceClic(e)).toBe(c * 2);
    expect(mildiouDisponible(e)).toBe(false);
    const f = deserialiser(serialiser(e), 0);
    expect(f.mildiou).toEqual(e.mildiou);
    e.temps += MILDIOU.bonusS;
    expect(puissanceClic(e)).toBe(c);
    const triche = JSON.parse(serialiser(e));
    triche.mildiou.mult = 1e9;
    triche.eclair = { prochain: -5 };
    const t = deserialiser(JSON.stringify(triche), 0);
    expect(t.mildiou.mult).toBe(2);
    expect(t.eclair.prochain).toBe(0);
  });
});
