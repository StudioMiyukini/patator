/* MSCM
@id     patator.ui.album
@do     afficher_l_album_des_varietes
@role   interface
@layer  presentation
@human  ECR-13 « Album des variétés » (GDD §22.2) : 4 pages de 6 (hybrides puis rares), variétés connues en image, inconnues en « ? », bonus par page. Logique dans logique/album.ts.
*/
import { ALBUM, HYBRIDES, RARES, VARIETES2, type BaseId, type HybrideId, type RareId, type Var2Id } from '../donnees/contenu';
import type { Textes } from '../donnees/lang-fr';
import type { Etat } from '../logique/economie';
import { multAlbum, pagesAlbum } from '../logique/album';
import { url } from './ressources';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

function img(chemin: string): HTMLElement | null {
  const u = url(chemin);
  if (!u) return null;
  const i = document.createElement('img');
  i.src = u; i.alt = ''; i.width = 32; i.height = 32;
  return i;
}

function vignette(v: string, connue: boolean, T: Textes): HTMLLIElement {
  const li = document.createElement('li');
  li.className = connue ? 'connu' : 'inconnu';
  const rare = (RARES as readonly string[]).includes(v);
  const fig = document.createElement('span');
  fig.className = 'album-fig';
  if (!connue) fig.textContent = '?';
  else if (v in VARIETES2) fig.append(img(`sprites/varietes/${v.toLowerCase()}.png`) ?? document.createTextNode('✦'));
  else if (rare) fig.append(img(`sprites/varietes/${v}.png`) ?? document.createTextNode('★'));
  else for (const b of HYBRIDES[v as HybrideId] as readonly BaseId[]) fig.append(img(`sprites/varietes/${b}.png`) ?? document.createTextNode('•'));
  const nom = document.createElement('span');
  nom.textContent = connue ? (rare ? T.RARES[v as RareId] : v in VARIETES2 ? T.VARIETES2[v as Var2Id] : T.HYBRIDES[v as HybrideId]) : '???';
  li.append(fig, nom);
  return li;
}

export function ouvrirAlbum(e: Etat, T: Textes): void {
  const k = new Set<string>([...e.varietes, ...e.varietes2, ...e.rares]);
  const pages = ALBUM.pages.map((p, i) => {
    const sec = document.createElement('section');
    sec.className = 'album-page';
    const n = p.filter((v) => k.has(v)).length;
    const h = document.createElement('h3');
    h.textContent = T.albumPage.replace('{p}', String(i + 1)).replace('{n}', String(n)) + (n === p.length ? ` · ${T.albumPageBonus}` : '');
    const ul = document.createElement('ul');
    ul.className = 'album-grille';
    ul.append(...p.map((v) => vignette(v, k.has(v), T)));
    sec.append(h, ul);
    return sec;
  });
  $('#album-pages').replaceChildren(...pages);
  $('#album-total').textContent = T.albumTotal.replace('{n}', String(k.size)).replace('{t}', String(ALBUM.pages.flat().length)).replace('{p}', String(pagesAlbum(e)))
    .replace('{b}', String(Math.round((multAlbum(e) - 1) * 100)));
  const dlg = $<HTMLDialogElement>('#dlg-album');
  dlg.showModal();
  // showModal donne le focus au seul bouton (Fermer, en bas) et fait défiler : on revient en haut sur le titre (revue T245)
  const titre = dlg.querySelector<HTMLElement>('h2');
  titre?.setAttribute('tabindex', '-1');
  titre?.focus({ preventScroll: true });
  dlg.scrollTop = 0;
}
