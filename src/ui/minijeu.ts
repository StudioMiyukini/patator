/* MSCM
@id     patator.ui.minijeu
@do     afficher_le_mini_jeu_planter_et_arroser
@role   interface
@layer  presentation
@human  Dialogue MJ-01 : graines qui glissent vers la ligne d'arrosage, frappe au bouton, à l'espace ou sur la piste. Logique dans logique/minijeu.ts.
*/
import { MJ } from '../donnees/contenu';
import type { Textes } from '../donnees/lang-fr';
import { PartieCulture, SCORE_MAX, type Jugement } from '../logique/minijeu';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const LIGNE = 0.15; // position de la ligne d'arrosage (fraction de la piste)

export interface OptionsMJ {
  T: Textes;
  frappe: (j: Jugement) => void;
  /** appelé une fois en fin de partie ; renvoie le texte de récompense */
  fin: (score: number) => string;
}

let enCours = false;

export function ouvrirMiniJeu(o: OptionsMJ): void {
  if (enCours) return;
  enCours = true;
  const dlg = $<HTMLDialogElement>('#dlg-mj');
  const piste = $('#mj-piste');
  const retour = $('#mj-retour');
  const arroser = $<HTMLButtonElement>('#mj-arroser');
  const fermer = $<HTMLButtonElement>('#mj-fermer');
  const partie = new PartieCulture();
  piste.querySelectorAll('.mj-note').forEach((n) => n.remove());
  const notes = partie.cibles.map(() => {
    const n = document.createElement('span');
    n.className = 'mj-note';
    n.textContent = '🌱';
    piste.append(n);
    return n;
  });
  retour.textContent = o.T.mjConsigne;
  arroser.hidden = false;
  fermer.hidden = true;
  dlg.showModal();
  arroser.focus();
  const t0 = performance.now();
  const maintenant = () => performance.now() - t0;

  const frapper = (ev: Event) => {
    ev.preventDefault();
    if (!enCours) return;
    const j = partie.frapper(maintenant());
    if (j) {
      retour.textContent = o.T.mjJugement[j];
      o.frappe(j);
    }
  };
  const clavier = (ev: KeyboardEvent) => {
    if (ev.key === ' ' || ev.key === 'Enter') frapper(ev);
  };
  const annuler = (ev: Event) => enCours && ev.preventDefault(); // pas d'Échap pendant la partie
  arroser.addEventListener('pointerdown', frapper);
  piste.addEventListener('pointerdown', frapper);
  dlg.addEventListener('keydown', clavier);
  dlg.addEventListener('cancel', annuler);

  const image = () => {
    const t = maintenant();
    const w = piste.clientWidth;
    partie.avancer(t);
    partie.cibles.forEach((c, i) => {
      const n = notes[i];
      const x = (LIGNE + ((c - t) / MJ.approcheMs) * (1 - LIGNE)) * w;
      n.style.transform = `translateX(${Math.round(x)}px)`;
      const j = partie.jugements[i];
      n.hidden = x > w + 20 || (j !== null && t > c + 400);
      if (j && !n.dataset.j) {
        n.dataset.j = j;
        n.textContent = j === 'rate' ? '🥀' : '🥔';
      }
    });
    if (!partie.finie(t)) {
      requestAnimationFrame(image);
      return;
    }
    enCours = false;
    arroser.removeEventListener('pointerdown', frapper);
    piste.removeEventListener('pointerdown', frapper);
    dlg.removeEventListener('keydown', clavier);
    dlg.removeEventListener('cancel', annuler);
    const s = partie.score();
    retour.textContent = `${o.T.mjScore.replace('{s}', String(s)).replace('{m}', String(SCORE_MAX))} ${o.fin(s)}`;
    arroser.hidden = true;
    fermer.hidden = false;
    fermer.focus();
  };
  requestAnimationFrame(image);
}
