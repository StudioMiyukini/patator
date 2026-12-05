/* MSCM
@id     patator.logique.croisement
@do     croiser_deux_varietes_de_patates
@role   logique
@layer  domaine
@human  MJ-04 « Croisement de variétés » (GDD §21.2) : 2 parents de base → hybride par table fixe, 1 essai par recharge, +1 %/hybride de production permanente (gardée au prestige). T275 (GDD §25) : 2e génération, 2 hybrides connus → VAR-01..08 (+2 % chacun et +0,1 au multiplicateur de leur synergie). Pur.
*/
import { BASES, CROISEMENT, HYBRIDES, VARIETES2, type BaseId, type HybrideId, type Var2Id } from '../donnees/contenu';
import type { SynId } from '../donnees/vague5';

export interface EtatCroisement {
  temps: number;
  objets: Record<string, number>;
  varietes: HybrideId[];
  varietes2: Var2Id[];
  croisement: { prochain: number };
}

export type Parent = BaseId | HybrideId;
export const HYBRIDE_IDS = Object.keys(HYBRIDES) as HybrideId[];
export const VAR2_IDS = Object.keys(VARIETES2) as Var2Id[];

const paire = <T extends string>(p: readonly [string, string], a: T, b: T) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a);

/** hybride né de la paire (ordre indifférent), ou null si la paire est stérile */
export const hybrideDe = (a: BaseId, b: BaseId): HybrideId | null => HYBRIDE_IDS.find((h) => paire(HYBRIDES[h], a, b)) ?? null;
/** T275 : variété de 2e génération née de deux hybrides, ou null */
export const var2De = (a: HybrideId, b: HybrideId): Var2Id | null => VAR2_IDS.find((v) => paire(VARIETES2[v].parents, a, b)) ?? null;

const estBase = (p: string): p is BaseId => (BASES as readonly string[]).includes(p);
const estHybride = (p: string): p is HybrideId => (HYBRIDE_IDS as string[]).includes(p);

/** écran visible dès le Tracteur-Pomme, ou dès qu'une variété est connue (après un prestige) */
export const croisementDebloque = (e: EtatCroisement): boolean => (e.objets['OBJ-03'] ?? 0) >= 1 || e.varietes.length > 0;
export const croisementPret = (e: EtatCroisement): boolean => croisementDebloque(e) && e.temps >= e.croisement.prochain;
/** T275 : la 2e génération s'ouvre avec deux hybrides connus */
export const gen2Debloquee = (e: EtatCroisement): boolean => e.varietes.length >= CROISEMENT.seuilGen2;

export type Resultat =
  | { r: 'nouveau'; h: HybrideId | Var2Id }
  | { r: 'connu'; h: HybrideId | Var2Id }
  | { r: 'sterile' }
  | { r: 'attente' }
  | { r: 'invalide' };

export function croiser(e: EtatCroisement, a: Parent, b: Parent): Resultat {
  if (a === b) return { r: 'invalide' };
  let h: HybrideId | Var2Id | null;
  let connues: string[];
  if (estBase(a) && estBase(b)) {
    h = hybrideDe(a, b);
    connues = e.varietes;
  } else if (estHybride(a) && estHybride(b) && gen2Debloquee(e) && e.varietes.includes(a) && e.varietes.includes(b)) {
    h = var2De(a, b);
    connues = e.varietes2;
  } else return { r: 'invalide' };
  if (!croisementPret(e)) return { r: 'attente' };
  if (h && connues.includes(h)) return { r: 'connu', h }; // n'use pas l'essai
  e.croisement = { prochain: e.temps + CROISEMENT.rechargeS };
  if (!h) return { r: 'sterile' };
  connues.push(h);
  return { r: 'nouveau', h };
}

export const multVarietes = (e: { varietes: unknown[]; varietes2?: unknown[] }): number =>
  1 + CROISEMENT.bonusParVariete * Math.min(HYBRIDE_IDS.length, e.varietes.length)
    + CROISEMENT.bonusParVariete2 * Math.min(VAR2_IDS.length, e.varietes2?.length ?? 0);

/** T275 : bonus ajouté au multiplicateur d'une synergie active par les variétés de 2e génération qui lui sont liées */
export const bonusSynVarietes = (e: { varietes2: Var2Id[] }, s: SynId): number =>
  CROISEMENT.bonusSyn * e.varietes2.filter((v) => VARIETES2[v].syn === s).length;

/** variétés lues d'une sauvegarde : liste blanche, sans doublon */
const sures = <T extends string>(ids: readonly T[], brut: unknown): T[] =>
  Array.isArray(brut) ? [...new Set(brut.filter((x): x is T => (ids as readonly unknown[]).includes(x)))] : [];
export const varietesSures = (brut: unknown): HybrideId[] => sures(HYBRIDE_IDS, brut);
export const varietes2Sures = (brut: unknown): Var2Id[] => sures(VAR2_IDS, brut);
