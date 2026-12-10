/* MSCM
@id     patator.logique.economie
@do     calculer_economie_et_faire_avancer_etat
@role   logique
@layer  domaine
@human  Économie pure et testable (GDD §3, §5, §6) : coûts, achats, clic, production, succès, Gaston, saisons, hors ligne, prestige.
*/
import { rushVide, type EtatRush } from './rush';
import { decoVide, type Deco } from './deco';
import { multCompagnon } from './compagnon';
import { bonusMods, modsSur, multClicMods, multCoutMods, multPpsMods, sansAmelioration } from './mods';
import type { ModId } from '../donnees/mods';
import { echantillonner, noterPrestige, type PointHisto, type PrestigeHisto } from './histo';
import { comboVide, frapper } from './clic';
import type { CliId } from '../donnees/clic';
import { autoVide, tickAuto, type Auto } from './auto';
import { noterJournal, type EntreeJournal } from './journal';
import { NUIT } from '../donnees/nuit';
import { multiplicateurCulture } from './minijeu';
import { facteurEclair, multMildiou } from './champ';
import { multClicTalent, multProdTalent } from './rpg';
import { multVarietes } from './croisement';
import type { EqpId, Slot } from '../donnees/quetes';
import { bonusEquipement } from './equipement';
import { gagnerRare, multAlbum } from './album';
import { CONTRATS, EVENEMENTS_FERME, EVT, PUREE, VOIE_IDS, type DefId, type EvtId, type VoieId } from '../donnees/vague5';
import type { InfiniEnCours, Rang } from './infini';
import { valMaitrise } from './maitrises';
import type { MaiId } from '../donnees/vague5';
import type { Contrat } from './puree';
import { contrainteActive, type DefiEnCours } from './defis';
import { multButinVoie, multClicVoie, multPpsVoie, multRechargeVoie, multSynergie, saisonFerme } from './vague5';
import { departTerroir, multButinTerroir, multClicTerroir, multGrainesTerroir, multProdTerroir, pointsGagnables } from './terroir';
import type { TerId, TitId } from '../donnees/vague5';
import { FETES, FET_IDS, JEUX2, MJ2_IDS, type FetId, type Mj2Id, type QuoId, type TroId } from '../donnees/vague5';
import { multButinTrophee, multClicTrophee, multProdTrophee } from './trophees';
import { mj2Pret, quoVide, reclamerQuo, secondesMj2, type Compteurs, type EtatQuo } from './jeux2';
import type { VermineId } from '../donnees/nuit';
import { multButinBestiaire, noterTuees } from './collection';
import {
  AMELIORATIONS, BONUS_SUCCES, ECLAIR, MARCHE, MONDES, MILDIOU, CROISSANCE, GASTON, HORS_LIGNE_MAX_S, HORS_LIGNE_TAUX, MJ, PRESTIGE, PRODUCTEURS, SAISON_S, SUCCES,
  type Amelioration, type HybrideId, type Var2Id, type RareId, type ObjId, type Producteur, type SucId, type TalId, type UpgId,
} from '../donnees/contenu';

