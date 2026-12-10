/* MSCM
@id     patator.donnees.nuit
@do     declarer_tables_de_la_nuit
@role   donnees
@layer  donnees
@human  Tables de la défense de tours de nuit (GDD §6 bis) : chemin, emplacements, vermines, tours, vagues. Coordonnées dans le canvas 390×300.
*/
export type VermineId = 'doryphore' | 'limace' | 'rat' | 'taupe' | 'corbeau' | 'mildiou' | 'rat-garou' | 'limace-reine' | 'grenouille' | 'moustique';
/** T281 : ordre du bestiaire (T289 : vermines des Marais brumeux à la fin) */
export const VERMINE_IDS: VermineId[] = ['doryphore', 'limace', 'rat', 'taupe', 'corbeau', 'mildiou', 'rat-garou', 'limace-reine', 'grenouille', 'moustique'];
export type TourId = 'epouvantail' | 'arroseur' | 'poule' | 'piege' | 'ruche';
/** T279 GDD §26 : ids de fiche des tours (TOU-01 ralentissement, TOU-02 zone, TOU-05 soutien) */
export const TOU_IDS: Record<TourId, string> = { epouvantail: 'TOU-01', arroseur: 'TOU-02', poule: 'TOU-03', piege: 'TOU-04', ruche: 'TOU-05' };
export type Point = { x: number; y: number };

/** chemin de la vermine : du bois (gauche) à la grange (droite) */
export const CHEMIN: Point[] = [
  { x: -16, y: 46 }, { x: 120, y: 46 }, { x: 120, y: 146 }, { x: 270, y: 146 }, { x: 270, y: 236 }, { x: 406, y: 236 },
];
/** emplacements de tours (tap pour construire) */
export const EMPLACEMENTS: Point[] = [
  { x: 60, y: 94 }, { x: 170, y: 91 }, { x: 225, y: 91 }, { x: 320, y: 106 },
  { x: 60, y: 191 }, { x: 175, y: 201 }, { x: 225, y: 201 }, { x: 325, y: 186 },
];

export interface Vermine {
  pv: number; vitesse: number; butin: number; vole?: boolean; souterrain?: boolean; boss?: boolean;
  /** dégâts de zone (jet) subis × */
  resisteZone?: number;
  /** invoque nb vermines v toutes les chaqueS secondes */
  invoque?: { v: VermineId; nb: number; chaqueS: number };
  /** boss à phases (T232) : phase i active quand pv/pvMax ≤ seuil ; vitesse × et invocations propres à la phase */
  phases?: PhaseBoss[];
  /** T258 : feuille de sprite propre (4 images de 32 px), agrandie pour les boss */
  sprite?: string;
  /** T289 : avance par bonds, insensible au ralentissement */
  bondit?: boolean;
}
export interface PhaseBoss { seuil: number; vitesse: number; invoque: { v: VermineId; nb: number; chaqueS: number } }
export const VERMINES: Record<VermineId, Vermine> = {
  doryphore: { pv: 30, vitesse: 28, butin: 1 },
  limace: { pv: 60, vitesse: 16, butin: 1, resisteZone: 0.5 },
  rat: { pv: 25, vitesse: 55, butin: 1 },
  taupe: { pv: 50, vitesse: 24, butin: 2, souterrain: true },
  corbeau: { pv: 20, vitesse: 45, butin: 2, vole: true },
  // T289 (GDD §29.2) : vermines propres aux Marais brumeux (MON-05)
  grenouille: { pv: 45, vitesse: 30, butin: 2, bondit: true },
  moustique: { pv: 12, vitesse: 48, butin: 1, vole: true },
  mildiou: {
    pv: 900, vitesse: 12, butin: 20, boss: true, invoque: { v: 'doryphore', nb: 2, chaqueS: 10 },
    // Mildiou-roi (GDD §22.4) : couronne → colère (plus vite, limaces) → frénésie (encore plus vite, rats)
    phases: [
      { seuil: 1, vitesse: 1, invoque: { v: 'doryphore', nb: 2, chaqueS: 10 } },
      { seuil: 2 / 3, vitesse: 1.3, invoque: { v: 'limace', nb: 2, chaqueS: 8 } },
      { seuil: 1 / 3, vitesse: 1.6, invoque: { v: 'rat', nb: 3, chaqueS: 6 } },
    ],
  },
  // T258 variantes de boss des nuits-événements (sprites propres #2176, dérivés des élites par outils/boss-sprites.py)
  'rat-garou': {
    pv: 400, vitesse: 26, butin: 15, boss: true, sprite: 'sprites/nuit/rat-garou.png', invoque: { v: 'rat', nb: 2, chaqueS: 9 },
    phases: [
      { seuil: 1, vitesse: 1, invoque: { v: 'rat', nb: 2, chaqueS: 9 } },
      { seuil: 1 / 2, vitesse: 1.5, invoque: { v: 'rat', nb: 3, chaqueS: 7 } },
    ],
  },
  'limace-reine': {
    pv: 600, vitesse: 10, butin: 15, boss: true, resisteZone: 0.5, sprite: 'sprites/nuit/limace-reine.png', invoque: { v: 'limace', nb: 2, chaqueS: 10 },
    phases: [
      { seuil: 1, vitesse: 1, invoque: { v: 'limace', nb: 2, chaqueS: 10 } },
      { seuil: 1 / 2, vitesse: 1.3, invoque: { v: 'corbeau', nb: 2, chaqueS: 8 } },
    ],
  },
};

