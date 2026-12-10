/* MSCM
@id     patator.ui.jeux2
@do     afficher_les_mini_jeux_tri_memoire_pesee
@role   interface
@layer  presentation
@human  ECR des mini-jeux MJ-06 Tri express, MJ-07 Mémoire du potager, MJ-08 Pesée (T284, GDD §27) dans #dlg-mj2, en DOM (boutons, clavier). Logique dans logique/jeux2.ts.
*/
import { JEUX2, type Mj2Id } from '../donnees/vague5';
import type { Textes } from '../donnees/lang-fr';
import { manchePesee, PartieMemoire, PartieTri, precisionPesee, type Manche } from '../logique/jeux2';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const LEGUMES = ['🥔', '🥕', '🌽', '🍅', '🧅', '🥬'];

export interface OptionsJeux2 {
  T: () => Textes;
  alea?: () => number;
  /** fin de partie (score 0..1) : applique la récompense et renvoie le message à afficher */
  fin: (id: Mj2Id, score: number) => string;
  son: (s: 'clic' | 'bon' | 'rate') => void;
}

let minuteries: number[] = [];
const plus_tard = (f: () => void, ms: number) => { minuteries.push(window.setTimeout(f, ms)); };
const arreter = () => { minuteries.forEach(clearTimeout); minuteries = []; };
let finie = false;

function bouton(txt: string, cl = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = txt;
  if (cl) b.className = cl;
  return b;
}

function terminer(id: Mj2Id, o: OptionsJeux2, score: number): void {
  if (finie) return;
  finie = true;
  arreter();
  $('#mj2-zone').querySelectorAll('button').forEach((b) => { (b as HTMLButtonElement).disabled = true; });
  $('#mj2-retour').textContent = o.fin(id, score);
}

function tri(o: OptionsJeux2): void {
  const T = o.T();
  const p = new PartieTri(o.alea ?? Math.random);
  const zone = $('#mj2-zone');
  const lot = document.createElement('div');
  lot.className = 'mj2-lot';
  lot.setAttribute('aria-live', 'polite');
  const compte = document.createElement('p');
  const garder = bouton(`✔ ${T.triGarder}`, 'gros');
  const jeter = bouton(`✖ ${T.triJeter}`, 'gros secondaire');
  const ligne = document.createElement('div');
  ligne.className = 'ligne';
  ligne.append(garder, jeter);
  zone.replaceChildren(lot, compte, ligne);
  let n = 0;
  const suivant = () => {
    if (p.finie) return terminer('MJ-06', o, p.score);
    const saine = p.courante!;
    lot.textContent = '🥔';
    lot.classList.toggle('abimee', !saine);
    // T286 : repère de forme (pas seulement la couleur) en mode daltonien
    lot.dataset.marque = saine ? '' : '✖';
    lot.setAttribute('aria-label', saine ? T.triSaine : T.triAbimee);
    compte.textContent = T.triCompte.replace('{i}', String(p.i + 1)).replace('{n}', String(p.lots.length)).replace('{b}', String(p.bons));
    const k = ++n;
    plus_tard(() => { if (k === n && !finie) { o.son('rate'); p.repondre(null); suivant(); } }, JEUX2.triLotMs);
  };
  const repondre = (g: boolean) => {
    if (finie || p.finie) return;
    o.son(p.repondre(g) ? 'bon' : 'rate');
    suivant();
  };
  garder.addEventListener('click', () => repondre(true));
  jeter.addEventListener('click', () => repondre(false));
  suivant();
  garder.focus();
}

