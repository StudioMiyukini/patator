/* MSCM
@id     patator.donnees.contenu
@do     declarer_tables_de_jeu
@role   donnees
@layer  donnees
@human  Tables du GDD §5-§6 : producteurs (OBJ), améliorations (UPG), succès (SUC), constantes d'équilibrage.
*/
import { stadeCompagnon } from '../logique/compagnon';
import type { SynId } from './vague5';
import { SUCCES_V3 } from './v3';
export const CROISSANCE = 1.15;
export const TICK_PAR_S = 10;
export const HORS_LIGNE_MAX_S = 4 * 3600;
export const HORS_LIGNE_TAUX = 0.5;
export const BONUS_SUCCES = 1.01;
export const GASTON = { minS: 45, maxS: 90, visibleS: 6, festinS: 30, festinMult: 7 };
export const SAISON_S = 180;
/** MEC-10 : graines = ⌊√(cumul de la saison / seuil)⌋ ; chaque graine d'or = +bonus sur PPS et clic. */
/** MJ-01 « Planter et arroser » (GDD §6) : notes en temps de battement, fenêtres en ms, bonus PPS ×(1 → multMax) selon le score. */
export const MJ = {
  notes: [0, 1, 2, 3, 4, 4.5, 5, 6, 7, 7.5],
  battementMs: 600, approcheMs: 1500, parfaitMs: 90, bienMs: 180,
  multMax: 2, bonusS: 60, rechargeS: 180,
};
/** MJ-04 « Croisement de variétés » (GDD §21.2) : 6 bases, table fixe de paires → 12 hybrides ; +1 % de production par hybride découvert. */
export const BASES = ['doree', 'rouge', 'violette', 'ivoire', 'verte', 'cuivree'] as const;
export type BaseId = typeof BASES[number];
export const HYBRIDES = {
  soleil: ['doree', 'rouge'], aurore: ['doree', 'violette'], creme: ['doree', 'ivoire'], pomme: ['doree', 'verte'],
  bronze: ['doree', 'cuivree'], betterave: ['rouge', 'violette'], rose: ['rouge', 'ivoire'], piment: ['rouge', 'cuivree'],
  lavande: ['violette', 'ivoire'], minuit: ['violette', 'verte'], menthe: ['ivoire', 'verte'], rouille: ['verte', 'cuivree'],
} as const satisfies Record<string, readonly [BaseId, BaseId]>;
export type HybrideId = keyof typeof HYBRIDES;
export const CROISEMENT = { rechargeS: 180, bonusParVariete: 0.01, bonusParVariete2: 0.02, bonusSyn: 0.1, seuilGen2: 2 };
/** T275 (GDD §25) : 2e génération, deux hybrides connus → VAR-01..08 ; chacune +2 % de production et +0,1 au multiplicateur de sa synergie (SYN) quand celle-ci est active */
export const VARIETES2 = {
  'VAR-01': { parents: ['soleil', 'minuit'], syn: 'SYN-01' }, 'VAR-02': { parents: ['aurore', 'menthe'], syn: 'SYN-02' },
  'VAR-03': { parents: ['piment', 'bronze'], syn: 'SYN-03' }, 'VAR-04': { parents: ['creme', 'lavande'], syn: 'SYN-04' },
  'VAR-05': { parents: ['pomme', 'rouille'], syn: 'SYN-05' }, 'VAR-06': { parents: ['rose', 'betterave'], syn: 'SYN-06' },
  'VAR-07': { parents: ['lavande', 'rouille'], syn: 'SYN-03' }, 'VAR-08': { parents: ['menthe', 'bronze'], syn: 'SYN-06' },
} as const satisfies Record<string, { parents: readonly [HybrideId, HybrideId]; syn: SynId }>;
export type Var2Id = keyof typeof VARIETES2;
/** T236 : 12 variétés rares (sprites/varietes/rare-NN.png), gagnées au marché (≥ 80 %) ou en battant un boss de nuit */
export const RARES = ['rare-01', 'rare-02', 'rare-03', 'rare-04', 'rare-05', 'rare-06', 'rare-07', 'rare-08', 'rare-09', 'rare-10', 'rare-11', 'rare-12'] as const;
export type RareId = typeof RARES[number];
/** album (GDD §22.2) : 4 pages de 6 (hybrides 1-6, 7-12, rares 1-6, 7-12) ; +bonusPage de production par page complète */
export const ALBUM = {
  pages: [
    ['soleil', 'aurore', 'creme', 'pomme', 'bronze', 'betterave'],
    ['rose', 'piment', 'lavande', 'minuit', 'menthe', 'rouille'],
    RARES.slice(0, 6),
    RARES.slice(6),
    ['VAR-01', 'VAR-02', 'VAR-03', 'VAR-04', 'VAR-05', 'VAR-06', 'VAR-07', 'VAR-08'],
  ] as readonly (readonly string[])[],
  bonusPage: 0.03,
  seuilMarche: 0.8,
};
/** MJ-02 « Récolte éclair » (GDD §21.2) : grille 4×3, patates à ramasser, cailloux −2 s ; gain immédiat = gainS s de PPS ×min(multMax, score/diviseur). */
export const ECLAIR = {
  colonnes: 4, lignes: 3, dureeMs: 20000, apparitionMs: 350, vieMs: 1300, partCailloux: 0.2, penaliteMs: 2000,
  gainS: 60, diviseur: 20, multMax: 3, rechargeS: 180,
};
/** MJ-03 « Lutte contre le mildiou » (GDD §21.2) : grille 4×4, taches à nettoyer avant vieMs ; bonus clic ×(1 → multMax) pendant bonusS selon le score. */
export const MILDIOU = {
  cote: 4, dureeMs: 30000, apparitionMs: 800, vieMs: 3000, scoreRef: 30,
  multMax: 2, bonusS: 120, rechargeS: 240,
};
/** MJ-05 « Marché aux enchères » : lots tas de min..max patates montrés montreMs ; gain immédiat = PPS × gainS × multMax × score/lots. */
export const MARCHE = { lots: 5, min: 8, max: 40, montreMs: 2000, gainS: 90, multMax: 2, rechargeS: 240 };
/** MEC-13 RPG (GDD §21.3) : niveau = ⌊√(xp / xpBase)⌋ (xp = patates gagnées depuis toujours), 1 point de talent par niveau. */
export type TalId = 'TAL-01' | 'TAL-02' | 'TAL-03';
export const RPG: { xpBase: number; talents: Record<TalId, { max: number; pas: number }> } = {
  xpBase: 2000,
  talents: {
    'TAL-01': { max: 10, pas: 0.10 }, // clic +10 %/niv
    'TAL-02': { max: 10, pas: 0.05 }, // production +5 %/niv
    'TAL-03': { max: 5, pas: 0.10 }, // tours de nuit −10 % de coût/niv
  },
};
export const TALENTS = Object.keys(RPG.talents) as TalId[];
export const PRESTIGE = { seuil: 1e6, bonus: 0.05 };

