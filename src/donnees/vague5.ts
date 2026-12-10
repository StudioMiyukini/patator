/**
@id patator.donnees.vague5
@do Données de la profondeur T267 (GDD §23) : synergies entre producteurs (SYN-01..06) et voies de prestige exclusives (VOI-01..03).
@role donnees
@layer domaine
@human Réglages d'équilibrage ici ; textes dans lang-fr/en (SYN, VOI).
*/
import type { ObjId } from './contenu';

export type SynId = 'SYN-01' | 'SYN-02' | 'SYN-03' | 'SYN-04' | 'SYN-05' | 'SYN-06';
export interface Synergie {
  id: SynId;
  /** seuils de producteurs possédés (tous requis) */
  requis: Partial<Record<ObjId, number>>;
  /** producteurs dont la production est multipliée (vide = tous) */
  cibles: ObjId[];
  mult: number;
}

export const SYNERGIES: Synergie[] = [
  { id: 'SYN-01', requis: { 'OBJ-01': 10, 'OBJ-02': 10 }, cibles: ['OBJ-01', 'OBJ-02'], mult: 1.5 },
  { id: 'SYN-02', requis: { 'OBJ-02': 15, 'OBJ-03': 10 }, cibles: ['OBJ-03'], mult: 1.25 },
  { id: 'SYN-03', requis: { 'OBJ-03': 15, 'OBJ-04': 10 }, cibles: ['OBJ-04'], mult: 1.25 },
  { id: 'SYN-04', requis: { 'OBJ-04': 15, 'OBJ-05': 10 }, cibles: ['OBJ-05'], mult: 1.25 },
  { id: 'SYN-05', requis: { 'OBJ-05': 10, 'OBJ-06': 5 }, cibles: ['OBJ-06', 'OBJ-07'], mult: 1.25 },
  {
    id: 'SYN-06', requis: { 'OBJ-01': 1, 'OBJ-02': 1, 'OBJ-03': 1, 'OBJ-04': 1, 'OBJ-05': 1, 'OBJ-06': 1, 'OBJ-07': 1 }, cibles: [], mult: 1.1,
  },
];

export type VoieId = 'VOI-01' | 'VOI-02' | 'VOI-03';
export const VOIE_IDS: VoieId[] = ['VOI-01', 'VOI-02', 'VOI-03'];
/** rang max d'une voie (chaque saison replantée dans la même voie l'approfondit) */
export const VOIE_RANG_MAX = 3;
/** effets par rang : VOI-01 clic ×(1+clic·r) ; VOI-02 PPS ×(1+pps·r) ; VOI-03 butin de nuit ×(1+butin·r), recharge ×(1−recharge·r) */
export const VOIES = { clic: 1, pps: 0.15, butin: 0.25, recharge: 0.1 };

// T268 GDD §23.3 : défis chronométrés à contrainte, rejouables après recharge (temps de jeu, s)
export type DefId = 'DEF-01' | 'DEF-02' | 'DEF-03' | 'DEF-04';
export const DEF_IDS: DefId[] = ['DEF-01', 'DEF-02', 'DEF-03', 'DEF-04'];
export type Contrainte = 'sansClic' | 'sansAchat' | null;
export interface Defi { contrainte: Contrainte; duree: number; facteur: number; graines: number; recharge: number }
/** cible = PPS de base au lancement × durée × facteur (récolte totale pendant le défi) */
export const DEFIS: Record<DefId, Defi> = {
  'DEF-01': { contrainte: 'sansClic', duree: 600, facteur: 1.2, graines: 1, recharge: 3600 },
  'DEF-02': { contrainte: 'sansAchat', duree: 300, facteur: 1.05, graines: 1, recharge: 3600 },
  'DEF-03': { contrainte: null, duree: 300, facteur: 1.4, graines: 1, recharge: 3600 },
  'DEF-04': { contrainte: 'sansClic', duree: 1800, facteur: 1.8, graines: 3, recharge: 3600 },
};
/** défi du jour : défi et facteur tirés d'une graine fixe (la date), +bonus graines, une tentative par jour */
export const QUOTIDIEN = { facteurMin: 1.1, facteurMax: 1.4, bonus: 2 };

