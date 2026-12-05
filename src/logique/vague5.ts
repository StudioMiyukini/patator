/**
@id patator.logique.vague5
@do Calculs purs de T267 : synergies actives et multiplicateurs, rang et effets de la voie de prestige.
@role logique
@layer domaine
*/
import type { ObjId } from '../donnees/contenu';
import { SAISON_EFFETS, SAISONS_FERME, SYNERGIES, VOIES, VOIE_RANG_MAX, type Synergie } from '../donnees/vague5';
import { SAISON_S } from '../donnees/contenu';
import type { Etat } from './economie';
import { valMaitrise } from './maitrises';
import { bonusSynVarietes } from './croisement';

export const synergieActive = (e: Etat, s: Synergie): boolean =>
  (Object.entries(s.requis) as [ObjId, number][]).every(([id, n]) => e.objets[id] >= n);

export const synergiesActives = (e: Etat): Synergie[] => SYNERGIES.filter((s) => synergieActive(e, s));

/** T276 : saison de la ferme en cours (même calcul que saisonCourante, sans dépendance circulaire) */
export const saisonFerme = (temps: number) => SAISONS_FERME[Math.floor(temps / SAISON_S) % 4];

/** avecSaison = false : sans le renfort de saison (PPS hors saison des défis) */
export function multSynergie(e: Etat, id: ObjId, avecSaison = true): number {
  let m = 1;
  const bonus = valMaitrise(e, 'MAI-08', 0);
  const synSaison = avecSaison ? saisonFerme(e.temps).syn : null;
  for (const s of synergiesActives(e)) if (!s.cibles.length || s.cibles.includes(id)) m *= s.mult + bonus + bonusSynVarietes(e, s.id) + (s.id === synSaison ? SAISON_EFFETS.synBonus : 0);
  return m;
}

/** rang de la voie active (0 sans voie) */
export const rangVoie = (e: Etat): number => (e.voie ? Math.min(VOIE_RANG_MAX, e.voies[e.voie]) : 0);

export const multClicVoie = (e: Etat) => (e.voie === 'VOI-01' ? 1 + VOIES.clic * rangVoie(e) : 1);
export const multPpsVoie = (e: Etat) => (e.voie === 'VOI-02' ? 1 + VOIES.pps * rangVoie(e) : 1);
export const multButinVoie = (e: Etat) => (e.voie === 'VOI-03' ? 1 + VOIES.butin * rangVoie(e) : 1);
export const multRechargeVoie = (e: Etat) => (e.voie === 'VOI-03' ? 1 - VOIES.recharge * rangVoie(e) : 1);