function memoire(o: OptionsJeux2): void {
  const T = o.T();
  const p = new PartieMemoire(o.alea ?? Math.random);
  const zone = $('#mj2-zone');
  const grille = document.createElement('div');
  grille.className = 'mj2-grille';
  const info = document.createElement('p');
  zone.replaceChildren(grille, info);
  const fin = Date.now() + JEUX2.memoireMs;
  const cartes = p.cartes.map((_, k) => {
    const b = bouton('?', 'mj2-carte');
    b.dataset.k = String(k);
    grille.append(b);
    return b;
  });
  const rendre = () => {
    cartes.forEach((b, k) => {
      const visible = p.ouvertes.includes(k) || p.trouvees.has(p.cartes[k]);
      b.textContent = visible ? LEGUMES[p.cartes[k]] : '?';
      b.setAttribute('aria-label', visible ? T.memoireCarte.replace('{v}', LEGUMES[p.cartes[k]]) : T.memoireCachee.replace('{k}', String(k + 1)));
      b.classList.toggle('trouvee', p.trouvees.has(p.cartes[k]));
    });
    info.textContent = T.memoireInfo.replace('{p}', String(p.trouvees.size)).replace('{n}', String(p.cartes.length / 2))
      .replace('{s}', String(Math.max(0, Math.ceil((fin - Date.now()) / 1000))));
  };
  grille.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-k]');
    if (!b || finie) return;
    const r = p.retourner(Number(b.dataset.k));
    if (r === 'ignore') return;
    o.son(r === 'paire' ? 'bon' : r === 'rate' ? 'rate' : 'clic');
    if (r === 'rate') plus_tard(() => { p.refermer(); rendre(); }, 700);
    rendre();
    if (p.finie) terminer('MJ-07', o, 1);
  });
  const tic = () => {
    if (finie) return;
    if (Date.now() >= fin) return terminer('MJ-07', o, p.score);
    rendre();
    plus_tard(tic, 500);
  };
  tic();
  cartes[0].focus();
}

function pesee(o: OptionsJeux2): void {
  const T = o.T();
  const alea = o.alea ?? Math.random;
  const zone = $('#mj2-zone');
  let manche = 0;
  let total = 0;
  const jouer = () => {
    const m: Manche = manchePesee(alea);
    const choix = new Set<number>();
    const cible = document.createElement('p');
    cible.className = 'mj2-cible';
    cible.textContent = T.peseeCible.replace('{m}', String(manche + 1)).replace('{n}', String(JEUX2.peseeManches)).replace('{c}', String(m.cible));
    const somme = document.createElement('p');
    const lots = document.createElement('div');
    lots.className = 'mj2-poids';
    const maj = () => { somme.textContent = T.peseeSomme.replace('{s}', String([...choix].reduce((s, k) => s + m.poids[k], 0))); };
    m.poids.forEach((g, k) => {
      const b = bouton(`🥔 ${g} g`);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        if (choix.has(k)) choix.delete(k); else choix.add(k);
        b.setAttribute('aria-pressed', String(choix.has(k)));
        o.son('clic');
        maj();
      });
      lots.append(b);
    });
    const peser = bouton(`⚖ ${T.peseePeser}`, 'gros');
    peser.addEventListener('click', () => {
      const pr = precisionPesee(m, [...choix]);
      total += pr;
      o.son(pr >= 0.95 ? 'bon' : 'rate');
      manche++;
      if (manche >= JEUX2.peseeManches) return terminer('MJ-08', o, total / JEUX2.peseeManches);
      $('#mj2-retour').textContent = T.peseeManche.replace('{p}', String(Math.round(pr * 100)));
      jouer();
    });
    zone.replaceChildren(cible, lots, somme, peser);
    maj();
    (lots.firstElementChild as HTMLButtonElement).focus();
  };
  jouer();
}

let branche = false;
export function ouvrirJeu2(id: Mj2Id, o: OptionsJeux2): void {
  const T = o.T();
  arreter();
  finie = false;
  $('#mj2-titre').textContent = T.MJ2[id][0];
  $('#mj2-consigne').textContent = T.MJ2[id][1];
  $('#mj2-retour').textContent = '';
  const dlg = $<HTMLDialogElement>('#dlg-mj2');
  if (!branche) {
    branche = true;
    dlg.addEventListener('close', () => { arreter(); finie = true; });
  }
  dlg.showModal();
  if (id === 'MJ-06') tri(o);
  else if (id === 'MJ-07') memoire(o);
  else pesee(o);
}