// T269 GDD §23.4 : purée (RES-03), cours fluctuant, contrats des PNJ
/** purée/s par producteur possédé ; prix de vente = prix × cours (patates par purée) */
export const PUREE = {
  parObjet: { 'OBJ-04': 0.05, 'OBJ-05': 0.25, 'OBJ-06': 0.5, 'OBJ-07': 2 } as Partial<Record<ObjId, number>>,
  prix: 1000, coursMin: 0.4, coursMax: 1.8,
};
export const PNJ_CONTRATS = ['rosalie', 'bartholome', 'vieux-tubercule'] as const;
export type PnjContrat = (typeof PNJ_CONTRATS)[number];
/** quantité = max(min, purée/s au moment de l'offre × fenetreS × (1 + hausse·k)) ; délai pour livrer ; pause avant l'offre suivante ;
 *  récompense : graines + PPS de base × ppsS ; Fin V1 par les quêtes : pourFin contrats remplis */
export const CONTRATS = { min: 10, fenetreS: 240, hausse: 0.15, delaiS: 900, pauseS: 300, graines: 1, ppsS: 180, pourFin: 11 };

// T271 GDD §24.1 : défi infini à paliers (5 min chacun, cible ×(facteur0 + pas·(n−1)), contrainte en rotation)
export const INFINI = { dureeS: 300, facteur0: 1.2, pas: 0.1, sansAchatPas: 0.03, grainesTous: 3, rechargeS: 3600, classement: 5, rotation: [null, 'sansClic', 'sansAchat'] as Contrainte[] };

// T271 GDD §24.2 : événements aléatoires de la ferme, un toutes les delaiMin..delaiMax s
export type EvtId = 'EVT-01' | 'EVT-02' | 'EVT-03' | 'EVT-04' | 'EVT-05' | 'EVT-06';
export const EVT_IDS: EvtId[] = ['EVT-01', 'EVT-02', 'EVT-03', 'EVT-04', 'EVT-05', 'EVT-06'];
export interface EvenementFerme { dureeS: number; pps?: number; clic?: number; cours?: number; chassable?: boolean; gaston?: boolean; cadeauS?: number }
export const EVENEMENTS_FERME: Record<EvtId, EvenementFerme> = {
  'EVT-01': { dureeS: 60, pps: 2 },
  'EVT-02': { dureeS: 30, clic: 5 },
  'EVT-03': { dureeS: 90, cours: 1.5 },
  'EVT-04': { dureeS: 45, pps: 0.7, chassable: true },
  'EVT-05': { dureeS: 0, gaston: true },
  'EVT-06': { dureeS: 0, cadeauS: 60 },
};
export const EVT = { delaiMin: 240, delaiMax: 480 };

// T276 GDD §25.2 : saisons cycliques de la ferme (MEC-09 étendu), dans l'ordre de saisonCourante (0..3)
export type SaiId = 'SAI-01' | 'SAI-02' | 'SAI-03' | 'SAI-04';
export interface SaisonFerme {
  id: SaiId;
  /** clic ×, production × */
  clic: number; pps: number;
  /** culture (MJ-01) : durée du bonus ×, part du bonus au-delà de 1 × */
  cultureDuree: number; cultureBonus: number;
  /** synergie renforcée pendant la saison (+synBonus à son multiplicateur) */
  syn: SynId | null;
  /** événement favori : durée (ou cadeau) ×evtMult pendant la saison */
  evt: EvtId;
}
export const SAISONS_FERME: SaisonFerme[] = [
  { id: 'SAI-01', clic: 1, pps: 1, cultureDuree: 1, cultureBonus: 1, syn: 'SYN-01', evt: 'EVT-01' },
  { id: 'SAI-02', clic: 1, pps: 1, cultureDuree: 1, cultureBonus: 1.5, syn: 'SYN-03', evt: 'EVT-04' },
  { id: 'SAI-03', clic: 2, pps: 1, cultureDuree: 1, cultureBonus: 1, syn: 'SYN-02', evt: 'EVT-03' },
  { id: 'SAI-04', clic: 1, pps: 1.25, cultureDuree: 1, cultureBonus: 1, syn: null, evt: 'EVT-06' },
];
export const SAISON_EFFETS = { synBonus: 0.1, evtMult: 1.5 };

