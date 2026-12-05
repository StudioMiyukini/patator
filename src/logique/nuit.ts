/* MSCM
@id     patator.logique.nuit
@do     simuler_la_defense_de_tours_de_nuit
@role   logique
@layer  domaine
@human  Défense de tours de nuit, pure et déterministe : file d'apparition, déplacement sur le chemin, ciblage « le plus avancé », dégâts, ralentissement, fuites. Défaite = part de récolte, jamais la progression.
*/
import { CHEMIN, EMPLACEMENTS, EVENEMENTS, multMut, MUT_IDS, NUIT, TOURS, VERMINES, evenementDe, vagues, type EvenementId, type MutId, type Point, type TourId, type VermineId } from '../donnees/nuit';

export interface TourPosee { id: TourId; niveau: number; paye: number; recharge: number; /** dernier tir (pour le rendu) */ tir?: { t: number; cibles: Point[] } }
export interface VermineVive { uid: number; v: VermineId; pv: number; pvMax: number; d: number; ralentiFin: number; lent: number; invoque: number; /** boss : phase 1..3 (T232) */ phase: number }
export interface Nuit {
  n: number;
  t: number;
  /** PPS figée au début de la nuit (coûts des tours) */
  pps: number;
  /** TAL-03 : remise sur le coût des tours (0..1) */
  remise: number;
  tours: (TourPosee | null)[];
  file: { v: VermineId; t: number; vague?: number }[];
  /** dernière vague entrée en jeu (0 avant la première) */
  vague: number;
  vermines: VermineVive[];
  fuites: number;
  tues: number;
  bossTues: number;
  butin: number;
  finie: boolean;
  uid: number;
  /** T258 : nuit-événement (Lune rouge, corbeaux) ou null */
  evenement: EvenementId | null;
  /** T279 : mutateurs choisis avant le lancement */
  mutateurs: MutId[];
  /** T281 : tuées par espèce (bestiaire) */
  tuesPar: Partial<Record<VermineId, number>>;
  /** T289 : nuit aux Marais brumeux (vermines propres) */
  marais?: boolean;
  /** T290 : boss-rush hebdomadaire (pas de vol, pas de recharge) */
  rush?: boolean;
}
export interface Bourse { patates: number }
/** tours conservées d'une nuit à l'autre (sauvegarde) */
export type Defense = ({ id: TourId; niveau: number; paye: number } | null)[];
export const defenseDe = (n: Nuit): Defense => n.tours.map((t) => (t ? { id: t.id, niveau: t.niveau, paye: t.paye } : null));

const SEGMENTS = CHEMIN.slice(1).map((b, i) => {
  const a = CHEMIN[i];
  return { a, b, l: Math.hypot(b.x - a.x, b.y - a.y) };
});
const LONGUEUR = SEGMENTS.reduce((s, g) => s + g.l, 0);
export const longueurChemin = () => LONGUEUR;

export function positionSur(d: number): Point {
  let r = Math.max(0, d);
  for (const s of SEGMENTS) {
    if (r <= s.l) return { x: s.a.x + ((s.b.x - s.a.x) * r) / s.l, y: s.a.y + ((s.b.y - s.a.y) * r) / s.l };
    r -= s.l;
  }
  return { ...CHEMIN[CHEMIN.length - 1] };
}

/** coût d'une tour ; remise (TAL-03, 0..1) appliquée au prix de base comme au prix indexé sur la PPS */
export function coutTour(id: TourId, pps: number, remise = 0): number {
  const t = TOURS[id];
  return Math.ceil(Math.max(t.base, Math.ceil(pps * t.secondesPPS)) * (1 - Math.min(0.9, Math.max(0, remise))));
}

export function nouvelleNuit(n: number, pps: number, defense: Defense = [], remise = 0, mutateurs: MutId[] = [], marais = false): Nuit {
  const file: Nuit['file'] = [];
  let t = NUIT.debutS;
  const evenement = evenementDe(n);
  vagues(n, evenement, marais).forEach((groupes, k) => {
    for (const g of groupes) {
      for (let i = 0; i < g.nb; i++) {
        file.push({ v: g.v, t, vague: k + 1 });
        t += NUIT.espacementS;
      }
    }
    t += NUIT.pauseVagueS;
  });
  return { n, t: 0, pps, remise, vague: 0, tours: EMPLACEMENTS.map((_, i) => (defense[i] ? { ...defense[i]!, recharge: 0 } : null)), file, vermines: [], fuites: 0, tues: 0, bossTues: 0, butin: 0, finie: false, uid: 0, evenement, mutateurs: MUT_IDS.filter((m) => mutateurs.includes(m)), tuesPar: {}, marais };
}

