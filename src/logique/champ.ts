/* MSCM
@id     patator.logique.champ
@do     juger_les_mini_jeux_recolte_eclair_et_mildiou
@role   logique
@layer  domaine
@human  MJ-02 « Récolte éclair » et MJ-03 « Lutte contre le mildiou » (GDD §21.2) : apparitions sur une grille, touches, score. Pur, temps en ms depuis le début de la partie, aléa injectable.
*/
import { ECLAIR, MILDIOU } from '../donnees/contenu';

export type Alea = () => number;

/** case libre au hasard parmi n, ou -1 si toutes occupées */
function caseLibre(n: number, occupee: (c: number) => boolean, alea: Alea): number {
  const libres: number[] = [];
  for (let c = 0; c < n; c++) if (!occupee(c)) libres.push(c);
  return libres.length ? libres[Math.min(libres.length - 1, Math.floor(alea() * libres.length))] : -1;
}

/* ---------- MJ-02 Récolte éclair ---------- */
export type TypeEclair = 'patate' | 'caillou';
export interface ObjetEclair { cas: number; type: TypeEclair; nait: number; meurt: number; pris: boolean }

export const CASES_ECLAIR = ECLAIR.colonnes * ECLAIR.lignes;

export class PartieEclair {
  readonly objets: ObjetEclair[] = [];
  score = 0;
  penalite = 0;
  private prochain = 0;
  constructor(private readonly alea: Alea = Math.random) {}

  /** fin de partie (ms), raccourcie par les cailloux */
  finMs(): number {
    return Math.max(0, ECLAIR.dureeMs - this.penalite);
  }

  vivant(cas: number, t: number): ObjetEclair | undefined {
    return this.objets.find((o) => o.cas === cas && !o.pris && o.nait <= t && t < o.meurt);
  }

  avancer(t: number): void {
    while (this.prochain <= t && this.prochain < this.finMs()) {
      const s = this.prochain;
      const cas = caseLibre(CASES_ECLAIR, (c) => !!this.vivant(c, s), this.alea);
      if (cas >= 0) {
        const type: TypeEclair = this.alea() < ECLAIR.partCailloux ? 'caillou' : 'patate';
        this.objets.push({ cas, type, nait: s, meurt: s + ECLAIR.vieMs, pris: false });
      }
      this.prochain += ECLAIR.apparitionMs;
    }
  }

  /** touche la case à l'instant t ; renvoie ce qui a été ramassé, sinon null */
  toucher(cas: number, t: number): TypeEclair | null {
    if (this.finie(t)) return null;
    this.avancer(t);
    const o = this.vivant(cas, t);
    if (!o) return null;
    o.pris = true;
    if (o.type === 'patate') this.score++;
    else this.penalite += ECLAIR.penaliteMs;
    return o.type;
  }

  restantMs(t: number): number {
    return Math.max(0, this.finMs() - t);
  }

  finie(t: number): boolean {
    return t >= this.finMs();
  }
}

/** facteur de gain : score/diviseur, plafonné à multMax (0 si score nul) */
export function facteurEclair(score: number): number {
  return Math.min(ECLAIR.multMax, Math.max(0, score) / ECLAIR.diviseur);
}

/* ---------- MJ-03 Lutte contre le mildiou ---------- */
export interface Tache { cas: number; nait: number; nettoyee: boolean }

export const CASES_MILDIOU = MILDIOU.cote * MILDIOU.cote;

export class PartieMildiou {
  readonly taches: Tache[] = [];
  private prochain = 0;
  constructor(private readonly alea: Alea = Math.random) {}

  active(cas: number, t: number): Tache | undefined {
    return this.taches.find((x) => x.cas === cas && !x.nettoyee && x.nait <= t && t < x.nait + MILDIOU.vieMs);
  }

  avancer(t: number): void {
    while (this.prochain <= t && this.prochain < MILDIOU.dureeMs) {
      const s = this.prochain;
      const cas = caseLibre(CASES_MILDIOU, (c) => !!this.active(c, s), this.alea);
      if (cas >= 0) this.taches.push({ cas, nait: s, nettoyee: false });
      this.prochain += MILDIOU.apparitionMs;
    }
  }

  /** nettoie la tache de la case ; vrai si une tache active y était */
  toucher(cas: number, t: number): boolean {
    if (this.finie(t)) return false;
    this.avancer(t);
    const x = this.active(cas, t);
    if (!x) return false;
    x.nettoyee = true;
    return true;
  }

  /** croissance 0 → 1 d'une tache à l'instant t */
  taille(x: Tache, t: number): number {
    return Math.min(1, Math.max(0, (t - x.nait) / MILDIOU.vieMs));
  }

  score(): number {
    return this.taches.filter((x) => x.nettoyee).length;
  }

  /** taches arrivées à terme sans être nettoyées */
  perdues(t: number): number {
    return this.taches.filter((x) => !x.nettoyee && t >= x.nait + MILDIOU.vieMs).length;
  }

  restantMs(t: number): number {
    return Math.max(0, MILDIOU.dureeMs - t);
  }

  finie(t: number): boolean {
    return t >= MILDIOU.dureeMs;
  }
}

/** bonus de clic ×1 (score nul) à ×multMax (score ≥ scoreRef), linéaire */
export function multMildiou(score: number): number {
  return 1 + (MILDIOU.multMax - 1) * Math.min(1, Math.max(0, score) / MILDIOU.scoreRef);
}
