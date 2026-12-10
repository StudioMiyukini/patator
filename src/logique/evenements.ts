/**
@id patator.logique.evenements
@do Événements aléatoires de la ferme EVT-01..06 : tirage, durée, effets instantanés (Gaston, cadeau), malus chassable (GDD §24.2).
@role logique
@layer domaine
*/
import { EVENEMENTS_FERME, EVT, EVT_IDS, SAISON_EFFETS, type EvtId } from '../donnees/vague5';
import { ppsBase, type Alea, type Etat } from './economie';
import { valMaitrise } from './maitrises';
import { saisonFerme } from './vague5';

const delai = (e: Etat, alea: Alea) => (EVT.delaiMin + alea() * (EVT.delaiMax - EVT.delaiMin)) * valMaitrise(e, 'MAI-06');

/** fin d'un événement, ou tirage d'un nouveau ; renvoie l'id tiré */
export function majEvenement(e: Etat, alea: Alea = Math.random): EvtId | null {
  if (e.evt) {
    if (e.temps < e.evt.fin) return null;
    e.evt = null;
    e.evtProchain = e.temps + delai(e, alea);
    return null;
  }
  if (e.temps < e.evtProchain) return null;
  const id = EVT_IDS[Math.min(EVT_IDS.length - 1, Math.floor(alea() * EVT_IDS.length))];
  const d = EVENEMENTS_FERME[id];
  // T276 : l'événement favori de la saison dure (ou rapporte) ×1,5
  const f = saisonFerme(e.temps).evt === id ? SAISON_EFFETS.evtMult : 1;
  if (d.gaston && !e.gaston.visible) e.gaston.prochain = e.temps;
  if (d.cadeauS) {
    const g = ppsBase(e) * d.cadeauS * f;
    e.patates += g;
    e.cumul += g;
    e.xp += g;
  }
  if (d.dureeS > 0) e.evt = { id, fin: e.temps + d.dureeS * f };
  else e.evtProchain = e.temps + delai(e, alea);
  return id;
}

/** EVT-04 : toucher le bandeau chasse les taupes */
export function chasserEvenement(e: Etat): boolean {
  if (!e.evt || !EVENEMENTS_FERME[e.evt.id].chassable) return false;
  e.evt = null;
  e.evtProchain = e.temps + EVT.delaiMin;
  return true;
}