export function poserTour(nuit: Nuit, b: Bourse, emp: number, id: TourId): boolean {
  if (nuit.finie || emp < 0 || emp >= nuit.tours.length || nuit.tours[emp]) return false;
  const c = coutTour(id, nuit.pps, nuit.remise);
  if (b.patates < c) return false;
  b.patates -= c;
  nuit.tours[emp] = { id, niveau: 1, paye: c, recharge: nuit.t };
  return true;
}

export function coutAmelioration(nuit: Nuit, emp: number): number | null {
  const t = nuit.tours[emp];
  if (!t || t.niveau >= NUIT.niveauMax) return null;
  return coutTour(t.id, nuit.pps, nuit.remise) * NUIT.niveauCout ** t.niveau;
}

export function ameliorerTour(nuit: Nuit, b: Bourse, emp: number): boolean {
  const c = coutAmelioration(nuit, emp);
  const t = nuit.tours[emp];
  if (nuit.finie || c === null || !t || b.patates < c) return false;
  b.patates -= c;
  t.paye += c;
  t.niveau++;
  return true;
}

export function vendreTour(nuit: Nuit, b: Bourse, emp: number): number {
  const t = nuit.tours[emp];
  if (!t) return 0;
  const r = Math.floor(t.paye * NUIT.revente);
  b.patates += r;
  nuit.tours[emp] = null;
  return r;
}

export const porteeTour = (t: TourPosee) => TOURS[t.id].portee * NUIT.niveauPortee ** (t.niveau - 1);

/** T279 : bonus de cadence apporté à l'emplacement i par la meilleure ruche à portée (0 sans ruche ; une ruche ne se soutient pas) */
export function soutienDe(nuit: Nuit, i: number): number {
  let b = 0;
  const p = EMPLACEMENTS[i];
  nuit.tours.forEach((r, j) => {
    const s = r && j !== i ? TOURS[r.id].soutien : undefined;
    if (!r || s === undefined) return;
    const q = EMPLACEMENTS[j];
    if (Math.hypot(q.x - p.x, q.y - p.y) <= porteeTour(r)) b = Math.max(b, s + NUIT.soutienParNiveau * (r.niveau - 1));
  });
  return b;
}

function peutToucher(id: TourId, v: VermineId): boolean {
  const t = TOURS[id];
  const m = VERMINES[v];
  return m.vole ? t.vole : m.souterrain ? t.souterrain : t.sol;
}

function naitre(nuit: Nuit, v: VermineId, d: number, pvMult: number): void {
  const pv = Math.round(VERMINES[v].pv * pvMult);
  const inv = invocation(VERMINES[v], 1);
  nuit.vermines.push({ uid: ++nuit.uid, v, pv, pvMax: pv, d, ralentiFin: 0, lent: 0, invoque: inv ? nuit.t + inv.chaqueS : Infinity, phase: 1 });
}

/** phase d'un boss (1..n) selon ses PV restants ; 1 pour les autres */
export function phaseDe(m: { v: VermineId; pv: number; pvMax: number }): number {
  const ph = VERMINES[m.v].phases;
  if (!ph) return 1;
  const r = m.pv / m.pvMax;
  let p = 1;
  ph.forEach((x, i) => { if (r <= x.seuil) p = i + 1; });
  return p;
}
const invocation = (v: (typeof VERMINES)[VermineId], phase: number) => v.phases?.[phase - 1]?.invoque ?? v.invoque;
const vitesseDe = (m: VermineVive) => VERMINES[m.v].vitesse * (VERMINES[m.v].phases?.[m.phase - 1]?.vitesse ?? 1);

