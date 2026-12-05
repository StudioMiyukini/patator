/**
@id patator.logique.epilogue
@do Épilogue composé selon la partie et « Nouvelle partie+ » avec report d'un trophée TRO-01..05 (T287, GDD §28.3).
@role logique
@layer domaine
@human NG+ : nouvelle ferme vierge ; gardés : réglages, succès, nombre de NG+, trophées ; un trophée de plus au choix (jamais deux fois le même). Pur.
*/
import { TROPHEES, TRO_IDS, VOIE_IDS, type TroId } from '../donnees/vague5';
import { especesEtudiees } from './collection';
import { HYBRIDE_IDS } from './croisement';
import { etatInitial, finAtteinte, type Etat } from './economie';
import { titreActif } from './collection';
import { aTrophee } from './trophees';
export { aTrophee };

export const tropheesDisponibles = (e: Etat): TroId[] => TRO_IDS.filter((t) => !aTrophee(e, t));
export const ngPlusPossible = (e: Etat): boolean => (e.finVue || finAtteinte(e)) && tropheesDisponibles(e).length > 0;

/** nouvelle partie+ : renvoie la nouvelle ferme (null si refusé) */
export function nouvellePartiePlus(e: Etat, t: TroId, maintenant = Date.now()): Etat | null {
  if (!ngPlusPossible(e) || aTrophee(e, t) || !TRO_IDS.includes(t)) return null;
  const n = etatInitial(maintenant);
  n.reglages = { ...e.reglages };
  n.succes = [...e.succes];
  n.ngPlus = Math.min(1e6, e.ngPlus + 1);
  n.trophees = [...e.trophees, t];
  appliquerDepart(n);
  return n;
}

/** effets de départ des trophées */
export function appliquerDepart(e: Etat): void {
  if (aTrophee(e, 'TRO-03')) e.graines = Math.max(e.graines, TROPHEES['TRO-03'].graines ?? 0);
  if (aTrophee(e, 'TRO-04')) e.varietes = [...HYBRIDE_IDS];
}

export type CleEpilogue = 'ouverture' | 'nuits' | 'village' | 'VOI-01' | 'VOI-02' | 'VOI-03' | 'bestiaire' | 'titre' | 'terroir' | 'ngplus' | 'fermeture';
/** paragraphes de l'épilogue, choisis selon la partie */
export function epilogue(e: Etat): CleEpilogue[] {
  const k: CleEpilogue[] = ['ouverture', e.nuits >= 10 ? 'nuits' : 'village'];
  const voie = VOIE_IDS.reduce<{ id: (typeof VOIE_IDS)[number] | null; n: number }>((m, v) => (e.voies[v] > m.n ? { id: v, n: e.voies[v] } : m), { id: null, n: 0 });
  if (voie.id) k.push(voie.id);
  if (especesEtudiees(e) >= 4) k.push('bestiaire');
  if (titreActif(e)) k.push('titre');
  if (e.terroirs > 0) k.push('terroir');
  if (e.ngPlus > 0) k.push('ngplus');
  k.push('fermeture');
  return k;
}

export const tropheesSurs = (brut: unknown): TroId[] =>
  Array.isArray(brut) ? [...new Set(brut.filter((x): x is TroId => TRO_IDS.includes(x as TroId)))] : [];
