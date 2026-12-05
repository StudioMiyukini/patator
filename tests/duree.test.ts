// T256 : durée totale simulée (3 profils) : 1er prestige, 3 saisons, 15 quêtes, nuits, mini-jeux. Ajoute une section à EQUILIBRAGE.md.
import { it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { etatInitial, cliquer, acheter, acheterAmelioration, ameliorationsVisibles, tick, pps, verifierSucces, nouvelleSaison, grainesGagnables,
  mjDisponible, appliquerCulture, eclairDisponible, appliquerEclair, marcheDisponible, appliquerMarche, mildiouDisponible, appliquerMildiou, appliquerNuit, nuitDisponible } from '../src/logique/economie';
import { PRODUCTEURS, BASES, MJ, ECLAIR, MILDIOU, MARCHE, PRESTIGE } from '../src/donnees/contenu';
import { QUETES } from '../src/donnees/quetes';
import { EMPLACEMENTS, type TourId } from '../src/donnees/nuit';
import { croiser, hybrideDe } from '../src/logique/croisement';
import { rendre, rendables } from '../src/logique/quetes';
import { coursPuree, livrerContrat, majContrat, vendrePuree } from '../src/logique/puree';
import { finAtteinte, ppsBase } from '../src/logique/economie';
import { monterTalent, remiseDefense } from '../src/logique/rpg';
import { coutTour, ameliorerTour, defenseDe, finirNuit, nouvelleNuit, poserTour, tickNuit } from '../src/logique/nuit';
import { SCORE_MAX } from '../src/logique/minijeu';

// skill 0..1 = qualité aux mini-jeux ; nuitS = intervalle entre nuits ; part = fraction de la bourse investie en défense
const PROFILS = [
  { nom: 'débutant', cps: 1, achatS: 60, actif: 0.5, skill: 0.4, nuitS: 480, part: 1, lag: 120 },
  { nom: 'moyen', cps: 3, achatS: 20, actif: 0.8, skill: 0.7, nuitS: 480, part: 1, lag: 40 },
  { nom: 'expert', cps: 6, achatS: 5, actif: 1, skill: 0.95, nuitS: 480, part: 1, lag: 5 },
];
const MIX: TourId[] = ['poule', 'arroseur', 'epouvantail', 'piege', 'poule', 'epouvantail', 'piege', 'arroseur'];
const BASES_L = [...BASES];
const PAIRES: [typeof BASES[number], typeof BASES[number]][] = [];
for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) PAIRES.push([BASES_L[i], BASES_L[j]]);

