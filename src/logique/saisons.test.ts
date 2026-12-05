import { describe, expect, it } from 'vitest';
import { MJ, SAISON_S } from '../donnees/contenu';
import { EVENEMENTS_FERME, EVT_IDS, SAISON_EFFETS, SAISONS_FERME } from '../donnees/vague5';
import { appliquerCulture, etatInitial, ppsBase, ppsHorsSaison, puissanceClic, saisonCourante } from './economie';
import { majEvenement } from './evenements';
import { multSynergie, saisonFerme } from './vague5';

const en = (s: number) => {
  const e = etatInitial(0, () => 0);
  e.temps = s * SAISON_S + 1;
  return e;
};

describe('T276 saisons de la ferme SAI-01..04 (GDD §25.2)', () => {
  it('4 saisons cycliques dans l’ordre de saisonCourante', () => {
    expect(SAISONS_FERME.map((s) => s.id)).toEqual(['SAI-01', 'SAI-02', 'SAI-03', 'SAI-04']);
    for (let t = 0; t < 8 * SAISON_S; t += 37) expect(saisonFerme(t)).toBe(SAISONS_FERME[saisonCourante(t)]);
  });
  it('Récolte : clic ×2 ; Repos : production ×1,25 ; PPS hors saison identique en toute saison', () => {
    const base = en(0);
    base.objets['OBJ-01'] = 10; base.objets['OBJ-02'] = 10;
    const hors = ppsHorsSaison(base);
    const clic0 = puissanceClic(en(1));
    expect(puissanceClic(en(2))).toBeCloseTo(clic0 * 2);
    for (let s = 0; s < 4; s++) {
      const e = en(s);
      e.objets['OBJ-01'] = 10; e.objets['OBJ-02'] = 10;
      expect(ppsHorsSaison(e)).toBeCloseTo(hors);
    }
    const repos = en(3);
    repos.objets['OBJ-01'] = 10; repos.objets['OBJ-02'] = 10;
    expect(ppsBase(repos)).toBeCloseTo(hors * 1.25);
  });
  it('synergie de saison renforcée (Semis → SYN-01)', () => {
    const e = en(0);
    e.objets['OBJ-01'] = 10; e.objets['OBJ-02'] = 10;
    expect(multSynergie(e, 'OBJ-01')).toBeCloseTo(1.5 + SAISON_EFFETS.synBonus);
    expect(multSynergie(en(1), 'OBJ-01')).toBe(1);
    const p = en(1);
    p.objets['OBJ-01'] = 10; p.objets['OBJ-02'] = 10;
    expect(multSynergie(p, 'OBJ-01')).toBeCloseTo(1.5);
  });
  it('cultures : Pousse renforce le bonus ×1,5, autres saisons neutres', () => {
    const score = MJ.notes.length * 2;
    const r = en(2);
    const m = appliquerCulture(r, score);
    expect(r.culture.fin - r.temps).toBeCloseTo(MJ.bonusS);
    const s = en(0);
    appliquerCulture(s, score);
    expect(s.culture.fin - s.temps).toBeCloseTo(MJ.bonusS); // Semis : effet retiré (durée de la V1, T276)
    const p = en(1);
    expect(appliquerCulture(p, score)).toBeCloseTo(1 + (m - 1) * 1.5);
  });
  it('événement favori de la saison : durée ×1,5, sinon inchangée', () => {
    const tire = (s: number, id: string) => {
      const e = en(s);
      e.evtProchain = 0;
      const i = EVT_IDS.indexOf(id as never);
      majEvenement(e, () => (i + 0.5) / EVT_IDS.length);
      return e.evt ? e.evt.fin - e.temps : 0;
    };
    expect(tire(0, 'EVT-01')).toBeCloseTo(EVENEMENTS_FERME['EVT-01'].dureeS * SAISON_EFFETS.evtMult);
    expect(tire(1, 'EVT-01')).toBeCloseTo(EVENEMENTS_FERME['EVT-01'].dureeS);
    expect(tire(2, 'EVT-03')).toBeCloseTo(EVENEMENTS_FERME['EVT-03'].dureeS * SAISON_EFFETS.evtMult);
  });
});
