/* MSCM
@id     patator.ui.garde_robe
@do     choisir_l_equipement_porte_par_patator
@role   interface
@layer  presentation
@human  ECR-11 « Garde-robe » (GDD §22.3) : aperçu de Patator avec ses calques, grille des 8 pièces (portée / possédée / à gagner), bonus portés. Logique dans logique/equipement.ts.
*/
import type { Textes } from '../donnees/lang-fr';
import { EQUIPEMENTS, EQP_IDS, type EqpId } from '../donnees/quetes';
import type { Etat } from '../logique/economie';
import { bonusEquipement, equiper, porteSur } from '../logique/equipement';
import { image, url } from './ressources';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

export interface OptionsGardeRobe {
  e: Etat;
  T: () => Textes;
  /** après chaque changement (son, sauvegarde) */
  change: () => void;
}

let o: OptionsGardeRobe | null = null;

/** Patator pose 0, image 0, et ses calques, agrandi ×2 (les images peuvent arriver après l'ouverture) */
function apercu(): void {
  if (!o) return;
  const cv = $<HTMLCanvasElement>('#gr-apercu');
  const c = cv.getContext('2d');
  if (!c) return;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, cv.width, cv.height);
  const couches = ['sprites/patator.png', ...porteSur(o.e).map((id) => `sprites/equipement/${EQUIPEMENTS[id].fichier}.png`)];
  for (const f of couches) {
    const img = image(f);
    if (img) c.drawImage(img, 0, 0, 64, 64, 0, 0, 128, 128);
  }
}

function rendreListe(focus?: EqpId): void {
  if (!o) return;
  const { e } = o;
  const T = o.T();
  $('#gr-liste').replaceChildren(...EQP_IDS.map((id) => {
    const q = EQUIPEMENTS[id];
    const possede = e.equipement.includes(id);
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.dataset.eqp = id;
    b.disabled = !possede;
    b.setAttribute('aria-pressed', String(e.porte[q.slot] === id));
    if (q.rare) b.classList.add('rare');
    const u = url(`ui/equipement/${q.fichier}.png`);
    if (u && possede) {
      const img = document.createElement('img');
      img.src = u; img.alt = ''; img.width = 32; img.height = 32;
      b.append(img);
    } else {
      const s = document.createElement('span');
      s.textContent = '?';
      b.append(s);
    }
    const nom = document.createElement('strong');
    nom.textContent = possede ? T.EQP[id] + (q.rare ? ` · ${T.gardeRobeRare}` : '') : '???';
    const eff = document.createElement('small');
    eff.textContent = possede ? T.EFFETS[q.effet].replace('{p}', String(Math.round(q.bonus * 100))) : T.gardeRobeInconnu;
    b.append(nom, eff);
    li.append(b);
    return li;
  }));
  const bo = bonusEquipement(e);
  const parts = (['clic', 'pps', 'defense'] as const).filter((k) => bo[k] > 0).map((k) => T.EFFETS[k].replace('{p}', String(Math.round(bo[k] * 100))));
  $('#gr-bonus').textContent = T.gardeRobeBonus.replace('{b}', parts.length ? parts.join(' · ') : T.gardeRobeAucun);
  apercu();
  if (focus) $<HTMLButtonElement>(`#gr-liste button[data-eqp="${focus}"]`).focus();
}

let branche = false;
let minuterie = 0;
export function ouvrirGardeRobe(opts: OptionsGardeRobe): void {
  o = opts;
  if (!branche) {
    branche = true;
    $('#gr-liste').addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-eqp]');
      if (!b || !o) return;
      const id = b.dataset.eqp as EqpId;
      if (!equiper(o.e, id)) return;
      o.change();
      rendreListe(id);
    });
    $('#dlg-garde-robe').addEventListener('close', () => { clearInterval(minuterie); o = null; });
  }
  const fond = url('decor/garde-robe.webp');
  $('#gr-scene').style.backgroundImage = fond ? `url("${fond}")` : '';
  rendreListe();
  clearInterval(minuterie);
  minuterie = window.setInterval(apercu, 500); // calques chargés après coup
  $<HTMLDialogElement>('#dlg-garde-robe').showModal();
}
