/* MSCM
@id     patator.logique.sauvegarde
@do     serialiser_et_restaurer_etat
@role   persistance
@layer  domaine
@human  Sauvegarde locale (GDD §13, MEC-06) : clé patator.save.v1, migration par v, JSON corrompu mis de côté. Pas de donnée personnelle.
*/
import { rushSur } from './rush';
import { decoSur } from './deco';
import { modsSur } from './mods';
import { histoSur, prestigesSur } from './histo';
import { cliSur } from './clic';
import { autoSur } from './auto';
import { journalSur } from './journal';
import { TAILLES_TEXTE } from './economie';
import { MILDIOU, MJ, SUC_IDS } from '../donnees/contenu';
import { NUIT, TOU_IDS } from '../donnees/nuit';
import { bestiaireSur, titreActif, titreSur } from './collection';
import { mj2Sur, quoSur } from './jeux2';
import { tropheesSurs } from './epilogue';
import { FET_IDS, type FetId } from '../donnees/vague5';
import { niveauDe, pointsDepenses, talentsSurs } from './rpg';
import { maitrisesSures } from './maitrises';
import { CONTRATS, DEF_IDS, EVENEMENTS_FERME, EVT, EVT_IDS, INFINI, PNJ_CONTRATS, VOIE_IDS, type EvtId, type DefId, type PnjContrat, type VoieId } from '../donnees/vague5';
import { varietes2Sures, varietesSures } from './croisement';
import { terroirSur } from './terroir';
import { equipementSur, quetesSures } from './quetes';
import { porteSure } from './equipement';
import { raresSures } from './album';
import { etatInitial, NOUVEAUTES, type Etat } from './economie';

export const CLE = 'patator.save.v1';
export const CLE_CORROMPUE = 'patator.save.corrompue';

export interface Stockage { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function serialiser(e: Etat): string {
  return JSON.stringify(e);
}

const MAX = 1e300;
const nombre = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.min(x, MAX) : d);
const uniques = <T>(xs: T[]) => [...new Set(xs)];
/** nombre dans 0..1, sinon la valeur par défaut */
const unite = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : d);

