/* MSCM
@id     patator.logique.format
@do     formater_nombres
@role   utilitaire
@layer  domaine
@human  Affichage des nombres (GDD §4) : 1 234 → 1,23 k → 1,23 M → 1,23 B → 1,23e12.
*/
import type { Langue } from './economie';

const SUFFIXES = ['', ' k', ' M', ' B'];

export function formater(n: number, langue: Langue = 'fr', decimales = 0): string {
  const virgule = langue === 'fr' ? ',' : '.';
  const millier = langue === 'fr' ? ' ' : ',';
  if (!Number.isFinite(n)) return '∞';
  if (n < 1000) {
    const v = decimales > 0 && n < 100 && n % 1 !== 0 ? n.toFixed(1) : String(Math.floor(n));
    return v.replace('.', virgule);
  }
  if (n < 1e4) return String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/, millier);
  const ex = Math.floor(Math.log10(n) / 3);
  if (ex < SUFFIXES.length) {
    const v = Math.floor((n / 1000 ** ex) * 100) / 100;
    return v.toFixed(2).replace('.', virgule) + SUFFIXES[ex];
  }
  const e = Math.floor(Math.log10(n));
  return (Math.floor((n / 10 ** e) * 100) / 100).toFixed(2).replace('.', virgule) + 'e' + e;
}
