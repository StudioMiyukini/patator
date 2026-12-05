/* MSCM
@id     patator.logique.stats
@do     resumer_les_statistiques_de_la_partie
@role   logique
@layer  domaine
@human  T257 écran Statistiques : liste ordonnée (clé de texte, valeur formatée) tirée de l'état. Pur.
*/
import { ALBUM, RARES, SUCCES } from '../donnees/contenu';
import { VERMINE_IDS } from '../donnees/nuit';
import { TIT_IDS } from '../donnees/vague5';
import { HYBRIDE_IDS, VAR2_IDS } from './croisement';
import { especesEtudiees, titresObtenus } from './collection';
import { QUETES } from '../donnees/quetes';
import { pps, type Etat } from './economie';
import { formater } from './format';
import { niveauDe } from './rpg';

export type CleStat = 'cumul' | 'xp' | 'pps' | 'clics' | 'temps' | 'niveau' | 'saisons' | 'nuits' | 'boss' | 'marches' | 'album' | 'quetes' | 'succes' | 'gastons'
  | 'hybrides' | 'hybrides2' | 'rares' | 'bestiaire' | 'titres' | 'defis' | 'minijeux' | 'fetes' | 'terroirs';

/** durée de jeu lisible : « 2 h 05 min » ou « 12 min » */
export function duree(s: number): string {
  const m = Math.floor(Math.max(0, s) / 60);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`;
}

export function statistiques(e: Etat, langue: 'fr' | 'en'): { cle: CleStat; valeur: string }[] {
  const f = (n: number): string => formater(n, langue);
  const albumTotal = ALBUM.pages.reduce((n, p) => n + p.length, 0);
  return [
    { cle: 'cumul', valeur: f(e.cumul) },
    { cle: 'xp', valeur: f(e.xp) },
    { cle: 'pps', valeur: formater(pps(e), langue, 1) },
    { cle: 'clics', valeur: f(e.clics) },
    { cle: 'temps', valeur: duree(e.temps) },
    { cle: 'niveau', valeur: f(niveauDe(e.xp)) },
    { cle: 'saisons', valeur: f(e.saisonsJouees) },
    { cle: 'nuits', valeur: f(e.nuits) },
    { cle: 'boss', valeur: f(e.bossTues) },
    { cle: 'marches', valeur: f(e.marches) },
    { cle: 'album', valeur: `${e.varietes.length + e.varietes2.length + e.rares.length} / ${albumTotal}` },
    { cle: 'quetes', valeur: `${e.quetes.length} / ${QUETES.length}` },
    { cle: 'succes', valeur: `${e.succes.length} / ${SUCCES.length}` },
    { cle: 'gastons', valeur: f(e.gastons) },
    // T286 : bilan de ferme enrichi
    { cle: 'hybrides', valeur: `${e.varietes.length} / ${HYBRIDE_IDS.length}` },
    { cle: 'hybrides2', valeur: `${e.varietes2.length} / ${VAR2_IDS.length}` },
    { cle: 'rares', valeur: `${e.rares.length} / ${RARES.length}` },
    { cle: 'bestiaire', valeur: `${especesEtudiees(e)} / ${VERMINE_IDS.length}` },
    { cle: 'titres', valeur: `${titresObtenus(e).length} / ${TIT_IDS.length}` },
    { cle: 'defis', valeur: f(Object.values(e.defisFaits).reduce((s, n) => s + n, 0)) },
    { cle: 'minijeux', valeur: f(e.mjJoues) },
    { cle: 'fetes', valeur: f(Object.values(e.fetes).reduce((s, n) => s + n, 0)) },
    { cle: 'terroirs', valeur: f(e.terroirs) },
  ];
}
