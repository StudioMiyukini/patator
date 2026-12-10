/**
@id patator.logique.compagnon
@do Compagnon de ferme Pépin : stade (germe, pousse, grand) et caractère (jardinier, cliqueur, gardien) déduits de la partie, bonus léger PPS et clic selon le stade (T298, GDD §33.1).
@role logique
@layer domaine
@human Pur et sans champ de sauvegarde : tout se recalcule depuis l'état (saisons, nuits, succès, clics), rien à valider à l'import.
*/
export type StadeCompagnon = 1 | 2 | 3;
export type TraitCompagnon = 'jardinier' | 'cliqueur' | 'gardien';
export interface EtatCompagnon { saisonsJouees: number; nuits: number; clics: number; succes: readonly unknown[] }

export const COMPAGNON = {
  /** stade 2 : une saison replantée OU 3 nuits gagnées */
  pousse: { saisons: 1, nuits: 3 },
  /** stade 3 : 3 saisons replantées ET (5 nuits OU 25 succès) */
  grand: { saisons: 3, nuits: 5, succes: 25 },
  /** multiplicateur PPS et clic par stade (léger) */
  mult: { 1: 1, 2: 1.02, 3: 1.04 } as Record<StadeCompagnon, number>,
  /** caractère : cliqueur dès 1000 clics, gardien dès 5 nuits si nuits × 200 ≥ clics */
  cliqueur: 1000,
  gardien: { nuits: 5, parNuit: 200 },
} as const;

export function stadeCompagnon(e: EtatCompagnon): StadeCompagnon {
  const g = COMPAGNON.grand;
  if (e.saisonsJouees >= g.saisons && (e.nuits >= g.nuits || e.succes.length >= g.succes)) return 3;
  const p = COMPAGNON.pousse;
  return e.saisonsJouees >= p.saisons || e.nuits >= p.nuits ? 2 : 1;
}

export function traitCompagnon(e: EtatCompagnon): TraitCompagnon {
  const g = COMPAGNON.gardien;
  if (e.nuits >= g.nuits && e.nuits * g.parNuit >= e.clics) return 'gardien';
  return e.clics >= COMPAGNON.cliqueur ? 'cliqueur' : 'jardinier';
}

export const multCompagnon = (e: EtatCompagnon): number => COMPAGNON.mult[stadeCompagnon(e)];