// T272 GDD §24.3 : maîtrises (2e arbre, ids MAI pour ne pas heurter TAL-01..03 du niveau de fermier) ;
// 4 rangs de 2 choix exclusifs, coût = rang, points de savoir-faire gagnés par défis, paliers infinis et contrats
export type MaiId = 'MAI-01' | 'MAI-02' | 'MAI-03' | 'MAI-04' | 'MAI-05' | 'MAI-06' | 'MAI-07' | 'MAI-08';
export const MAI_IDS: MaiId[] = ['MAI-01', 'MAI-02', 'MAI-03', 'MAI-04', 'MAI-05', 'MAI-06', 'MAI-07', 'MAI-08'];
/** val : clic ×, PPS ×, purée/s ×, prime de contrat et vente de purée ×, durée des défis ×, délai des événements ×, butin de nuit ×, +bonus de synergie */
export const MAITRISES: Record<MaiId, { rang: number; val: number }> = {
  'MAI-01': { rang: 1, val: 1.5 }, 'MAI-02': { rang: 1, val: 1.1 },
  'MAI-03': { rang: 2, val: 1.5 }, 'MAI-04': { rang: 2, val: 1.5 },
  'MAI-05': { rang: 3, val: 1.2 }, 'MAI-06': { rang: 3, val: 0.75 },
  'MAI-07': { rang: 4, val: 1.25 }, 'MAI-08': { rang: 4, val: 0.1 },
};
export const RESPEC = { graines: 3 };

// T280 GDD §26.3 : méta-prestige « Terroir » (2e niveau de prestige, après la V1)
export type TerId = 'TER-01' | 'TER-02' | 'TER-03' | 'TER-04' | 'TER-05';
export const TER_IDS: TerId[] = ['TER-01', 'TER-02', 'TER-03', 'TER-04', 'TER-05'];
/** seuil de graines pour fonder ; points = ⌊√(graines / diviseur)⌋ ; +prodParTerroir de production par terroir fondé ;
 *  effets par niveau : TER-01 production ×(1+0,5n), TER-02 graines gagnées ×(1+0,5n), TER-03 clic ×(1+n), TER-04 butin de nuit ×(1+0,25n), TER-05 départ 10^(2+2n) patates */
export const TERROIR = {
  seuil: 100, seuilVisible: 50, diviseur: 25, prodParTerroir: 0.1, niveauMax: 3,
  effets: { 'TER-01': 0.5, 'TER-02': 0.5, 'TER-03': 1, 'TER-04': 0.25, 'TER-05': 0 } as Record<TerId, number>,
};

// T281 GDD §26.4 : bestiaire (fiche découverte, puis étudiée : +butin de nuit par espèce) et titres de ferme par les défis
export const BESTIAIRE = { decouverte: 10, etude: 50, butinParEspece: 0.03, bossDecouverte: 1, bossEtude: 3 };
export type TitId = 'TIT-01' | 'TIT-02' | 'TIT-03' | 'TIT-04' | 'TIT-05' | 'TIT-06';
export const TIT_IDS: TitId[] = ['TIT-01', 'TIT-02', 'TIT-03', 'TIT-04', 'TIT-05', 'TIT-06'];
/** mesure : défis réussis (total ou par id) ou meilleur palier du défi infini ; couleur du fanion de la ferme */
export const TITRES: Record<TitId, { mesure: 'total' | 'infini' | DefId; cible: number; couleur: string }> = {
  'TIT-01': { mesure: 'total', cible: 1, couleur: '#f2b134' },
  'TIT-02': { mesure: 'DEF-01', cible: 3, couleur: '#4a90d9' },
  'TIT-03': { mesure: 'DEF-02', cible: 3, couleur: '#5fa83a' },
  'TIT-04': { mesure: 'DEF-04', cible: 1, couleur: '#d9534f' },
  'TIT-05': { mesure: 'infini', cible: 5, couleur: '#8e5bb5' },
  'TIT-06': { mesure: 'total', cible: 25, couleur: '#2b2118' },
};

