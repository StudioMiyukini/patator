// Simulation indicative du lead : joueur qui achète aussi les améliorations et touche Gaston (GDD §5).
import { it } from 'vitest';
import { acheter, acheterAmelioration, ameliorationsVisibles, cliquer, etatInitial, tick, toucherGaston, verifierSucces } from '../src/logique/economie';
import { PRODUCTEURS } from '../src/donnees/contenu';

function simule(cps: number, gaston: boolean) {
  const e = etatInitial(0, () => 0.5);
  const premier: Record<string, number> = {};
  let acc = 0;
  for (let t = 0; t < 3600; t += 0.1) {
    acc += cps / 10;
    while (acc >= 1) { cliquer(e); acc--; }
    tick(e, 0.1, () => 0.5);
    if (gaston && e.gaston.visible) toucherGaston(e, () => 0.5);
    verifierSucces(e);
    for (const a of ameliorationsVisibles(e)) acheterAmelioration(e, a.id);
    for (const p of [...PRODUCTEURS].reverse()) if (acheter(e, p.id, 1) > 0 && !premier[p.id]) premier[p.id] = Math.round(t);
  }
  return premier;
}
it('courbe avec UPG (+ Gaston)', () => {
  for (const cps of [1, 3]) console.log('cps', cps, 'upg', JSON.stringify(simule(cps, false)), 'upg+gaston', JSON.stringify(simule(cps, true)));
});
it('balayage multiplicateur de production', () => {
  const base = PRODUCTEURS.map((p) => p.prod);
  for (const m of [1, 1.5, 2, 3]) {
    PRODUCTEURS.forEach((p, i) => (p.prod = base[i] * m));
    console.log('m', m, 'c1', JSON.stringify(simule(1, false)), 'c3', JSON.stringify(simule(3, false)), 'c3g', JSON.stringify(simule(3, true)));
  }
  PRODUCTEURS.forEach((p, i) => (p.prod = base[i]));
});