/** Lit un texte de sauvegarde ; lève une erreur si illisible. Complète les champs manquants (migration douce). */
export function deserialiser(txt: string, maintenant = Date.now()): Etat {
  const brut = JSON.parse(txt) as Partial<Etat>;
  if (!brut || typeof brut !== 'object' || brut.v !== 1) throw new Error('version inconnue');
  const e = etatInitial(maintenant);
  e.t = nombre(brut.t, maintenant);
  e.temps = nombre(brut.temps);
  e.patates = nombre(brut.patates);
  e.cumul = Math.max(nombre(brut.cumul), e.patates);
  e.clics = nombre(brut.clics);
  for (const k of Object.keys(e.objets) as (keyof Etat['objets'])[]) e.objets[k] = Math.floor(nombre(brut.objets?.[k]));
  if (Array.isArray(brut.ameliorations)) e.ameliorations = uniques(brut.ameliorations.filter((x) => /^UPG-0[1-6]$/.test(x)));
  if (Array.isArray(brut.succes)) e.succes = uniques(brut.succes.filter((x: unknown) => SUC_IDS.includes(x as string))) as Etat['succes'];
  if (brut.reglages && typeof brut.reglages === 'object') {
    const r = brut.reglages;
    e.reglages = {
      son: r.son !== false, musique: r.musique !== false, animReduites: r.animReduites === true,
      langue: r.langue === 'en' ? 'en' : 'fr',
      volSon: unite(r.volSon, 0.8), volMusique: unite(r.volMusique, 0.5), secousse: unite(r.secousse, 0.6),
      texte: TAILLES_TEXTE.includes(r.texte) ? r.texte : 1, contraste: r.contraste === true, daltonien: r.daltonien === true, raccourcis: r.raccourcis !== false,
    };
  }
  e.gastons = nombre(brut.gastons);
  e.horsLigne = nombre(brut.horsLigne);
  e.festinFin = nombre(brut.festinFin);
  e.tuto = nombre(brut.tuto);
  e.graines = Math.floor(nombre(brut.graines));
  // T280 Terroir
  e.terroirs = Math.min(1e6, Math.floor(nombre(brut.terroirs)));
  e.pointsTerroir = Math.min(1e6, Math.floor(nombre(brut.pointsTerroir)));
  e.terroir = terroirSur(brut.terroir);
  // T281
  e.bestiaire = bestiaireSur(brut.bestiaire);
  e.titre = titreSur(brut.titre);
  // T287
  e.ngPlus = Math.min(1e6, Math.floor(nombre(brut.ngPlus)));
  e.trophees = tropheesSurs(brut.trophees);
  // T285
  const fb = (brut.fetes && typeof brut.fetes === 'object' ? brut.fetes : {}) as Record<string, unknown>;
  for (const id of FET_IDS) e.fetes[id] = Math.min(1e9, Math.floor(nombre(fb[id])));
  e.feteSaison = Number.isFinite(Number(brut.feteSaison)) ? Math.max(-1, Math.min(1e12, Math.floor(Number(brut.feteSaison)))) : -1;
  const fe = brut.fete as Record<string, unknown> | null | undefined;
  e.fete = fe && typeof fe === 'object' && FET_IDS.includes(fe.id as FetId) ? { id: fe.id as FetId, fin: Math.min(nombre(fe.fin), e.temps + 60) } : null;
  // T284
  e.mj2 = mj2Sur(brut.mj2);
  e.mjJoues = Math.min(1e9, Math.floor(nombre(brut.mjJoues)));
  e.quo = quoSur(brut.quo);
  e.saisonsJouees = Math.floor(nombre(brut.saisonsJouees));
  e.nuits = Math.floor(nombre(brut.nuits));
  e.nuitBonusFin = nombre(brut.nuitBonusFin);
  if (Array.isArray(brut.vus)) e.vus = uniques(brut.vus.filter((x) => (NOUVEAUTES as readonly unknown[]).includes(x)));
  if (Array.isArray(brut.defense)) {
    e.defense = brut.defense.slice(0, 8).map((t) => (t && typeof t === 'object' && (Object.keys(TOU_IDS) as unknown[]).includes(t.id)
      ? { id: t.id, niveau: Math.min(NUIT.niveauMax, Math.max(1, Math.floor(nombre(t.niveau, 1)))), paye: nombre(t.paye) } : null));
  }
  const c = brut.culture;
  if (c && typeof c === 'object') {
    e.culture = { fin: nombre(c.fin), mult: Math.min(MJ.multMax, Math.max(1, nombre(c.mult, 1))), prochain: nombre(c.prochain) };
  }
  e.xp = Math.max(nombre(brut.xp), e.cumul);
  e.talents = talentsSurs(brut.talents, e.xp);
  // T267 voie de prestige : liste blanche, rangs entiers bornés 0..99
  if (VOIE_IDS.includes(brut.voie as VoieId)) e.voie = brut.voie as VoieId;
  const vs = brut.voies as Record<string, unknown> | undefined;
  if (vs && typeof vs === 'object') for (const v of VOIE_IDS) e.voies[v] = Math.min(99, Math.floor(nombre(vs[v])));
  // T268 défis : liste blanche des ids, nombres bornés, date AAAA-MM-JJ stricte
  const df = brut.defisFaits as Record<string, unknown> | undefined;
  const dp = brut.defisProchain as Record<string, unknown> | undefined;
  for (const d of DEF_IDS) {
    if (df && typeof df === 'object') e.defisFaits[d] = Math.min(9999, Math.floor(nombre(df[d])));
    if (dp && typeof dp === 'object') e.defisProchain[d] = Math.min(nombre(dp[d]), e.temps + 3600);
  }
  // T269 purée et contrats : nombres bornés, PNJ en liste blanche, délai ≤ CONTRATS.delaiS
  e.puree = Math.min(1e300, nombre(brut.puree));
  e.contrats = Math.min(9999, Math.floor(nombre(brut.contrats)));
  e.contratProchain = Math.min(nombre(brut.contratProchain), e.temps + CONTRATS.pauseS);
  const ct = brut.contrat as Record<string, unknown> | null | undefined;
  if (ct && typeof ct === 'object' && PNJ_CONTRATS.includes(ct.pnj as PnjContrat) && nombre(ct.fin) <= e.temps + CONTRATS.delaiS) {
    e.contrat = { k: Math.min(9999, Math.floor(nombre(ct.k))), qte: Math.min(1e300, Math.max(1, Math.ceil(nombre(ct.qte, 1)))), fin: nombre(ct.fin), pnj: ct.pnj as PnjContrat };
  }
  // T271 défi infini, classement, événement : listes blanches et bornes
  const date = (x: unknown) => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '');
  e.infiniProchain = Math.min(nombre(brut.infiniProchain), e.temps + INFINI.rechargeS);
  const inf = brut.infini as Record<string, unknown> | null | undefined;
  if (inf && typeof inf === 'object') {
    const fin = Math.min(nombre(inf.fin), e.temps + INFINI.dureeS);
    e.infini = { palier: Math.max(1, Math.min(9999, Math.floor(nombre(inf.palier, 1)))), debut: Math.min(nombre(inf.debut), fin), fin, cumul0: Math.min(nombre(inf.cumul0), e.cumul), cible: Math.min(1e300, Math.max(1, nombre(inf.cible, 1))), date: date(inf.date) };
  }
  if (Array.isArray(brut.classement)) {
    e.classement = brut.classement.slice(0, INFINI.classement).filter((r) => r && typeof r === 'object')
      .map((r) => ({ score: Math.min(9999, Math.floor(nombre(r.score))), date: date(r.date) }));
  }
  e.rush = rushSur(brut.rush);
  e.deco = decoSur(brut.deco);
  e.mods = modsSur(brut.mods);
  e.modsDebut = Math.min(nombre(brut.modsDebut), e.temps);
  e.histo = histoSur(brut.histo, e.temps);
  e.histoPrestiges = prestigesSur(brut.histoPrestiges, e.temps);
  // T294 : talents de clic (points de fermier : retirés si le niveau ne les couvre pas)
  e.cli = cliSur(brut.cli);
  if (pointsDepenses(e) > niveauDe(e.xp)) e.cli = [];
  e.auto = autoSur(brut.auto, e.temps);
  e.journal = journalSur(brut.journal, e.temps);
  const ev = brut.evt as Record<string, unknown> | null | undefined;
  if (ev && typeof ev === 'object' && EVT_IDS.includes(ev.id as EvtId)) {
    e.evt = { id: ev.id as EvtId, fin: Math.min(nombre(ev.fin), e.temps + EVENEMENTS_FERME[ev.id as EvtId].dureeS) };
  }
  e.evtProchain = Math.min(nombre(brut.evtProchain, EVT.delaiMin), e.temps + EVT.delaiMax);
  // T272 maîtrises : points bornés, choix validés (liste blanche, un par rang, chaîne, budget)
  e.savoir = Math.min(9999, Math.floor(nombre(brut.savoir)));
  e.maitrises = maitrisesSures(brut.maitrises, e.savoir);
  if (typeof brut.quotidien === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(brut.quotidien)) e.quotidien = brut.quotidien;
  const c0 = brut.defi as Record<string, unknown> | null | undefined;
  if (c0 && typeof c0 === 'object' && DEF_IDS.includes(c0.id as DefId)) {
    const fin = Math.min(nombre(c0.fin), e.temps + 1800);
    e.defi = { id: c0.id as DefId, debut: Math.min(nombre(c0.debut), fin), fin, cumul0: Math.min(nombre(c0.cumul0), e.cumul), cible: Math.min(1e300, Math.max(1, nombre(c0.cible, 1))), quotidien: c0.quotidien === true };
  }
  e.varietes = varietesSures(brut.varietes);
  e.varietes2 = varietes2Sures(brut.varietes2);
  if (brut.croisement && typeof brut.croisement === 'object') e.croisement = { prochain: nombre(brut.croisement.prochain) };
  const ec = brut.eclair;
  if (ec && typeof ec === 'object') e.eclair = { prochain: nombre(ec.prochain) };
  const ma = brut.marche;
  if (ma && typeof ma === 'object') e.marche = { prochain: nombre(ma.prochain) };
  e.marches = Math.floor(nombre(brut.marches));
  e.quetes = quetesSures(brut.quetes);
  e.equipement = equipementSur(brut.equipement);
  e.porte = porteSure(brut.porte, e.equipement);
  e.rares = raresSures(brut.rares);
  e.bossTues = Math.floor(nombre(brut.bossTues));
  e.finVue = brut.finVue === true;
  e.nuitProchaine = Math.min(nombre(brut.nuitProchaine), e.temps + NUIT.rechargeS);
  const mi = brut.mildiou;
  if (mi && typeof mi === 'object') {
    e.mildiou = { fin: nombre(mi.fin), mult: Math.min(MILDIOU.multMax, Math.max(1, nombre(mi.mult, 1))), prochain: nombre(mi.prochain) };
  }
  e.gaston.prochain += e.temps; // Gaston reprogrammé après chargement
  // T281 (recette #2445) : un titre non obtenu n est pas gardé
  e.titre = titreActif(e);
  return e;
}

export function sauver(s: Stockage, e: Etat, maintenant = Date.now()): void {
  e.t = maintenant;
  s.setItem(CLE, serialiser(e));
}

/** Charge la sauvegarde ; null si aucune. Si corrompue : copie mise de côté, `corrompue` à vrai. */
export function charger(s: Stockage, maintenant = Date.now()): { etat: Etat | null; corrompue: boolean } {
  const txt = s.getItem(CLE);
  if (txt == null) return { etat: null, corrompue: false };
  try {
    return { etat: deserialiser(txt, maintenant), corrompue: false };
  } catch {
    s.setItem(CLE_CORROMPUE, txt);
    return { etat: null, corrompue: true };
  }
}

/** Export/import texte (ECR-03) : base64 du JSON. */
export const exporter = (e: Etat) => btoa(unescape(encodeURIComponent(serialiser(e))));
export const importer = (code: string, maintenant = Date.now()) =>
  deserialiser(decodeURIComponent(escape(atob(code.trim()))), maintenant);