// T284 GDD §27 : mini-jeux MJ-06..08 (score 0..1 → jusqu'à gainS s de production, recharge commune) et quêtes QUO-01..06
export type Mj2Id = 'MJ-06' | 'MJ-07' | 'MJ-08';
export const MJ2_IDS: Mj2Id[] = ['MJ-06', 'MJ-07', 'MJ-08'];
export const JEUX2 = {
  rechargeS: 180, gainS: 120,
  debloque: { 'MJ-06': 'OBJ-03', 'MJ-07': 'OBJ-04', 'MJ-08': 'OBJ-05' } as Record<Mj2Id, ObjId>,
  /** Tri : lots, temps par lot ; Mémoire : paires, durée ; Pesée : poids proposés, manches */
  triLots: 12, triLotMs: 2500, memoirePaires: 6, memoireMs: 45000, peseeLots: 6, peseeManches: 3,
};
export type QuoId = 'QUO-01' | 'QUO-02' | 'QUO-03' | 'QUO-04' | 'QUO-05' | 'QUO-06';
export const QUO_IDS: QuoId[] = ['QUO-01', 'QUO-02', 'QUO-03', 'QUO-04', 'QUO-05', 'QUO-06'];
export const QUO = {
  /** QUO-01 : récolter recolteS secondes de production (hors saison, figée au début du jour) */
  recolteS: 1200, recolteMin: 1000,
  quetes: {
    'QUO-01': { hebdo: false, mesure: 'xp', cible: 0, graines: 1, savoir: 0 },
    'QUO-02': { hebdo: false, mesure: 'clics', cible: 300, graines: 1, savoir: 0 },
    'QUO-03': { hebdo: false, mesure: 'mj', cible: 3, graines: 1, savoir: 0 },
    'QUO-04': { hebdo: true, mesure: 'nuits', cible: 3, graines: 3, savoir: 1 },
    'QUO-05': { hebdo: true, mesure: 'defis', cible: 3, graines: 3, savoir: 1 },
    'QUO-06': { hebdo: true, mesure: 'mj', cible: 15, graines: 3, savoir: 1 },
  } as Record<QuoId, { hebdo: boolean; mesure: 'xp' | 'clics' | 'mj' | 'nuits' | 'defis'; cible: number; graines: number; savoir: number }>,
};

// T285 GDD §27.3 : fêtes de saison FET-01..04, une par saison (dans l'ordre de SAISONS_FERME), célébrable une fois par passage de la saison
export type FetId = 'FET-01' | 'FET-02' | 'FET-03' | 'FET-04';
export const FET_IDS: FetId[] = ['FET-01', 'FET-02', 'FET-03', 'FET-04'];
/** FET-01 production ×pps, FET-02 clic ×clic pendant dureeS ; FET-03 cadeau de cadeauS s de production ; FET-04 recharges des mini-jeux remises à zéro */
export const FETES: Record<FetId, { dureeS: number; pps?: number; clic?: number; cadeauS?: number; recharges?: boolean }> = {
  'FET-01': { dureeS: 45, pps: 2 },
  'FET-02': { dureeS: 45, clic: 3 },
  'FET-03': { dureeS: 0, cadeauS: 90 },
  'FET-04': { dureeS: 0, recharges: true },
};

// T287 GDD §28.3 : trophées de Nouvelle partie+ (un de plus à chaque NG+, gardés pour toujours)
export type TroId = 'TRO-01' | 'TRO-02' | 'TRO-03' | 'TRO-04' | 'TRO-05';
export const TRO_IDS: TroId[] = ['TRO-01', 'TRO-02', 'TRO-03', 'TRO-04', 'TRO-05'];
/** TRO-01 production ×1,5 ; TRO-02 clic ×2 ; TRO-03 départ avec 10 graines d'or ; TRO-04 12 hybrides connus d'emblée ; TRO-05 butin de nuit ×1,5 */
export const TROPHEES: Record<TroId, { mult?: number; graines?: number }> = {
  'TRO-01': { mult: 1.5 }, 'TRO-02': { mult: 2 }, 'TRO-03': { graines: 10 }, 'TRO-04': {}, 'TRO-05': { mult: 1.5 },
};
