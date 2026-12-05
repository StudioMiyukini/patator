/* MSCM
@id     patator.ui.champ
@do     afficher_les_mini_jeux_recolte_eclair_et_mildiou
@role   interface
@layer  presentation
@human  Dialogue commun ECR-06 (Récolte éclair) / ECR-07 (Mildiou) : grille de cases-boutons, toucher ou glisser le doigt pour ramasser/nettoyer. Logique dans logique/champ.ts.
*/
import { ECLAIR, MILDIOU } from '../donnees/contenu';
import type { Textes } from '../donnees/lang-fr';
import { CASES_ECLAIR, CASES_MILDIOU, PartieEclair, PartieMildiou } from '../logique/champ';
import { url } from './ressources';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

export type JeuChamp = 'eclair' | 'mildiou';
export interface OptionsChamp {
  jeu: JeuChamp;
  T: Textes;
  /** retour sonore : bon geste ou mauvais (caillou) */
  touche: (bon: boolean) => void;
  /** appelé une fois en fin de partie ; renvoie le texte de récompense */
  fin: (score: number) => string;
}

/** Adaptateur commun aux deux parties */
interface Jeu {
  cases: number;
  colonnes: number;
  toucher(cas: number, t: number): boolean | null;
  /** sprite (chemin assets) et échelle de la case à l'instant t, ou null si vide */
  contenu(cas: number, t: number): { img: string; repli: string; echelle: number } | null;
  score(): number;
  restantMs(t: number): number;
  finie(t: number): boolean;
}

function jeuEclair(touche: (b: boolean) => void): Jeu {
  const p = new PartieEclair();
  return {
    cases: CASES_ECLAIR, colonnes: ECLAIR.colonnes,
    toucher: (c, t) => {
      const r = p.toucher(c, t);
      if (r) touche(r === 'patate');
      return r === null ? null : r === 'patate';
    },
    contenu: (c, t) => {
      p.avancer(t);
      const o = p.vivant(c, t);
      if (!o) return null;
      return o.type === 'patate'
        ? { img: 'sprites/mini-jeux/recolte.png', repli: '🥔', echelle: 1 }
        : { img: 'sprites/mini-jeux/caillou.png', repli: '🪨', echelle: 1 };
    },
    score: () => p.score,
    restantMs: (t) => p.restantMs(t),
    finie: (t) => p.finie(t),
  };
}

function jeuMildiou(touche: (b: boolean) => void): Jeu {
  const p = new PartieMildiou();
  return {
    cases: CASES_MILDIOU, colonnes: MILDIOU.cote,
    toucher: (c, t) => {
      const ok = p.toucher(c, t);
      if (ok) touche(true);
      return ok || null;
    },
    contenu: (c, t) => {
      p.avancer(t);
      const x = p.active(c, t);
      if (!x) return null;
      const k = p.taille(x, t);
      return { img: k > 0.66 ? 'sprites/mini-jeux/mildiou.png' : 'sprites/mini-jeux/tache.png', repli: '🟤', echelle: 0.4 + 0.6 * k };
    },
    score: () => p.score(),
    restantMs: (t) => p.restantMs(t),
    finie: (t) => p.finie(t),
  };
}

let enCours = false;

