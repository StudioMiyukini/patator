/**
@id patator.logique.carte
@do Contenu de la carte de ferme partageable : chiffres clés de la partie, dans un ordre fixe, déjà formatés (T308, GDD §34.6).
@role logique
@layer domaine
@human Pur. Le dessin et l'export PNG sont dans ui/carte.ts ; rien n'est envoyé nulle part.
*/
import { SUCCES } from '../donnees/contenu';
import { TIT_IDS } from '../donnees/vague5';
import { titreActif } from './collection';
import { stadeCompagnon, type StadeCompagnon } from './compagnon';
import { pps, type Etat } from './economie';
import { formater } from './format';
import { duree } from './stats';

export type CleCarte = 'pps' | 'graines' | 'saisons' | 'nuits' | 'succes' | 'temps';
export interface Carte { lignes: [CleCarte, string][]; stade: StadeCompagnon; titre: (typeof TIT_IDS)[number] | null }

export function carteFerme(e: Etat, langue: 'fr' | 'en'): Carte {
  return {
    lignes: [
      ['pps', formater(pps(e), langue, 1)],
      ['graines', formater(e.graines, langue)],
      ['saisons', String(e.saisonsJouees)],
      ['nuits', String(e.nuits)],
      ['succes', `${e.succes.length} / ${SUCCES.length}`],
      ['temps', duree(e.temps)],
    ],
    stade: stadeCompagnon(e),
    titre: titreActif(e),
  };
}
