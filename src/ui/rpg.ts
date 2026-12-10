/* MSCM
@id     patator.ui.rpg
@do     afficher_le_niveau_et_les_talents_du_fermier
@role   interface
@layer  presentation
@human  ECR-08 (GDD §21.3) : niveau de fermier, barre d'XP, points libres et 3 talents à monter. Logique dans logique/rpg.ts.
*/
import { RPG, TALENTS, type TalId } from '../donnees/contenu';
import type { Textes } from '../donnees/lang-fr';
import type { Etat } from '../logique/economie';
import { formater } from '../logique/format';
import { monterTalent, niveauDe, peutMonter, pointsLibres, xpPour } from '../logique/rpg';
import { url } from './ressources';
import { CLIC, CLI_IDS, CLI_PREREQ, type CliId } from '../donnees/clic';
import { apprendreCli, peutApprendreCli } from '../logique/clic';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const ICONES: Record<TalId, string> = { 'TAL-01': 'ui/tal-clic.png', 'TAL-02': 'ui/tal-production.png', 'TAL-03': 'ui/tal-defense.png' };

export interface OptionsRpg {
  e: Etat;
  T: Textes;
  /** après chaque point dépensé (son, sauvegarde) */
  change: () => void;
}

function rendre(o: OptionsRpg): void {
  const { e, T } = o;
  const L = e.reglages.langue;
  const n = niveauDe(e.xp);
  $('#rpg-niveau').textContent = T.rpgNiveau.replace('{n}', String(n));
  const bas = xpPour(n);
  const haut = xpPour(n + 1);
  const barre = $<HTMLProgressElement>('#rpg-xp');
  barre.max = haut - bas;
  barre.value = Math.min(haut - bas, e.xp - bas);
  $('#rpg-xp-txt').textContent = T.rpgXp.replace('{x}', formater(e.xp, L)).replace('{s}', formater(haut, L));
  $('#rpg-points').textContent = T.rpgPoints.replace('{p}', String(pointsLibres(e)));
  const liste = $('#rpg-talents');
  liste.replaceChildren(...TALENTS.map((t) => {
    const li = document.createElement('li');
    li.className = 'carte';
    const h = document.createElement('h3');
    const u = url(ICONES[t]);
    if (u) {
      const img = document.createElement('img');
      img.src = u; img.alt = ''; img.width = 32; img.height = 32;
      h.append(img);
    }
    h.append(T.TALENTS[t][0]);
    const p = document.createElement('p');
    p.textContent = T.TALENTS[t][1];
    const nb = document.createElement('span');
    nb.className = 'nb';
    nb.textContent = `${e.talents[t]}/${RPG.talents[t].max}`;
    const b = document.createElement('button');
    b.dataset.talent = t;
    b.textContent = e.talents[t] >= RPG.talents[t].max ? T.niveauMax : T.rpgMonter;
    b.disabled = !peutMonter(e, t);
    li.append(h, p, nb, b);
    return li;
  }));
  // T294 : talents de clic (rangs à 5 points de fermier)
  $('#cli-aide').textContent = T.cliAide.replace('{c}', String(CLIC.cout));
  $('#cli-liste').replaceChildren(...CLI_IDS.map((id) => {
    const li = document.createElement('li');
    li.className = 'carte';
    const h = document.createElement('h3');
    h.textContent = T.CLI[id][0];
    const p = document.createElement('p');
    p.textContent = T.CLI[id][1];
    const b = document.createElement('button');
    b.dataset.cli = id;
    const appris = e.cli.includes(id);
    const pre = CLI_PREREQ[id];
    b.textContent = appris ? T.cliAppris : pre && !e.cli.includes(pre) ? T.cliRequis.replace('{r}', T.CLI[pre][0]) : T.cliApprendre.replace('{c}', String(CLIC.cout));
    b.disabled = !peutApprendreCli(e, id, pointsLibres(e));
    li.append(h, p, b);
    return li;
  }));
}

let branche = false;
let courant: OptionsRpg | null = null;

export function ouvrirRpg(o: OptionsRpg): void {
  courant = o;
  if (!branche) {
    branche = true;
    $('#rpg-talents').addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-talent]');
      if (!b || !courant) return;
      const t = b.dataset.talent as TalId;
      if (!monterTalent(courant.e, t)) return;
      courant.change();
      rendre(courant);
      $<HTMLButtonElement>(`#rpg-talents button[data-talent="${t}"]`).focus();
    });
    $('#cli-liste').addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-cli]');
      if (!b || !courant) return;
      const id = b.dataset.cli as CliId;
      if (!apprendreCli(courant.e, id, pointsLibres(courant.e))) return;
      courant.change();
      rendre(courant);
      $<HTMLButtonElement>(`#cli-liste button[data-cli="${id}"]`).focus();
    });
  }
  rendre(o);
  $<HTMLDialogElement>('#dlg-rpg').showModal();
}
