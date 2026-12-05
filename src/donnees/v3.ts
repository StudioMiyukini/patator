/* MSCM
@id     patator.donnees.v3
@do     charger_les_fiches_de_contenu_du_designer
@role   donnees
@layer  donnees
@human  Fiches validées du designer (assets/contenu-v3/, T248) : succès SUC-07..26, variétés rares, équipements. Source unique de leurs noms, descriptions, seuils et icônes ; regroupées dans le bundle (pas de chargement réseau).
*/
import equipements from '../../assets/contenu-v3/equipements.json';
import rares from '../../assets/contenu-v3/varietes-rares.json';
import succes from '../../assets/contenu-v3/succes.json';
import succesV4 from './succes-v4.json';

interface Texte { nom: string; description: string }
export interface FicheSucces { id: string; fr: Texte; en: Texte; condition: { mesure: string; cible: number; cache?: boolean }; recompense: { icone?: string } | null }
export interface Fiche { id: string; fr: Texte; en: Texte }

/** SUC-07..26 du designer, puis SUC-27..36 cachés (T258, rédigés par le lead : le designer peut réécrire src/donnees/succes-v4.json) */
export const SUCCES_V3 = [...succes, ...succesV4] as FicheSucces[];
export const EQUIPEMENTS_V3 = equipements as Fiche[];
/** RARE-NN des fiches → identifiant interne rare-NN (sprites/varietes/rare-NN.png, sauvegarde) */
export const RARES_V3 = (rares as Fiche[]).map((r) => ({ ...r, id: r.id.toLowerCase() }));

const parLangue = (liste: Fiche[], l: 'fr' | 'en', desc = false) =>
  Object.fromEntries(liste.map((x) => [x.id, desc ? [x[l].nom, x[l].description] : x[l].nom]));
export const textesV3 = (l: 'fr' | 'en') => ({
  SUC: parLangue(SUCCES_V3, l, true) as Record<string, [string, string]>,
  EQP: parLangue(EQUIPEMENTS_V3, l) as Record<string, string>,
  RARES: parLangue(RARES_V3, l) as Record<string, string>,
});