export type ObjId = 'OBJ-01' | 'OBJ-02' | 'OBJ-03' | 'OBJ-04' | 'OBJ-05' | 'OBJ-06' | 'OBJ-07' | 'OBJ-08' | 'OBJ-09';
export interface Producteur {
  id: ObjId;
  base: number;
  prod: number;
  /** condition de déblocage (visible dans la liste) */
  debloque: (e: { cumul: number; objets: Record<ObjId, number>; saisonsJouees: number }) => boolean;
}
export const PRODUCTEURS: Producteur[] = [
  { id: 'OBJ-01', base: 15, prod: 0.3, debloque: () => true },
  { id: 'OBJ-02', base: 100, prod: 3, debloque: (e) => e.cumul >= 15 },
  { id: 'OBJ-03', base: 600, prod: 24, debloque: (e) => e.objets['OBJ-02'] >= 1 },
  { id: 'OBJ-04', base: 20000, prod: 141, debloque: (e) => e.objets['OBJ-03'] >= 1 },
  { id: 'OBJ-05', base: 130000, prod: 780, debloque: (e) => e.objets['OBJ-04'] >= 1 },
  // T236 (GDD §22.2) : producteurs de la Vallée aux Serres, après le 1er prestige
  { id: 'OBJ-06', base: 255000, prod: 1500, debloque: (e) => e.saisonsJouees >= 1 && e.objets['OBJ-04'] >= 1 },
  { id: 'OBJ-07', base: 1250000, prod: 7000, debloque: (e) => e.saisonsJouees >= 1 && e.objets['OBJ-06'] >= 1 },
  // T289 (GDD §29.1) : cultures des Marais brumeux (MON-05), au 5e prestige
  { id: 'OBJ-08', base: 6500000, prod: 32000, debloque: (e) => e.saisonsJouees >= MARAIS_SAISONS && e.objets['OBJ-07'] >= 1 },
  { id: 'OBJ-09', base: 32000000, prod: 150000, debloque: (e) => e.saisonsJouees >= MARAIS_SAISONS && e.objets['OBJ-08'] >= 1 },
];
/** T289 : seuil de saisons des Marais brumeux (MON-05) */
export const MARAIS_SAISONS = 5;
/** MON-01/03/04 (GDD §22.2) : monde courant = le dernier dont le seuil de saisons est atteint ; décor 780×390 recadré ou 390×300 */
export const MONDES = [
  { id: 'MON-01', saisons: 0, decor: 'decor/potager.png' },
  { id: 'MON-03', saisons: 1, decor: 'decor/vallee-aux-serres.webp' },
  { id: 'MON-04', saisons: 3, decor: 'decor/hauts-tubercules.webp' },
  { id: 'MON-05', saisons: MARAIS_SAISONS, decor: 'decor/marais-brumeux.webp' },
] as const;
export type MondeId = typeof MONDES[number]['id'];

