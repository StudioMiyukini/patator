/**
@id patator.logique.jeux2
@do Mini-jeux MJ-06 Tri express, MJ-07 Mémoire du potager, MJ-08 Pesée, et quêtes quotidiennes/hebdomadaires QUO-01..06 (T284, GDD §27).
@role logique
@layer domaine
@human Parties pures (aléa injectable) ; score normalisé 0..1 → récompense commune ; quêtes mesurées par écart à un instantané pris au début du jour / de la semaine. Pur.
*/
import { JEUX2, MJ2_IDS, QUO, QUO_IDS, type Mj2Id, type QuoId } from '../donnees/vague5';

export type Alea = () => number;
const tirer = (alea: Alea, n: number) => Math.min(n - 1, Math.floor(alea() * n));

/** MJ-06 : une file de patates saines (true) ou abîmées (false) ; garder les saines, jeter les abîmées */
export class PartieTri {
  readonly lots: boolean[];
  i = 0;
  bons = 0;
  constructor(alea: Alea, n = JEUX2.triLots) {
    this.lots = Array.from({ length: n }, () => alea() >= 0.4);
  }
  get finie() { return this.i >= this.lots.length; }
  get courante(): boolean | null { return this.finie ? null : this.lots[this.i]; }
  /** réponse au lot courant (null = temps écoulé) ; renvoie true si juste */
  repondre(garder: boolean | null): boolean {
    if (this.finie) return false;
    const ok = garder !== null && garder === this.lots[this.i];
    if (ok) this.bons++;
    this.i++;
    return ok;
  }
  get score() { return this.bons / this.lots.length; }
}

/** MJ-07 : cartes par paires (valeurs 0..paires−1) mélangées */
export class PartieMemoire {
  readonly cartes: number[];
  readonly trouvees = new Set<number>();
  ouvertes: number[] = [];
  coups = 0;
  constructor(alea: Alea, paires = JEUX2.memoirePaires) {
    const c = Array.from({ length: paires * 2 }, (_, k) => k % paires);
    for (let k = c.length - 1; k > 0; k--) {
      const j = tirer(alea, k + 1);
      [c[k], c[j]] = [c[j], c[k]];
    }
    this.cartes = c;
  }
  get finie() { return this.trouvees.size * 2 === this.cartes.length; }
  /** retourne la carte k : 'une' (1re carte), 'paire', 'rate' (2 cartes différentes, à refermer), 'ignore' */
  retourner(k: number): 'une' | 'paire' | 'rate' | 'ignore' {
    if (k < 0 || k >= this.cartes.length || this.ouvertes.length >= 2 || this.ouvertes.includes(k) || this.trouvees.has(this.cartes[k])) return 'ignore';
    this.ouvertes.push(k);
    if (this.ouvertes.length === 1) return 'une';
    this.coups++;
    const [a, b] = this.ouvertes;
    if (this.cartes[a] === this.cartes[b]) {
      this.trouvees.add(this.cartes[a]);
      this.ouvertes = [];
      return 'paire';
    }
    return 'rate';
  }
  refermer(): void { this.ouvertes = []; }
  get score() { return this.trouvees.size / (this.cartes.length / 2); }
}

/** MJ-08 : manche = poids proposés et cible atteignable (somme de 3 d'entre eux) */
export interface Manche { poids: number[]; cible: number }
export function manchePesee(alea: Alea): Manche {
  const poids = Array.from({ length: JEUX2.peseeLots }, () => 50 * (2 + tirer(alea, 9))); // 100..500 g
  const idx = [0, 1, 2, 3, 4, 5].slice(0, JEUX2.peseeLots);
  for (let k = idx.length - 1; k > 0; k--) {
    const j = tirer(alea, k + 1);
    [idx[k], idx[j]] = [idx[j], idx[k]];
  }
  return { poids, cible: idx.slice(0, 3).reduce((s, k) => s + poids[k], 0) };
}
/** précision d'un choix (indices des poids posés) : 1 = juste, 0 = à 100 % ou plus d'écart */
export function precisionPesee(m: Manche, choix: number[]): number {
  const somme = [...new Set(choix)].filter((k) => k >= 0 && k < m.poids.length).reduce((s, k) => s + m.poids[k], 0);
  return Math.max(0, 1 - Math.abs(somme - m.cible) / m.cible);
}