// défense raisonnable finançable : 8 tours niveau 1 pour la PPS courante, avec la part de bourse du profil
const pretNuit = (e: ReturnType<typeof etatInitial>, part: number) => e.patates * part >= MIX.reduce((s, id) => s + coutTour(id, pps(e), remiseDefense(e)), 0);
function jouer(p: typeof PROFILS[number]) {
  const e = etatInitial(0, () => 0.5);
  const ev: Record<string, number> = {}; const marque = (k: string) => { if (ev[k] === undefined) ev[k] = Math.round(e.temps / 6) / 10; };
  let acc = 0; let derAchat = 0; let derNuit = 0; let nuitsJouees = 0; let nuitsPerdues = 0; let dispo = 0; const dt = 0.5;
  const avancer = (d: number, clic: boolean) => { if (clic) { acc += (p.cps * d) * p.actif; while (acc >= 1) { cliquer(e); acc--; } } tick(e, d, () => 0.99); verifierSucces(e); };
  while (e.temps < 6 * 3600) {
    avancer(dt, true);
    const t = e.temps;
    // mini-jeux (rejoués avec un retard lag après la recharge)
    if (t - dispo >= p.lag) {
      dispo = t;
      if (mjDisponible(e)) appliquerCulture(e, SCORE_MAX * p.skill);
      if (eclairDisponible(e)) appliquerEclair(e, ECLAIR.diviseur * ECLAIR.multMax * p.skill);
      if (mildiouDisponible(e)) appliquerMildiou(e, MILDIOU.scoreRef * p.skill);
      if (marcheDisponible(e)) appliquerMarche(e, Math.round(MARCHE.lots * p.skill));
      for (const [a, b] of PAIRES) { if (!hybrideDe(a, b)) continue; const r = croiser(e, a, b); if (r.r === 'nouveau' || r.r === 'sterile') break; }
    }
    // achats
    const epargne = e.objets['OBJ-03'] >= 1 && t - derNuit >= p.nuitS - 120 && !pretNuit(e, p.part); // le joueur met de côté avant la nuit
    if (t - derAchat >= p.achatS && !epargne) {
      derAchat = t;
      for (const u of ameliorationsVisibles(e)) acheterAmelioration(e, u.id);
      for (const o of [...PRODUCTEURS].reverse()) acheter(e, o.id, 1);
    }
    // T269 contrats : livrer dès que possible, vendre le surplus quand le cours est haut
    majContrat(e);
    livrerContrat(e, ppsBase(e));
    if (coursPuree(t) >= 1.2) vendrePuree(e, e.puree - (e.contrat?.qte ?? 0));
    if (e.contrats >= 1) marque(`contrat ${e.contrats}`);
    // quêtes et talents
    for (const pn of rendables(e)) { const r = rendre(e, pn); if (r) marque(r.quete.id); }
    for (const tl of ['TAL-02', 'TAL-01', 'TAL-03'] as const) while (monterTalent(e, tl)) { /* tout dépenser */ }
    // nuit
    if (e.objets['OBJ-03'] >= 1 && nuitDisponible(e) && t - derNuit >= p.nuitS && pretNuit(e, p.part)) {
      derNuit = t;
      const nuit = nouvelleNuit(e.nuits + 1, pps(e), e.defense, remiseDefense(e));
      const b = { patates: e.patates * p.part };
      const avant = b.patates;
      for (let i = 0; i < EMPLACEMENTS.length; i++) poserTour(nuit, b, i, MIX[i]);
      for (let k = 0; k < 3; k++) for (let i = 0; i < EMPLACEMENTS.length; i++) ameliorerTour(nuit, b, i);
      e.patates -= avant - b.patates;
      e.defense = defenseDe(nuit);
      const t0 = e.temps; let s = 0;
      while (!nuit.finie && s < 900) { tickNuit(nuit, 0.5); avancer(0.5, false); s += 0.5; }
      const bilan = finirNuit(nuit, pps(e) * (e.temps - t0), pps(e));
      appliquerNuit(e, bilan, () => 0.5);
      marque('nuit' + (nuitsJouees + 1) + (bilan.victoire ? 'W' : 'L')); nuitsJouees++; if (!bilan.victoire) nuitsPerdues++;
      continue;
    }
    // prestige : à chaque fois que ≥ 1 graine, jusqu'à 3 saisons
    if (e.cumul >= PRESTIGE.seuil) marque('1M cumul (min)');
    if (e.saisonsJouees < 3 && grainesGagnables(e) >= 1) { nouvelleSaison(e); marque(`prestige ${e.saisonsJouees} (min)`); }
    if (e.varietes.length >= 12) marque('12 variétés'); if (e.nuits >= 5) marque('5 nuits gagnées');
    if (e.quetes.length >= 5) marque('5 quêtes');
    if (e.quetes.length >= 10) marque('10 quêtes');
    if (e.quetes.length >= 15) marque('15 quêtes');
    if (finAtteinte(e)) { marque('FIN V1 (min)'); break; }
  }
  ev['fin simulée (min)'] = Math.round(e.temps / 6) / 10;
  return { ev, quetes: e.quetes.length, saisons: e.saisonsJouees, nuits: `${nuitsJouees - nuitsPerdues}/${nuitsJouees} gagnées`, varietes: e.varietes.length, graines: e.graines, gg: grainesGagnables(e), cumul: e.cumul, pps: Math.round(pps(e)) };
}
it('durée totale (T256)', () => {
  const lignes = ['', '## Durée totale simulée (T256) — bot, 3 profils, mini-jeux + nuits + croisements + quêtes + talents', '', 'Fin = 15 quêtes rendues (3 saisons, 12 variétés, niveau 10, 5 nuits). Plafond de simulation 6 h.', ''];
  for (const p of PROFILS) {
    const r = jouer(p);
    lignes.push(`- **${p.nom}** : ${JSON.stringify(r.ev)} ; quêtes ${r.quetes}/15, saisons ${r.saisons}, nuits ${r.nuits}, variétés ${r.varietes}, PPS final ${r.pps}, graines ${r.graines} (+${r.gg} gagnables, cumul ${r.cumul.toExponential(1)})`);
  }
  lignes.push('', 'Lecture (rév. recharge de nuit 8 min) : bot "idéal" qui lance chaque nuit dès qu\'elle est finançable (bourse entière) : fin 40-56 min. Planchers : 12 croisements × 180 s ≈ 36 min ; 3 nuits gagnées ≥ 1re nuit + 16 min. Avec une bourse partielle (60 %) ou des nuits espacées de 10 min, 44-164 min : très variable (coût des tours indexé sur la PPS du moment, bonus temporaires inclus). Un joueur humain moyen est plus lent que le bot (hésitation, mini-jeux ratés, pas de saisons optimales) : le 120 min humain n\'est pas atteignable par simulation, à valider en playtest réel.');
  const base = readFileSync('EQUILIBRAGE.md', 'utf8').split('\n## Durée totale simulée')[0].trimEnd();
  writeFileSync('EQUILIBRAGE.md', base + '\n' + lignes.join('\n') + '\n');
  console.log(lignes.join('\n'));
}, 120000);
