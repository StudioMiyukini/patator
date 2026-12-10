/**
@id patator.logique.confirmation
@do Décide si un achat est assez important pour demander confirmation : il vide au moins la moitié du stock ET vaut au moins 10 min de production ET au moins 10 000 patates (T310, GDD §34.7).
@role logique
@layer domaine
@human Pur. Les débuts de partie ne sont jamais interrompus (seuil absolu) ; le joueur qui achète en continu non plus (seuil relatif au stock).
*/
export const ACHAT_IMPORTANT = { partStock: 0.5, minutesProd: 10, plancher: 1e4 };

export function achatImportant(cout: number, patates: number, pps: number): boolean {
  const a = ACHAT_IMPORTANT;
  return cout >= a.plancher && cout >= patates * a.partStock && cout >= pps * 60 * a.minutesProd;
}