export type UpgId = 'UPG-01' | 'UPG-02' | 'UPG-03' | 'UPG-04' | 'UPG-05' | 'UPG-06';
export interface CondEtat { clics: number; cumul: number; objets: Record<ObjId, number> }
export interface Amelioration {
  id: UpgId;
  cout: number;
  condition: (e: CondEtat) => boolean;
  /** clic ×m */
  clicMult?: number;
  /** clic +1 par exemplaire de cet objet */
  clicParObjet?: ObjId;
  /** objet ×m */
  objet?: ObjId;
  objetMult?: number;
}
export const AMELIORATIONS: Amelioration[] = [
  { id: 'UPG-01', cout: 100, condition: (e) => e.clics >= 10, clicMult: 2 },
  { id: 'UPG-02', cout: 500, condition: (e) => e.objets['OBJ-01'] >= 5, clicParObjet: 'OBJ-01' },
  { id: 'UPG-03', cout: 1000, condition: (e) => e.objets['OBJ-01'] >= 10, objet: 'OBJ-01', objetMult: 2 },
  { id: 'UPG-04', cout: 5000, condition: (e) => e.objets['OBJ-02'] >= 5, objet: 'OBJ-02', objetMult: 2 },
  { id: 'UPG-05', cout: 55000, condition: (e) => e.objets['OBJ-03'] >= 5, objet: 'OBJ-03', objetMult: 2 },
  { id: 'UPG-06', cout: 250000, condition: (e) => e.clics >= 1000, clicMult: 3 },
];