/** déblocage et recharge */
export interface EtatJeux2 { temps: number; objets: Record<string, number>; mj2: Record<Mj2Id, number>; mjJoues: number }
export const mj2Debloque = (e: EtatJeux2, id: Mj2Id): boolean => (e.objets[JEUX2.debloque[id]] ?? 0) >= 1;
export const mj2Pret = (e: EtatJeux2, id: Mj2Id): boolean => mj2Debloque(e, id) && e.temps >= (e.mj2[id] ?? 0);
/** facteur de récompense (secondes de production) pour un score 0..1 */
export const secondesMj2 = (score: number): number => JEUX2.gainS * Math.max(0, Math.min(1, score));

export function mj2Sur(brut: unknown): Record<Mj2Id, number> {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, unknown>;
  return Object.fromEntries(MJ2_IDS.map((id) => {
    const n = Number(b[id]);
    return [id, Number.isFinite(n) && n > 0 ? Math.min(n, 1e12) : 0];
  })) as Record<Mj2Id, number>;
}

// ——— Quêtes quotidiennes / hebdomadaires ———
export interface Compteurs { xp: number; clics: number; mj: number; nuits: number; defis: number }
export interface EtatQuo {
  jour: string; semaine: string;
  baseJour: Compteurs; baseSemaine: Compteurs;
  /** récolte visée du jour (production hors saison × QUO.recolteS au début du jour) */
  cible: number;
  faites: QuoId[];
}
export const quoVide = (): EtatQuo => {
  const z = { xp: 0, clics: 0, mj: 0, nuits: 0, defis: 0 };
  return { jour: '', semaine: '', baseJour: { ...z }, baseSemaine: { ...z }, cible: 0, faites: [] };
};

/** semaine ISO « AAAA-Snn » d'une date « AAAA-MM-JJ » */
export function semaineDe(jour: string): string {
  const [a, m, j] = jour.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  const js = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - js);
  const debut = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const n = Math.ceil(((d.getTime() - debut.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-S${String(n).padStart(2, '0')}`;
}

/** nouveau jour / nouvelle semaine : instantané des compteurs, quêtes de la période remises à faire */
export function majQuo(q: EtatQuo, c: Compteurs, jour: string, ppsHorsSaison: number): void {
  const sem = semaineDe(jour);
  if (q.jour !== jour) {
    q.jour = jour;
    q.baseJour = { ...c };
    q.cible = Math.max(QUO.recolteMin, ppsHorsSaison * QUO.recolteS);
    q.faites = q.faites.filter((id) => QUO.quetes[id].hebdo);
  }
  if (q.semaine !== sem) {
    q.semaine = sem;
    q.baseSemaine = { ...c };
    q.faites = q.faites.filter((id) => !QUO.quetes[id].hebdo);
  }
}

export function progresQuo(q: EtatQuo, c: Compteurs, id: QuoId): { n: number; cible: number } {
  const d = QUO.quetes[id];
  const base = d.hebdo ? q.baseSemaine : q.baseJour;
  const n = Math.max(0, c[d.mesure] - base[d.mesure]);
  return { n, cible: d.mesure === 'xp' ? q.cible : d.cible };
}
export const quoPrete = (q: EtatQuo, c: Compteurs, id: QuoId): boolean => {
  const p = progresQuo(q, c, id);
  return !q.faites.includes(id) && p.n >= p.cible;
};
/** réclamer : marque la quête faite et renvoie sa récompense (null si refusé) */
export function reclamerQuo(q: EtatQuo, c: Compteurs, id: QuoId): { graines: number; savoir: number } | null {
  if (!quoPrete(q, c, id)) return null;
  q.faites.push(id);
  const d = QUO.quetes[id];
  return { graines: d.graines, savoir: d.savoir };
}

const compteursSurs = (b: unknown): Compteurs => {
  const o = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
  const n = (k: string) => { const v = Number(o[k]); return Number.isFinite(v) && v > 0 ? Math.min(v, 1e300) : 0; };
  return { xp: n('xp'), clics: n('clics'), mj: n('mj'), nuits: n('nuits'), defis: n('defis') };
};
export function quoSur(brut: unknown): EtatQuo {
  const q = quoVide();
  if (!brut || typeof brut !== 'object') return q;
  const b = brut as Record<string, unknown>;
  if (typeof b.jour === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.jour)) q.jour = b.jour;
  if (typeof b.semaine === 'string' && /^\d{4}-S\d{2}$/.test(b.semaine)) q.semaine = b.semaine;
  q.baseJour = compteursSurs(b.baseJour);
  q.baseSemaine = compteursSurs(b.baseSemaine);
  const ci = Number(b.cible);
  q.cible = Number.isFinite(ci) && ci > 0 ? Math.min(ci, 1e300) : 0;
  q.faites = Array.isArray(b.faites) ? [...new Set(b.faites.filter((x): x is QuoId => QUO_IDS.includes(x as QuoId)))] : [];
  return q;
}
