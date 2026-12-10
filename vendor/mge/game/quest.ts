import type { Level } from '../engine/levelgen';
import type { Vec } from '../core';

/**
 * Fil conducteur d'un niveau : suite d'objectifs le long du chemin principal (pur, testable).
 * `reach` : atteindre une zone ; `clear` : éliminer toute une meute marquée (`tag` des meutes du générateur).
 * Le dernier objectif (`exit`) termine le niveau : le jeu génère alors le suivant.
 */

export type Objective = { id: string; label: string; kind: 'reach' | 'clear'; target: Vec; radius: number; tag?: string };

export type QuestState = { index: number; objectives: Objective[]; done: boolean };

const BOSS_NAMES: Record<string, string> = { warboss_rival: 'le Warboss rival', commissar: 'le commissaire impérial' };

export function buildObjectives(level: Level, bossType: string): Objective[] {
  const m = level.marks;
  const out: Objective[] = [];
  if (m.camp) out.push({ id: 'camp', label: 'Infiltrer le camp ork rival', kind: 'reach', target: m.camp, radius: 6 });
  if (m.relay) out.push({ id: 'relay', label: 'Détruire la garde du relais vox', kind: 'clear', target: m.relay, radius: 8, tag: 'relais' });
  if (m.boss) out.push({ id: 'boss', label: `Abattre ${BOSS_NAMES[bossType] ?? 'le chef'}`, kind: 'clear', target: m.boss, radius: 8, tag: 'boss' });
  out.push({ id: 'exit', label: 'Rejoindre la sortie', kind: 'reach', target: level.exit, radius: 3 });
  return out;
}

export const newQuest = (objectives: Objective[]): QuestState => ({ index: 0, objectives, done: false });

/**
 * Fait avancer le fil conducteur. `aliveByTag` : nombre d'ennemis encore en vie par marque de meute.
 * Plusieurs objectifs peuvent se valider d'un coup (meute déjà éliminée). Rend les objectifs accomplis.
 */
export function updateQuest(q: QuestState, player: Vec, aliveByTag: ReadonlyMap<string, number>): Objective[] {
  const completed: Objective[] = [];
  while (!q.done) {
    const o = q.objectives[q.index];
    const ok = o.kind === 'reach'
      ? Math.hypot(player.x - o.target.x, player.z - o.target.z) <= o.radius
      : (aliveByTag.get(o.tag ?? '') ?? 0) === 0;
    if (!ok) break;
    completed.push(o);
    q.index++;
    if (q.index >= q.objectives.length) q.done = true;
  }
  return completed;
}

export const currentObjective = (q: QuestState) => (q.done ? undefined : q.objectives[q.index]);
