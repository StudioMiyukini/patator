/**
@id patator.logique.defis
@do Défis chronométrés à contrainte (DEF-01..04) et défi du jour à graine fixe (date) : lancement, contraintes, bilan (GDD §23.3).
@role logique
@layer domaine
@human Pur et testé ; l'UI appelle majDefi à chaque image et affiche le bilan.
*/
import { DEFIS, INFINI, QUOTIDIEN, DEF_IDS, type Contrainte, type Defi, type DefId } from '../donnees/vague5';
import type { Etat } from './economie';
import { valMaitrise } from './maitrises';

export interface DefiEnCours { id: DefId; debut: number; fin: number; cumul0: number; cible: number; quotidien: boolean }
export interface BilanDefi { id: DefId; reussi: boolean; graines: number; quotidien: boolean }

export const defisDebloques = (e: Etat): boolean => e.objets['OBJ-03'] >= 1 || e.saisonsJouees > 0;
export const cibleDefi = (ppsBase: number, d: Defi): number => Math.max(100, ppsBase * d.duree * d.facteur);
export const contrainteActive = (e: Etat): Contrainte => (e.defi ? DEFIS[e.defi.id].contrainte
  : e.infini ? INFINI.rotation[(e.infini.palier - 1) % INFINI.rotation.length] : null);

export const defiDisponible = (e: Etat, id: DefId): boolean => defisDebloques(e) && !e.defi && !e.infini && e.temps >= e.defisProchain[id];
export const quotidienDisponible = (e: Etat, jour: string): boolean => defisDebloques(e) && !e.defi && !e.infini && e.quotidien !== jour;

const pad = (n: number) => String(n).padStart(2, '0');
export function dateDuJour(maintenant: number): string {
  const d = new Date(maintenant);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** PRNG mulberry32 sur un hachage FNV-1a de la date : même défi pour tous les joueurs le même jour */
export function defiDuJour(jour: string): { id: DefId; facteur: number } {
  let h = 2166136261;
  for (let i = 0; i < jour.length; i++) h = Math.imul(h ^ jour.charCodeAt(i), 16777619);
  let a = h >>> 0;
  const alea = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const id = DEF_IDS[Math.floor(alea() * DEF_IDS.length)];
  const facteur = Math.round((QUOTIDIEN.facteurMin + alea() * (QUOTIDIEN.facteurMax - QUOTIDIEN.facteurMin)) * 100) / 100;
  return { id, facteur };
}

/** lance un défi (jour fourni = défi du jour) ; ppsBase = production de base au lancement */
export function lancerDefi(e: Etat, id: DefId, ppsBase: number, jour?: string): boolean {
  const d = DEFIS[id];
  let cible = cibleDefi(ppsBase, d);
  if (jour !== undefined) {
    const j = defiDuJour(jour);
    if (j.id !== id || !quotidienDisponible(e, jour)) return false;
    cible *= j.facteur;
    e.quotidien = jour;
  } else if (!defiDisponible(e, id)) return false;
  e.defi = { id, debut: e.temps, fin: e.temps + d.duree * valMaitrise(e, 'MAI-05'), cumul0: e.cumul, cible, quotidien: jour !== undefined };
  return true;
}

/** à appeler régulièrement : bilan quand la cible est atteinte (réussi) ou le temps écoulé (échoué) */
export function majDefi(e: Etat): BilanDefi | null {
  const c = e.defi;
  if (!c) return null;
  const d = DEFIS[c.id];
  const reussi = e.cumul - c.cumul0 >= c.cible * (1 - 1e-9);
  if (!reussi && e.temps < c.fin) return null;
  const graines = reussi ? d.graines + (c.quotidien ? QUOTIDIEN.bonus : 0) : 0;
  e.graines += graines;
  if (reussi) {
    e.defisFaits[c.id] = Math.min(9999, e.defisFaits[c.id] + 1);
    e.savoir = Math.min(9999, e.savoir + 1);
  }
  if (!c.quotidien) e.defisProchain[c.id] = e.temps + d.recharge;
  e.defi = null;
  return { id: c.id, reussi, graines, quotidien: c.quotidien };
}

/** progression 0..1 et secondes restantes, pour l'affichage */
export const avanceeDefi = (e: Etat) => (e.defi
  ? { part: Math.min(1, (e.cumul - e.defi.cumul0) / e.defi.cible), reste: Math.max(0, e.defi.fin - e.temps) } : null);
