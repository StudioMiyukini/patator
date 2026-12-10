import { describe, expect, it } from 'vitest';
import { PRESTIGE } from '../donnees/contenu';
import { appliquerNuit, attenteNuit, etatInitial, nuitDisponible, pps } from './economie';
import { deserialiser, serialiser } from './sauvegarde';
import { CHEMIN, EMPLACEMENTS, NUIT, TOURS, VERMINES, vagues } from '../donnees/nuit';
import { coutTour, defenseDe, finirNuit, longueurChemin, nouvelleNuit, poserTour, ameliorerTour, positionSur, tickNuit, vendreTour, type Nuit } from './nuit';

const simuler = (n: Nuit, maxS = 600) => {
  for (let t = 0; t < maxS && !n.finie; t += 0.1) tickNuit(n, 0.1);
};

describe('chemin', () => {
  it('longueur = somme des segments ; position interpolée', () => {
    expect(longueurChemin()).toBe(136 + 100 + 150 + 90 + 136);
    expect(positionSur(0)).toEqual(CHEMIN[0]);
    expect(positionSur(136 + 50)).toEqual({ x: 120, y: 96 });
    expect(positionSur(1e6)).toEqual(CHEMIN[CHEMIN.length - 1]);
  });
  it('aucun emplacement sur le chemin (≥ 35 px)', () => {
    for (const p of EMPLACEMENTS) {
      for (let d = 0; d < longueurChemin(); d += 2) {
        const q = positionSur(d);
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThanOrEqual(35);
      }
    }
  });
});

describe('vagues (T232 : 10 par nuit)', () => {
  const total = (n: number) => vagues(n).flat().reduce((a, g) => a + g.nb, 0);
  it('10 vagues non vides par nuit, nuit 1 : doryphores seuls', () => {
    for (let n = 1; n <= 12; n++) {
      expect(vagues(n)).toHaveLength(NUIT.vaguesParNuit);
      for (const v of vagues(n)) expect(v.reduce((a, g) => a + g.nb, 0)).toBeGreaterThan(0);
    }
    expect(vagues(1).flat().every((g) => g.v === 'doryphore')).toBe(true);
  });
  it('nuits 1 à 10 progressives', () => {
    for (let n = 2; n <= 10; n++) expect(total(n)).toBeGreaterThan(total(n - 1));
  });
  it('boss seul en vague 10 des nuits 5, 10, 15', () => {
    for (let n = 1; n <= 15; n++) {
      const ou = vagues(n).map((v) => v.some((g) => g.v === 'mildiou'));
      expect(ou.slice(0, 9).some(Boolean)).toBe(false);
      expect(ou[9]).toBe(n % 5 === 0);
    }
  });
  it('la nuit suit ses vagues : numéro courant 1 → 10, pause entre deux vagues', () => {
    const nu = nouvelleNuit(1, 10);
    expect(nu.vague).toBe(0);
    const debuts: number[] = [];
    for (let t = 0; t < 3000 && nu.file.length; t++) {
      const avant = nu.vague;
      tickNuit(nu, 0.1);
      if (nu.vague !== avant) debuts.push(nu.t);
    }
    expect(nu.vague).toBe(NUIT.vaguesParNuit);
    expect(debuts).toHaveLength(NUIT.vaguesParNuit);
    for (let i = 1; i < debuts.length; i++) expect(debuts[i] - debuts[i - 1]).toBeGreaterThanOrEqual(NUIT.pauseVagueS);
  });
});

describe('Mildiou-roi : 3 phases', () => {
  const avecBoss = () => {
    const nu = nouvelleNuit(5, 10);
    nu.file = [{ v: 'mildiou', t: 0, vague: 10 }];
    tickNuit(nu, 0.01);
    return { nu, b: nu.vermines[0] };
  };
  it('phase selon les PV restants, plus rapide à chaque phase', () => {
    const { nu, b } = avecBoss();
    expect(b.phase).toBe(1);
    const d0 = b.d; tickNuit(nu, 1); const v1 = b.d - d0;
    b.pv = b.pvMax * 0.6; const d1 = b.d; tickNuit(nu, 1); const v2 = b.d - d1;
    expect(b.phase).toBe(2);
    b.pv = b.pvMax * 0.2; const d2 = b.d; tickNuit(nu, 1); const v3 = b.d - d2;
    expect(b.phase).toBe(3);
    expect(v2).toBeGreaterThan(v1 * 1.2);
    expect(v3).toBeGreaterThan(v2 * 1.2);
  });
  it('invocations propres à la phase (doryphores, puis limaces, puis rats)', () => {
    const { nu, b } = avecBoss();
    const nes = () => nu.vermines.filter((m) => m !== b).map((m) => m.v);
    for (let i = 0; i < 101; i++) tickNuit(nu, 0.1);
    expect(nes()).toContain('doryphore');
    nu.vermines = [b]; b.pv = b.pvMax * 0.5;
    for (let i = 0; i < 101; i++) tickNuit(nu, 0.1);
    expect(nes()).toContain('limace');
    nu.vermines = [b]; b.pv = b.pvMax * 0.1;
    for (let i = 0; i < 101; i++) tickNuit(nu, 0.1);
    expect(nes()).toContain('rat');
  });
});

