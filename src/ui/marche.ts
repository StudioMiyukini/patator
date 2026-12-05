/* MSCM
@id     patator.ui.marche
@do     afficher_le_mini_jeu_marche_aux_encheres
@role   interface
@layer  presentation
@human  ECR-10 « Marché aux enchères » : chaque lot montre un tas de patates MARCHE.montreMs puis le cache ; le joueur estime au curseur (ou −/+) et enchérit. Logique dans logique/marche.ts.
*/
import { MARCHE } from '../donnees/contenu';
import type { Textes } from '../donnees/lang-fr';
import { PartieMarche } from '../logique/marche';
import { url } from './ressources';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

export interface OptionsMarche {
  T: Textes;
  /** retour sonore d'une enchère : bonne (≥ 80 %) ou non */
  touche: (bon: boolean) => void;
  /** appelé une fois en fin de partie ; renvoie le texte de récompense */
  fin: (score: number) => string;
}

let o: OptionsMarche | null = null;
let p: PartieMarche | null = null;
let attente = 0;
let cache = false;

const valeur = () => Number($<HTMLInputElement>('#marche-curseur').value);
function poser(v: number): void {
  const c = $<HTMLInputElement>('#marche-curseur');
  c.value = String(Math.min(Number(c.max), Math.max(0, v)));
  $('#marche-val').textContent = c.value;
}

function patate(): HTMLElement {
  const u = url('sprites/mini-jeux/recolte.png');
  if (u) {
    const img = document.createElement('img');
    img.src = u; img.alt = ''; img.width = 24; img.height = 24;
    return img;
  }
  const s = document.createElement('span');
  s.textContent = '🥔';
  return s;
}

/** tas du lot courant : patates éparpillées (positions en CSSOM), ou la caisse fermée une fois caché */
function montrerLot(): void {
  if (!o || !p) return;
  const T = o.T;
  const n = p.lots[p.index];
  $('#marche-info').textContent = T.marcheLot.replace('{i}', String(p.index + 1)).replace('{n}', String(MARCHE.lots));
  const tas = $('#marche-tas');
  tas.replaceChildren(...Array.from({ length: n }, () => {
    const el = patate();
    el.className = 'marche-patate';
    el.style.left = `${4 + Math.random() * 84}%`;
    el.style.top = `${6 + Math.random() * 72}%`;
    return el;
  }));
  tas.setAttribute('aria-label', T.marcheRegarde);
  cache = false;
  $<HTMLButtonElement>('#marche-ok').disabled = true;
  $<HTMLInputElement>('#marche-curseur').disabled = true;
  $('#marche-retour').textContent = T.marcheRegarde;
  clearTimeout(attente);
  attente = window.setTimeout(cacherLot, MARCHE.montreMs);
}

function cacherLot(): void {
  if (!o) return;
  const u = url('ui/marche-lot-64.png') ?? url('ui/marche-lot.png');
  const caisse = document.createElement(u ? 'img' : 'span');
  caisse.className = 'marche-caisse';
  if (caisse instanceof HTMLImageElement && u) { caisse.src = u; caisse.alt = ''; caisse.width = 96; caisse.height = 96; }
  else caisse.textContent = '📦';
  const tas = $('#marche-tas');
  tas.replaceChildren(caisse);
  tas.setAttribute('aria-label', o.T.marcheCombien);
  cache = true;
  $<HTMLButtonElement>('#marche-ok').disabled = false;
  const c = $<HTMLInputElement>('#marche-curseur');
  c.disabled = false;
  c.focus();
  $('#marche-retour').textContent = o.T.marcheCombien;
}

function encherir(): void {
  if (!o || !p || !cache || p.fini) return;
  const T = o.T;
  const vrai = p.lots[p.index];
  const pr = p.estimer(valeur()) ?? 0;
  o.touche(pr >= 0.8);
  cache = false;
  $<HTMLButtonElement>('#marche-ok').disabled = true;
  $<HTMLInputElement>('#marche-curseur').disabled = true;
  $('#marche-retour').textContent = T.marcheVerdict.replace('{n}', String(vrai)).replace('{p}', String(Math.round(pr * 100)));
  clearTimeout(attente);
  if (!p.fini) {
    attente = window.setTimeout(montrerLot, 1400);
    return;
  }
  const txt = o.fin(p.score);
  $('#marche-info').textContent = T.marcheScore.replace('{p}', String(Math.round((p.score / MARCHE.lots) * 100)));
  $('#marche-retour').textContent = txt;
  const f = $<HTMLButtonElement>('#marche-fermer');
  f.hidden = false;
  f.focus();
}

let branche = false;
function brancher(): void {
  if (branche) return;
  branche = true;
  $('#marche-curseur').addEventListener('input', () => poser(valeur()));
  $('#marche-moins').addEventListener('click', () => { if (cache) poser(valeur() - 1); });
  $('#marche-plus').addEventListener('click', () => { if (cache) poser(valeur() + 1); });
  $('#marche-ok').addEventListener('click', encherir);
  $('#dlg-marche').addEventListener('close', () => {
    clearTimeout(attente);
    // partie abandonnée : on encaisse ce qui a été estimé (le reste compte 0), une seule fois
    if (o && p && !p.fini && p.index > 0) o.fin(p.score);
    o = null; p = null;
  });
}

export function ouvrirMarche(opts: OptionsMarche): void {
  o = opts;
  p = new PartieMarche();
  brancher();
  const c = $<HTMLInputElement>('#marche-curseur');
  c.min = '0'; c.max = String(MARCHE.max * 2);
  poser(Math.round((MARCHE.min + MARCHE.max) / 2));
  $<HTMLButtonElement>('#marche-fermer').hidden = true;
  const fond = url('decor/marche.webp');
  $('#marche-tas').style.backgroundImage = fond ? `url("${fond}")` : '';
  $<HTMLDialogElement>('#dlg-marche').showModal();
  montrerLot();
}
