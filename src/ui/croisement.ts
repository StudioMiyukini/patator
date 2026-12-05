/* MSCM
@id     patator.ui.croisement
@do     afficher_le_croisement_de_varietes
@role   interface
@layer  presentation
@human  ECR-09 (GDD §21.2, MJ-04) : choix de 2 variétés de base, essai de croisement, collection des 12 hybrides ; T275 (GDD §25) : hybrides connus choisissables (2e génération), collection VAR-01..08. Logique dans logique/croisement.ts.
*/
import { BASES, HYBRIDES, VARIETES2, type BaseId, type HybrideId, type Var2Id } from '../donnees/contenu';
import type { Textes } from '../donnees/lang-fr';
import { croisementPret, croiser, gen2Debloquee, HYBRIDE_IDS, multVarietes, VAR2_IDS, type EtatCroisement, type Parent } from '../logique/croisement';
import { url } from './ressources';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

export interface OptionsCroisement {
  e: EtatCroisement;
  T: () => Textes;
  /** après un essai : son et sauvegarde selon le résultat */
  resultat: (nouveau: boolean) => void;
}

/** image d'une variété de base (repli : pastille de texte) */
function vignette(b: BaseId, T: Textes): HTMLElement {
  const u = url(`sprites/varietes/${b}.png`);
  if (u) {
    const img = document.createElement('img');
    img.src = u; img.alt = ''; img.width = 32; img.height = 32;
    img.className = 'crois-img';
    return img;
  }
  const s = document.createElement('span');
  s.className = 'crois-img crois-repli';
  s.textContent = T.BASES[b].slice(0, 2);
  return s;
}

/** image d'un parent ou d'une variété : base (1 image), hybride (ses 2 bases), 2e génération (son icône) */
function figure(v: Parent | Var2Id, T: Textes): HTMLElement {
  if ((BASES as readonly string[]).includes(v)) return vignette(v as BaseId, T);
  const f = document.createElement('span');
  f.className = 'crois-duo';
  if (v in VARIETES2) {
    const u = url(`sprites/varietes/${v.toLowerCase()}.png`);
    if (u) {
      const img = document.createElement('img');
      img.src = u; img.alt = ''; img.width = 32; img.height = 32; img.className = 'crois-img';
      f.append(img);
    } else f.textContent = '✦';
  } else f.append(...HYBRIDES[v as HybrideId].map((b) => vignette(b, T)));
  return f;
}
const nomDe = (v: Parent | Var2Id, T: Textes): string =>
  (BASES as readonly string[]).includes(v) ? T.BASES[v as BaseId] : v in VARIETES2 ? T.VARIETES2[v as Var2Id] : T.HYBRIDES[v as HybrideId];

const duree = (s: number) => (s >= 60 ? `${Math.ceil(s / 60)} min` : `${Math.ceil(s)} s`);

let o: OptionsCroisement | null = null;
let choix: Parent[] = [];
let minuterie = 0;