describe('tours : coût, pose, niveau, revente', () => {
  it('coût = max(base, PPS × s), figé à la création de la nuit', () => {
    expect(coutTour('epouvantail', 0)).toBe(TOURS.epouvantail.base);
    expect(coutTour('epouvantail', 100)).toBe(100 * TOURS.epouvantail.secondesPPS);
  });
  it('poser paie, refuse si pas de fonds ou emplacement pris', () => {
    const n = nouvelleNuit(1, 0);
    const reste = TOURS.arroseur.base - 1;
    const bourse = { patates: TOURS.epouvantail.base + reste };
    expect(poserTour(n, bourse, 0, 'epouvantail')).toBe(true);
    expect(bourse.patates).toBe(reste);
    expect(poserTour(n, bourse, 0, 'poule')).toBe(false);
    expect(poserTour(n, bourse, 1, 'arroseur')).toBe(false);
    expect(bourse.patates).toBe(reste);
  });
  it('améliorer coûte ×2 par niveau jusqu\'à 4 (T232) ; vendre rend la moitié du payé', () => {
    const n = nouvelleNuit(1, 0);
    const b = { patates: 1000 };
    poserTour(n, b, 2, 'epouvantail');
    const c = TOURS.epouvantail.base;
    expect(ameliorerTour(n, b, 2)).toBe(true); // ×2
    expect(ameliorerTour(n, b, 2)).toBe(true); // ×4
    expect(ameliorerTour(n, b, 2)).toBe(true); // ×8
    expect(n.tours[2]?.niveau).toBe(4);
    expect(ameliorerTour(n, b, 2)).toBe(false);
    expect(b.patates).toBe(1000 - 15 * c);
    expect(vendreTour(n, b, 2)).toBe(Math.floor(15 * c * NUIT.revente));
    expect(n.tours[2]).toBeNull();
  });
});

describe('bilan appliqué à la ferme', () => {
  it('victoire : nuit suivante, PPS ×1,5 pendant 5 min, graines ; défaite : seul le vol', () => {
    const e = etatInitial(0, () => 0);
    e.objets['OBJ-02'] = 1;
    e.patates = 1000;
    const p0 = pps(e);
    appliquerNuit(e, { victoire: true, vol: 0, gain: 50, graines: 1 });
    expect(e.nuits).toBe(1);
    expect(e.graines).toBe(1);
    expect(e.patates).toBe(1050);
    expect(pps(e)).toBeCloseTo(p0 * NUIT.victoireMult * (1 + PRESTIGE.bonus));
    e.temps += NUIT.victoireS;
    appliquerNuit(e, { victoire: false, vol: 200, gain: 0, graines: 0 });
    expect(e.nuits).toBe(1);
    expect(e.patates).toBe(850);
    expect(e.objets['OBJ-02']).toBe(1);
  });
});

describe('défense permanente', () => {
  it('les tours posées reviennent la nuit suivante, avec leur niveau', () => {
    const a = nouvelleNuit(1, 0);
    const b = { patates: 1000 };
    poserTour(a, b, 3, 'poule');
    ameliorerTour(a, b, 3);
    const d = defenseDe(a);
    expect(d[3]).toEqual({ id: 'poule', niveau: 2, paye: 3 * TOURS.poule.base });
    const z = nouvelleNuit(2, 0, d);
    expect(z.tours[3]?.niveau).toBe(2);
    expect(z.tours.filter(Boolean).length).toBe(1);
  });
});