export type SucId = `SUC-${'0' | '1' | '2'}${number}`;
export interface CondSucces extends CondEtat {
  gastons: number; horsLigne: number; nuits: number; marches: number; quetes: unknown[]; equipement: unknown[];
  varietes: unknown[]; rares: unknown[]; saisonsJouees: number; xp: number; bossTues: number;
  /** T280 */
  terroirs?: number; terroir?: Record<string, number>;
  /** T285 */
  fetes?: Record<string, number>;
  /** T299 (succès secrets SUC-45..54) */
  combo?: { n: number }; auto?: { producteurs: boolean; ameliorations: boolean }; deco?: unknown[]; mods?: unknown[]; journal?: unknown[];
  rush?: { semaines: number }; contrats?: number; voies?: Record<string, number>; defisFaits?: Record<string, number>; succes?: unknown[];
}
/** grandeur lue dans l'état pour un succès des fiches v3 (mesure inconnue = 0, jamais obtenue) */
export function mesureSucces(e: CondSucces, m: string): number {
  switch (m) {
    case 'clics': return e.clics;
    case 'cumul': return e.cumul;
    case 'nuits': return e.nuits;
    case 'marches': return e.marches;
    case 'varietes': return e.varietes.length;
    case 'saisons': case 'prestige': return e.saisonsJouees;
    case 'niveau': return Math.floor(Math.sqrt(Math.max(0, e.xp) / RPG.xpBase));
    case 'equipementsDebloques': return e.equipement.length;
    case 'quetesRendues': return e.quetes.length;
    case 'bossTues': return e.bossTues;
    case 'varietesRares': return e.rares.length;
    case 'gastons': return e.gastons;
    case 'album': return e.varietes.length + e.rares.length;
    case 'terroirs': return e.terroirs ?? 0;
    case 'fetes': return Object.values(e.fetes ?? {}).reduce((s, n) => s + n, 0);
    case 'fetesDiverses': return Object.values(e.fetes ?? {}).filter((n) => n > 0).length;
    case 'niveauxTerroir': return Object.values(e.terroir ?? {}).reduce((s, n) => s + n, 0);
    case 'pepin': return stadeCompagnon({ saisonsJouees: e.saisonsJouees, nuits: e.nuits, clics: e.clics, succes: e.succes ?? [] });
    case 'combo': return e.combo?.n ?? 0;
    case 'autoComplet': return e.auto?.producteurs && e.auto.ameliorations ? 1 : 0;
    case 'decoPosee': return (e.deco ?? []).filter((x) => x).length;
    case 'modsActifs': return e.mods?.length ?? 0;
    case 'journal': return e.journal?.length ?? 0;
    case 'rushSemaines': return e.rush?.semaines ?? 0;
    case 'contrats': return e.contrats ?? 0;
    case 'voiesToutes': return Object.values(e.voies ?? {}).filter((n) => n > 0).length;
    case 'defisDivers': return Object.values(e.defisFaits ?? {}).filter((n) => n > 0).length;
    default: return (e.objets as Record<string, number>)[m] ?? 0;
  }
}
/** cache : nom masqué tant qu'il n'est pas obtenu ; icone : ui/succes-rare-NN.png (T243) */
export const SUCCES: { id: SucId; condition: (e: CondSucces) => boolean; cache?: boolean; icone?: string }[] = [
  { id: 'SUC-01', condition: (e) => e.cumul >= 1 },
  { id: 'SUC-02', condition: (e) => e.clics >= 100 },
  { id: 'SUC-03', condition: (e) => e.objets['OBJ-02'] >= 1 },
  { id: 'SUC-04', condition: (e) => e.gastons >= 1 },
  { id: 'SUC-05', condition: (e) => e.cumul >= 1e6 },
  { id: 'SUC-06', condition: (e) => e.horsLigne >= 1 },
  // T236 : SUC-07..26 depuis les fiches du designer (assets/contenu-v3/succes.json)
  ...SUCCES_V3.map((f) => ({
    id: f.id as SucId,
    condition: (e: CondSucces) => mesureSucces(e, f.condition.mesure) >= f.condition.cible,
    cache: !!f.condition.cache,
    icone: f.recompense?.icone,
  })),
];
export const SUC_IDS: string[] = SUCCES.map((s) => s.id);
