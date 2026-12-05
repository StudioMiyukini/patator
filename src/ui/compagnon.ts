/**
@id patator.ui.compagnon
@do Dessin SVG du compagnon Pépin (corps patate, feuilles selon le stade, accessoire selon le caractère), reconstruit seulement quand stade ou caractère change (T298, GDD §33.1).
@role ui
@layer présentation
@human Aucun innerHTML (CSP) : éléments SVG créés un à un ; l'animation de respiration est sur le <svg>, pas sur le bouton.
*/
import type { StadeCompagnon, TraitCompagnon } from '../logique/compagnon';

const NS = 'http://www.w3.org/2000/svg';
function el(nom: string, attrs: Record<string, string | number>): SVGElement {
  const x = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, String(v));
  return x;
}

/** feuilles de la pousse : 1, 2 ou 3 selon le stade */
const FEUILLES: Record<StadeCompagnon, [number, number, number][]> = {
  1: [[16, 7, 0]],
  2: [[13, 7, -30], [19, 7, 30]],
  3: [[11, 8, -45], [16, 5, 0], [21, 8, 45]],
};

export function dessinCompagnon(stade: StadeCompagnon, trait: TraitCompagnon): SVGSVGElement {
  const svg = el('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true', class: `cmp-svg cmp-s${stade}` }) as SVGSVGElement;
  svg.append(el('line', { x1: 16, y1: 12, x2: 16, y2: 7, stroke: '#3e7a2c', 'stroke-width': 1.5 }));
  for (const [x, y, r] of FEUILLES[stade]) svg.append(el('ellipse', { cx: x, cy: y, rx: 3, ry: 1.6, fill: '#5fae3c', stroke: '#2f5e20', 'stroke-width': .6, transform: `rotate(${r} ${x} ${y})` }));
  if (stade === 3) svg.append(el('circle', { cx: 16, cy: 4, r: 1.6, fill: '#ffd84a', stroke: '#b98a12', 'stroke-width': .5 }));
  svg.append(el('ellipse', { cx: 16, cy: 21, rx: 10, ry: 9, fill: '#c9944f', stroke: '#6b4520', 'stroke-width': 1.2 }));
  for (const [x, y] of [[11, 25], [21, 18], [19, 26]]) svg.append(el('circle', { cx: x, cy: y, r: .9, fill: '#8a5a2b' }));
  for (const x of [12.5, 19.5]) {
    svg.append(el('circle', { cx: x, cy: 20, r: 1.8, fill: '#fff' }));
    svg.append(el('circle', { cx: x + .4, cy: 20.3, r: 1, fill: '#2a1a0c' }));
  }
  svg.append(el('path', { d: 'M13 24 Q16 26.5 19 24', fill: 'none', stroke: '#4a2c12', 'stroke-width': 1, 'stroke-linecap': 'round' }));
  if (trait === 'jardinier') svg.append(el('path', { d: 'M5 14 L27 14 L22 11 L10 11 Z', fill: '#e8c862', stroke: '#8a6a1e', 'stroke-width': .8 }));
  else if (trait === 'cliqueur') svg.append(el('rect', { x: 6.5, y: 15, width: 19, height: 2.2, rx: 1, fill: '#d23b2f' }));
  else svg.append(el('path', { d: 'M7 16 Q16 6 25 16 Z', fill: '#8d99a6', stroke: '#4b5560', 'stroke-width': .8 }));
  return svg;
}
