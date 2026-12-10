/**
@id patator.logique.clic
@do Profondeur du clic : série (combo) en temps de jeu, coups critiques par générateur à graine (simulations reproductibles), talents CLI-01..06 en points de fermier (T294, GDD §31.1).
@role logique
@layer domaine
@human Pur. frapper() est appelé par cliquer() et renvoie le multiplicateur du clic ; e.clicInfo garde le dernier résultat pour l'affichage.
*/
import { CLIC, CLI_IDS, CLI_PREREQ, type CliId } from '../donnees/clic';

export interface EtatClic {
  temps: number;
  cli: CliId[];
  combo: { n: number; t: number };
  critGraine: number;
  clicInfo: { crit: boolean; combo: number; mult: number };
}
export const comboVide = () => ({ n: 0, t: -1e9 });
const a = (e: Pick<EtatClic, 'cli'>, id: CliId) => (e.cli ?? []).includes(id);

export const comboMax = (e: Pick<EtatClic, 'cli'>) => (a(e, 'CLI-01') ? CLIC.comboMaxRythme : CLIC.comboMax);
export const delaiCombo = (e: Pick<EtatClic, 'cli'>) => (a(e, 'CLI-02') ? CLIC.delaiRythme : CLIC.delaiS);
export const chanceCrit = (e: Pick<EtatClic, 'cli'>) => CLIC.critChance + CLIC.critChanceRang * ((a(e, 'CLI-03') ? 1 : 0) + (a(e, 'CLI-04') ? 1 : 0));
export const multCrit = (e: Pick<EtatClic, 'cli'>) => (a(e, 'CLI-05') ? CLIC.critMultMaitre : CLIC.critMult);
/** série encore active à l'instant (0 si retombée) */
export const comboActuel = (e: EtatClic) => (e.temps - e.combo.t <= delaiCombo(e) ? e.combo.n : 0);

/** mulberry32 sur e.critGraine : [0, 1) */
function alea(e: EtatClic): number {
  e.critGraine = (e.critGraine + 0x6d2b79f5) >>> 0;
  let t = e.critGraine;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** un clic : met à jour la série, tire le critique ; renvoie le multiplicateur */
export function frapper(e: EtatClic): number {
  const n = Math.min(comboMax(e), comboActuel(e) + 1);
  const crit = alea(e) < chanceCrit(e);
  const serie = crit && a(e, 'CLI-06') ? Math.min(comboMax(e), n + CLIC.critCombo) : n;
  e.combo = { n: serie, t: e.temps };
  const mult = (1 + CLIC.comboPas * (serie - 1)) * (crit ? multCrit(e) : 1);
  e.clicInfo = { crit, combo: serie, mult };
  return mult;
}

export function peutApprendreCli(e: Pick<EtatClic, 'cli'>, id: CliId, points: number): boolean {
  const pre = CLI_PREREQ[id];
  return !a(e, id) && (!pre || a(e, pre)) && points >= CLIC.cout;
}
export function apprendreCli(e: Pick<EtatClic, 'cli'>, id: CliId, points: number): boolean {
  if (!peutApprendreCli(e, id, points)) return false;
  e.cli = CLI_IDS.filter((x) => x === id || e.cli.includes(x));
  return true;
}
/** relecture : liste blanche, prérequis respectés */
export function cliSur(brut: unknown): CliId[] {
  if (!Array.isArray(brut)) return [];
  const r = CLI_IDS.filter((id) => brut.includes(id));
  return r.filter((id) => !CLI_PREREQ[id] || r.includes(CLI_PREREQ[id]!));
}
