/* MSCM
@id     patator.logique.quetes
@do     suivre_et_rendre_les_quetes_des_pnj
@role   logique
@layer  domaine
@human  MEC-14 (GDD §22.3) : chaque PNJ a une chaîne de quêtes, une à la fois ; la progression se lit dans l'état (aucun compteur propre) ; rendre = récompense une seule fois. Pur.
*/
import { EQP_IDS, QUETES, QUETES_RECOMPENSE_MIN, QUETE_IDS, type EqpId, type Mesure, type PnjId, type Quete } from '../donnees/quetes';
import { pps, type Etat } from './economie';
import { niveauDe } from './rpg';

export function mesurer(e: Etat, m: Mesure): number {
  switch (m) {
    case 'clics': return e.clics;
    case 'cumul': return e.xp; // patates gagnées depuis toujours : la quête survit au prestige
    case 'nuits': return e.nuits;
    case 'marches': return e.marches;
    case 'varietes': return e.varietes.length;
    case 'saisons': return e.saisonsJouees;
    case 'niveau': return niveauDe(e.xp);
    case 'rares': return e.rares.length;
    case 'bossTues': return e.bossTues;
    default: return e.objets[m] ?? 0;
  }
}

export const progres = (e: Etat, q: Quete): number => Math.min(1, mesurer(e, q.mesure) / q.cible);

/** première quête non rendue du PNJ, ou null s'il n'a plus rien à demander */
export const queteCourante = (e: Etat, p: PnjId): Quete | null =>
  QUETES.find((q) => q.pnj === p && !e.quetes.includes(q.id)) ?? null;

export function pnjVisible(e: Etat, p: PnjId): boolean {
  if (p === 'rosalie') return true;
  if (p === 'bartholome') return (e.objets['OBJ-02'] ?? 0) >= 1 || e.marches > 0 || e.saisonsJouees > 0;
  return (e.objets['OBJ-03'] ?? 0) >= 1 || e.saisonsJouees > 0;
}

/** PNJ visibles dont la quête courante est accomplie (point « ! ») */
export const rendables = (e: Etat): PnjId[] =>
  (['rosalie', 'bartholome', 'vieux-tubercule'] as const).filter((p) => {
    const q = queteCourante(e, p);
    return pnjVisible(e, p) && q !== null && progres(e, q) >= 1;
  });

export interface Rendu { quete: Quete; patates: number }
/** rend la quête courante du PNJ si accomplie ; applique la récompense ; null sinon */
export function rendre(e: Etat, p: PnjId): Rendu | null {
  const q = queteCourante(e, p);
  if (!q || !pnjVisible(e, p) || progres(e, q) < 1) return null;
  const R = q.recompense;
  let patates = 0;
  if (R.secondesPPS) {
    patates = Math.max(QUETES_RECOMPENSE_MIN, pps(e) * R.secondesPPS);
    e.patates += patates; e.cumul += patates; e.xp += patates;
  }
  if (R.graines) e.graines += R.graines;
  if (R.eqp && !e.equipement.includes(R.eqp)) e.equipement.push(R.eqp);
  e.quetes.push(q.id);
  return { quete: q, patates };
}

/** listes lues d'une sauvegarde : liste blanche, sans doublon */
export const quetesSures = (brut: unknown): string[] =>
  Array.isArray(brut) ? [...new Set(brut.filter((x): x is string => QUETE_IDS.includes(x as string)))] : [];
export const equipementSur = (brut: unknown): EqpId[] =>
  Array.isArray(brut) ? [...new Set(brut.filter((x): x is EqpId => (EQP_IDS as readonly unknown[]).includes(x)))] : [];