export type Langue = 'fr' | 'en';
/** T237 : volSon, volMusique, secousse dans 0..1 */
export interface Reglages {
  son: boolean; musique: boolean; animReduites: boolean; langue: Langue; volSon: number; volMusique: number; secousse: number;
  /** T286 accessibilité : taille du texte (1, 1,15, 1,3), haut contraste, repères daltoniens */
  texte: number; contraste: boolean; daltonien: boolean;
  /** T265 (audit T297, WCAG 2.1.4) : raccourcis clavier à une touche */
  raccourcis: boolean;
}
export const TAILLES_TEXTE = [1, 1.15, 1.3];
export interface Etat {
  v: 1;
  /** horodatage réel de la dernière sauvegarde (ms) */
  t: number;
  /** temps de jeu écoulé (s), sert aux saisons, à Gaston et au festin */
  temps: number;
  patates: number;
  cumul: number;
  clics: number;
  objets: Record<ObjId, number>;
  ameliorations: UpgId[];
  succes: SucId[];
  reglages: Reglages;
  gastons: number;
  horsLigne: number;
  festinFin: number;
  gaston: { visible: boolean; prochain: number; fin: number };
  tuto: number;
  /** RES-02 Graines d'or (MEC-10), conservées entre les saisons */
  graines: number;
  saisonsJouees: number;
  /** MJ-01 : bonus PPS ×mult jusqu'à fin, rejouable à partir de prochain (temps de jeu, s) */
  culture: { fin: number; mult: number; prochain: number };
  /** MJ-02 : rejouable à partir de prochain (temps de jeu, s) */
  eclair: { prochain: number };
  /** MJ-05 : rejouable à partir de prochain (temps de jeu, s) */
  marche: { prochain: number };
  /** MJ-05 : parties de marché terminées (quêtes de Bartholomé) */
  marches: number;
  /** MEC-14 : quêtes rendues (QUE-xx), gardées au prestige */
  quetes: string[];
  /** MEC-15 : équipement possédé (EQP-xx), gardé au prestige */
  equipement: EqpId[];
  /** T236 : variétés rares de l'album, gardées au prestige */
  rares: RareId[];
  /** boss de nuit vaincus depuis toujours (succès) */
  bossTues: number;
  /** T254 : écran « Fin de V1 » déjà montré */
  finVue: boolean;
  /** GDD §21.1 : prochaine nuit possible (temps de jeu, s) */
  nuitProchaine: number;
  /** MEC-15 : pièce portée par emplacement */
  porte: Partial<Record<Slot, EqpId>>;
  /** MEC-13 : patates gagnées depuis toujours (jamais remises à zéro) et talents */
  xp: number;
  talents: Record<TalId, number>;
  /** nouveautés déjà annoncées (tutoriel des déblocages) */
  vus: Nouveaute[];
  /** MJ-04 : hybrides découverts (gardés au prestige) et recharge de l'essai */
  varietes: HybrideId[];
  /** T275 : variétés de 2e génération (VAR-xx), gardées au prestige */
  varietes2: Var2Id[];
  croisement: { prochain: number };
  /** MJ-03 : bonus clic ×mult jusqu'à fin, rejouable à partir de prochain */
  mildiou: { fin: number; mult: number; prochain: number };
  /** nuits de défense gagnées (la prochaine nuit est la n° nuits + 1) */
  nuits: number;
  /** victoire de nuit : PPS ×NUIT.victoireMult jusqu'à ce temps de jeu (s) */
  nuitBonusFin: number;
  /** tours de la défense de nuit, par emplacement */
  /** T267 voie de prestige active (choisie en replantant) et nombre de saisons replantées dans chaque voie (rang) */
  voie: VoieId | null;
  voies: Record<VoieId, number>;
  /** T287 : nouvelles parties+ jouées et trophées reportés */
  ngPlus: number;
  trophees: TroId[];
  /** T285 : fêtes célébrées par id, dernier passage de saison fêté (⌊temps / SAISON_S⌋, −1 = aucun), fête en cours */
  fetes: Record<FetId, number>;
  feteSaison: number;
  fete: { id: FetId; fin: number } | null;
  /** T284 : recharge des mini-jeux MJ-06..08, mini-jeux terminés (quêtes), quêtes quotidiennes/hebdomadaires */
  mj2: Record<Mj2Id, number>;
  mjJoues: number;
  quo: EtatQuo;
  /** T281 bestiaire (tuées par espèce) et titre de ferme porté */
  bestiaire: Record<VermineId, number>;
  titre: TitId | null;
  /** T280 Terroir : terroirs fondés, points à dépenser, niveaux des bonus TER (gardés pour toujours) */
  terroirs: number;
  pointsTerroir: number;
  terroir: Record<TerId, number>;
  /** T268 défi en cours, défis réussis, recharge par défi (temps de jeu) et date du dernier défi du jour tenté */
  defi: DefiEnCours | null;
  defisFaits: Record<DefId, number>;
  defisProchain: Record<DefId, number>;
  quotidien: string;
  /** T269 purée (RES-03, gardée au prestige), contrat PNJ en cours, contrats remplis, prochaine offre (temps de jeu) */
  puree: number;
  contrat: Contrat | null;
  contrats: number;
  contratProchain: number;
  /** T271 défi infini en cours, recharge, classement local (5 meilleurs) ; événement de ferme en cours et prochain tirage */
  infini: InfiniEnCours | null;
  infiniProchain: number;
  classement: Rang[];
  /** T290 boss-rush hebdomadaire */
  rush: EtatRush;
  /** T291 ornements posés sur la ferme (un par emplacement) */
  deco: Deco;
  /** T292 modificateurs de la saison en cours et temps de son début */
  mods: ModId[];
  modsDebut: number;
  /** T293 historique (production par minute, prestiges) */
  histo: PointHisto[];
  histoPrestiges: PrestigeHisto[];
  /** T294 talents de clic, série en cours et graine des critiques (seuls les talents sont sauvegardés) */
  cli: CliId[];
  combo: { n: number; t: number };
  critGraine: number;
  clicInfo: { crit: boolean; combo: number; mult: number };
  /** T295 règles d'automatisation des achats */
  auto: Auto;
  /** T297 journal de ferme */
  journal: EntreeJournal[];
  evt: { id: EvtId; fin: number } | null;
  evtProchain: number;
  /** T272 points de savoir-faire gagnés (défis, paliers, contrats) et maîtrises choisies */
  savoir: number;
  maitrises: MaiId[];
  defense: ({ id: 'epouvantail' | 'arroseur' | 'poule' | 'piege' | 'ruche'; niveau: number; paye: number } | null)[];
}

