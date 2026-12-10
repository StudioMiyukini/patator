/* MSCM
@id     patator.ui.village
@do     afficher_les_pnj_dialogues_et_quetes
@role   interface
@layer  presentation
@human  ECR-12 « Le village » (GDD §22.3) : une carte par PNJ visible (portrait, bulle de dialogue, objectif et progression, Parler / Rendre). Logique dans logique/quetes.ts.
*/
import type { Textes } from '../donnees/lang-fr';
import { PNJ, QUETES_RECOMPENSE_MIN, type PnjId, type Quete } from '../donnees/quetes';
import { pps, type Etat } from '../logique/economie';
import { formater } from '../logique/format';
import { mesurer, pnjVisible, progres, queteCourante, rendre, type Rendu } from '../logique/quetes';
import { url } from './ressources';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

export interface OptionsVillage {
  e: Etat;
  T: () => Textes;
  /** quête rendue : son, toast, sauvegarde */
  rendu: (r: Rendu) => void;
}

let o: OptionsVillage | null = null;
/** bulle affichée par PNJ : -1 = salutation, 0..n-1 = demande, n = merci (après un rendu) */
const bulle: Partial<Record<PnjId, number>> = {};

function texteRecompense(T: Textes, q: Quete, e: Etat): string {
  const R = q.recompense;
  const L = e.reglages.langue;
  const parts: string[] = [];
  if (R.secondesPPS) parts.push(T.recPatates.replace('{g}', formater(Math.max(QUETES_RECOMPENSE_MIN, pps(e) * R.secondesPPS), L)));
  if (R.graines) parts.push(T.recGraines.replace('{n}', String(R.graines)));
  if (R.eqp) parts.push(T.recEqp);
  return T.queteRecompense.replace('{r}', parts.join(' + '));
}

function carte(p: PnjId): HTMLElement {
  const { e } = o!;
  const T = o!.T();
  const L = e.reglages.langue;
  const q = queteCourante(e, p);
  const li = document.createElement('li');
  li.className = 'carte village-pnj';
  const h = document.createElement('h3');
  const u = url(`ui/portraits/${p}.png`);
  if (u) {
    const img = document.createElement('img');
    img.src = u; img.alt = ''; img.width = 48; img.height = 48; img.className = 'village-portrait';
    h.append(img);
  }
  const nom = document.createElement('span');
  nom.textContent = T.PNJ[p].nom;
  const role = document.createElement('small');
  role.textContent = T.PNJ[p].role;
  nom.append(document.createElement('br'), role);
  h.append(nom);

  const dit = document.createElement('p');
  dit.className = 'village-bulle';
  const i = bulle[p] ?? -1;
  const d = q ? T.QUETES[q.id] : null;
  if (!q) dit.textContent = T.queteFinie;
  else if (i < 0) dit.textContent = T.PNJ[p].bonjour;
  else dit.textContent = d!.demande[Math.min(i, d!.demande.length - 1)];
  li.append(h, dit);

  if (q && d) {
    const obj = document.createElement('p');
    obj.className = 'village-objectif';
    // T254 : icône de la quête si le designer l'a fournie (ui/quetes/que-NN.png)
    const ic = url(`ui/quetes/${q.id.toLowerCase()}.png`);
    if (ic) {
      const img = document.createElement('img');
      img.src = ic; img.alt = ''; img.width = 32; img.height = 32; img.className = 'village-icone';
      obj.append(img);
    }
    obj.append(T.queteObjectif.replace('{o}', d.objectif));
    const barre = document.createElement('progress');
    barre.max = 1; barre.value = progres(e, q);
    const nb = document.createElement('span');
    nb.className = 'village-progres';
    nb.textContent = T.queteProgres.replace('{a}', formater(Math.min(q.cible, mesurer(e, q.mesure)), L)).replace('{b}', formater(q.cible, L));
    const rec = document.createElement('p');
    rec.className = 'village-recompense';
    rec.textContent = texteRecompense(T, q, e);
    const actions = document.createElement('div');
    actions.className = 'village-actions';
    const parler = document.createElement('button');
    parler.dataset.pnj = p; parler.dataset.a = 'parler';
    parler.textContent = i >= 0 && i < d.demande.length - 1 ? T.queteSuite : T.queteParler;
    const rendreB = document.createElement('button');
    rendreB.dataset.pnj = p; rendreB.dataset.a = 'rendre';
    rendreB.textContent = T.queteRendre;
    rendreB.disabled = progres(e, q) < 1;
    if (!rendreB.disabled) rendreB.classList.add('pret');
    actions.append(parler, rendreB);
    li.append(obj, barre, nb, rec, actions);
  }
  return li;
}

function dessiner(focus?: string): void {
  if (!o) return;
  const visibles = PNJ.filter((p) => pnjVisible(o!.e, p));
  $('#village-liste').replaceChildren(...visibles.map(carte));
  if (focus) $<HTMLButtonElement>(focus)?.focus();
}

let branche = false;
export function ouvrirVillage(opts: OptionsVillage): void {
  o = opts;
  if (!branche) {
    branche = true;
    $('#village-liste').addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-pnj]');
      if (!b || !o) return;
      const p = b.dataset.pnj as PnjId;
      const q = queteCourante(o.e, p);
      if (!q) return;
      if (b.dataset.a === 'parler') {
        const n = o.T().QUETES[q.id].demande.length;
        const i = bulle[p] ?? -1;
        bulle[p] = i + 1 >= n ? 0 : i + 1;
      } else {
        const r = rendre(o.e, p);
        if (!r) return;
        o.rendu(r);
        bulle[p] = -1;
        dessiner();
        // la bulle de remerciement remplace la salutation juste après le rendu
        const cartes = [...document.querySelectorAll<HTMLElement>('#village-liste .village-pnj')];
        const idx = PNJ.filter((x) => pnjVisible(o!.e, x)).indexOf(p);
        const dit = cartes[idx]?.querySelector('.village-bulle');
        if (dit) dit.textContent = o.T().QUETES[r.quete.id].merci;
        $<HTMLButtonElement>(`#village-liste button[data-pnj="${p}"][data-a="parler"]`)?.focus();
        return;
      }
      dessiner(`#village-liste button[data-pnj="${p}"][data-a="${b.dataset.a}"]`);
    });
  }
  for (const p of PNJ) bulle[p] = -1;
  const fond = url('decor/village.webp');
  $('#village-liste').style.backgroundImage = fond ? `url("${fond}")` : '';
  dessiner();
  $<HTMLDialogElement>('#dlg-village').showModal();
}
