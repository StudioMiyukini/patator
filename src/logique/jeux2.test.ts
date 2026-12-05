import { describe, expect, it } from 'vitest';
import { JEUX2, QUO } from '../donnees/vague5';
import { appliquerEclair, appliquerMj2, compteursQuo, etatInitial, pps, reclamerQuete } from './economie';
import { PartieMemoire, PartieTri, majQuo, manchePesee, mj2Pret, precisionPesee, progresQuo, semaineDe } from './jeux2';
import { deserialiser, serialiser } from './sauvegarde';

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };

describe('T284 mini-jeux MJ-06..08 (GDD §27)', () => {
  it('MJ-06 Tri : garder les saines, jeter les abîmées, temps écoulé = faux', () => {
    const p = new PartieTri(seq(0.9, 0.1, 0.5), 3);
    expect(p.lots).toEqual([true, false, true]);
    expect(p.repondre(true)).toBe(true);
    expect(p.repondre(true)).toBe(false);
    expect(p.repondre(null)).toBe(false);
    expect(p.finie).toBe(true);
    expect(p.score).toBeCloseTo(1 / 3);
  });
  it('MJ-07 Mémoire : paires, ratés à refermer, cartes ignorées', () => {
    const p = new PartieMemoire(() => 0, 2);
    expect([...p.cartes].sort()).toEqual([0, 0, 1, 1]);
    const a = p.cartes.indexOf(0);
    const b = p.cartes.lastIndexOf(0);
    const c = p.cartes.indexOf(1);
    expect(p.retourner(a)).toBe('une');
    expect(p.retourner(a)).toBe('ignore');
    expect(p.retourner(c)).toBe('rate');
    expect(p.retourner(b)).toBe('ignore');
    p.refermer();
    expect(p.retourner(a)).toBe('une');
    expect(p.retourner(b)).toBe('paire');
    expect(p.retourner(a)).toBe('ignore');
    expect(p.score).toBeCloseTo(0.5);
  });
  it('MJ-08 Pesée : cible atteignable par 3 poids, précision', () => {
    for (let k = 0; k < 20; k++) {
      const m = manchePesee(seq(k / 20, 0.3, 0.7, 0.1));
      expect(m.poids).toHaveLength(JEUX2.peseeLots);
      expect(m.poids.every((p) => p >= 100 && p <= 500)).toBe(true);
    }
    const m = { poids: [100, 200, 300, 400, 150, 250], cible: 600 };
    expect(precisionPesee(m, [0, 1, 2])).toBe(1);
    expect(precisionPesee(m, [3])).toBeCloseTo(400 / 600);
    expect(precisionPesee(m, [0, 0, 0])).toBeCloseTo(100 / 600);
    expect(precisionPesee(m, [])).toBe(0);
  });
  it('déblocage, récompense (≤ 120 s de production), recharge, compteur', () => {
    const e = etatInitial(0);
    expect(mj2Pret(e, 'MJ-06')).toBe(false);
    expect(appliquerMj2(e, 'MJ-06', 1)).toBe(0);
    e.objets['OBJ-03'] = 2;
    const g = appliquerMj2(e, 'MJ-06', 1);
    expect(g).toBeCloseTo(pps(e) * 120);
    expect(e.mjJoues).toBe(1);
    expect(mj2Pret(e, 'MJ-06')).toBe(false);
    expect(appliquerMj2(e, 'MJ-06', 1)).toBe(0);
    e.temps += JEUX2.rechargeS;
    expect(appliquerMj2(e, 'MJ-06', 0.5)).toBeCloseTo(pps(e) * 60);
  });
});

describe('T284 quêtes QUO-01..06', () => {
  it('semaine ISO', () => {
    expect(semaineDe('2026-12-04')).toBe('2026-S49');
    expect(semaineDe('2021-01-03')).toBe('2020-S53');
  });
  it('progression depuis le début du jour, réclamer une fois, remise à zéro le lendemain ; hebdo gardée', () => {
    const e = etatInitial(0);
    e.objets['OBJ-03'] = 1;
    majQuo(e.quo, compteursQuo(e), '2026-12-04', 10);
    expect(e.quo.cible).toBe(Math.max(QUO.recolteMin, 10 * QUO.recolteS));
    e.clics += 299;
    expect(reclamerQuete(e, 'QUO-02')).toBe(false);
    e.clics += 1;
    expect(reclamerQuete(e, 'QUO-02')).toBe(true);
    expect(e.graines).toBe(1);
    expect(reclamerQuete(e, 'QUO-02')).toBe(false);
    e.nuits += 3;
    expect(reclamerQuete(e, 'QUO-04')).toBe(true);
    expect(e).toMatchObject({ graines: 4, savoir: 1 });
    majQuo(e.quo, compteursQuo(e), '2026-12-05', 10);
    expect(e.quo.faites).toEqual(['QUO-04']);
    expect(progresQuo(e.quo, compteursQuo(e), 'QUO-02').n).toBe(0);
    majQuo(e.quo, compteursQuo(e), '2026-12-07', 10);
    expect(e.quo.faites).toEqual([]);
  });
  it('mini-jeux comptés (éclair + MJ-06..08) pour QUO-03', () => {
    const e = etatInitial(0);
    majQuo(e.quo, compteursQuo(e), '2026-12-04', 10);
    e.objets['OBJ-02'] = 1;
    appliquerEclair(e, 10);
    e.objets['OBJ-03'] = 1; e.objets['OBJ-04'] = 1;
    appliquerMj2(e, 'MJ-06', 1);
    appliquerMj2(e, 'MJ-07', 1);
    expect(reclamerQuete(e, 'QUO-03')).toBe(true);
  });
  it('sauvegarde : quêtes et recharges bornées, en liste blanche', () => {
    const e = etatInitial(0);
    majQuo(e.quo, compteursQuo(e), '2026-12-04', 10);
    e.quo.faites = ['QUO-01'];
    e.mj2['MJ-07'] = 500;
    const f = deserialiser(serialiser(e), 0);
    expect(f.quo).toEqual(e.quo);
    expect(f.mj2['MJ-07']).toBe(500);
    const t = JSON.parse(serialiser(e));
    t.quo = { jour: '<b>', semaine: 2, faites: ['QUO-01', 'QUO-01', 'QUO-99'], cible: -5, baseJour: { xp: 'x' } };
    t.mj2 = { 'MJ-06': -1, 'MJ-09': 4 }; t.mjJoues = 1e20;
    const g = deserialiser(JSON.stringify(t), 0);
    expect(g.quo).toMatchObject({ jour: '', semaine: '', faites: ['QUO-01'], cible: 0 });
    expect(g.quo.baseJour.xp).toBe(0);
    expect(g.mj2).toEqual({ 'MJ-06': 0, 'MJ-07': 0, 'MJ-08': 0 });
    expect(g.mjJoues).toBe(1e9);
  });
});