export type Alea = () => number;
export const NOUVEAUTES = ['recolter', 'serie', 'fete', 'evt', 'planter', 'eclair', 'mildiou', 'croisement', 'marche', 'nuit', 'rpg', 'synergies', 'defis', 'puree', 'voies', 'maitrises'] as const;
export type Nouveaute = typeof NOUVEAUTES[number];

export function prochainGaston(temps: number, alea: Alea = Math.random): number {
  return temps + GASTON.minS + alea() * (GASTON.maxS - GASTON.minS);
}

export function etatInitial(maintenant = Date.now(), alea: Alea = Math.random): Etat {
  return {
    v: 1, t: maintenant, temps: 0, patates: 0, cumul: 0, clics: 0,
    objets: { 'OBJ-01': 0, 'OBJ-02': 0, 'OBJ-03': 0, 'OBJ-04': 0, 'OBJ-05': 0, 'OBJ-06': 0, 'OBJ-07': 0, 'OBJ-08': 0, 'OBJ-09': 0 },
    ameliorations: [], succes: [],
    reglages: { son: true, musique: true, animReduites: false, langue: 'fr', volSon: 0.8, volMusique: 0.5, secousse: 0.6, texte: 1, contraste: false, daltonien: false, raccourcis: true },
    gastons: 0, horsLigne: 0, festinFin: 0,
    gaston: { visible: false, prochain: prochainGaston(0, alea), fin: 0 },
    tuto: 0, graines: 0, saisonsJouees: 0,
    culture: { fin: 0, mult: 1, prochain: 0 },
    eclair: { prochain: 0 }, marche: { prochain: 0 }, marches: 0, quetes: [], equipement: [], porte: {}, rares: [], bossTues: 0, finVue: false, nuitProchaine: 0,
    xp: 0, vus: [], varietes: [], varietes2: [], croisement: { prochain: 0 }, talents: { 'TAL-01': 0, 'TAL-02': 0, 'TAL-03': 0 },
    mildiou: { fin: 0, mult: 1, prochain: 0 },
    nuits: 0, defense: [], nuitBonusFin: 0, voie: null, voies: { 'VOI-01': 0, 'VOI-02': 0, 'VOI-03': 0 }, bestiaire: { doryphore: 0, limace: 0, rat: 0, taupe: 0, corbeau: 0, mildiou: 0, 'rat-garou': 0, 'limace-reine': 0, grenouille: 0, moustique: 0 }, titre: null, ngPlus: 0, trophees: [], fetes: { 'FET-01': 0, 'FET-02': 0, 'FET-03': 0, 'FET-04': 0 }, feteSaison: -1, fete: null, mj2: { 'MJ-06': 0, 'MJ-07': 0, 'MJ-08': 0 }, mjJoues: 0, quo: quoVide(), terroirs: 0, pointsTerroir: 0, terroir: { 'TER-01': 0, 'TER-02': 0, 'TER-03': 0, 'TER-04': 0, 'TER-05': 0 },
    defi: null, defisFaits: { 'DEF-01': 0, 'DEF-02': 0, 'DEF-03': 0, 'DEF-04': 0 }, defisProchain: { 'DEF-01': 0, 'DEF-02': 0, 'DEF-03': 0, 'DEF-04': 0 }, quotidien: '', puree: 0, contrat: null, contrats: 0, contratProchain: 0,
    infini: null, infiniProchain: 0, classement: [], rush: rushVide(), deco: decoVide(), mods: [], modsDebut: 0, histo: [], histoPrestiges: [], cli: [], combo: comboVide(), critGraine: 1, clicInfo: { crit: false, combo: 0, mult: 1 }, auto: autoVide(), journal: [], evt: null, evtProchain: EVT.delaiMin, savoir: 0, maitrises: [],
  };
}