export function tickNuit(nuit: Nuit, dt: number): void {
  if (nuit.finie) return;
  nuit.t += dt;
  const ev = nuit.evenement ? EVENEMENTS[nuit.evenement] : null;
  const pvMult = NUIT.pvParNuit ** (nuit.n - 1) * (ev?.pv ?? 1) * multMut(nuit.mutateurs, 'pv');
  while (nuit.file.length && nuit.file[0].t <= nuit.t) {
    const { v, vague } = nuit.file.shift()!;
    nuit.vague = Math.max(nuit.vague, vague ?? 0);
    naitre(nuit, v, 0, pvMult);
  }
  for (const m of [...nuit.vermines]) {
    m.phase = phaseDe(m);
    const inv = invocation(VERMINES[m.v], m.phase);
    if (inv && nuit.t >= m.invoque) {
      m.invoque = nuit.t + inv.chaqueS;
      for (let i = 0; i < inv.nb; i++) naitre(nuit, inv.v, Math.max(0, m.d - 8 - 10 * i), pvMult);
    }
  }
  for (const m of nuit.vermines) {
    const lent = nuit.t < m.ralentiFin ? m.lent : 0;
    m.d += vitesseDe(m) * (ev?.vitesse ?? 1) * multMut(nuit.mutateurs, 'vitesse') * (1 - lent) * dt;
  }
  const restantes: VermineVive[] = [];
  for (const m of nuit.vermines) {
    if (m.d >= LONGUEUR) nuit.fuites++;
    else restantes.push(m);
  }
  nuit.vermines = restantes;
  nuit.tours.forEach((tour, i) => {
    if (!tour || nuit.t < tour.recharge) return;
    const def = TOURS[tour.id];
    const p = EMPLACEMENTS[i];
    const portee = porteeTour(tour);
    const aPortee = nuit.vermines.filter((m) => {
      if (m.pv <= 0 || !peutToucher(tour.id, m.v)) return false;
      const q = positionSur(m.d);
      return Math.hypot(q.x - p.x, q.y - p.y) <= portee;
    });
    if (!aPortee.length) return;
    const cibles = def.zone ? aPortee : [aPortee.reduce((a, m) => (m.d > a.d ? m : a))];
    const degats = def.degats * NUIT.niveauDegats ** (tour.niveau - 1);
    for (const m of cibles) {
      const vm = VERMINES[m.v];
      m.pv -= degats * (def.zone ? vm.resisteZone ?? 1 : 1) * (def.contre?.v === m.v ? def.contre.mult : 1);
      if (def.ralenti && !vm.boss && !vm.bondit) {
        m.ralentiFin = nuit.t + NUIT.ralentiS;
        m.lent = def.ralenti;
      }
    }
    tour.recharge = nuit.t + 1 / (def.cadence * (1 + soutienDe(nuit, i)) * multMut(nuit.mutateurs, 'cadence'));
    tour.tir = { t: nuit.t, cibles: cibles.map((m) => positionSur(m.d)) };
  });
  nuit.vermines = nuit.vermines.filter((m) => {
    if (m.pv > 0) return true;
    nuit.tues++;
    nuit.tuesPar[m.v] = (nuit.tuesPar[m.v] ?? 0) + 1;
    if (VERMINES[m.v].boss) nuit.bossTues++;
    nuit.butin += VERMINES[m.v].butin;
    return false;
  });
  nuit.finie = !nuit.file.length && !nuit.vermines.length;
}

export interface BilanNuit { victoire: boolean; vol: number; gain: number; graines: number; /** boss vaincus cette nuit (succès) */ boss?: number; /** T281 bestiaire */ tues?: Partial<Record<VermineId, number>> }
/** Bilan (GDD §21.1) : victoire si fuites ≤ NUIT.fuitesTolerees ; défaite = 20 % de la récolte de la nuit ; butin toujours ; graines par boss si victoire. */
export function finirNuit(nuit: Nuit, recolteNuit: number, pps: number): BilanNuit {
  const victoire = nuit.fuites <= NUIT.fuitesTolerees;
  const vol = victoire ? 0 : Math.floor(Math.max(0, recolteNuit) * NUIT.volRecolte);
  const gain = nuit.butin * (nuit.evenement ? EVENEMENTS[nuit.evenement].butin : 1) * multMut(nuit.mutateurs, 'butin') * Math.max(NUIT.butinMin, pps * NUIT.butinSecondesPPS);
  return { victoire, vol, gain, graines: victoire ? nuit.bossTues * NUIT.grainesParBoss : 0, boss: nuit.bossTues, tues: { ...nuit.tuesPar } };
}
