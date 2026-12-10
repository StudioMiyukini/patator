/**
@id patator.logique.puree
@do Purée (RES-03) : cours fluctuant déterministe, vente contre patates, contrats des PNJ (offre, livraison, expiration) — GDD §23.4.
@role logique
@layer domaine
*/
import { CONTRATS, PNJ_CONTRATS, PUREE, type PnjContrat } from '../donnees/vague5';
import { evtActif, pureeParS, type Etat } from './economie';
import { valMaitrise } from './maitrises';

export interface Contrat { k: number; qte: number; fin: number; pnj: PnjContrat }

/** cours (×) selon le temps de jeu : deux ondes de périodes 12 min et ~3 min, borné */
export function coursPuree(t: number): number {
  const c = 1 + 0.45 * Math.sin((2 * Math.PI * t) / 720) + 0.25 * Math.sin((2 * Math.PI * t) / 173 + 1.3);
  return Math.round(Math.min(PUREE.coursMax, Math.max(PUREE.coursMin, c)) * 100) / 100;
}

/** vend q purées (ou tout le stock, entier) ; renvoie les patates gagnées */
export function vendrePuree(e: Etat, q: number | 'tout'): number {
  const n = Math.floor(q === 'tout' ? e.puree : Math.min(q, e.puree));
  if (n <= 0) return 0;
  const g = n * PUREE.prix * coursPuree(e.temps) * (evtActif(e)?.cours ?? 1) * valMaitrise(e, 'MAI-04');
  e.puree -= n;
  e.patates += g;
  e.cumul += g;
  e.xp += g;
  return g;
}

/** offre un contrat quand la pause est finie (et qu'on produit de la purée), ou l'expire */
export function majContrat(e: Etat): 'nouveau' | 'expire' | null {
  if (e.contrat) {
    if (e.temps < e.contrat.fin) return null;
    e.contrat = null;
    e.contratProchain = e.temps + CONTRATS.pauseS;
    return 'expire';
  }
  const r = pureeParS(e);
  if (e.temps < e.contratProchain || r <= 0) return null;
  const k = e.contrats;
  const qte = Math.ceil(Math.max(CONTRATS.min, r * CONTRATS.fenetreS * (1 + CONTRATS.hausse * k)));
  e.contrat = { k, qte, fin: e.temps + CONTRATS.delaiS, pnj: PNJ_CONTRATS[k % PNJ_CONTRATS.length] };
  return 'nouveau';
}

/** livre le contrat si le stock suffit ; ppsBase = production de base pour la prime en patates */
export function livrerContrat(e: Etat, ppsBase: number): boolean {
  const c = e.contrat;
  if (!c || e.puree < c.qte) return false;
  e.puree -= c.qte;
  e.contrats++;
  e.savoir = Math.min(9999, e.savoir + 1);
  e.graines += CONTRATS.graines;
  const g = ppsBase * CONTRATS.ppsS * valMaitrise(e, 'MAI-04');
  e.patates += g;
  e.cumul += g;
  e.xp += g;
  e.contrat = null;
  e.contratProchain = e.temps + CONTRATS.pauseS;
  return true;
}