const PROD = new Map(PRODUCTEURS.map((p) => [p.id, p]));
const UPG = new Map(AMELIORATIONS.map((a) => [a.id, a]));

/** Coût de k exemplaires quand n sont déjà possédés : ⌈base × 1,15^n × (1,15^k − 1)/0,15⌉. */
export function cout(base: number, n: number, k = 1): number {
  if (k <= 0) return 0;
  return Math.ceil((base * CROISSANCE ** n * (CROISSANCE ** k - 1)) / (CROISSANCE - 1) - 1e-9);
}

export function maxAchetable(base: number, n: number, fonds: number): number {
  if (fonds < cout(base, n)) return 0;
  let k = Math.floor(Math.log((fonds * (CROISSANCE - 1)) / (base * CROISSANCE ** n) + 1) / Math.log(CROISSANCE));
  k = Math.max(1, k);
  while (k > 1 && cout(base, n, k) > fonds) k--;
  while (cout(base, n, k + 1) <= fonds) k++;
  return k;
}

/** 0 Semis, 1 Pousse, 2 Récolte, 3 Repos (MEC-09) */
export function saisonCourante(temps: number): number {
  return Math.floor(temps / SAISON_S) % 4;
}

const aUpg = (e: Etat, id: UpgId) => e.ameliorations.includes(id);
const multSucces = (e: Etat) => BONUS_SUCCES ** e.succes.length;
const multGraines = (e: Etat) => 1 + PRESTIGE.bonus * e.graines;
export const festinActif = (e: Etat) => e.temps < e.festinFin;
/** T271 : effets de l'événement de ferme en cours */
export const evtActif = (e: Etat) => (e.evt && e.temps < e.evt.fin ? EVENEMENTS_FERME[e.evt.id] : null);

export function puissanceClic(e: Etat): number {
  let plat = 1;
  let mult = 1;
  for (const id of e.ameliorations) {
    const a = UPG.get(id);
    if (!a) continue;
    if (a.clicParObjet) plat += e.objets[a.clicParObjet];
    if (a.clicMult) mult *= a.clicMult;
  }
  mult *= saisonFerme(e.temps).clic * multClicTerroir(e);
  if (e.temps < e.mildiou.fin) mult *= e.mildiou.mult;
  mult *= (feteActive(e)?.clic ?? 1) * multClicTrophee(e);
  mult *= multClicTalent(e) * (1 + bonusEquipement(e).clic) * multClicVoie(e) * (evtActif(e)?.clic ?? 1) * valMaitrise(e, 'MAI-01') * multClicMods(e) * multCompagnon(e);
  return plat * mult * multGraines(e);
}

export function prodObjet(e: Etat, id: ObjId, avecSaison = true): number {
  const p = PROD.get(id)!;
  let m = 1;
  for (const u of e.ameliorations) {
    const a = UPG.get(u);
    if (a?.objet === id && a.objetMult) m *= a.objetMult;
  }
  return p.prod * e.objets[id] * m * multSynergie(e, id, avecSaison);
}

