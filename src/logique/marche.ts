/* MSCM
@id     patator.logique.marche
@do     juger_le_mini_jeu_marche_aux_encheres
@role   logique
@layer  domaine
@human  MJ-05 « Marché aux enchères » (estimation, PLANNING-24H §1) : MARCHE.lots tas de patates montrés brièvement, le joueur estime chaque quantité ; score = somme des précisions (0..lots). Pur, aléa injectable.
*/
import { MARCHE } from '../donnees/contenu';

export type Alea = () => number;

/** 1 si exact, décroît linéairement avec l'écart relatif, 0 au-delà de 100 % d'écart */
export const precision = (vrai: number, estime: number): number =>
  vrai <= 0 ? 0 : Math.max(0, 1 - Math.abs(estime - vrai) / vrai);

export class PartieMarche {
  readonly lots: number[];
  readonly estimations: number[] = [];
  readonly precisions: number[] = [];

  constructor(alea: Alea = Math.random) {
    const n = MARCHE.max - MARCHE.min + 1;
    this.lots = Array.from({ length: MARCHE.lots }, () => MARCHE.min + Math.min(n - 1, Math.floor(alea() * n)));
  }

  get index(): number { return this.estimations.length; }
  get fini(): boolean { return this.index >= MARCHE.lots; }
  get score(): number { return this.precisions.reduce((a, b) => a + b, 0); }

  /** enregistre l'estimation du lot courant (entier borné à [0, 2×max]) ; renvoie sa précision, ou null si la partie est finie */
  estimer(v: number): number | null {
    if (this.fini) return null;
    const est = Number.isFinite(v) ? Math.min(MARCHE.max * 2, Math.max(0, Math.round(v))) : 0;
    const p = precision(this.lots[this.index], est);
    this.estimations.push(est);
    this.precisions.push(p);
    return p;
  }
}