describe('combat', () => {
  it('sans tour : toutes les vermines passent, vol plafonné à 30 %', () => {
    const n = nouvelleNuit(1, 0);
    simuler(n);
    expect(n.finie).toBe(true);
    expect(n.fuites).toBe(vagues(1).flat().reduce((a, g) => a + g.nb, 0));
    const r = finirNuit(n, 1000, 0);
    expect(r.victoire).toBe(false);
    expect(r.vol).toBe(200); // 20 % de la récolte de la nuit
    expect(r.gain).toBe(0);
    expect(r.graines).toBe(0);
  });
  it('nuit 1 bien défendue : victoire, butin', () => {
    const n = nouvelleNuit(1, 0);
    const b = { patates: 1e6 };
    for (let i = 0; i < 4; i++) { poserTour(n, b, i, 'poule'); ameliorerTour(n, b, i); }
    simuler(n);
    expect(n.fuites).toBe(0);
    const nb = vagues(1).flat().reduce((a, g) => a + g.nb, 0);
    expect(n.tues).toBe(nb);
    const r = finirNuit(n, 500, 10);
    expect(r.victoire).toBe(true);
    expect(r.vol).toBe(0);
    expect(r.gain).toBe(nb * VERMINES.doryphore.butin * Math.max(NUIT.butinMin, 10 * NUIT.butinSecondesPPS));
  });
  it('la taupe n\'est touchée que par le piège ; le corbeau pas par le piège ni l\'arroseur', () => {
    const n = nouvelleNuit(1, 0);
    n.file = [{ v: 'taupe', t: 0 }];
    const b = { patates: 1e6 };
    for (let i = 0; i < 8; i++) poserTour(n, b, i, 'poule');
    simuler(n);
    expect(n.fuites).toBe(1);
    const m = nouvelleNuit(1, 0);
    m.file = [{ v: 'taupe', t: 0 }];
    for (let i = 0; i < 8; i++) poserTour(m, b, i, 'piege');
    simuler(m);
    expect(m.tues).toBe(1);
    const c = nouvelleNuit(1, 0);
    c.file = [{ v: 'corbeau', t: 0 }];
    for (let i = 0; i < 4; i++) poserTour(c, b, i, 'piege');
    for (let i = 4; i < 8; i++) poserTour(c, b, i, 'arroseur');
    simuler(c);
    expect(c.fuites).toBe(1);
    expect(TOURS.epouvantail.vole && TOURS.poule.vole).toBe(true);
  });
  it('le boss invoque 2 doryphores toutes les 10 s ; victoire = 1 graine par boss', () => {
    const n = nouvelleNuit(1, 0);
    n.file = [{ v: 'mildiou', t: 0 }];
    for (let i = 0; i < 105; i++) tickNuit(n, 0.1);
    expect(n.vermines.filter((m) => m.v === 'doryphore').length).toBe(2);
    n.bossTues = 1;
    n.fuites = 0;
    expect(finirNuit(n, 0, 0).graines).toBe(1);
  });
  it('la limace encaisse moitié moins du jet ; la poule double contre le corbeau', () => {
    const n = nouvelleNuit(1, 0);
    n.file = [{ v: 'limace', t: 0 }];
    const b = { patates: 1e6 };
    poserTour(n, b, 0, 'arroseur');
    for (let i = 0; i < 100 && n.vermines.every((m) => m.pv === m.pvMax); i++) tickNuit(n, 0.1);
    const l = n.vermines[0];
    expect(l.pvMax - l.pv).toBe(TOURS.arroseur.degats * 0.5); // jet × 0,5
    const c = nouvelleNuit(1, 0);
    c.file = [{ v: 'corbeau', t: 0 }];
    poserTour(c, b, 0, 'poule');
    for (let i = 0; i < 30 && c.vermines.every((m) => m.pv === m.pvMax); i++) tickNuit(c, 0.1);
    expect(c.vermines[0].pvMax - c.vermines[0].pv).toBe(TOURS.poule.degats * 2);
  });
  it('l\'épouvantail ralentit, sauf le boss', () => {
    const n = nouvelleNuit(1, 0);
    n.file = [{ v: 'limace', t: 0 }, { v: 'mildiou', t: 0 }];
    const b = { patates: 1e6 };
    poserTour(n, b, 0, 'epouvantail');
    for (let i = 0; i < 40; i++) tickNuit(n, 0.1);
    const [l, m] = n.vermines;
    expect(l.ralentiFin).toBeGreaterThan(n.t);
    expect(m.ralentiFin).toBe(0);
  });
});

describe('recharge de nuit (GDD §21.1, chef #2083)', () => {
  it('une nuit toutes les NUIT.rechargeS secondes de jeu, après victoire comme après défaite', () => {
    const e = etatInitial(0, () => 0);
    expect(NUIT.rechargeS).toBe(480);
    expect(nuitDisponible(e)).toBe(true);
    expect(attenteNuit(e)).toBe(0);
    appliquerNuit(e, { victoire: true, vol: 0, gain: 0, graines: 0 });
    expect(nuitDisponible(e)).toBe(false);
    expect(attenteNuit(e)).toBe(480);
    e.temps += 479;
    expect(nuitDisponible(e)).toBe(false);
    e.temps += 1;
    expect(nuitDisponible(e)).toBe(true);
    appliquerNuit(e, { victoire: false, vol: 0, gain: 0, graines: 0 });
    expect(nuitDisponible(e)).toBe(false);
  });
  it('sauvegardée, bornée au temps courant + recharge', () => {
    const e = etatInitial(0, () => 0);
    e.temps = 100; e.nuitProchaine = 300;
    expect(deserialiser(serialiser(e), 0).nuitProchaine).toBe(300);
    const b = deserialiser(JSON.stringify({ v: 1, temps: 100, nuitProchaine: 1e9 }), 0);
    expect(b.nuitProchaine).toBe(100 + NUIT.rechargeS);
  });
});