/** PPS de base (sans festin), pour le hors ligne ; avecSaison = false retire tous les effets de saison (T276). */
export function ppsBase(e: Etat, avecSaison = true): number {
  let s = 0;
  for (const p of PRODUCTEURS) s += prodObjet(e, p.id, avecSaison);
  let m = multSucces(e) * multGraines(e) * multProdTalent(e) * multVarietes(e) * multAlbum(e) * (1 + bonusEquipement(e).pps) * multPpsVoie(e) * valMaitrise(e, 'MAI-02');
  m *= multProdTerroir(e) * multProdTrophee(e) * multPpsMods(e) * multCompagnon(e);
  if (avecSaison) m *= saisonFerme(e.temps).pps;
  return s * m;
}

/** T272 : PPS de base hors bonus de saison (cibles des défis : stables quelle que soit la saison au lancement) */
export const ppsHorsSaison = (e: Etat): number => ppsBase(e, false);

export function pps(e: Etat): number {
  const culture = e.temps < e.culture.fin ? e.culture.mult : 1;
  const nuit = e.temps < e.nuitBonusFin ? NUIT.victoireMult : 1;
  return ppsBase(e) * (festinActif(e) ? GASTON.festinMult : 1) * culture * nuit * (evtActif(e)?.pps ?? 1) * (feteActive(e)?.pps ?? 1);
}

/** T285 : fête en cours (effets temporaires) */
export const feteActive = (e: Etat) => (e.fete && e.temps < e.fete.fin ? FETES[e.fete.id] : null);
/** fête de la saison en cours, si elle n'a pas encore été célébrée pendant ce passage */
export const feteDisponible = (e: Etat): FetId | null =>
  e.objets['OBJ-01'] >= 1 && Math.floor(e.temps / SAISON_S) !== e.feteSaison ? FET_IDS[saisonCourante(e.temps)] : null;
/** célébrer la fête de la saison ; renvoie son id (null si indisponible) */
export function celebrerFete(e: Etat): FetId | null {
  const id = feteDisponible(e);
  if (!id) return null;
  const f = FETES[id];
  e.feteSaison = Math.floor(e.temps / SAISON_S);
  e.fetes[id] = Math.min(1e9, e.fetes[id] + 1);
  if (f.dureeS > 0) e.fete = { id, fin: e.temps + f.dureeS };
  if (f.cadeauS) gagner(e, ppsBase(e) * f.cadeauS);
  if (f.recharges) {
    for (const k of MJ2_IDS) e.mj2[k] = Math.min(e.mj2[k], e.temps);
    e.eclair.prochain = Math.min(e.eclair.prochain, e.temps);
    e.marche.prochain = Math.min(e.marche.prochain, e.temps);
    e.culture.prochain = Math.min(e.culture.prochain, e.temps);
    e.mildiou.prochain = Math.min(e.mildiou.prochain, e.temps);
  }
  return id;
}

function gagner(e: Etat, n: number) {
  e.patates += n;
  e.cumul += n;
  e.xp += n;
}

export function cliquer(e: Etat): number {
  if (contrainteActive(e) === 'sansClic') return 0;
  const g = puissanceClic(e) * frapper(e);
  e.clics++;
  gagner(e, g);
  return g;
}

/** Achète k (ou le max) exemplaires ; renvoie le nombre acheté (0 si refusé). */
export function acheter(e: Etat, id: ObjId, k: number | 'max'): number {
  const p = PROD.get(id);
  if (!p || !p.debloque(e) || contrainteActive(e) === 'sansAchat') return 0;
  const n = e.objets[id];
  const base = baseObjet(e, id);
  const q = k === 'max' ? maxAchetable(base, n, e.patates) : k;
  if (q <= 0) return 0;
  const c = cout(base, n, q);
  if (c > e.patates) return 0;
  e.patates -= c;
  e.objets[id] += q;
  return q;
}

