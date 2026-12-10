// Contrôle des données de assets/contenu-v3/ (T247). Usage : node tests/controle-contenu.cjs  (code de sortie ≠ 0 si KO)
const fs = require('fs'); const path = require('path');
const RACINE = path.join(__dirname, '..');
const DIR = path.join(RACINE, 'assets', 'contenu-v3');
const PREFIXE = { 'equipements.json': 'EQP', 'pnj.json': 'PNJ', 'quetes.json': 'QUE', 'succes.json': 'SUC', 'varietes-rares.json': 'RARE' };
const CHAMPS = { 'equipements.json': ['nom', 'description'], 'pnj.json': ['nom', 'role', 'bonjour'], 'quetes.json': ['objectif', 'demande', 'merci'], 'succes.json': ['nom', 'description'], 'varietes-rares.json': ['nom', 'description'] };
const MAXLEN = { nom: 40, role: 40, bonjour: 140, description: 140, objectif: 80, merci: 200, ligne: 160 };
// mesures comprises par le moteur : lues dans mesureSucces (src/donnees/contenu.ts) + producteurs OBJ-NN (T251)
const SRC = fs.readFileSync(path.join(RACINE, 'src', 'donnees', 'contenu.ts'), 'utf8');
const corps = SRC.slice(SRC.indexOf('export function mesureSucces'), SRC.indexOf('export function mesureSucces') + 2000);
const MESURES = new Set([...corps.matchAll(/case '([^']+)'/g)].map((m) => m[1]).concat((SRC.match(/'OBJ-\d\d'(?=: |, base)/g) || []).map((x) => x.slice(1, -1))));
const R = []; let ko = 0;
const ok = (n, c, d = '') => { if (!c) ko++; R.push((c ? 'OK ' : 'KO ') + n + (d ? ' — ' + d : '')); };
const D = {};
for (const f of Object.keys(PREFIXE)) {
  try { D[f] = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { ok(f + ' lisible', false, e.message); D[f] = []; continue; }
  ok(f + ' est un tableau non vide', Array.isArray(D[f]) && D[f].length > 0, `${D[f].length} entrées`);
}
const tousIds = [];
for (const [f, liste] of Object.entries(D)) {
  const ids = liste.map((x) => x.id);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  ok(`${f} ids uniques`, dup.length === 0, dup.join(','));
  ok(`${f} ids au format ${PREFIXE[f]}-NN`, ids.every((i) => new RegExp('^' + PREFIXE[f] + '-\\d{2,3}$').test(i)), ids.filter((i) => !new RegExp('^' + PREFIXE[f] + '-\\d{2,3}$').test(i)).join(','));
  tousIds.push(...ids);
  const pb = [];
  for (const x of liste) for (const lang of ['fr', 'en']) for (const ch of CHAMPS[f]) {
    const v = x[lang] && x[lang][ch];
    const lignes = Array.isArray(v) ? v : [v];
    if (v === undefined || v === null || lignes.length === 0) { pb.push(`${x.id}.${lang}.${ch} absent`); continue; }
    for (const l of lignes) {
      if (typeof l !== 'string' || !l.trim()) pb.push(`${x.id}.${lang}.${ch} vide`);
      else if (l.length > (Array.isArray(v) ? MAXLEN.ligne : MAXLEN[ch] ?? 140)) pb.push(`${x.id}.${lang}.${ch} trop long (${l.length})`);
    }
  }
  ok(`${f} textes FR+EN présents et ≤ longueur max`, pb.length === 0, pb.slice(0, 5).join(' | ') + (pb.length > 5 ? ` (+${pb.length - 5})` : ''));
  const meme = liste.filter((x) => x.fr && x.en && CHAMPS[f].some((ch) => typeof x.fr[ch] === 'string' && x.fr[ch] === x.en[ch] && x.fr[ch].length > 25)).map((x) => x.id);
  ok(`${f} EN réellement traduit (≠ FR sur les textes longs)`, meme.length === 0, meme.join(','));
}
ok('ids uniques tous fichiers confondus', new Set(tousIds).size === tousIds.length);
// références croisées et récompenses plausibles
const eqp = new Set(D['equipements.json'].map((x) => x.id)); const que = new Set(D['quetes.json'].map((x) => x.id));
const pnjCles = new Set(D['pnj.json'].map((x) => x.condition && x.condition.cle));
const rq = D['quetes.json'].map((q) => {
  const p = [];
  if (!pnjCles.has(q.condition.pnj)) p.push(q.id + ' PNJ inconnu ' + q.condition.pnj);
  if (!MESURES.has(q.condition.mesure)) p.push(q.id + ' mesure inconnue ' + q.condition.mesure);
  if (!(Number.isFinite(q.condition.cible) && q.condition.cible > 0)) p.push(q.id + ' cible invalide');
  const r = q.recompense || {};
  if (r.eqp && !eqp.has(r.eqp)) p.push(q.id + ' équipement inconnu ' + r.eqp);
  if (r.secondesPPS !== undefined && !(r.secondesPPS > 0 && r.secondesPPS <= 3600)) p.push(q.id + ' secondesPPS implausible ' + r.secondesPPS);
  if (r.graines !== undefined && !(Number.isInteger(r.graines) && r.graines > 0 && r.graines <= 20)) p.push(q.id + ' graines implausibles ' + r.graines);
  if (!Object.keys(r).length) p.push(q.id + ' sans récompense');
  return p;
}).flat();
ok('quêtes : PNJ, mesure, cible, récompenses plausibles', rq.length === 0, rq.join(' | '));
const re = D['equipements.json'].map((x) => (!x.condition || !que.has(x.condition.quete) ? x.id + ' quête inconnue ' + (x.condition && x.condition.quete) : null)).filter(Boolean);
ok('équipements : quête source existe', re.length === 0, re.join(' | '));
const eqSansSource = [...eqp].filter((id) => !D['quetes.json'].some((q) => q.recompense && q.recompense.eqp === id));
ok('équipements : obtenables (donnés par une quête)', eqSansSource.length === 0, eqSansSource.join(','));
const rs = D['succes.json'].map((s) => (!MESURES.has(s.condition.mesure) ? s.id + ' mesure inconnue ' + s.condition.mesure : !(s.condition.cible > 0) ? s.id + ' cible invalide' : null)).filter(Boolean);
ok('succès : mesure connue, cible > 0', rs.length === 0, rs.join(' | '));
// fichiers images référencés
const refs = [];
for (const x of D['equipements.json']) for (const k of ['icone', 'calque']) x.recompense && x.recompense[k] && refs.push(x.recompense[k]);
for (const x of D['varietes-rares.json']) x.recompense && x.recompense.sprite && refs.push(x.recompense.sprite);
for (const x of D['succes.json']) x.recompense && x.recompense.icone && refs.push(x.recompense.icone);
const manque = refs.filter((r) => ![path.join(RACINE, 'assets', r), path.join(RACINE, 'public', r), path.join(RACINE, 'assets', 'v3', r)].some((c) => fs.existsSync(c)));
ok('images référencées présentes', manque.length === 0, `${manque.length}/${refs.length} manquantes ${manque.slice(0, 3).join(',')}`);
// cohérence quête : seuils croissants par PNJ n'est pas exigé ; jalons de prestige plausibles
console.log(R.join('\n')); console.log(ko ? `\n${ko} KO` : '\ntout OK'); process.exit(ko ? 1 : 0);
