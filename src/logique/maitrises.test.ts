import { describe, expect, it } from 'vitest';
import { CONTRATS, DEFIS, EVT, MAITRISES, MAI_IDS, RESPEC } from '../donnees/vague5';
import { FR } from '../donnees/lang-fr';
import { EN } from '../donnees/lang-en';
import { appliquerNuit, etatInitial, pps, pureeParS, puissanceClic } from './economie';
import { choisirMaitrise, peutChoisir, pointsMaitrise, respecialiser } from './maitrises';
import { lancerDefi, majDefi } from './defis';
import { lancerInfini, majInfini } from './infini';
import { livrerContrat, majContrat } from './puree';
import { majEvenement } from './evenements';
import { multSynergie } from './vague5';
import { deserialiser, serialiser } from './sauvegarde';

const etat = () => {
  const e = etatInitial(0, () => 0.5);
  e.objets['OBJ-03'] = 2;
  e.objets['OBJ-04'] = 4;
  return e;
};

describe('T272 maîtrises MAI-01..08 (GDD §24.3)', () => {
  it('8 maîtrises en 4 rangs de 2 choix exclusifs, textes FR/EN', () => {
    expect(MAI_IDS).toHaveLength(8);
    for (const id of MAI_IDS) expect(FR.MAI[id][0].length + EN.MAI[id][0].length).toBeGreaterThan(4);
    expect(MAI_IDS.map((id) => MAITRISES[id].rang)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });
  it('points gagnés : défi réussi, palier infini, contrat rempli', () => {
    const e = etat();
    lancerDefi(e, 'DEF-03', 10);
    e.cumul += e.defi!.cible;
    majDefi(e);
    expect(e.savoir).toBe(1);
    e.temps += DEFIS['DEF-03'].recharge;
    lancerInfini(e, 10, 'j');
    e.cumul += e.infini!.cible;
    majInfini(e, 10);
    expect(e.savoir).toBe(2);
    e.infini = null;
    majContrat(e);
    e.puree = e.contrat!.qte;
    livrerContrat(e, 10);
    expect(e.savoir).toBe(3);
  });
  it('coût = rang ; rang précédent requis ; un seul choix par rang', () => {
    const e = etat();
    e.savoir = 3;
    expect(peutChoisir(e, 'MAI-03')).toBe(false);
    expect(choisirMaitrise(e, 'MAI-01')).toBe(true);
    expect(pointsMaitrise(e)).toBe(2);
    expect(choisirMaitrise(e, 'MAI-02')).toBe(false);
    expect(choisirMaitrise(e, 'MAI-04')).toBe(true);
    expect(pointsMaitrise(e)).toBe(0);
    expect(choisirMaitrise(e, 'MAI-05')).toBe(false);
  });
  it('respécialisation : coûte des graines, rend tous les points', () => {
    const e = etat();
    e.savoir = 3;
    choisirMaitrise(e, 'MAI-01');
    expect(respecialiser(e)).toBe(false);
    e.graines = RESPEC.graines;
    expect(respecialiser(e)).toBe(true);
    expect(e.graines).toBe(0);
    expect(e.maitrises).toEqual([]);
    expect(pointsMaitrise(e)).toBe(3);
  });
  it('effets des 8 maîtrises', () => {
    const base = etat();
    const avec = (id: (typeof MAI_IDS)[number]) => { const e = etat(); e.maitrises = [id]; return e; };
    expect(puissanceClic(avec('MAI-01'))).toBeCloseTo(puissanceClic(base) * MAITRISES['MAI-01'].val);
    expect(pps(avec('MAI-02'))).toBeCloseTo(pps(base) * MAITRISES['MAI-02'].val);
    expect(pureeParS(avec('MAI-03'))).toBeCloseTo(pureeParS(base) * MAITRISES['MAI-03'].val);
    const n = avec('MAI-04');
    majContrat(n); n.puree = n.contrat!.qte;
    livrerContrat(n, 10);
    expect(n.patates).toBeCloseTo(10 * CONTRATS.ppsS * MAITRISES['MAI-04'].val);
    const c = avec('MAI-05');
    lancerDefi(c, 'DEF-01', 10);
    expect(c.defi!.fin - c.defi!.debut).toBeCloseTo(DEFIS['DEF-01'].duree * MAITRISES['MAI-05'].val);
    const m = avec('MAI-06');
    m.temps = m.evtProchain; m.evt = { id: 'EVT-01', fin: m.temps };
    majEvenement(m, () => 1);
    expect(m.evtProchain - m.temps).toBeCloseTo(EVT.delaiMax * MAITRISES['MAI-06'].val);
    const g = avec('MAI-07');
    appliquerNuit(g, { victoire: false, vol: 0, gain: 100, graines: 0 });
    expect(g.patates).toBeCloseTo(100 * MAITRISES['MAI-07'].val);
    const s = avec('MAI-08');
    s.objets['OBJ-01'] = 10; s.objets['OBJ-02'] = 10;
    expect(multSynergie(s, 'OBJ-01', false)).toBeCloseTo(1.5 + MAITRISES['MAI-08'].val);
  });
  it('sauvegarde : points bornés, maîtrises en liste blanche et cohérentes (un par rang, chaîne)', () => {
    const e = etat();
    e.savoir = 10;
    choisirMaitrise(e, 'MAI-02'); choisirMaitrise(e, 'MAI-03');
    const r = deserialiser(serialiser(e), 0);
    expect(r.savoir).toBe(10);
    expect(r.maitrises).toEqual(['MAI-02', 'MAI-03']);
    const brut = JSON.parse(serialiser(e));
    brut.maitrises = ['MAI-01', 'MAI-02', 'MAI-07', 'XXX'];
    brut.savoir = 1e9;
    const m = deserialiser(JSON.stringify(brut), 0);
    expect(m.maitrises).toEqual(['MAI-01']);
    expect(m.savoir).toBe(9999);
  });
});