export function ouvrirChamp(o: OptionsChamp): void {
  if (enCours) return;
  enCours = true;
  const T = o.T;
  const dlg = $<HTMLDialogElement>('#dlg-champ');
  const grille = $('#champ-grille');
  const retour = $('#champ-retour');
  const info = $('#champ-info');
  const fermer = $<HTMLButtonElement>('#champ-fermer');
  const eclair = o.jeu === 'eclair';
  const jeu = eclair ? jeuEclair(o.touche) : jeuMildiou(o.touche);

  $('#champ-titre').textContent = eclair ? T.eclairTitre : T.mildiouTitre;
  retour.textContent = eclair ? T.eclairConsigne : T.mildiouConsigne;
  const fond = url(eclair ? 'decor/recolte.png' : 'decor/mildiou.png');
  grille.style.backgroundImage = fond ? `url("${fond}")` : '';
  grille.style.gridTemplateColumns = `repeat(${jeu.colonnes}, 1fr)`;
  grille.dataset.jeu = o.jeu;
  grille.replaceChildren();
  const cases = Array.from({ length: jeu.cases }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'champ-case';
    b.dataset.cas = String(i);
    b.setAttribute('aria-label', T.champCase.replace('{n}', String(i + 1)));
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.hidden = true;
    const repli = document.createElement('span');
    repli.className = 'champ-repli';
    b.append(img, repli);
    grille.append(b);
    return { b, img, repli, cle: '' };
  });
  fermer.hidden = true;
  dlg.showModal();
  cases[0].b.focus();
  const t0 = performance.now();
  const maintenant = () => performance.now() - t0;

  // toucher ou glisser : la case sous le doigt est jouée (une fois par passage)
  let derniere = -1;
  const sous = (ev: PointerEvent): number => {
    const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('.champ-case');
    return el && grille.contains(el) ? Number(el.dataset.cas) : -1;
  };
  const jouerCase = (c: number) => {
    if (c < 0 || !enCours) return;
    jeu.toucher(c, maintenant());
  };
  const bas = (ev: PointerEvent) => {
    ev.preventDefault();
    derniere = sous(ev);
    jouerCase(derniere);
  };
  const glisse = (ev: PointerEvent) => {
    if (!ev.buttons && ev.pointerType === 'mouse') return;
    if (ev.pointerType !== 'mouse' && ev.pressure === 0) return;
    const c = sous(ev);
    if (c !== derniere) {
      derniere = c;
      jouerCase(c);
    }
  };
  const haut = () => { derniere = -1; };
  // clavier : Entrée/Espace sur une case (le clic synthétique n'a pas de pointerId)
  const clic = (ev: MouseEvent) => {
    if (ev.detail !== 0) return; // déjà traité par pointerdown
    const el = (ev.target as HTMLElement).closest<HTMLElement>('.champ-case');
    if (el) jouerCase(Number(el.dataset.cas));
  };
  const annuler = (ev: Event) => enCours && ev.preventDefault();
  grille.addEventListener('pointerdown', bas);
  grille.addEventListener('pointermove', glisse);
  grille.addEventListener('pointerup', haut);
  grille.addEventListener('pointercancel', haut);
  grille.addEventListener('click', clic);
  dlg.addEventListener('cancel', annuler);

  const image = () => {
    const t = maintenant();
    cases.forEach((k, i) => {
      const c = jeu.contenu(i, t);
      const cle = c ? c.img : '';
      if (cle !== k.cle) {
        k.cle = cle;
        const u = c ? url(c.img) : undefined;
        k.img.hidden = !u;
        if (u) k.img.src = u;
        k.repli.textContent = c && !u ? c.repli : '';
        k.b.classList.toggle('pleine', !!c);
      }
      const s = c ? c.echelle.toFixed(2) : '1';
      if (k.b.style.getPropertyValue('--echelle') !== s) k.b.style.setProperty('--echelle', s);
    });
    const txt = T.champInfo.replace('{s}', String(jeu.score())).replace('{t}', String(Math.ceil(jeu.restantMs(t) / 1000)));
    if (info.textContent !== txt) info.textContent = txt;
    if (!jeu.finie(t)) {
      requestAnimationFrame(image);
      return;
    }
    enCours = false;
    grille.removeEventListener('pointerdown', bas);
    grille.removeEventListener('pointermove', glisse);
    grille.removeEventListener('pointerup', haut);
    grille.removeEventListener('pointercancel', haut);
    grille.removeEventListener('click', clic);
    dlg.removeEventListener('cancel', annuler);
    cases.forEach((k) => { k.b.disabled = true; });
    retour.textContent = `${T.champScore.replace('{s}', String(jeu.score()))} ${o.fin(jeu.score())}`;
    fermer.hidden = false;
    fermer.focus();
  };
  requestAnimationFrame(image);
}