/** monde courant (T236) */
/** GDD §21.1 : nuit lançable (recharge de NUIT.rechargeS après chaque nuit) */
export const nuitDisponible = (e: Etat): boolean => e.temps >= e.nuitProchaine;
/** secondes de jeu avant la prochaine nuit (0 si disponible) */
export const attenteNuit = (e: Etat): number => Math.max(0, e.nuitProchaine - e.temps);

/** T254 : la fin de V1 est atteinte à la 1re victoire de la nuit 10 ou à la 15e quête rendue */
/** T269 : par les quêtes, il faut aussi CONTRATS.pourFin contrats remplis (durée visée ~120 min) */
export const finAtteinte = (e: Etat): boolean => e.nuits >= 10 || (e.quetes.length >= 15 && e.contrats >= CONTRATS.pourFin);

/** T269 : purée produite par seconde (OBJ-04..07) */
export function pureeParS(e: Etat): number {
  let s = 0;
  for (const [id, r] of Object.entries(PUREE.parObjet) as [ObjId, number][]) s += e.objets[id] * r;
  return s * valMaitrise(e, 'MAI-03');
}

export function mondeDe(e: Etat): (typeof MONDES)[number] {
  let m: (typeof MONDES)[number] = MONDES[0];
  for (const x of MONDES) if (e.saisonsJouees >= x.saisons) m = x;
  return m;
}

export function objetsVisibles(e: Etat): Producteur[] {
  return PRODUCTEURS.filter((p) => e.objets[p.id] > 0 || p.debloque(e));
}

/** T292 : prix de base d'un producteur (MOD-03 Inflation) */
export const baseObjet = (e: Etat, id: ObjId): number => PROD.get(id)!.base * multCoutMods(e);

export function ameliorationsVisibles(e: Etat): Amelioration[] {
  if (sansAmelioration(e)) return [];
  return AMELIORATIONS.filter((a) => !aUpg(e, a.id) && a.condition(e));
}

export function acheterAmelioration(e: Etat, id: UpgId): boolean {
  if (contrainteActive(e) === 'sansAchat' || sansAmelioration(e)) return false;
  const a = UPG.get(id);
  if (!a || aUpg(e, id) || !a.condition(e) || e.patates < a.cout) return false;
  e.patates -= a.cout;
  e.ameliorations.push(id);
  return true;
}

/** Renvoie les succès nouvellement débloqués. */
export function verifierSucces(e: Etat): SucId[] {
  const neufs: SucId[] = [];
  for (const s of SUCCES) {
    if (!e.succes.includes(s.id) && s.condition(e)) {
      e.succes.push(s.id);
      noterJournal(e, 'succes', s.id);
      neufs.push(s.id);
    }
  }
  return neufs;
}

export function tick(e: Etat, dt: number, alea: Alea = Math.random): void {
  gagner(e, pps(e) * dt);
  e.puree += pureeParS(e) * dt;
  e.temps += dt;
  echantillonner(e, () => pps(e));
  if (e.auto.producteurs || e.auto.ameliorations) tickAuto(e);
  const g = e.gaston;
  if (!g.visible && e.temps >= g.prochain) {
    g.visible = true;
    g.fin = e.temps + GASTON.visibleS;
  } else if (g.visible && e.temps >= g.fin) {
    g.visible = false;
    g.prochain = prochainGaston(e.temps, alea);
  }
}

export function toucherGaston(e: Etat, alea: Alea = Math.random): boolean {
  if (!e.gaston.visible) return false;
  e.gaston.visible = false;
  e.gaston.prochain = prochainGaston(e.temps, alea);
  e.festinFin = e.temps + GASTON.festinS;
  e.gastons++;
  return true;
}

/** MEC-07 : crédite le gain hors ligne et renvoie le montant. */
export function horsLigne(e: Etat, maintenant: number): number {
  const ecart = Math.min(Math.max(0, (maintenant - e.t) / 1000), HORS_LIGNE_MAX_S);
  e.t = maintenant;
  const g = ecart * HORS_LIGNE_TAUX * ppsBase(e);
  if (g > 0) {
    gagner(e, g);
    e.horsLigne++;
  }
  return g;
}

