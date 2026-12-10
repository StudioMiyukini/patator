/**
@id patator.logique.infini
@do Défi infini à paliers (difficulté croissante, contrainte en rotation), score et classement local des 5 meilleurs (GDD §24.1).
@role logique
@layer domaine
*/
import { INFINI, type Contrainte } from '../donnees/vague5';
import { defisDebloques } from './defis';
import type { Etat } from './economie';
import { valMaitrise } from './maitrises';

export interface InfiniEnCours { palier: number; debut: number; fin: number; cumul0: number; cible: number; date: string }
export interface Rang { score: number; date: string }
export type BilanInfini = { type: 'palier'; palier: number } | { type: 'fin'; score: number; graines: number; rang: number };

/** palier n : cible croissante ; sans achat, la production ne grandit pas : cible juste au-dessus de la base (+sansAchatPas·n) */
export function paramsPalier(n: number, ppsBase: number): { cible: number; contrainte: Contrainte } {
  const contrainte = INFINI.rotation[(n - 1) % INFINI.rotation.length];
  const f = contrainte === 'sansAchat' ? 1 + INFINI.sansAchatPas * n : INFINI.facteur0 + INFINI.pas * (n - 1);
  return { cible: Math.max(100, ppsBase * INFINI.dureeS * f), contrainte };
}

export const infiniDisponible = (e: Etat): boolean => defisDebloques(e) && !e.defi && !e.infini && e.temps >= e.infiniProchain;

export function lancerInfini(e: Etat, ppsBase: number, jour: string): boolean {
  if (!infiniDisponible(e)) return false;
  e.infini = { palier: 1, debut: e.temps, fin: e.temps + INFINI.dureeS * valMaitrise(e, 'MAI-05'), cumul0: e.cumul, cible: paramsPalier(1, ppsBase).cible, date: jour };
  return true;
}

export function majInfini(e: Etat, ppsBase: number): BilanInfini | null {
  const c = e.infini;
  if (!c) return null;
  if (e.cumul - c.cumul0 >= c.cible * (1 - 1e-9)) {
    const fait = c.palier;
    c.palier++;
    c.debut = e.temps;
    c.fin = e.temps + INFINI.dureeS * valMaitrise(e, 'MAI-05');
    e.savoir = Math.min(9999, e.savoir + 1);
    c.cumul0 = e.cumul;
    c.cible = paramsPalier(c.palier, ppsBase).cible;
    return { type: 'palier', palier: fait };
  }
  if (e.temps < c.fin) return null;
  const score = c.palier - 1;
  const graines = Math.floor(score / INFINI.grainesTous);
  e.graines += graines;
  const moi = { score, date: c.date };
  e.classement = [...e.classement, moi].sort((a, b) => b.score - a.score).slice(0, INFINI.classement);
  const i = e.classement.indexOf(moi);
  e.infini = null;
  e.infiniProchain = e.temps + INFINI.rechargeS;
  return { type: 'fin', score, graines, rang: i + 1 };
}