/** T258 nuits-événements (réglés pour garder les cibles de nuit-equilibre.test : nuits 1-9 gagnables à 4 min de PPS, défense max jusqu'à 14) : multiplicateurs de PV, de vitesse et de butin, et boss propre en vague 10 */
export type EvenementId = 'lune-rouge' | 'corbeaux';
export const EVENEMENTS: Record<EvenementId, { pv: number; vitesse: number; butin: number; boss: VermineId }> = {
  'lune-rouge': { pv: 1.15, vitesse: 1.05, butin: 2, boss: 'rat-garou' },
  corbeaux: { pv: 1, vitesse: 1, butin: 1.5, boss: 'limace-reine' },
};
/** Nuit des corbeaux aux nuits 4, 9, 14… ; Lune rouge aux nuits 7, 12… (les nuits 1-3 restent celles du tutoriel) */
export function evenementDe(n: number): EvenementId | null {
  if (n % 5 === 4) return 'corbeaux';
  if (n >= 7 && n % 5 === 2) return 'lune-rouge';
  return null;
}

export interface Tour {
  /** coût = max(base, ⌈PPS × secondesPPS⌉), figé au début de la nuit */
  base: number;
  secondesPPS: number;
  portee: number;
  /** tirs par seconde */
  cadence: number;
  degats: number;
  /** touche toutes les vermines à portée */
  zone?: boolean;
  /** ralentissement (fraction de vitesse retirée) pendant ralentiS */
  ralenti?: number;
  sol: boolean;
  vole: boolean;
  souterrain: boolean;
  /** dégâts × contre une vermine */
  contre?: { v: VermineId; mult: number };
  /** T279 soutien : ne tire pas ; cadence des tours à portée ×(1 + soutien + soutienParNiveau·(niveau−1)), la meilleure ruche compte */
  soutien?: number;
}
export const TOURS: Record<TourId, Tour> = {
  epouvantail: { base: 40, secondesPPS: 15, portee: 75, cadence: 1.2, degats: 8, ralenti: 0.4, sol: true, vole: true, souterrain: false },
  arroseur: { base: 80, secondesPPS: 30, portee: 58, cadence: 0.8, degats: 9, zone: true, sol: true, vole: false, souterrain: false },
  poule: { base: 120, secondesPPS: 45, portee: 62, cadence: 2, degats: 9, sol: true, vole: true, souterrain: false, contre: { v: 'corbeau', mult: 2 } },
  piege: { base: 60, secondesPPS: 20, portee: 55, cadence: 0.5, degats: 70, sol: true, vole: false, souterrain: true },
  ruche: { base: 100, secondesPPS: 35, portee: 115, cadence: 1, degats: 0, soutien: 0.35, sol: false, vole: false, souterrain: false },
};

/** T279 GDD §26.2 : mutateurs de nuit au choix avant le lancement, cumulables (risque → butin ×) */
export type MutId = 'MUT-01' | 'MUT-02' | 'MUT-03';
export const MUT_IDS: MutId[] = ['MUT-01', 'MUT-02', 'MUT-03'];
export const MUTATEURS: Record<MutId, { pv?: number; vitesse?: number; cadence?: number; butin: number }> = {
  'MUT-01': { pv: 1.3, butin: 1.5 },
  'MUT-02': { cadence: 0.8, butin: 1.4 }, // portée ×0,8 écartée : la rangée haute ne touchait plus le chemin
  'MUT-03': { vitesse: 1.2, butin: 1.3 },
};
/** produit d'un effet sur les mutateurs choisis (1 si aucun) */
export const multMut = (ms: readonly MutId[], k: 'pv' | 'vitesse' | 'cadence' | 'butin'): number =>
  ms.reduce((m, id) => m * (MUTATEURS[id][k] ?? 1), 1);

