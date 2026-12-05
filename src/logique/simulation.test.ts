import { it, expect } from 'vitest';
import { etatInitial, cliquer, acheter, tick, pps, puissanceClic, verifierSucces } from './economie';
import { PRODUCTEURS } from '../donnees/contenu';

// Joueur débutant : 3 clics/s, achète dès qu'un producteur est abordable (le plus cher d'abord), sans améliorations.
function simule(cps: number, maxS: number) {
  const e = etatInitial(0, () => 0.5);
  const premier: Record<string, number> = {};
  let toutAchete = 0; let acc = 0;
  for (let t = 0; t < maxS; t += 0.1) {
    acc += cps / 10; while (acc >= 1) { cliquer(e); acc--; }
    tick(e, 0.1, () => 0.99);
    verifierSucces(e);
    for (const p of [...PRODUCTEURS].reverse()) {
      if (acheter(e, p.id, 1) > 0 && !premier[p.id]) premier[p.id] = Math.round(t);
    }
    if (!toutAchete && PRODUCTEURS.every((p) => e.objets[p.id] >= 10)) toutAchete = Math.round(t);
  }
  return { premier, toutAchete, pps: pps(e), clic: puissanceClic(e) };
}
it('courbe §5 (indicatif)', () => {
  for (const cps of [1, 3]) console.log('cps', cps, JSON.stringify(simule(cps, 3600)));
  expect(true).toBe(true);
});