/** MEC-10 : graines d'or que rapporterait une nouvelle saison maintenant. */
export function grainesGagnables(e: Etat): number {
  return Math.floor(Math.sqrt(e.cumul / PRESTIGE.seuil) * multGrainesTerroir(e) * (1 + bonusMods(e)));
}

/** MEC-10 « Nouvelle saison » : remet la partie à zéro contre des graines d'or.
 *  Garde : graines, succès, réglages, statistiques (clics, Gaston, hors ligne), tutoriel. Renvoie les graines gagnées (0 = refusé). */
export function nouvelleSaison(e: Etat, voie: VoieId | null = null, mods: readonly ModId[] = []): number {
  const g = grainesGagnables(e);
  if (g < 1) return 0;
  e.graines += g;
  e.defi = null;
  // T267 : une seule voie par saison ; la reprendre l'approfondit
  if (voie && VOIE_IDS.includes(voie)) {
    e.voie = voie;
    e.voies[voie] = Math.min(99, e.voies[voie] + 1);
  }
  const monde0 = mondeDe(e).id;
  e.saisonsJouees++;
  noterPrestige(e, g);
  noterJournal(e, 'prestige', '', g);
  if (mondeDe(e).id !== monde0) noterJournal(e, 'monde', mondeDe(e).id);
  // T292 : règles de la saison qui commence (bonus de graines au prochain prestige)
  e.mods = modsSur(mods);
  e.modsDebut = e.temps;
  remiseAZero(e);
  return g;
}

/** remise à zéro d'une saison (patates, producteurs, améliorations) ; TER-05 donne un pécule de départ */
function remiseAZero(e: Etat): void {
  e.patates = departTerroir(e);
  e.cumul = 0;
  for (const k of Object.keys(e.objets) as ObjId[]) e.objets[k] = 0;
  e.ameliorations = [];
  e.festinFin = e.temps;
}

/** T280 « Terroir » : graines d'or et voies remises à zéro (avec une saison) contre des points de terroir ; renvoie les points gagnés (0 = refusé) */
export function fonderTerroir(e: Etat): number {
  const p = pointsGagnables(e);
  if (p < 1) return 0;
  e.pointsTerroir += p;
  e.terroirs++;
  noterJournal(e, 'terroir', '', p);
  e.graines = 0;
  e.voie = null;
  for (const v of VOIE_IDS) e.voies[v] = 0;
  e.defi = null;
  remiseAZero(e);
  return p;
}

/** MJ-01 jouable : au moins un arrosoir et recharge terminée. */
export function mjDisponible(e: Etat): boolean {
  return e.objets['OBJ-01'] >= 1 && e.temps >= e.culture.prochain;
}

/** MJ-01 terminé : bonus PPS selon le score pendant MJ.bonusS, recharge MJ.rechargeS. */
export function appliquerCulture(e: Etat, score: number): number {
  const sai = saisonFerme(e.temps);
  // T276 : Pousse renforce le bonus (cultureDuree reste réglable par saison)
  const m = 1 + (multiplicateurCulture(score) - 1) * sai.cultureBonus;
  e.culture = { fin: e.temps + MJ.bonusS * sai.cultureDuree, mult: m, prochain: e.temps + MJ.rechargeS };
  e.mjJoues = Math.min(1e9, e.mjJoues + 1);
  return m;
}

/** MJ-02 jouable : au moins un arrosoir et recharge terminée. */
export function eclairDisponible(e: Etat): boolean {
  return e.objets['OBJ-01'] >= 1 && e.temps >= e.eclair.prochain;
}

/** MJ-02 terminé : gain immédiat de ECLAIR.gainS s de PPS ×facteur ; renvoie le gain. */
/** T284 : fin d'un mini-jeu MJ-06..08 (score 0..1) : production gagnée, recharge, compteur de quêtes */
export function appliquerMj2(e: Etat, id: Mj2Id, score: number): number {
  if (!mj2Pret(e, id)) return 0;
  const g = pps(e) * secondesMj2(score);
  gagner(e, g);
  e.mj2[id] = e.temps + JEUX2.rechargeS;
  e.mjJoues = Math.min(1e9, e.mjJoues + 1);
  return g;
}

