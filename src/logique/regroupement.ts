/**
 * @id patator.logique.regroupement
 * @do Décide quelles icônes de raccourci de la ferme restent visibles quand la rangée est repliée (T311).
 * @role logique pure, sans DOM
 * @layer logique
 * @human Les icônes prioritaires (qui clignotent, nouvelles, actives) ne sont jamais cachées.
 */

export interface Icone { id: string; prio: boolean }
export interface Regroupement { montres: string[]; caches: number; repliable: boolean }

/** max = nombre d'icônes visibles quand la rangée est repliée (hors bouton de repli). */
export function regrouper(visibles: readonly Icone[], replie: boolean, max = 4): Regroupement {
  const tous = visibles.map((v) => v.id);
  // replier pour ne cacher qu'une icône ne fait rien gagner : le bouton prendrait sa place
  if (visibles.length <= max + 1) return { montres: tous, caches: 0, repliable: false };
  const prio = visibles.filter((v) => v.prio).length;
  let place = Math.max(0, max - prio);
  const montres = visibles.filter((v) => v.prio || (place-- > 0)).map((v) => v.id);
  const caches = visibles.length - montres.length;
  if (!caches) return { montres: tous, caches: 0, repliable: false };
  return replie ? { montres, caches, repliable: true } : { montres: tous, caches, repliable: true };
}
