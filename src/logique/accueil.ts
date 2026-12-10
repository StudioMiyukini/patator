/**
@id patator.logique.accueil
@do Résumé de ferme de l'écran d'accueil : chiffres clés de la sauvegarde, état du défi du jour, stade de Pépin, nouveautés de la version (T302, GDD §34).
@role logique
@layer domaine
@human Pur : la date du jour est fournie par l'interface. Aucun champ de sauvegarde ajouté.
*/
import { grainesGagnables, nuitDisponible, pps, type Etat } from './economie';
import { defisDebloques } from './defis';
import { stadeCompagnon, type StadeCompagnon } from './compagnon';
import { ALBUM, PRESTIGE, SUCCES } from '../donnees/contenu';
import { QUETES } from '../donnees/quetes';
import { ORN_IDS } from '../donnees/deco';
import { TIT_IDS } from '../donnees/vague5';
import { ornementsDebloques } from './deco';
import { titresObtenus } from './collection';

export type EtatDefiJour = 'verrouille' | 'dispo' | 'fait' | 'occupe';
export interface ResumeAccueil {
  patates: number; pps: number; graines: number; saisons: number; nuits: number;
  quetes: number; succes: number; tempsJeu: number; stade: StadeCompagnon; defiJour: EtatDefiJour;
}

export function defiDuJourEtat(e: Etat, jour: string): EtatDefiJour {
  if (!defisDebloques(e)) return 'verrouille';
  if (e.quotidien === jour) return 'fait';
  return e.defi || e.infini ? 'occupe' : 'dispo';
}

export function resumeAccueil(e: Etat, jour: string): ResumeAccueil {
  return {
    patates: e.patates, pps: pps(e), graines: e.graines, saisons: e.saisonsJouees, nuits: e.nuits,
    quetes: e.quetes.length, succes: e.succes.length, tempsJeu: e.temps, stade: stadeCompagnon(e), defiJour: defiDuJourEtat(e, jour),
  };
}


export type SuggestionRetour = 'defi' | 'nuit' | 'saison';
/** T305 (UX-T303 n° 6) : une ou deux choses à faire au retour, par priorité */
export function suggestionsRetour(e: Etat, jour: string, nuitDebloquee: boolean): SuggestionRetour[] {
  const s: SuggestionRetour[] = [];
  if (nuitDebloquee && nuitDisponible(e)) s.push('nuit');
  if (defiDuJourEtat(e, jour) === 'dispo') s.push('defi');
  if (grainesGagnables(e) >= 1) s.push('saison');
  return s.slice(0, 2);
}

/* ---------- T306 (GDD §34.5) : astuce du jour, progression, guide des débuts ---------- */

/** index de l'astuce du jour (FNV-1a sur la date AAAA-MM-JJ), stable sur la journée */
export function astuceDuJour(jour: string, n: number): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < jour.length; i++) { h ^= jour.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return n > 0 ? h % n : 0;
}

export type CleProgres = 'saison' | 'nuits' | 'quetes' | 'succes' | 'varietes' | 'ornements' | 'titres';
export interface Progres { cle: CleProgres; v: number; max: number }
const p = (cle: CleProgres, v: number, max: number): Progres => ({ cle, v: Math.min(v, max), max });
/** objectifs (vers la prochaine saison et la fin de la V1) puis collection */
export function progressionAccueil(e: Etat): { objectifs: Progres[]; collection: Progres[] } {
  const album = ALBUM.pages.reduce((n, x) => n + x.length, 0);
  return {
    objectifs: [p('saison', e.cumul, PRESTIGE.seuil), p('nuits', e.nuits, 10), p('quetes', e.quetes.length, QUETES.length), p('succes', e.succes.length, SUCCES.length)],
    collection: [p('varietes', e.varietes.length + e.varietes2.length + e.rares.length, album), p('ornements', ornementsDebloques(e).length, ORN_IDS.length), p('titres', titresObtenus(e).length, TIT_IDS.length)],
  };
}

/** parcours guidé des premières minutes : étape en cours (0..4) ou null si fini / partie déjà avancée */
export const GUIDE_ETAPES = 5;
export function etapeGuide(e: Etat): number | null {
  if (e.saisonsJouees > 0 || e.tuto < 3) return null;
  // T309 n° 2 : l'amélioration en dernier (un joueur qui n'ouvre pas l'onglet n'est plus bloqué)
  const faits = [e.clics >= 30, e.objets['OBJ-01'] >= 5, e.objets['OBJ-02'] >= 1, e.objets['OBJ-03'] >= 1, e.ameliorations.length >= 1];
  const i = faits.indexOf(false);
  return i < 0 ? null : i;
}