/** T284 : compteurs suivis par les quêtes quotidiennes/hebdomadaires */
export const compteursQuo = (e: Etat): Compteurs => ({
  xp: e.xp, clics: e.clics, mj: e.mjJoues, nuits: e.nuits, defis: Object.values(e.defisFaits).reduce((s, n) => s + n, 0),
});
/** T284 : réclamer une quête du jour / de la semaine (graines d'or, savoir-faire) */
export function reclamerQuete(e: Etat, id: QuoId): boolean {
  const r = reclamerQuo(e.quo, compteursQuo(e), id);
  if (!r) return false;
  e.graines += r.graines;
  e.savoir += r.savoir;
  return true;
}

export function appliquerEclair(e: Etat, score: number): number {
  const g = pps(e) * ECLAIR.gainS * facteurEclair(score);
  gagner(e, g);
  e.mjJoues = Math.min(1e9, e.mjJoues + 1);
  e.eclair = { prochain: e.temps + ECLAIR.rechargeS };
  return g;
}

/** MJ-05 jouable : au moins un Tonton Râteau et recharge terminée. */
export function marcheDisponible(e: Etat): boolean {
  return e.objets['OBJ-02'] >= 1 && e.temps >= e.marche.prochain;
}

/** MJ-05 terminé : gain immédiat PPS × gainS × multMax × score/lots (score borné) ; 0 si indisponible. */
export function appliquerMarche(e: Etat, score: number): number {
  if (!marcheDisponible(e)) return 0;
  const s = Math.min(MARCHE.lots, Math.max(0, Number.isFinite(score) ? score : 0));
  const g = pps(e) * MARCHE.gainS * MARCHE.multMax * (s / MARCHE.lots);
  gagner(e, g);
  e.marche = { prochain: e.temps + MARCHE.rechargeS };
  e.marches++;
  e.mjJoues = Math.min(1e9, e.mjJoues + 1);
  return g;
}

/** MJ-03 jouable : au moins un Tonton Râteau et recharge terminée. */
export function mildiouDisponible(e: Etat): boolean {
  return e.objets['OBJ-02'] >= 1 && e.temps >= e.mildiou.prochain;
}

/** MJ-03 terminé : clic ×mult pendant MILDIOU.bonusS ; renvoie le multiplicateur. */
export function appliquerMildiou(e: Etat, score: number): number {
  const m = multMildiou(score);
  e.mildiou = { fin: e.temps + MILDIOU.bonusS, mult: m, prochain: e.temps + MILDIOU.rechargeS };
  e.mjJoues = Math.min(1e9, e.mjJoues + 1);
  return m;
}

/** Applique le bilan d'une nuit (GDD §21.1) : vol sur la récolte, butin, graines, bonus de victoire. */
export function appliquerNuit(e: Etat, r: { victoire: boolean; vol: number; gain: number; graines: number; boss?: number; tues?: Partial<Record<VermineId, number>> }, alea: Alea = Math.random): RareId | null {
  const gain = r.gain * multButinVoie(e) * valMaitrise(e, 'MAI-07') * multButinTerroir(e) * multButinBestiaire(e) * multButinTrophee(e);
  noterTuees(e, r.tues);
  e.patates = Math.max(0, e.patates - r.vol) + gain;
  e.cumul += gain;
  e.xp += gain;
  e.graines += r.graines;
  e.bossTues += Math.max(0, r.boss ?? 0);
  e.nuitProchaine = e.temps + NUIT.rechargeS * multRechargeVoie(e);
  if (r.victoire) {
    e.nuits++;
    noterJournal(e, 'nuit', '', e.nuits);
    if (r.boss) noterJournal(e, 'boss', '', r.boss);
    e.nuitBonusFin = e.temps + NUIT.victoireS;
  }
  // T236 : un boss vaincu (graine gagnée) rapporte une variété rare pour l'album
  return r.victoire && r.graines > 0 ? gagnerRare(e, alea) : null;
}
