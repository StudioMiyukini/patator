/**
@id patator.logique.collection
@do Bestiaire des vermines (tuées par espèce, fiches découvertes et étudiées) et titres de ferme débloqués par les défis (T281, GDD §26.4).
@role logique
@layer domaine
@human Bestiaire : fiche visible à BESTIAIRE.decouverte tuées, « étudiée » à BESTIAIRE.etude (+butin de nuit). Titres TIT-01..06 : conditions sur les défis, un fanion coloré sur la ferme. Pur.
*/
import { VERMINE_IDS, type VermineId } from '../donnees/nuit';
import { BESTIAIRE, TITRES, TIT_IDS, type TitId } from '../donnees/vague5';
import type { DefId } from '../donnees/vague5';

export interface EtatCollection {
  bestiaire: Record<VermineId, number>;
  defisFaits: Record<DefId, number>;
  classement: { score: number }[];
  titre: TitId | null;
}

export const tuees = (e: EtatCollection, v: VermineId): number => e.bestiaire?.[v] ?? 0;
const boss = (v: VermineId) => v === 'mildiou' || v === 'rat-garou' || v === 'limace-reine';
/** paliers : 10 / 50 tuées, 1 / 3 pour un boss */
export const seuilFiche = (v: VermineId, etude: boolean): number => (boss(v) ? (etude ? BESTIAIRE.bossEtude : BESTIAIRE.bossDecouverte) : etude ? BESTIAIRE.etude : BESTIAIRE.decouverte);
export const ficheDecouverte = (e: EtatCollection, v: VermineId): boolean => tuees(e, v) >= seuilFiche(v, false);
export const ficheEtudiee = (e: EtatCollection, v: VermineId): boolean => tuees(e, v) >= seuilFiche(v, true);
export const especesEtudiees = (e: EtatCollection): number => VERMINE_IDS.filter((v) => ficheEtudiee(e, v)).length;
export const multButinBestiaire = (e: EtatCollection): number => 1 + BESTIAIRE.butinParEspece * especesEtudiees(e);

/** ajoute les tuées d'une nuit (plafond 1e9 par espèce) */
export function noterTuees(e: EtatCollection, tues: Partial<Record<VermineId, number>> | undefined): void {
  if (!tues) return;
  for (const v of VERMINE_IDS) {
    const n = Math.floor(tues[v] ?? 0);
    if (n > 0) e.bestiaire[v] = Math.min(1e9, tuees(e, v) + n);
  }
}

/** grandeur mesurée pour un titre */
function mesure(e: EtatCollection, m: (typeof TITRES)[TitId]['mesure']): number {
  if (m === 'total') return Object.values(e.defisFaits).reduce((s, n) => s + n, 0);
  if (m === 'infini') return e.classement[0]?.score ?? 0;
  return e.defisFaits[m] ?? 0;
}
export const titreObtenu = (e: EtatCollection, t: TitId): boolean => mesure(e, TITRES[t].mesure) >= TITRES[t].cible;
export const titresObtenus = (e: EtatCollection): TitId[] => TIT_IDS.filter((t) => titreObtenu(e, t));

/** porter un titre obtenu (null = aucun) */
export function porterTitre(e: EtatCollection, t: TitId | null): boolean {
  if (t !== null && !titreObtenu(e, t)) return false;
  e.titre = t;
  return true;
}
/** titre porté s'il est (toujours) obtenu */
export const titreActif = (e: EtatCollection): TitId | null => (e.titre && titreObtenu(e, e.titre) ? e.titre : null);

export function bestiaireSur(brut: unknown): Record<VermineId, number> {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, unknown>;
  return Object.fromEntries(VERMINE_IDS.map((v) => {
    const n = Number(b[v]);
    return [v, Number.isFinite(n) ? Math.max(0, Math.min(1e9, Math.floor(n))) : 0];
  })) as Record<VermineId, number>;
}
export const titreSur = (brut: unknown): TitId | null => (TIT_IDS.includes(brut as TitId) ? (brut as TitId) : null);
