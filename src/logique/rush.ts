/**
@id patator.logique.rush
@do Boss-rush hebdomadaire : les 3 boss enchaînés dans un ordre fixé par la semaine, score, classement local, graines plafonnées par semaine, récompenses uniques BRU-01..03 (T290, GDD §29.4).
@role logique
@layer domaine
@human Pur. La nuit du rush réutilise le moteur de la Nuit (tours du joueur), sans vol de récolte ni recharge de nuit.
*/
import { NUIT } from '../donnees/nuit';
import { RECOMPENSES, REC_IDS, RUSH, type RecId } from '../donnees/rush';
import type { Etat } from './economie';
import { nouvelleNuit, type Defense, type Nuit } from './nuit';
import { noterJournal } from './journal';

export interface EtatRush {
  /** semaine des graines déjà gagnées */
  semaine: number;
  grainesSemaine: number;
  /** semaines où les 3 boss sont tombés (et la dernière comptée) */
  semaines: number;
  derniere: number;
  recompenses: RecId[];
  classement: { score: number; date: string }[];
}
export const rushVide = (): EtatRush => ({ semaine: -1, grainesSemaine: 0, semaines: 0, derniere: -1, recompenses: [], classement: [] });

/** numéro de semaine (lundi 0 h UTC) depuis 1970 */
export const semaineDe = (ms: number): number => Math.floor((ms / 86400000 + 3) / 7);

/** ordre des boss de la semaine (mélange de Fisher-Yates, mulberry32 graine = semaine) */
export function ordreBoss(semaine: number): Nuit['file'][number]['v'][] {
  let a = (Math.imul(semaine | 0, 2654435761) ^ 0x5bd1e995) >>> 0;
  const alea = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const o = [...RUSH.boss];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

export const rushDisponible = (e: Pick<Etat, 'nuits'>): boolean => e.nuits >= RUSH.nuitsMin;

/** nuit de rush : PV à l'échelle de la nuit du joueur (au moins la 5e), un boss par « vague » */
export function nouveauRush(semaine: number, nuits: number, pps: number, defense: Defense = [], remise = 0, marais = false): Nuit {
  const n = nouvelleNuit(Math.max(RUSH.nuitsMin, nuits), pps, defense, remise, [], marais);
  n.evenement = null;
  n.rush = true;
  n.file = ordreBoss(semaine).map((v, i) => ({ v, t: NUIT.debutS + i * RUSH.espacementS, vague: i + 1 }));
  return n;
}

export const scoreRush = (n: Pick<Nuit, 'bossTues' | 'tues' | 'fuites'>): number =>
  Math.max(0, n.bossTues * RUSH.pointsBoss + n.tues * RUSH.pointsTue - n.fuites * RUSH.penaliteFuite);

export interface BilanRush { score: number; rang: number; graines: number; nouvelles: RecId[] }

/** applique la fin d'un rush à l'état : graines (plafond hebdomadaire), semaines complètes, classement, récompenses */
export function appliquerRush(e: Etat, n: Pick<Nuit, 'bossTues' | 'tues' | 'fuites'>, semaine: number, date: string): BilanRush {
  const r = e.rush;
  if (r.semaine !== semaine) { r.semaine = semaine; r.grainesSemaine = 0; }
  const boss = Math.min(RUSH.boss.length, n.bossTues);
  const graines = Math.max(0, Math.min(RUSH.grainesSemaine, boss) - r.grainesSemaine);
  r.grainesSemaine += graines;
  e.graines += graines;
  if (boss >= RUSH.boss.length && r.derniere !== semaine) { r.semaines++; r.derniere = semaine; }
  const score = scoreRush(n);
  const entree = { score, date };
  r.classement = [...r.classement, entree].sort((a, b) => b.score - a.score).slice(0, RUSH.classement);
  const rang = r.classement.indexOf(entree) + 1;
  const nouvelles = REC_IDS.filter((id) => !r.recompenses.includes(id) && (RECOMPENSES[id].mesure === 'boss' ? boss : r.semaines) >= RECOMPENSES[id].cible);
  r.recompenses.push(...nouvelles);
  noterJournal(e, 'rush', '', score);
  return { score, rang, graines, nouvelles };
}

/** relecture de sauvegarde : bornes et liste blanche */
export function rushSur(brut: unknown): EtatRush {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, unknown>;
  const ent = (x: unknown, max: number, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(-1, Math.min(max, Math.floor(x))) : d);
  const date = (x: unknown) => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '');
  return {
    semaine: ent(b.semaine, 1e7, -1),
    grainesSemaine: Math.max(0, ent(b.grainesSemaine, RUSH.grainesSemaine)),
    semaines: Math.max(0, ent(b.semaines, 1e6)),
    derniere: ent(b.derniere, 1e7, -1),
    recompenses: Array.isArray(b.recompenses) ? REC_IDS.filter((id) => (b.recompenses as unknown[]).includes(id)) : [],
    classement: Array.isArray(b.classement)
      ? b.classement.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object').slice(0, RUSH.classement)
        .map((x) => ({ score: Math.max(0, ent(x.score, 1e9)), date: date(x.date) })).sort((a, b2) => b2.score - a.score)
      : [],
  };
}