function rendre(): void {
  if (!o) return;
  const T = o.T();
  const e = o.e;
  for (const [id, b] of [['#crois-a', choix[0]], ['#crois-b', choix[1]]] as const) {
    const slot = $(id);
    slot.replaceChildren(...(b ? [figure(b, T)] : []));
    slot.setAttribute('aria-label', b ? nomDe(b, T) : '—');
  }
  const bases = $('#crois-bases');
  const bouton = (b: Parent) => {
    const bt = document.createElement('button');
    bt.dataset.base = b;
    bt.setAttribute('aria-pressed', String(choix.includes(b)));
    bt.append(figure(b, T), nomDe(b, T));
    return bt;
  };
  bases.replaceChildren(...BASES.map(bouton));
  const gen2 = $('#crois-gen2');
  gen2.hidden = !gen2Debloquee(e);
  if (!gen2.hidden) $('#crois-parents2').replaceChildren(...HYBRIDE_IDS.filter((h) => e.varietes.includes(h)).map(bouton));
  majGo();
  const n = e.varietes.length + e.varietes2.length;
  $('#crois-bonus').textContent = T.croisBonus.replace('{n}', String(n)).replace('{m}', String(HYBRIDE_IDS.length + VAR2_IDS.length))
    .replace('{p}', String(Math.round((multVarietes(e) - 1) * 100)));
  const carte = (h: HybrideId | Var2Id) => {
    const li = document.createElement('li');
    const v2 = h in VARIETES2;
    const connu = v2 ? e.varietes2.includes(h as Var2Id) : e.varietes.includes(h as HybrideId);
    li.className = (connu ? 'connu' : 'inconnu') + (v2 ? ' gen2' : '');
    let duo: HTMLElement;
    if (connu) duo = figure(h, T);
    else { duo = document.createElement('span'); duo.className = 'crois-duo'; duo.textContent = v2 ? '✦?' : '?'; }
    const nom = document.createElement('span');
    nom.textContent = connu ? nomDe(h, T) : T.croisInconnue;
    li.append(duo, nom);
    if (connu) {
      const par = v2 ? VARIETES2[h as Var2Id].parents : HYBRIDES[h as HybrideId];
      li.title = `${T.croisParents} : ${par.map((b) => nomDe(b, T)).join(' × ')}` + (v2 ? ` · ${T.croisBonusSyn.replace('{s}', T.SYN[VARIETES2[h as Var2Id].syn][0])}` : '');
    }
    return li;
  };
  $('#crois-hybrides').replaceChildren(...HYBRIDE_IDS.map(carte), ...(gen2Debloquee(e) || e.varietes2.length ? VAR2_IDS.map(carte) : []));
}

/** bouton Croiser seul (rafraîchi chaque seconde sans toucher au reste, pour garder le focus) */
function majGo(): void {
  if (!o) return;
  const T = o.T();
  const pret = croisementPret(o.e);
  const go = $<HTMLButtonElement>('#crois-go');
  go.disabled = !pret || choix.length < 2;
  const txt = pret ? T.croiser : T.croisAttente.replace('{t}', duree(o.e.croisement.prochain - o.e.temps));
  if (go.textContent !== txt) go.textContent = txt;
}

let branche = false;
function brancher(): void {
  if (branche) return;
  branche = true;
  const clic = (zone: string) => (ev: Event) => {
    const bt = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-base]');
    if (!bt) return;
    const b = bt.dataset.base as Parent;
    // une base et un hybride ne se croisent pas : changer de génération repart de zéro
    const memeGen = (x: Parent) => (BASES as readonly string[]).includes(x) === (BASES as readonly string[]).includes(b);
    choix = choix.includes(b) ? choix.filter((x) => x !== b) : [...choix.filter(memeGen).slice(-1), b];
    rendre();
    $<HTMLButtonElement>(`${zone} button[data-base="${b}"]`).focus();
  };
  $('#crois-bases').addEventListener('click', clic('#crois-bases'));
  $('#crois-parents2').addEventListener('click', clic('#crois-parents2'));
  $('#crois-go').addEventListener('click', () => {
    if (!o || choix.length < 2) return;
    const T = o.T();
    const r = croiser(o.e, choix[0], choix[1]);
    const retour = $('#crois-retour');
    if (r.r === 'nouveau') retour.textContent = (r.h in VARIETES2 ? T.croisNouveau2 : T.croisNouveau).replace('{v}', nomDe(r.h, T));
    else if (r.r === 'connu') retour.textContent = T.croisConnu.replace('{v}', nomDe(r.h, T));
    else if (r.r === 'sterile') retour.textContent = T.croisSterile;
    if (r.r === 'nouveau' || r.r === 'sterile') o.resultat(r.r === 'nouveau');
    rendre();
  });
  $('#dlg-croisement').addEventListener('close', () => {
    clearInterval(minuterie);
    o = null;
  });
}

export function ouvrirCroisement(opts: OptionsCroisement): void {
  o = opts;
  choix = [];
  brancher();
  $('#crois-retour').textContent = '';
  const fond = url('decor/croisement.png');
  $('#crois-scene').style.backgroundImage = fond ? `url("${fond}")` : '';
  rendre();
  clearInterval(minuterie);
  minuterie = window.setInterval(majGo, 1000);
  $<HTMLDialogElement>('#dlg-croisement').showModal();
}