export const NUIT = {
  ralentiS: 1.5,
  /** GDD §21.1 : une nuit toutes les 8 min de jeu (chef #2083) */
  rechargeS: 480,
  /** niveaux de tour : coût ×2 par niveau, dégâts ×1,6, portée +10 % (niveau 4 : GDD §22.4) */
  niveauMax: 4, niveauCout: 2, niveauDegats: 1.6, niveauPortee: 1.1,
  /** PV × pvParNuit^(n−1) */
  pvParNuit: 1.13,
  espacementS: 1.1, pauseGroupeS: 3, debutS: 2,
  /** GDD §22.4 : 10 vagues par nuit, pause entre deux vagues */
  vaguesParNuit: 10, pauseVagueS: 4,
  /** défaite (≥ 1 fuite) : perte de volRecolte des patates produites pendant la nuit (GDD §21.1) */
  volRecolte: 0.2,
  /** victoire si au plus fuitesTolerees vermines atteignent la réserve (T226 : nuits 1-3 gagnables) */
  fuitesTolerees: 2,
  /** victoire : PPS ×victoireMult pendant victoireS, + grainesParBoss graine(s) d'or par boss vaincu */
  victoireMult: 1.5, victoireS: 300, grainesParBoss: 1,
  /** victoire : butin × max(butinMin, PPS × butinSecondesPPS) */
  butinMin: 5, butinSecondesPPS: 10,
  /** revente : part du coût payé rendue */
  revente: 0.5,
  /** T279 : soutien gagné par niveau de ruche */
  soutienParNiveau: 0.1,
};

export interface Groupe { v: VermineId; nb: number }
/**
 * Nuit n (1, 2, …) : NUIT.vaguesParNuit vagues de difficulté croissante (k = 1..10).
 * Nouvelles vermines au fil des nuits : limace et taupe dès la nuit 2, rat et corbeau dès la 3.
 * Boss Mildiou-roi en vague 10 des nuits multiples de 5.
 * T289 : aux Marais brumeux, un tiers des doryphores devient grenouilles et chaque corbeau une paire de moustiques (PV totaux proches).
 */
export function vagues(n: number, ev: EvenementId | null = evenementDe(n), marais = false): Groupe[][] {
  const r: Groupe[][] = [];
  for (let k = 1; k <= NUIT.vaguesParNuit; k++) {
    const p = n + k; // pression de la vague
    const dory = 1 + Math.floor(p / 3);
    const g: Groupe[] = [{ v: 'doryphore', nb: ev === 'corbeaux' ? Math.ceil(dory / 2) : dory }];
    // Nuit des corbeaux : une volée à chaque vague, à la place de la moitié des doryphores
    if (ev === 'corbeaux') g.push({ v: 'corbeau', nb: 1 + Math.floor(k / 3) });
    if (n >= 2 && k >= 3) g.push({ v: 'limace', nb: Math.floor(p / 6) });
    if (n >= 2 && k >= 4 && k % 2 === 0) g.push({ v: 'taupe', nb: Math.ceil(n / 4) });
    if (n >= 3 && k >= 5) g.push({ v: 'rat', nb: Math.floor(p / 5) });
    if (n >= 3 && k % 3 === 0) g.push({ v: 'corbeau', nb: Math.ceil(n / 3) });
    if (k === NUIT.vaguesParNuit && ev) g.push({ v: EVENEMENTS[ev].boss, nb: 1 });
    else if (k === NUIT.vaguesParNuit && n % 5 === 0) g.push({ v: 'mildiou', nb: 1 });
    r.push((marais ? auMarais(g) : g).filter((x) => x.nb > 0));
  }
  return r;
}

/** T289 : version « Marais brumeux » d'une vague (doryphores → grenouilles pour un tiers, corbeau → 2 moustiques) */
function auMarais(g: Groupe[]): Groupe[] {
  const r: Groupe[] = [];
  for (const x of g) {
    if (x.v === 'doryphore') {
      const gr = Math.floor(x.nb / 3);
      r.push({ v: 'doryphore', nb: x.nb - gr }, { v: 'grenouille', nb: gr });
    } else if (x.v === 'corbeau') r.push({ v: 'moustique', nb: 2 * x.nb });
    else r.push(x);
  }
  return r;
}
