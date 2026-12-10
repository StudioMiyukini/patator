/* MSCM
@id     patator.logique.minijeu
@do     juger_le_mini_jeu_planter_et_arroser
@role   logique
@layer  domaine
@human  MJ-01 « Planter et arroser » (GDD §6) : partition en rythme, jugement des frappes, score et multiplicateur. Pur, temps en ms depuis le début de la partie.
*/
import { MJ } from '../donnees/contenu';

export type Jugement = 'parfait' | 'bien' | 'rate';

export function jugerFrappe(ecartMs: number): Jugement {
  const a = Math.abs(ecartMs);
  return a <= MJ.parfaitMs ? 'parfait' : a <= MJ.bienMs ? 'bien' : 'rate';
}

const POINTS: Record<Jugement, number> = { parfait: 2, bien: 1, rate: 0 };
export const SCORE_MAX = MJ.notes.length * 2;

/** ×1 (score nul) à ×multMax (tout parfait), linéaire. */
export function multiplicateurCulture(score: number): number {
  return 1 + (MJ.multMax - 1) * Math.min(1, Math.max(0, score / SCORE_MAX));
}

export class PartieCulture {
  /** instant (ms) où chaque note atteint la ligne d'arrosage */
  readonly cibles = MJ.notes.map((b) => MJ.approcheMs + b * MJ.battementMs);
  readonly jugements: (Jugement | null)[] = this.cibles.map(() => null);

  /** marque ratées les notes dépassées */
  avancer(t: number): void {
    this.cibles.forEach((c, i) => {
      if (this.jugements[i] === null && t > c + MJ.bienMs) this.jugements[i] = 'rate';
    });
  }

  /** frappe à l'instant t : juge la note libre la plus proche dans la fenêtre « bien », sinon null */
  frapper(t: number): Jugement | null {
    this.avancer(t);
    let meilleur = -1;
    this.cibles.forEach((c, i) => {
      if (this.jugements[i] === null && Math.abs(t - c) <= MJ.bienMs
        && (meilleur < 0 || Math.abs(t - c) < Math.abs(t - this.cibles[meilleur]))) meilleur = i;
    });
    if (meilleur < 0) return null;
    const j = jugerFrappe(t - this.cibles[meilleur]);
    this.jugements[meilleur] = j;
    return j;
  }

  fin(): number {
    return this.cibles[this.cibles.length - 1] + MJ.bienMs + 1;
  }

  finie(t: number): boolean {
    this.avancer(t);
    return this.jugements.every((j) => j !== null);
  }

  score(): number {
    return this.jugements.reduce((s, j) => s + (j ? POINTS[j] : 0), 0);
  }
}
