/* MSCM
@id     patator.main
@do     assembler_ecrans_boucle_et_sauvegarde
@role   entree
@layer  ui
@human  Point d'entrée : écrans ECR-01..04, boucle FixedLoop 10/s (MEC-02), clic, achats, succès, Gaston, tutoriel (§15), sauvegarde auto (MEC-06) et hors ligne (MEC-07).
*/
import { FixedLoop } from '../vendor/mge/engine/runtime';
import { ALBUM, AMELIORATIONS, MILDIOU, MJ, PRESTIGE, PRODUCTEURS, SUCCES, TICK_PAR_S, type ObjId, type UpgId } from './donnees/contenu';
import { EN } from './donnees/lang-en';
import { FR, type Textes } from './donnees/lang-fr';
import {
  acheter, acheterAmelioration, baseObjet, ameliorationsVisibles, appliquerCulture, appliquerNuit, cliquer, cout, etatInitial, festinActif,
  appliquerEclair, appliquerMarche, appliquerMildiou, eclairDisponible, marcheDisponible, mildiouDisponible,
  grainesGagnables, horsLigne, mjDisponible,
  maxAchetable, nouvelleSaison, objetsVisibles, pps, prodObjet, saisonCourante, tick, toucherGaston, verifierSucces, type Etat,
  NOUVEAUTES, type Nouveaute,
  attenteNuit, finAtteinte, mondeDe, nuitDisponible,
} from './logique/economie';
import { NUIT } from './donnees/nuit';
import { SYNERGIES, VOIES, VOIE_IDS, VOIE_RANG_MAX, type Synergie, type VoieId } from './donnees/vague5';
import { rangVoie, synergieActive } from './logique/vague5';
import { CONTRATS, DEFIS, DEF_IDS, PUREE, QUOTIDIEN, type DefId } from './donnees/vague5';
import { avanceeDefi, dateDuJour, defiDisponible, defiDuJour, defisDebloques, lancerDefi, majDefi, quotidienDisponible } from './logique/defis';
import { fonderTerroir, ppsBase, ppsHorsSaison, pureeParS } from './logique/economie';
import { coursPuree, livrerContrat, majContrat, vendrePuree } from './logique/puree';
import { infiniDisponible, lancerInfini, majInfini, paramsPalier } from './logique/infini';
import { appliquerRush, ordreBoss, rushDisponible, semaineDe } from './logique/rush';
import { RUSH } from './donnees/rush';
import { DECO_EMPLACEMENTS, ORN_IDS, type OrnId } from './donnees/deco';
import { ornementDebloque, ornementsDebloques, placerOrnement } from './logique/deco';
import { MOD_IDS, type ModId } from './donnees/mods';
import { bonusChoix, bonusMods } from './logique/mods';
import { dessinerPrestiges, dessinerProduction } from './ui/graphe';
import { dessinCompagnon } from './ui/compagnon';
import { dessinerCarte, telechargerCarte } from './ui/carte';
import { carteFerme } from './logique/carte';
import { achatImportant } from './logique/confirmation';
import { HYBRIDES, VARIETES2, type HybrideId } from './donnees/contenu';
import { astuceDuJour, etapeGuide, progressionAccueil, resumeAccueil, suggestionsRetour, type Progres } from './logique/accueil';
import { COMPAGNON, stadeCompagnon, traitCompagnon, type StadeCompagnon } from './logique/compagnon';
import { PLAFONDS, PRIORITES, RESERVES, type Priorite } from './donnees/auto';
import { autoDebloque } from './logique/auto';
import { CATS_JOURNAL, daterJournal, filtrerJournal, type CatJournal } from './logique/journal';
import { noterTuees } from './logique/collection';
import { chasserEvenement, majEvenement } from './logique/evenements';
import { choisirMaitrise, peutChoisir, pointsMaitrise, respecialiser } from './logique/maitrises';
import { MAITRISES, MAI_IDS, RESPEC, type MaiId } from './donnees/vague5';
import { EVENEMENTS_FERME } from './donnees/vague5';
import { formater } from './logique/format';
import { niveauDe, pointsLibres } from './logique/rpg';
import { remiseTotale } from './logique/equipement';
import { charger, exporter, importer, sauver, CLE_CORROMPUE } from './logique/sauvegarde';
import { statistiques } from './logique/stats';
import { chargerPolices, url } from './ui/ressources';
import { ouvrirChamp, type JeuChamp } from './ui/champ';
import { ouvrirMiniJeu } from './ui/minijeu';
import { ouvrirRpg } from './ui/rpg';
import { ouvrirCroisement } from './ui/croisement';
import { ouvrirMarche } from './ui/marche';
import { ouvrirVillage } from './ui/village';
import { ouvrirGardeRobe } from './ui/garde-robe';
import { ouvrirAlbum } from './ui/album';
import { rareMarche } from './logique/album';
import { rendables } from './logique/quetes';
import { croisementDebloque } from './logique/croisement';
import { EcranNuit } from './ui/nuit';
import { SAISONS_DECOR, Scene } from './ui/scene';
import { choisirMusique, debloquerAudio, jouer, majMusique, majVolumes, reglagesSon } from './ui/son';
import { acheterTer, coutTer, niveauTer, pointsGagnables, terroirVisible } from './logique/terroir';
import { TERROIR, TER_IDS, TITRES, TIT_IDS, MJ2_IDS, QUO, QUO_IDS, type TerId, type TitId, type Mj2Id, type QuoId } from './donnees/vague5';
import { majQuo, mj2Pret, progresQuo, quoPrete } from './logique/jeux2';
import { TAILLES_TEXTE } from './logique/economie';
import { epilogue, ngPlusPossible, nouvellePartiePlus } from './logique/epilogue';
import { duree } from './logique/stats';
import { TRO_IDS, type TroId } from './donnees/vague5';
import { appliquerMj2, celebrerFete, compteursQuo, feteDisponible, reclamerQuete } from './logique/economie';
import { ouvrirJeu2 } from './ui/jeux2';
import { especesEtudiees, ficheDecouverte, ficheEtudiee, multButinBestiaire, porterTitre, seuilFiche, titreActif, titresObtenus, tuees } from './logique/collection';
import { VERMINES, VERMINE_IDS } from './donnees/nuit';
import { regrouper } from './logique/regroupement';
/** T311 : rangée de raccourcis repliée sur mobile (UX-T309 n° 1) ; dépliée d'office sur PC */
/** le choix du joueur est retenu à part (clé d'interface, hors sauvegarde de partie) */
const CLE_RACCOURCIS = 'patator.raccourcis';
let mjReplie = ((): boolean => { try { const v = window.localStorage.getItem(CLE_RACCOURCIS); if (v === 'replie' || v === 'deplie') return v === 'replie'; } catch { /* stockage fermé */ } return !window.matchMedia('(min-width: 1024px)').matches; })();

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const $$ = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
const stock = window.localStorage;

const chargement = charger(stock);
let e: Etat = chargement.etat ?? etatInitial();
let T: Textes = FR;
let onglet: 'achats' | 'ameliorations' | 'succes' = 'achats';
let qte: number | 'max' = 1;
let cleListe = '';
let enJeu = false;

const scene = new Scene($<HTMLCanvasElement>('#champ'));
const boucle = new FixedLoop(1 / TICK_PAR_S, 50);
/* ---------- ECR-05 nuit (défense de tours) ---------- */
const NUIT_DEBLOQUEE = () => e.objets['OBJ-02'] >= 1 || e.nuits > 0;
let enNuit = false;
let cumulDebutNuit = 0;
const ecranNuit = new EcranNuit($<HTMLCanvasElement>('#nuit-canvas'), $('#nuit-panneau'), {
  T: () => T,
  langue: () => e.reglages.langue,
  bourse: { get patates() { return e.patates; }, set patates(v: number) { e.patates = v; } },
  pps: () => pps(e),
  remise: () => remiseTotale(e),
  marais: () => mondeDe(e).id === 'MON-05',
  son: (s) => jouer(s),
  annonce: (txt) => toast(txt),
  recolte: () => e.cumul - cumulDebutNuit,
  fin: (r) => {
    const rare = appliquerNuit(e, r);
    if (rare) toast(T.albumRare.replace('{v}', T.RARES[rare]));
    sauver(stock, e);
  },
  // T290 : fin d'un boss-rush (bestiaire, score, graines, récompenses)
  finRush: (n) => {
    noterTuees(e, n.tuesPar);
    const r = appliquerRush(e, n, semaineDe(Date.now()), dateDuJour(Date.now()));
    for (const id of r.nouvelles) toast(T.rushRecompense.replace('{r}', T.REC[id][0]));
    sauver(stock, e);
    return r;
  },
  quitter: () => basculerNuit(false),
  defense: () => e.defense,
  majDefense: (d) => {
    e.defense = d;
    sauver(stock, e);
  },
});
function basculerNuit(oui: boolean, rush = false): void {
  enNuit = oui;
  $('#ecr-nuit').hidden = !oui;
  $('#ecr-jeu').hidden = oui;
  if (oui) {
    cumulDebutNuit = e.cumul;
    choisirMusique('nuit');
    if (rush) ecranNuit.ouvrirRush(semaineDe(Date.now()), e.nuits);
    else ecranNuit.ouvrir(e.nuits + 1);
    $('#nuit-titre').textContent = rush ? T.rushNuitTitre.replace('{s}', dateDuJour(Date.now())) : T.nuitTitre.replace('{n}', String(e.nuits + 1));
    const ev = ecranNuit.nuit?.evenement;
    const banniere = $('#nuit-banniere');
    banniere.hidden = !ev;
    if (ev) {
      $('#nuit-titre').textContent += ` · ${T.evenementNom[ev]}`;
      banniere.className = `nuit-banniere ${ev}`;
      $('#nuit-banniere-titre').textContent = T.evenementTitre[ev];
      $('#nuit-banniere-desc').textContent = T.evenement[ev];
    }
  } else {
    choisirMusique('potager');
    cleListe = '';
  }
  window.scrollTo(0, 0);
}

/* ---------- langue et réglages ---------- */
function appliquerReglages(): void {
  T = e.reglages.langue === 'en' ? EN : FR;
  document.documentElement.lang = e.reglages.langue;
  for (const el of $$('[data-t]')) {
    const v = T[el.dataset.t as keyof Textes];
    if (typeof v === 'string') el.textContent = v;
  }
  for (const el of $$('[data-ta]')) {
    const v = T[el.dataset.ta as keyof Textes];
    if (typeof v === 'string') {
      el.setAttribute('aria-label', v);
      if (el.tagName === 'BUTTON') el.title = v;
    }
  }
  $('#btn-jouer').textContent = chargement.etat ? T.continuer : T.jouer;
  $('#btn-recolter').title = T.recolterAide;
  // T310 : infobulles contextuelles
  const ib = T.infobulles;
  $('#nb-pps').parentElement!.title = ib.pps;
  $('#nb-patates').parentElement!.title = ib.patates;
  for (const k of ['achats', 'ameliorations', 'succes'] as const) $(`[data-onglet="${k}"]`).title = ib[k];
  $('#qte').title = ib.qte;
  $('#prochain').title = T.infoProchain;
  $('#btn-fete').title = T.infoFete;
  $('#evt').title = T.infoEvt;
  majAccueil();
  $('#btn-reglages').setAttribute('aria-label', T.reglages);
  reglagesSon.son = e.reglages.son;
  reglagesSon.musique = e.reglages.musique;
  reglagesSon.volSon = e.reglages.volSon;
  reglagesSon.volMusique = e.reglages.volMusique;
  const reduit = e.reglages.animReduites || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.animReduites = reduit;
  scene.intensiteSecousse = e.reglages.secousse;
  document.body.classList.toggle('anim-reduites', reduit);
  // T286 accessibilité
  document.documentElement.style.fontSize = `${e.reglages.texte * 100}%`;
  document.body.classList.toggle('contraste', e.reglages.contraste);
  document.body.classList.toggle('daltonien', e.reglages.daltonien);
  ecranNuit.daltonien = e.reglages.daltonien;
  majMusique();
  cleListe = '';
}

/** Notifications : 2 à l'écran au plus, les suivantes attendent (revue designer T229 : ne plus couvrir les achats). */
const fileToasts: string[] = [];
function toast(txt: string): void {
  fileToasts.push(txt);
  afficherToasts();
}
function afficherToasts(): void {
  const zone = $('#toasts');
  while (fileToasts.length && zone.childElementCount < 1) {
    const d = document.createElement('div');
    d.className = 'toast';
    d.textContent = fileToasts.shift()!;
    zone.append(d);
    setTimeout(() => {
      d.remove();
      afficherToasts();
    }, 2600);
  }
}

/* ---------- liste d'achats / améliorations / succès ---------- */
const ICONES = url('ui/icones.png');
const ICONE_PRESTIGE = url('ui/icone-prestige.png');
/** Icône 32 px devant un titre : case n d'un atlas horizontal ; image absente = pas d'icône. */
function icone(src: string | undefined, n = 0): HTMLSpanElement | null {
  if (!src || n < 0) return null;
  const i = document.createElement('span');
  i.className = 'ico-achat';
  i.style.backgroundImage = `url(${src})`;
  i.style.backgroundPosition = `${-32 * n}px 0`;
  return i;
}

/** icône d'un producteur : atlas ui/icones.png (OBJ-01..05), sinon son sprite 64×64 réduit (OBJ-06/07) */
const SPRITE_OBJ: Partial<Record<ObjId, string>> = { 'OBJ-06': 'sprites/four-a-gratin.png', 'OBJ-07': 'sprites/moulin-a-puree.png', 'OBJ-08': 'sprites/tourbiere.png', 'OBJ-09': 'sprites/etang-nenuphars.png' };
function iconeObjet(id: ObjId): HTMLSpanElement | null {
  const f = SPRITE_OBJ[id];
  if (!f) return icone(ICONES, PRODUCTEURS.findIndex((q) => q.id === id));
  const i = icone(url(f));
  if (i) i.style.backgroundSize = '32px 32px';
  return i;
}

function carte(titre: string, desc: string, nb?: string, bouton?: { id: string; action: string }, i: HTMLSpanElement | null = null): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'carte';
  const h = document.createElement('h3');
  if (i) h.append(i);
  h.append(titre);
  const p = document.createElement('p');
  p.textContent = desc;
  li.append(h, p);
  if (nb !== undefined) {
    const n = document.createElement('span');
    n.className = 'nb';
    n.textContent = nb;
    li.append(n);
  }
  if (bouton) {
    const b = document.createElement('button');
    b.dataset.id = bouton.id;
    b.dataset.action = bouton.action;
    li.append(b);
  }
  return li;
}

function construireListe(): void {
  const ul = $('#liste');
  ul.replaceChildren();
  $('#qte').hidden = onglet !== 'achats';
  if (onglet === 'achats') {
    for (const p of objetsVisibles(e)) {
      const [nom, desc] = T.OBJ[p.id];
      ul.append(carte(nom, desc, String(e.objets[p.id]), { id: p.id, action: 'objet' }, iconeObjet(p.id)));
    }
    // T267 GDD §23.1 : synergies dès qu'on possède un de leurs producteurs
    const syn = synergiesVues();
    if (syn.length) {
      const h = document.createElement('li');
      h.className = 'syn-titre';
      h.textContent = T.synergies;
      ul.append(h);
      for (const sy of syn) {
        const li = carte(T.SYN[sy.id][0], texteSynergie(sy), '', undefined);
        li.dataset.syn = sy.id;
        li.title = T.SYN[sy.id][1];
        ul.append(li);
      }
    }
  } else if (onglet === 'ameliorations') {
    // T305 (UX-T303 n° 8) : de la moins chère à la plus chère
    const v = [...ameliorationsVisibles(e)].sort((a, b) => a.cout - b.cout);
    for (const a of v) {
      const [nom, desc] = T.UPG[a.id];
      ul.append(carte(nom, desc, undefined, { id: a.id, action: 'upg' }));
    }
    const saison = prestigeVisible();
    if (saison) ul.append(carte((ICONE_PRESTIGE ? '' : '🌱 ') + T.saisonTitre, '', undefined, { id: 'MEC-10', action: 'saison' }, icone(ICONE_PRESTIGE)));
    // T280 : méta-prestige Terroir
    if (terroirVisible(e)) ul.append(carte('🏺 ' + T.terroirTitre, T.terroirCarte, undefined, { id: 'PRE-02', action: 'terroir' }));
    if (!v.length && !saison) {
      const li = document.createElement('li');
      li.className = 'vide';
      li.textContent = T.aucuneAmelioration;
      ul.append(li);
    }
  } else {
    for (const s of SUCCES) {
      const ok = e.succes.includes(s.id);
      const [nom, desc] = s.cache && !ok ? T.succesCache : T.SUC[s.id];
      // T254 : picto du succès (ui/succes/suc-NN.png, 24 px), sinon icône rare des fiches
      const src = ok ? url(`ui/succes/${s.id.toLowerCase()}.png`) ?? (s.icone ? url(s.icone) : undefined) : undefined;
      const ic = src ? icone(src) : null;
      if (ic) ic.style.backgroundSize = '32px 32px';
      const li = carte((ok ? (ic ? '' : '🏆 ') : '🔒 ') + nom, desc, undefined, undefined, ic);
      li.classList.add(ok ? 'succes-ok' : 'succes-ko');
      ul.append(li);
    }
  }
}

const synergiesVues = () => SYNERGIES.filter((sy) => Object.keys(sy.requis).some((id) => e.objets[id as ObjId] > 0));
const nombreFr = (x: number) => (e.reglages.langue === 'fr' ? String(x).replace('.', ',') : String(x));
function texteSynergie(sy: Synergie): string {
  const req = Object.entries(sy.requis) as [ObjId, number][];
  const cond = sy.cibles.length ? req.map(([id, n]) => `${n} ${T.OBJ[id][0]}`).join(' + ') : `${req.length} × 1`;
  const cibles = sy.cibles.length ? sy.cibles.map((id) => T.OBJ[id][0]).join(', ') : T.tousProducteurs;
  return `${cond} · ${T.synergieEffet.replace('{n}', cibles).replace('{m}', nombreFr(sy.mult))}`;
}
function majSynergies(): void {
  for (const li of $$('#liste li[data-syn]')) {
    const sy = SYNERGIES.find((x) => x.id === li.dataset.syn)!;
    const req = Object.entries(sy.requis) as [ObjId, number][];
    const ok = synergieActive(e, sy);
    const nb = ok ? '✓' : `${req.filter(([id, n]) => e.objets[id] >= n).length}/${req.length}`;
    const span = li.querySelector('.nb')!;
    if (span.textContent !== nb) span.textContent = nb;
    li.classList.toggle('synergie-ok', ok);
  }
}

/** T292 : modificateurs choisis pour la saison qui vient (retenus pendant la session) */
let modsChoix: ModId[] = [];
const pct = (x: number) => String(Math.round(x * 100));
function majMods(): void {
  $('#voie-mods').replaceChildren(...MOD_IDS.map((id) => {
    const b = document.createElement('button');
    b.dataset.mod = id;
    b.className = 'mod';
    b.setAttribute('aria-pressed', String(modsChoix.includes(id)));
    const h = document.createElement('strong');
    h.textContent = `${modsChoix.includes(id) ? '✔ ' : ''}${T.MOD[id][0]} · ${T.MOD[id][2]}`;
    const d = document.createElement('span');
    d.textContent = T.MOD[id][1];
    b.append(h, d);
    return b;
  }));
  $('#mods-bonus').textContent = T.modsBonus.replace('{b}', pct(bonusChoix(modsChoix)));
}
$('#voie-mods').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-mod]');
  if (!b) return;
  const id = b.dataset.mod as ModId;
  modsChoix = modsChoix.includes(id) ? modsChoix.filter((x) => x !== id) : MOD_IDS.filter((x) => x === id || modsChoix.includes(x));
  majMods();
  $<HTMLButtonElement>(`#voie-mods button[data-mod="${id}"]`).focus();
});
/** T267 GDD §23.2 : replanter = choisir une voie (une par saison, reprise = rang +1) */
function ouvrirVoie(): void {
  majMods();
  $('#voie-confirmer').textContent = T.saisonConfirmer;
  const box = $('#voie-choix');
  box.replaceChildren();
  for (const v of VOIE_IDS) {
    const rang = Math.min(VOIE_RANG_MAX, e.voies[v] + 1);
    const effet = T.VOI[v][1]
      .replace('{x}', v === 'VOI-01' ? String(1 + VOIES.clic * rang) : String(Math.round((v === 'VOI-02' ? VOIES.pps : VOIES.butin) * rang * 100)))
      .replace('{y}', String(Math.round(VOIES.recharge * rang * 100)));
    const b = document.createElement('button');
    b.dataset.voie = v;
    b.className = 'voie';
    const h = document.createElement('strong');
    h.textContent = `${T.VOI[v][0]} · ${T.voieRang.replace('{r}', String(rang))}`;
    const d = document.createElement('span');
    d.textContent = effet;
    b.append(h, d);
    box.append(b);
  }
  $<HTMLDialogElement>('#dlg-voie').showModal();
}

/** MEC-10 visible dès la moitié du seuil de la 1re graine, ou dès qu'on a des graines. */
const prestigeVisible = () => e.graines > 0 || e.cumul >= PRESTIGE.seuil / 2;

function majListe(): void {
  const cle = [onglet, prestigeVisible(), terroirVisible(e), objetsVisibles(e).length, synergiesVues().length, e.reglages.langue, ameliorationsVisibles(e).map((a) => a.id).join(), e.succes.length, e.tuto].join('|');
  if (cle !== cleListe) {
    cleListe = cle;
    construireListe();
  }
  const L = e.reglages.langue;
  majSynergies();
  // T309 n° 3 : producteur au meilleur rendement (production d'un exemplaire / prix du prochain)
  let meilleur = '';
  if (onglet === 'achats') {
    let r = 0;
    for (const p of objetsVisibles(e)) {
      const n = e.objets[p.id];
      const unite = n > 0 ? prodObjet(e, p.id) / n : p.prod;
      const x = unite / cout(baseObjet(e, p.id), n, 1);
      if (x > r) { r = x; meilleur = p.id; }
    }
  }
  for (const b of $$('#liste button[data-action="objet"]')) {
    const li = b.closest('li')!;
    const oui = b.dataset.id === meilleur && objetsVisibles(e).length > 1;
    if (li.classList.contains('rentable') !== oui) { li.classList.toggle('rentable', oui); li.dataset.badge = oui ? T.meilleurRendement : ''; }
  }
  for (const b of $$('#liste button[data-action]')) {
    const id = b.dataset.id!;
    const btn = b as HTMLButtonElement;
    if (b.dataset.action === 'objet') {
      const p = PRODUCTEURS.find((x) => x.id === id)!;
      const n = e.objets[p.id];
      const k = qte === 'max' ? Math.max(1, maxAchetable(baseObjet(e, p.id), n, e.patates)) : qte;
      const c = cout(baseObjet(e, p.id), n, k);
      const txt = `${T.acheter} ×${k} · ${formater(c, L)} 🥔 · +${formater(p.prod * k, L, 1)}${T.parSec}`;
      if (btn.textContent !== txt) btn.textContent = txt;
      btn.disabled = c > e.patates;
      const prog = btn.disabled ? `${Math.floor(Math.min(1, e.patates / c) * 100)}%` : '';
      if (btn.style.getPropertyValue('--prog') !== prog) btn.style.setProperty('--prog', prog);
      const man = btn.disabled ? T.manque.replace('{n}', formater(c - e.patates, L)) : '';
      if (btn.title !== man) btn.title = man;
      const nb = b.parentElement!.querySelector('.nb')!;
      const s = String(n);
      if (nb.textContent !== s) nb.textContent = s;
      b.parentElement!.classList.toggle('clignote', e.tuto === 1 && p.id === 'OBJ-01');
      b.parentElement!.title = `${T.produit} ${formater(prodObjet(e, p.id), L, 1)}${T.parSec}`;
    } else if (b.dataset.action === 'terroir') {
      const txt = T.terroirOuvrir.replace('{p}', String(e.pointsTerroir));
      if (btn.textContent !== txt) btn.textContent = txt;
    } else if (b.dataset.action === 'saison') {
      const g = grainesGagnables(e);
      const r = (txt: string) => txt.replace('{g}', String(g)).replace('{n}', String(e.graines))
        .replace('{p}', String(Math.round(PRESTIGE.bonus * 100 * e.graines))).replace('{r}', formater(Math.max(0, PRESTIGE.seuil - e.cumul), L));
      const txt = r(g >= 1 ? T.saisonBouton : T.saisonPasPret);
      if (btn.textContent !== txt) btn.textContent = txt;
      btn.disabled = g < 1;
      const p = b.parentElement!.querySelector('p')!;
      const d = r(T.saisonDesc) + (e.voie ? T.voieActuelle.replace('{v}', T.VOI[e.voie][0]).replace('{r}', String(rangVoie(e))) : '')
        + (e.mods.length ? T.modsActifs.replace('{l}', e.mods.map((m) => T.MOD[m][0]).join(', ')).replace('{b}', pct(bonusMods(e))) : '');
      if (p.textContent !== d) p.textContent = d;
    } else {
      const a = AMELIORATIONS.find((x) => x.id === id)!;
      const txt = `${T.acheter} · ${formater(a.cout, L)} 🥔`;
      if (btn.textContent !== txt) btn.textContent = txt;
      btn.disabled = a.cout > e.patates;
      const prog = btn.disabled ? `${Math.floor(Math.min(1, e.patates / a.cout) * 100)}%` : '';
      if (btn.style.getPropertyValue('--prog') !== prog) btn.style.setProperty('--prog', prog);
      const man = btn.disabled ? T.manque.replace('{n}', formater(a.cout - e.patates, L)) : '';
      if (btn.title !== man) btn.title = man;
    }
  }
}

$('#voie-choix').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-voie]');
  if (!b) return;
  $<HTMLDialogElement>('#dlg-voie').close();
  const voie = b.dataset.voie as VoieId;
  confirmer(T.prestigeConfirmer.replace('{v}', T.VOI[voie][0]).replace('{g}', String(grainesGagnables(e))), () => {
    const g = nouvelleSaison(e, voie, modsChoix);
    if (g > 0) {
      jouer('maitrise');
      toast(T.saisonToast.replace('{g}', String(g)));
      sauver(stock, e);
      cleListe = '';
      majListe();
    }
  });
});

$('#liste').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  if (!b || b.disabled) return;
  if (b.dataset.action === 'saison') {
    ouvrirVoie();
    return;
  }
  if (b.dataset.action === 'terroir') {
    ouvrirTerroir();
    return;
  }
  // T310 : confirmation avant un achat important (moitié du stock et 10 min de production au moins)
  const id = b.dataset.id!;
  const prix = b.dataset.action === 'objet'
    ? cout(baseObjet(e, id as ObjId), e.objets[id as ObjId], qte === 'max' ? Math.max(1, maxAchetable(baseObjet(e, id as ObjId), e.objets[id as ObjId], e.patates)) : qte)
    : AMELIORATIONS.find((a) => a.id === id)?.cout ?? 0;
  if (achatImportant(prix, e.patates, pps(e))) {
    confirmer(T.achatConfirmer.replace('{c}', formater(prix, e.reglages.langue)).replace('{p}', String(Math.round((prix / Math.max(1, e.patates)) * 100))), () => faireAchat(b));
    return;
  }
  faireAchat(b);
});
function faireAchat(b: HTMLButtonElement): void {
  if (b.disabled) return;
  const ok = b.dataset.action === 'objet' ? acheter(e, b.dataset.id as ObjId, qte) > 0 : acheterAmelioration(e, b.dataset.id as UpgId);
  if (ok) {
    jouer('achat');
    if (b.dataset.action === 'objet') scene.achat(e, b.dataset.id as ObjId);
    else scene.secouer(1);
    const li = b.closest('li')!;
    li.classList.remove('achete');
    void li.offsetWidth;
    li.classList.add('achete');
    if (e.tuto === 1 && e.objets['OBJ-01'] > 0) e.tuto = 2;
    majListe();
  }
}
for (const b of $$('[data-onglet]')) {
  b.addEventListener('click', () => {
    onglet = b.dataset.onglet as typeof onglet;
    $('#qte').hidden = onglet !== 'achats';
    for (const x of $$('[data-onglet]')) x.setAttribute('aria-selected', String(x === b));
    cleListe = '';
    majListe();
  });
}
for (const b of $$('[data-qte]')) {
  b.addEventListener('click', () => {
    qte = b.dataset.qte === 'max' ? 'max' : Number(b.dataset.qte);
    for (const x of $$('[data-qte]')) x.setAttribute('aria-pressed', String(x === b));
    majListe();
  });
}

/* ---------- champ : clic sur Patator, Gaston ---------- */
let gastonVu = false;
scene.canvas.addEventListener('pointerdown', (ev) => {
  debloquerAudio();
  const p = scene.point(ev);
  if (e.gaston.visible && scene.surGaston(p)) attraperGaston();
  else if (scene.surPatate(p)) recolter(p);
  else if (e.clics < 500) {
    // T300 n° 3 : un clic hors de la patate dit où toucher
    const co = $('#combo');
    co.textContent = T.toucherPatate;
    co.classList.remove('crit');
    co.hidden = false;
    clearTimeout(minuterieCombo);
    minuterieCombo = window.setTimeout(() => { co.hidden = true; }, 1200);
  }
});

let minuterieCombo = 0;
function recolter(p: { x: number; y: number }): void {
  const g = cliquer(e);
  scene.clic(p, g, e.reglages.langue);
  // T294 : série et coups critiques
  const ci = e.clicInfo;
  jouer(ci.crit ? 'caisse' : 'clic');
  if (ci.crit) scene.secouer(3);
  const co = $('#combo');
  const serie = 1 + 0.02 * (ci.combo - 1);
  if (ci.crit || ci.combo >= 3) {
    co.textContent = ci.crit ? T.clicCritique.replace('{m}', nombreFr(Math.round(ci.mult * 100) / 100)) : T.clicSerie.replace('{m}', nombreFr(Math.round(serie * 100) / 100));
    co.classList.toggle('crit', ci.crit);
    co.hidden = false;
  }
  clearTimeout(minuterieCombo);
  minuterieCombo = window.setTimeout(() => { co.hidden = true; }, 1200);
  if (e.tuto === 0) e.tuto = 0.5;
  const n = $('#nb-patates');
  n.classList.remove('pop');
  void n.offsetWidth;
  n.classList.add('pop');
}
function attraperGaston(): void {
  if (!toucherGaston(e)) return;
  jouer('gaston');
  toast(T.festin);
  scene.gerbe(195, 200, 18, ['#E85D75', '#F2B134', '#FFF6E0'], 160, 1.1);
  scene.secouer(4);
}

// Alternatives clavier au canvas (accessibilité)
$('#btn-recolter').addEventListener('click', () => {
  debloquerAudio();
  recolter({ x: 195, y: 110 });
});
$('#btn-gaston').addEventListener('click', attraperGaston);
$('#btn-nuit').addEventListener('click', () => NUIT_DEBLOQUEE() && nuitDisponible(e) && basculerNuit(true));
$('#btn-planter').addEventListener('click', () => {
  if (!mjDisponible(e)) return;
  debloquerAudio();
  ouvrirMiniJeu({
    T,
    frappe: (j) => j !== 'rate' && jouer('clic'),
    fin: (s) => {
      const m = appliquerCulture(e, s);
      if (m > 1) jouer('succes');
      sauver(stock, e);
      return T.mjRecompense.replace('{m}', formater(m, e.reglages.langue, 1)).replace('{d}', String(MJ.bonusS));
    },
  });
});

function lancerChamp(jeu: JeuChamp): void {
  if (!(jeu === 'eclair' ? eclairDisponible(e) : mildiouDisponible(e))) return;
  debloquerAudio();
  ouvrirChamp({
    jeu, T,
    touche: (bon) => jouer(bon ? 'clic' : 'coup'),
    fin: (s) => {
      const L = e.reglages.langue;
      let txt: string;
      if (jeu === 'eclair') {
        const g = appliquerEclair(e, s);
        if (g > 0) jouer('succes');
        txt = T.eclairRecompense.replace('{g}', formater(g, L));
      } else {
        const m = appliquerMildiou(e, s);
        if (m > 1) jouer('succes');
        txt = T.mildiouRecompense.replace('{m}', formater(m, L, 1)).replace('{d}', String(MILDIOU.bonusS));
      }
      sauver(stock, e);
      return txt;
    },
  });
}
$('#btn-eclair').addEventListener('click', () => lancerChamp('eclair'));
/** ECR-12 Village (T233) : visible après le tutoriel de base, doré quand une quête est à rendre */
$('#btn-village').addEventListener('click', () => {
  debloquerAudio();
  ouvrirVillage({
    e, T: () => T,
    rendu: (r) => {
      jouer('succes');
      toast(T.queteToast.replace('{o}', T.QUETES[r.quete.id].objectif));
      scene.fete();
      const eqp = r.quete.recompense.eqp;
      if (eqp) toast(T.eqpNouveau.replace('{n}', T.EQP[eqp]));
      sauver(stock, e);
      majVillage();
    },
  });
});
for (const b of document.querySelectorAll<HTMLButtonElement>('.btn-album')) b.addEventListener('click', () => ouvrirAlbum(e, T));
$('#btn-garde-robe').addEventListener('click', () => ouvrirGardeRobe({ e, T: () => T, change: () => { jouer('achat'); sauver(stock, e); } }));
/** GDD §21.1 : bouton Nuit grisé avec compte à rebours pendant la recharge */
function majBoutonNuit(): void {
  const b = $<HTMLButtonElement>('#btn-nuit');
  const r = Math.ceil(attenteNuit(e));
  const t = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
  const txt = r > 0 ? T.nuitAttente.replace('{t}', t) : T.nuitLancer;
  if (b.textContent !== txt) b.textContent = txt;
  const aria = r > 0 ? T.nuitAttenteAria.replace('{t}', t) : T.nuitLancer;
  if (b.getAttribute('aria-label') !== aria) b.setAttribute('aria-label', aria);
  b.disabled = r > 0;
}

/** T254 : écran « Fin de V1 » (FIN-V1.md) ; montré une fois à la fin atteinte, revisible depuis les Crédits */
function ouvrirFin(): void {
  const L = e.reglages.langue;
  const u = url('decor/fin-v1.webp');
  const img = $<HTMLImageElement>('#fin-image');
  img.hidden = !u;
  if (u) img.src = u;
  const stats: [string, string][] = [
    [formater(e.cumul, L), T.finPatates],
    [String(e.nuits), T.finNuits],
    [`${e.varietes.length + e.varietes2.length + e.rares.length}/${ALBUM.pages.flat().length}`, T.finVarietes],
    [`${e.quetes.length}/15`, T.finQuetes],
    // T287 : bilan enrichi
    [duree(e.temps), T.stat.temps],
    [`${e.succes.length}/${SUCCES.length}`, T.stat.succes],
    [titreActif(e) ? T.TIT[titreActif(e)!][0] : '—', T.finTitre2],
    [String(e.ngPlus), T.finNgPlus],
  ];
  $('#fin-stats').replaceChildren(...stats.map(([v, l]) => {
    const d = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = l;
    const dd = document.createElement('dd');
    dd.textContent = v;
    d.append(dt, dd);
    return d;
  }));
  // T287 : épilogue composé selon la partie, puis Nouvelle partie+
  $('#fin-epilogue').replaceChildren(...epilogue(e).map((k) => {
    const p = document.createElement('p');
    p.textContent = T.EPILOGUE[k];
    return p;
  }));
  const ng = ngPlusPossible(e);
  $('#fin-ngplus').hidden = !ng;
  if (ng) {
    $('#fin-trophees').replaceChildren(...TRO_IDS.map((t) => {
      const li = document.createElement('li');
      const deja = e.trophees.includes(t);
      li.className = deja ? 'inconnu' : 'connu';
      const ic = document.createElement('span');
      ic.textContent = '🏆';
      const txt = document.createElement('div');
      const nom = document.createElement('strong');
      nom.textContent = T.TRO[t][0];
      const d = document.createElement('span');
      d.textContent = T.TRO[t][1];
      txt.append(nom, d);
      const b = document.createElement('button');
      b.dataset.tro = t;
      b.textContent = deja ? T.ngDeja : T.ngChoisir;
      b.disabled = deja;
      li.append(ic, txt, b);
      return li;
    }));
  }
  const dlg = $<HTMLDialogElement>('#dlg-fin');
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
$('#fin-trophees').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-tro]');
  if (!b || b.disabled) return;
  const t = b.dataset.tro as TroId;
  confirmer(T.ngConfirmer.replace('{t}', T.TRO[t][0]), () => {
    const n = nouvellePartiePlus(e, t);
    if (!n) return;
    e = n;
    sauver(stock, e);
    document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
    appliquerReglages();
    cleListe = '';
    jouer('victoire');
    toast(T.ngFait.replace('{t}', T.TRO[t][0]));
  });
});
$('#btn-fin-revoir').addEventListener('click', () => { $<HTMLDialogElement>('#dlg-credits').close(); ouvrirFin(); });
function majFin(): void {
  $('#btn-fin-revoir').hidden = !e.finVue;
  if (e.finVue || !finAtteinte(e) || enNuit || document.querySelector('dialog[open]')) return;
  e.finVue = true;
  sauver(stock, e);
  jouer('succes');
  scene.fete();
  ouvrirFin();
}

/** T236 : annonce du changement de monde (pas au chargement) */
let mondeVu = '';
function majMonde(): void {
  const m = mondeDe(e).id;
  if (mondeVu && m !== mondeVu) { toast(T.mondeNouveau.replace('{m}', T.MONDES[m])); scene.fete(); }
  mondeVu = m;
}
let rendablesVus = '';
function majVillage(): void {
  const b = $('#btn-village');
  b.hidden = e.tuto < 3;
  $('#btn-garde-robe').hidden = e.equipement.length === 0;
  const r = rendables(e);
  b.classList.toggle('points', r.length > 0);
  const cle = r.join(',');
  if (cle !== rendablesVus) {
    if (r.some((p) => !rendablesVus.split(',').includes(p)) && !b.hidden) toast(T.queteDispo);
    rendablesVus = cle;
  }
}
$('#btn-rpg').addEventListener('click', () => ouvrirRpg({ e, T, change: () => { jouer('achat'); sauver(stock, e); } }));
/** ECR-08 : bouton « Niv. N », doré s'il reste des points ; toast à chaque niveau gagné */
let niveauVu = -1;
function majRpg(): void {
  const n = niveauDe(e.xp);
  const b = $('#btn-rpg');
  b.hidden = n < 1;
  if (n > niveauVu && niveauVu >= 0) toast(T.rpgNouveau.replace('{n}', String(n)));
  niveauVu = n;
  const pts = pointsLibres(e) > 0;
  const txt = T.rpgBouton.replace('{n}', String(n)) + (pts ? ' ★' : '');
  if (b.dataset.txt !== txt) {
    b.dataset.txt = txt;
    const icone = url('ui/acces-rpg.png');
    const img = icone ? Object.assign(document.createElement('img'), { src: icone, alt: '' }) : null;
    b.replaceChildren(...(img ? [img] : []), txt);
    b.classList.toggle('points', pts);
  }
}
$('#btn-mildiou').addEventListener('click', () => lancerChamp('mildiou'));
$('#btn-croisement').addEventListener('click', () => {
  debloquerAudio();
  ouvrirCroisement({
    e, T: () => T,
    resultat: (nouveau) => {
      jouer(nouveau ? 'succes' : 'coup');
      sauver(stock, e);
    },
  });
});

$('#btn-marche').addEventListener('click', () => {
  if (!marcheDisponible(e)) return;
  debloquerAudio();
  ouvrirMarche({
    T,
    touche: (bon) => jouer(bon ? 'clic' : 'coup'),
    fin: (s) => {
      const dispo = marcheDisponible(e);
      const g = appliquerMarche(e, s);
      if (g > 0) jouer('succes');
      const rare = dispo ? rareMarche(e, s) : null;
      if (rare) toast(T.albumRare.replace('{v}', T.RARES[rare]));
      sauver(stock, e);
      return T.marcheRecompense.replace('{g}', formater(g, e.reglages.langue));
    },
  });
});

/** T268 GDD §23.3 : défis chronométrés et défi du jour */
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const CONTRAINTE = { sansClic: 'contrainteSansClic', sansAchat: 'contrainteSansAchat' } as const;
function carteDefi(id: DefId, jour?: string, facteur = 1): HTMLLIElement {
  const d = DEFIS[id];
  const titre = jour ? `${T.defiDuJour} : ${T.DEF[id][0]}` : T.DEF[id][0];
  const c = d.contrainte ? T[CONTRAINTE[d.contrainte]] : T.contrainteLibre;
  const detail = T.defiDetail.replace('{d}', String(d.duree / 60)).replace('{f}', nombreFr(Math.round(d.facteur * facteur * 100) / 100))
    .replace('{g}', String(d.graines + (jour ? QUOTIDIEN.bonus : 0)));
  const li = carte(titre, `${c} · ${detail}. ${jour ? T.defiDuJourAide.replace('{b}', String(QUOTIDIEN.bonus)) : T.DEF[id][1]}`, undefined, { id, action: jour ? 'quotidien' : 'defi' });
  const b = li.querySelector('button')!;
  const ok = jour ? quotidienDisponible(e, jour) : defiDisponible(e, id);
  b.disabled = !ok;
  b.textContent = ok ? T.defiLancer : e.defi ? T.defiEnCours : jour ? T.defiFait : T.defiRecharge.replace('{t}', mmss(e.defisProchain[id] - e.temps));
  if (jour) li.classList.add('synergie-ok');
  return li;
}
function ouvrirDefis(): void {
  const jour = dateDuJour(Date.now());
  const j = defiDuJour(jour);
  // T271 : défi infini en tête, classement local en bas
  const record = e.classement[0]?.score ?? 0;
  const inf = carte(`♾ ${T.infiniTitre}`, `${T.infiniAide} ${T.infiniRecord.replace('{s}', String(record))}`, undefined, { id: 'infini', action: 'infini' });
  const bi = inf.querySelector('button')!;
  bi.disabled = !infiniDisponible(e);
  bi.textContent = !bi.disabled ? T.defiLancer : e.defi || e.infini ? T.defiEnCours : T.defiRecharge.replace('{t}', mmss(e.infiniProchain - e.temps));
  inf.classList.add('synergie-ok');
  // T290 : boss-rush de la semaine
  const sem = semaineDe(Date.now());
  const dejaG = e.rush.semaine === sem ? e.rush.grainesSemaine : 0;
  const rush = carte(`👑 ${T.rushTitre}`, T.rushAide.replace('{o}', ordreBoss(sem).map((v) => T.VERMINES[v][0]).join(' → ')).replace('{g}', String(dejaG)), undefined, { id: 'rush', action: 'rush' });
  const br = rush.querySelector('button')!;
  br.disabled = !rushDisponible(e) || enNuit;
  br.textContent = rushDisponible(e) ? T.rushLancer : T.rushVerrou.replace('{n}', String(RUSH.nuitsMin));
  rush.classList.add('synergie-ok');
  $('#defis-liste').replaceChildren(inf, rush, carteDefi(j.id, jour, j.facteur), ...DEF_IDS.map((id) => carteDefi(id)));
  $('#rush-classement').replaceChildren(...(e.rush.classement.length ? e.rush.classement : [null]).map((r, i) => {
    const li = document.createElement('li');
    li.textContent = r ? T.rushClassementLigne.replace('{r}', String(i + 1)).replace('{s}', String(r.score)).replace('{d}', r.date) : T.classementVide;
    if (!r) li.className = 'vide';
    return li;
  }));
  $('#rush-recompenses').textContent = T.rushRecompenses.replace('{l}', e.rush.recompenses.length ? e.rush.recompenses.map((id) => `${T.REC[id][0]} (${T.REC[id][1]})`).join(' · ') : T.rushAucune);
  const ol = $('#classement');
  ol.replaceChildren(...(e.classement.length ? e.classement : [null]).map((r, i) => {
    const li = document.createElement('li');
    li.textContent = r ? T.classementLigne.replace('{r}', String(i + 1)).replace('{s}', String(r.score)).replace('{d}', r.date) : T.classementVide;
    if (!r) li.className = 'vide';
    return li;
  }));
  const d = $<HTMLDialogElement>('#dlg-defis');
  if (!d.open) d.showModal();
}
$('#btn-defis').addEventListener('click', ouvrirDefis);
/* ---------- T291 décoration de la ferme ---------- */
function ouvrirDeco(): void {
  const dispo = ornementsDebloques(e);
  $('#deco-liste').replaceChildren(...DECO_EMPLACEMENTS.map((_, i) => {
    const lab = document.createElement('label');
    lab.className = 'deco-emplacement';
    lab.append(T.decoEmplacement.replace('{n}', String(i + 1)));
    const sel = document.createElement('select');
    sel.dataset.i = String(i);
    const opt = (v: string, txt: string) => { const o = document.createElement('option'); o.value = v; o.textContent = txt; return o; };
    const choix = [...new Set([...dispo, ...(e.deco[i] ? [e.deco[i]!] : [])])];
    sel.append(opt('', T.decoVide), ...choix.map((id) => opt(id, T.ORN[id][0])));
    sel.value = e.deco[i] ?? '';
    lab.append(sel);
    return lab;
  }));
  $('#deco-verrou').replaceChildren(...ORN_IDS.filter((id) => !ornementDebloque(e, id)).map((id) => {
    const li = document.createElement('li');
    li.textContent = `🔒 ${T.ORN[id][0]} · ${T.ORN[id][1]}`;
    return li;
  }));
  const d = $<HTMLDialogElement>('#dlg-deco');
  if (!d.open) d.showModal();
}
$('#btn-deco').addEventListener('click', ouvrirDeco);
/* ---------- T295 automatisation des achats ---------- */
function ouvrirAuto(): void {
  const f = $<HTMLFormElement>('#auto-form');
  const remplir = (nom: string, vals: readonly (string | number)[], txt: (v: string | number) => string, val: string | number) => {
    const s = f.elements.namedItem(nom) as HTMLSelectElement;
    s.replaceChildren(...vals.map((v) => { const o = document.createElement('option'); o.value = String(v); o.textContent = txt(v); return o; }));
    s.value = String(val);
  };
  remplir('priorite', PRIORITES, (v) => T.PRIO[v as Priorite], e.auto.priorite);
  remplir('reserve', RESERVES, (v) => `${v} %`, e.auto.reserve);
  remplir('plafond', PLAFONDS, (v) => (v ? String(v) : T.autoAucun), e.auto.plafond);
  (f.elements.namedItem('producteurs') as HTMLInputElement).checked = e.auto.producteurs;
  (f.elements.namedItem('ameliorations') as HTMLInputElement).checked = e.auto.ameliorations;
  const d = $<HTMLDialogElement>('#dlg-auto');
  if (!d.open) d.showModal();
}
$('#btn-auto').addEventListener('click', ouvrirAuto);
/* ---------- T297 journal de ferme ---------- */
function rendreJournal(): void {
  const f = $<HTMLSelectElement>('#journal-filtre');
  const cat = (CATS_JOURNAL as string[]).includes(f.value) ? (f.value as CatJournal) : null;
  daterJournal(e, dateDuJour(Date.now()));
  const l = filtrerJournal(e, cat);
  const L = e.reglages.langue;
  const jour = (d: string) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString(L === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
  let dernier: string | null = null;
  const lignes: HTMLLIElement[] = [];
  for (const x of l) {
    if (x.d !== dernier) {
      dernier = x.d;
      const h = document.createElement('li');
      h.className = 'journal-jour';
      h.textContent = jour(x.d);
      if (h.textContent) lignes.push(h);
    }
    lignes.push(ligneJournal(x));
  }
  if (!lignes.length) { const li = document.createElement('li'); li.className = 'vide'; li.textContent = T.journalVide; lignes.push(li); }
  $('#journal-liste').replaceChildren(...lignes);
}
function ligneJournal(x: ReturnType<typeof filtrerJournal>[number]): HTMLLIElement {
  {
    const li = document.createElement('li');
    const k = x.c === 'succes' ? (T.SUC as Record<string, [string, string]>)[x.k]?.[0] ?? x.k : x.c === 'monde' ? (T.MONDES as Record<string, string>)[x.k] ?? x.k : x.k;
    const quoi = document.createElement('strong');
    quoi.textContent = T.JOURNALT[x.c].replace('{k}', k).replace('{v}', formater(x.v, e.reglages.langue));
    const quand = document.createElement('span');
    quand.textContent = T.journalDuree.replace('{h}', duree(x.t));
    li.append(quoi, quand);
    return li;
  }
}
function ouvrirJournal(): void {
  const f = $<HTMLSelectElement>('#journal-filtre');
  const v = f.value;
  f.replaceChildren(...['', ...CATS_JOURNAL].map((c) => { const o = document.createElement('option'); o.value = c; o.textContent = c ? T.CATJ[c as CatJournal] : T.journalTout; return o; }));
  f.value = v;
  rendreJournal();
  const d = $<HTMLDialogElement>('#dlg-journal');
  if (!d.open) d.showModal();
}
$('#r-journal').addEventListener('click', () => { $<HTMLDialogElement>('#dlg-reglages').close(); ouvrirJournal(); });
$('#journal-filtre').addEventListener('change', rendreJournal);
/* ---------- T297 raccourcis clavier (documentés dans l'Aide) ---------- */
document.addEventListener('keydown', (ev) => {
  const touche = ev.key.toLowerCase();
  if (!e.reglages.raccourcis || ev.ctrlKey || ev.metaKey || ev.altKey || (ev.repeat && touche !== 'r')) return;
  const cible = ev.target as HTMLElement | null;
  if (cible && /^(INPUT|SELECT|TEXTAREA)$/.test(cible.tagName)) return;
  if (document.querySelector('dialog[open]') || !enJeu || enNuit) return;
  const presser = (s: string) => {
    const b = document.querySelector<HTMLButtonElement>(s);
    if (!b || b.hidden || b.disabled || !b.offsetParent) return false;
    b.click();
    return true;
  };
  const fait = touche === 'r' ? presser('#btn-recolter')
    : touche === '1' || touche === '2' || touche === '3' ? presser(`[data-onglet="${['achats', 'ameliorations', 'succes'][Number(touche) - 1]}"]`)
    : touche === 'n' ? presser('#btn-nuit') : touche === 'd' ? presser('#btn-defis') : touche === 'f' ? presser('#btn-rpg') : touche === 'a' ? presser('#btn-auto')
    : touche === 'j' ? (ouvrirJournal(), true) : touche === 's' ? ($('#r-stats').click(), true) : touche === '?' ? ($('#r-aide').click(), true) : false;
  if (fait) ev.preventDefault();
});
$('#auto-form').addEventListener('submit', (ev) => ev.preventDefault());
$('#auto-form').addEventListener('change', () => {
  const f = $<HTMLFormElement>('#auto-form');
  const v = (n: string) => (f.elements.namedItem(n) as HTMLSelectElement).value;
  const prio = v('priorite') as Priorite;
  const reserve = Number(v('reserve'));
  const plafond = Number(v('plafond'));
  e.auto.producteurs = (f.elements.namedItem('producteurs') as HTMLInputElement).checked;
  e.auto.ameliorations = (f.elements.namedItem('ameliorations') as HTMLInputElement).checked;
  if (PRIORITES.includes(prio)) e.auto.priorite = prio;
  if (RESERVES.includes(reserve)) e.auto.reserve = reserve;
  if (PLAFONDS.includes(plafond)) e.auto.plafond = plafond;
  sauver(stock, e);
});
$('#deco-liste').addEventListener('change', (ev) => {
  const s = (ev.target as HTMLElement).closest<HTMLSelectElement>('select[data-i]');
  if (!s) return;
  if (placerOrnement(e, Number(s.dataset.i), (s.value || null) as OrnId | null)) {
    jouer('succes');
    sauver(stock, e);
  }
  ouvrirDeco();
});
$('#defis-liste').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  if (!b || b.disabled) return;
  if (b.dataset.action === 'rush') {
    if (!rushDisponible(e) || enNuit) return;
    $<HTMLDialogElement>('#dlg-defis').close();
    basculerNuit(true, true);
    return;
  }
  const id = b.dataset.id as DefId;
  const ok = b.dataset.action === 'infini' ? lancerInfini(e, ppsHorsSaison(e), dateDuJour(Date.now())) : lancerDefi(e, id, ppsHorsSaison(e), b.dataset.action === 'quotidien' ? dateDuJour(Date.now()) : undefined);
  if (!ok) return;
  jouer('defi');
  sauver(stock, e);
  $<HTMLDialogElement>('#dlg-defis').close();
});
function majDefis(): void {
  const r = majDefi(e);
  if (r) {
    jouer(r.reussi ? 'victoire' : 'echec');
    toast((r.reussi ? T.defiReussi : T.defiEchoue).replace('{n}', T.DEF[r.id][0]).replace('{g}', String(r.graines)));
    if (r.reussi) scene.fete();
    sauver(stock, e);
  }
  const ri = majInfini(e, ppsHorsSaison(e));
  if (ri?.type === 'palier') { jouer('victoire'); toast(T.infiniPalier.replace('{n}', String(ri.palier))); sauver(stock, e); } // #2337 : palier et savoir-faire sauvés aussitôt
  if (ri?.type === 'fin') {
    jouer(ri.score > 0 ? 'victoire' : 'echec');
    toast(T.infiniFin.replace('{s}', String(ri.score)).replace('{g}', String(ri.graines)).replace('{r}', ri.rang ? T.infiniRang.replace('{r}', String(ri.rang)) : ''));
    sauver(stock, e);
  }
  // T274 : musique MUS-03 pendant un défi (jamais pendant la nuit)
  if (!enNuit) choisirMusique(e.defi || e.infini ? 'defi' : 'potager');
  const el = $('#defi');
  if (e.infini) {
    const c = e.infini;
    const ct = paramsPalier(c.palier, 0).contrainte;
    const txt = T.infiniBandeau.replace('{n}', String(c.palier)).replace('{c}', ct ? T[CONTRAINTE[ct]] : T.contrainteLibre)
      .replace('{p}', String(Math.floor(Math.min(1, (e.cumul - c.cumul0) / c.cible) * 100))).replace('{t}', mmss(Math.max(0, c.fin - e.temps)));
    el.hidden = false;
    if (el.textContent !== txt) el.textContent = txt;
    return;
  }
  const a = avanceeDefi(e);
  el.hidden = !a;
  if (a && e.defi) {
    const txt = T.defiBandeau.replace('{n}', T.DEF[e.defi.id][0]).replace('{p}', String(Math.floor(a.part * 100))).replace('{t}', mmss(a.reste));
    if (el.textContent !== txt) el.textContent = txt;
  }
}

/** T269 GDD §23.4 : purée, cours fluctuant, contrats des PNJ */
function majPuree(): void {
  const L = e.reglages.langue;
  const r = majContrat(e);
  const nomPnj = (p: string) => T.PNJ[p as keyof typeof T.PNJ].nom;
  if (r === 'nouveau') jouer('carillon');
  if (r === 'nouveau') toast(T.contratNouveau.replace('{p}', nomPnj(e.contrat!.pnj)));
  if (r === 'expire') toast(T.contratExpire.replace('{p}', nomPnj(['rosalie', 'bartholome', 'vieux-tubercule'][e.contrats % 3])));
  const debloque = pureeParS(e) > 0 || e.puree >= 1;
  $('#btn-puree').hidden = !debloque;
  const d = $<HTMLDialogElement>('#dlg-puree');
  if (!d.open) return;
  const set = (sel: string, txt: string) => { if ($(sel).textContent !== txt) $(sel).textContent = txt; };
  set('#puree-stock', T.pureeStock.replace('{n}', formater(Math.floor(e.puree), L)).replace('{r}', formater(pureeParS(e), L, 2)));
  const c = coursPuree(e.temps);
  const f = coursPuree(e.temps + 30) > c ? '↗' : coursPuree(e.temps + 30) < c ? '↘' : '→';
  set('#puree-cours', T.pureeCours.replace('{c}', `×${nombreFr(c)}`).replace('{f}', f).replace('{p}', formater(PUREE.prix * c, L)));
  set('#puree-vendre10', T.pureeVendre.replace('{n}', '10'));
  $<HTMLButtonElement>('#puree-vendre10').disabled = e.puree < 10;
  $<HTMLButtonElement>('#puree-tout').disabled = e.puree < 1;
  const ct = e.contrat;
  set('#contrat-texte', ct ? T.contratDemande.replace('{p}', nomPnj(ct.pnj)).replace('{q}', formater(ct.qte, L)).replace('{t}', mmss(ct.fin - e.temps))
    : pureeParS(e) > 0 ? T.contratAttente.replace('{t}', mmss(e.contratProchain - e.temps)) : T.contratAucun);
  set('#contrat-recompense', T.contratRecompense.replace('{g}', formater(ppsBase(e) * CONTRATS.ppsS, L)).replace('{n}', String(e.contrats)));
  $('#contrat-livrer').hidden = !ct;
  $<HTMLButtonElement>('#contrat-livrer').disabled = !ct || e.puree < ct.qte;
}
$('#btn-puree').addEventListener('click', () => { $<HTMLDialogElement>('#dlg-puree').showModal(); majPuree(); });
const vendre = (q: number | 'tout') => {
  const g = vendrePuree(e, q);
  if (g > 0) { jouer('caisse'); toast(T.pureeVendu.replace('{g}', formater(g, e.reglages.langue))); majPuree(); }
};
$('#puree-vendre10').addEventListener('click', () => vendre(10));
$('#puree-tout').addEventListener('click', () => vendre('tout'));
$('#contrat-livrer').addEventListener('click', () => {
  if (!livrerContrat(e, ppsBase(e))) return;
  jouer('victoire');
  scene.fete();
  toast(T.contratRempli);
  sauver(stock, e);
  majPuree();
});

/** T272 GDD §24.3 : maîtrises dans le dialogue des talents */
let cleMai = '';
function majMaitrises(): void {
  if (!$<HTMLDialogElement>('#dlg-rpg').open) { cleMai = ''; return; }
  const cle = `${e.savoir}|${e.maitrises.join()}|${e.graines}|${e.reglages.langue}`;
  if (cle === cleMai) return;
  cleMai = cle;
  $('#mai-points').textContent = T.maiPoints.replace('{p}', String(pointsMaitrise(e))).replace('{t}', String(e.savoir));
  $('#mai-liste').replaceChildren(...MAI_IDS.map((id) => {
    const r = MAITRISES[id].rang;
    const li = carte(`${T.MAI[id][0]}`, `${T.maiRang.replace('{r}', String(r)).replace('{c}', String(r))} · ${T.MAI[id][1]}`, undefined, { id, action: 'mai' });
    const b = li.querySelector('button')!;
    const pris = e.maitrises.includes(id);
    b.disabled = pris || !peutChoisir(e, id);
    b.textContent = pris ? T.maiPris : peutChoisir(e, id) ? T.maiChoisir : T.maiBloque;
    li.classList.toggle('synergie-ok', pris);
    return li;
  }));
  const rs = $<HTMLButtonElement>('#mai-respec');
  rs.textContent = T.maiRespec.replace('{g}', String(RESPEC.graines));
  rs.disabled = !e.maitrises.length || e.graines < RESPEC.graines;
}
$('#mai-liste').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-action="mai"]');
  if (!b || b.disabled) return;
  if (choisirMaitrise(e, b.dataset.id as MaiId)) { jouer('maitrise'); sauver(stock, e); majMaitrises(); }
});
/** audit #2309 : confirmation dans un dialogue du jeu (cohérent avec le choix de voie), pas window.confirm */
let siConfirme: (() => void) | null = null;
/** T280 : écran du Terroir (fonder, puis acheter des bonus TER) */
function majTerroir(): void {
  const L = e.reglages.langue;
  const p = pointsGagnables(e);
  $('#terroir-etat').textContent = T.terroirEtat.replace('{t}', String(e.terroirs)).replace('{p}', String(e.pointsTerroir))
    .replace('{b}', String(Math.round(TERROIR.prodParTerroir * 100 * e.terroirs)));
  const f = $<HTMLButtonElement>('#terroir-fonder');
  f.textContent = p >= 1 ? T.terroirFonder.replace('{g}', formater(e.graines, L)).replace('{p}', String(p)) : T.terroirPasPret.replace('{s}', String(TERROIR.seuil)).replace('{n}', formater(e.graines, L));
  f.disabled = p < 1;
  $('#terroir-bonus').replaceChildren(...TER_IDS.map((id) => {
    const li = document.createElement('li');
    const n = niveauTer(e, id);
    const h = document.createElement('strong');
    h.textContent = `${T.TER[id][0]} · ${T.niveau.replace('{n}', String(n))}/${TERROIR.niveauMax}`;
    const d = document.createElement('span');
    d.textContent = T.TER[id][1];
    const c = coutTer(e, id);
    const b = document.createElement('button');
    b.dataset.ter = id;
    b.textContent = c === null ? T.niveauMax : T.terroirAcheter.replace('{c}', String(c));
    b.disabled = c === null || c > e.pointsTerroir;
    li.append(h, d, b);
    return li;
  }));
}
function ouvrirTerroir(): void {
  majTerroir();
  $<HTMLDialogElement>('#dlg-terroir').showModal();
}
$('#terroir-bonus').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-ter]');
  if (!b || b.disabled) return;
  if (acheterTer(e, b.dataset.ter as TerId)) {
    jouer('succes');
    sauvegarder();
    majTerroir();
    $<HTMLButtonElement>(`#terroir-bonus button[data-ter="${b.dataset.ter}"]`).focus();
  }
});
$('#terroir-fonder').addEventListener('click', () => {
  const p = pointsGagnables(e);
  if (p < 1) return;
  confirmer(T.terroirConfirmer.replace('{p}', String(p)), () => {
    if (fonderTerroir(e) < 1) return;
    jouer('succes');
    scene.fete();
    toast(T.terroirFait.replace('{p}', String(p)));
    sauvegarder();
    cleListe = '';
    majTerroir();
  });
});

/** T281 : bestiaire des vermines */
function ouvrirBestiaire(): void {
  const L = e.reglages.langue;
  $('#bestiaire-bonus').textContent = T.bestiaireBonus.replace('{n}', String(especesEtudiees(e))).replace('{m}', String(VERMINE_IDS.length))
    .replace('{b}', String(Math.round((multButinBestiaire(e) - 1) * 100)));
  $('#bestiaire-liste').replaceChildren(...VERMINE_IDS.map((v) => {
    const li = document.createElement('li');
    const vu = ficheDecouverte(e, v);
    li.className = vu ? (ficheEtudiee(e, v) ? 'etudiee' : 'connu') : 'inconnu';
    const fig = document.createElement('span');
    fig.className = 'bestiaire-fig';
    const u = vu ? url(VERMINES[v].sprite ?? `sprites/v-${v}.png`) : undefined;
    if (u) fig.style.backgroundImage = `url("${u}")`;
    else fig.textContent = '?';
    const txt = document.createElement('div');
    const nom = document.createElement('strong');
    nom.textContent = vu ? T.VERMINES[v][0] : '???';
    const d = document.createElement('span');
    const n = tuees(e, v);
    d.textContent = (vu ? `${T.VERMINES[v][1]} ` : '') + T.bestiaireTuees.replace('{n}', formater(n, L))
      .replace('{s}', String(seuilFiche(v, vu))) + (ficheEtudiee(e, v) ? ` · ${T.bestiaireEtudiee}` : '');
    txt.append(nom, d);
    li.append(fig, txt);
    return li;
  }));
  $<HTMLDialogElement>('#dlg-bestiaire').showModal();
}
document.addEventListener('click', (ev) => {
  if ((ev.target as HTMLElement).closest('.btn-bestiaire')) ouvrirBestiaire();
});

/** T281 : titres de ferme (défis) */
function majTitres(): void {
  const obtenus = titresObtenus(e);
  $('#titres-liste').replaceChildren(...TIT_IDS.map((t) => {
    const li = document.createElement('li');
    const ok = obtenus.includes(t);
    li.className = ok ? 'connu' : 'inconnu';
    const fan = document.createElement('span');
    fan.className = 'titre-fanion';
    fan.style.backgroundColor = TITRES[t].couleur;
    const txt = document.createElement('div');
    const nom = document.createElement('strong');
    nom.textContent = T.TIT[t][0];
    const d = document.createElement('span');
    d.textContent = T.TIT[t][1];
    txt.append(nom, d);
    const b = document.createElement('button');
    b.dataset.tit = t;
    const porte = titreActif(e) === t;
    b.textContent = porte ? T.titreRetirer : T.titrePorter;
    b.setAttribute('aria-pressed', String(porte));
    b.disabled = !ok;
    li.append(fan, txt, b);
    return li;
  }));
}
$('#btn-titres').addEventListener('click', () => {
  majTitres();
  $<HTMLDialogElement>('#dlg-titres').showModal();
});
$('#titres-liste').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-tit]');
  if (!b || b.disabled) return;
  const t = b.dataset.tit as TitId;
  if (porterTitre(e, titreActif(e) === t ? null : t)) {
    jouer('achat');
    sauvegarder();
    majTitres();
    $<HTMLButtonElement>(`#titres-liste button[data-tit="${t}"]`).focus();
  }
});

/** T284 : mini-jeux MJ-06..08 */
document.querySelector('.mj-boutons')!.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-mj2]');
  if (!b) return;
  const id = b.dataset.mj2 as Mj2Id;
  if (!mj2Pret(e, id)) return;
  ouvrirJeu2(id, {
    T: () => T,
    fin: (j, score) => {
      const g = appliquerMj2(e, j, score);
      jouer(score >= 0.5 ? 'victoire' : 'echec');
      sauvegarder();
      return T.mj2Recompense.replace('{s}', String(Math.round(score * 100))).replace('{g}', formater(g, e.reglages.langue));
    },
    son: (s) => jouer(s === 'clic' ? 'clic' : s === 'bon' ? 'placer' : 'coup'),
  });
});

/** T284 : quêtes du jour et de la semaine */
function majQuetesDuJour(): void {
  const L = e.reglages.langue;
  const c = compteursQuo(e);
  $('#quo-liste').replaceChildren(...QUO_IDS.map((q) => {
    const d = QUO.quetes[q];
    const p = progresQuo(e.quo, c, q);
    const faite = e.quo.faites.includes(q);
    const li = document.createElement('li');
    li.className = faite ? 'inconnu' : 'connu';
    const ic = document.createElement('span');
    ic.textContent = d.hebdo ? '🗓️' : '📅';
    const txt = document.createElement('div');
    const nom = document.createElement('strong');
    nom.textContent = `${d.hebdo ? T.quoHebdo : T.quoJour} · ${T.QUO[q][0]}`;
    const det = document.createElement('span');
    det.textContent = `${T.QUO[q][1].replace('{c}', formater(p.cible, L))} ${formater(Math.min(p.n, p.cible), L)} / ${formater(p.cible, L)} · ${T.quoRecompense.replace('{g}', String(d.graines)).replace('{s}', d.savoir ? T.quoSavoir.replace('{n}', String(d.savoir)) : '')}`;
    txt.append(nom, det);
    const b = document.createElement('button');
    b.dataset.quo = q;
    b.textContent = faite ? T.quoFaite : T.quoReclamer;
    b.disabled = !quoPrete(e.quo, c, q);
    li.append(ic, txt, b);
    return li;
  }));
}
$('#btn-quo').addEventListener('click', () => {
  majQuo(e.quo, compteursQuo(e), dateDuJour(Date.now()), ppsHorsSaison(e));
  majQuetesDuJour();
  $<HTMLDialogElement>('#dlg-quo').showModal();
});
$('#quo-liste').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-quo]');
  if (!b || b.disabled) return;
  if (reclamerQuete(e, b.dataset.quo as QuoId)) {
    jouer('caisse');
    toast(T.quoGagne);
    sauvegarder();
    majQuetesDuJour();
  }
});

$('#btn-fete').addEventListener('click', () => {
  const id = celebrerFete(e);
  if (!id) return;
  jouer('carillon');
  scene.fete();
  toast(`🎉 ${T.FET[id][0]} : ${T.FET[id][1]}`);
  sauvegarder();
});

/* T310 : recherche dans l'Aide (sans accents ni casse) ; ouvre les sections trouvées */
const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function filtrerAide(): void {
  const q = sansAccent($<HTMLInputElement>('#aide-recherche').value.trim());
  let n = 0;
  for (const d of $$('#aide-liste details')) {
    const ok = !q || sansAccent(d.textContent ?? '').includes(q);
    d.hidden = !ok;
    (d as HTMLDetailsElement).open = !!q && ok;
    if (ok) n++;
  }
  $('#aide-aucun').hidden = n > 0;
}
$('#aide-recherche').addEventListener('input', filtrerAide);
function confirmer(texte: string, action: () => void): void {
  $('#confirmer-texte').textContent = texte;
  siConfirme = action;
  $<HTMLDialogElement>('#dlg-confirmer').showModal();
}
$('#confirmer-oui').addEventListener('click', () => {
  $<HTMLDialogElement>('#dlg-confirmer').close();
  const a = siConfirme;
  siConfirme = null;
  a?.();
});
$('#mai-respec').addEventListener('click', () => {
  confirmer(T.maiRespecConfirmer.replace('{g}', String(RESPEC.graines)), () => {
    if (respecialiser(e)) { jouer('achat'); sauver(stock, e); majMaitrises(); }
  });
});

/** T271 GDD §24.2 : événements aléatoires de la ferme (bandeau, toucher pour chasser les taupes) */
function majEvt(): void {
  const id = majEvenement(e);
  if (id) { jouer('carillon'); toast(`${T.EVT[id][0]} : ${T.EVT[id][1]}`); if (EVENEMENTS_FERME[id].cadeauS) scene.fete(); }
  const b = $<HTMLButtonElement>('#evt');
  const ev = e.evt && e.temps < e.evt.fin ? e.evt : null;
  b.hidden = !ev;
  if (!ev) return;
  const txt = `${T.EVT[ev.id][0]} · ${Math.ceil(ev.fin - e.temps)} s${EVENEMENTS_FERME[ev.id].chassable ? ` · ${T.evtChasser}` : ''}`;
  if (b.textContent !== txt) b.textContent = txt;
}
$('#evt').addEventListener('click', () => { if (chasserEvenement(e)) { jouer('succes'); majEvt(); } });
// T276 : détail de la saison au toucher (le title ne s'affiche qu'au survol)
$('#saison').addEventListener('click', () => toast(T.saisonsAide[saisonCourante(e.temps)]));

/** Icônes pixel des mini-jeux (#1849) à la place des emojis ; repli emoji si l'image manque ou échoue. */
for (const [sel, fic] of [['#btn-planter', 'planter'], ['#btn-eclair', 'recolte'], ['#btn-mildiou', 'mildiou'], ['#btn-croisement', 'croisement'], ['#btn-marche', 'marche-maillet']] as const) {
  const u = url(fic.startsWith('marche') ? `ui/${fic}.png` : `ui/mj-${fic}.png`);
  if (!u) continue;
  const b = $(sel);
  const repli = b.textContent ?? '';
  const img = document.createElement('img');
  img.className = 'mj-icone'; img.alt = ''; img.width = 32; img.height = 32; img.src = u;
  img.addEventListener('error', () => { b.textContent = repli; });
  b.replaceChildren(img);
}

/** Tutoriel des nouveautés (T226) : une annonce par fonction débloquée, une seule fois, après le tutoriel de base. */
const BOUTON_NOUVEAUTE: Record<Nouveaute, string> = {
  planter: '#btn-planter', eclair: '#btn-eclair', mildiou: '#btn-mildiou', croisement: '#btn-croisement', marche: '#btn-marche', nuit: '#btn-nuit', rpg: '#btn-rpg',
  // T273 : nouveautés des vagues 5-6 (pastille sur le bouton ou l'onglet concerné)
  synergies: '[data-onglet="achats"]', defis: '#btn-defis', puree: '#btn-puree', voies: '[data-onglet="ameliorations"]', maitrises: '#btn-rpg',
  recolter: '#btn-recolter', serie: '#combo', fete: '#btn-fete', evt: '#evt',
};
/** T273 : condition d'annonce en plus de la visibilité du bouton */
const CONDITION_NOUVEAUTE: Partial<Record<Nouveaute, () => boolean>> = {
  recolter: () => e.clics >= 5, serie: () => !e.clicInfo.crit && e.clicInfo.combo >= 3,
  synergies: () => synergiesVues().length > 0, voies: () => grainesGagnables(e) >= 1, maitrises: () => e.savoir > 0,
};
let annonceSuivante = 0; // temps réel (ms) : une annonce toutes les 8 s au plus
function annoncerNouveautes(): void {
  // T231 : n'annoncer que si le toast s'affiche tout de suite (file vide, place libre), sinon les 8 s partent avant l'affichage.
  if (e.tuto < 3 || performance.now() < annonceSuivante || fileToasts.length || $('#toasts').childElementCount >= 2) return;
  for (const k of NOUVEAUTES) {
    const b = $(BOUTON_NOUVEAUTE[k]);
    if (b.hidden || e.vus.includes(k) || CONDITION_NOUVEAUTE[k]?.() === false) continue;
    e.vus.push(k);
    annonceSuivante = performance.now() + 8000;
    toast(T.nouveau[k]);
    b.classList.add('nouveau');
    b.addEventListener('click', () => b.classList.remove('nouveau'), { once: true });
    return; // une annonce à la fois
  }
}

/** Boucle moyenne (GDD §2) : prochain producteur à viser et temps estimé. */
function prochainObjectif(): string {
  const v = pps(e);
  let meilleur: { nom: string; s: number } | null = null;
  for (const p of objetsVisibles(e)) {
    const c = cout(baseObjet(e, p.id), e.objets[p.id]);
    if (c <= e.patates || v <= 0) continue;
    const s = (c - e.patates) / v;
    if (!meilleur || s < meilleur.s) meilleur = { nom: T.OBJ[p.id][0], s };
  }
  if (!meilleur || meilleur.s > 3600) return '';
  const t = meilleur.s < 60 ? `${Math.ceil(meilleur.s)} s` : `${Math.ceil(meilleur.s / 60)} min`;
  return T.prochain.replace('{n}', meilleur.nom).replace('{t}', t);
}

/* ---------- tutoriel (§15) : une bulle à la fois ---------- */
let tutoFinA = 0;
/* ---------- T298 compagnon de ferme (GDD §33.1) ---------- */
let cmpVu = '';
let cmpStadeVu: StadeCompagnon | 0 = 0;
let cmpPhrase = 0;
function majCompagnon(): void {
  const b = $('#compagnon');
  b.hidden = e.objets['OBJ-01'] < 1 && !e.saisonsJouees;
  const s = stadeCompagnon(e), t = traitCompagnon(e);
  if (cmpStadeVu && s > cmpStadeVu) toast(T.cmpEvolue.replace('{s}', T.cmpStades[s - 1]));
  cmpStadeVu = s;
  const aria = `${T.cmpAria} · ${T.cmpStades[s - 1]}`;
  if (b.getAttribute('aria-label') !== aria) b.setAttribute('aria-label', aria);
  if (cmpVu === s + t) return;
  cmpVu = s + t;
  b.replaceChildren(dessinCompagnon(s, t));
}
$('#compagnon').addEventListener('click', () => {
  const svg = $('#compagnon svg');
  svg?.classList.remove('saute');
  void svg?.getBoundingClientRect();
  svg?.classList.add('saute');
  const s = stadeCompagnon(e), t = traitCompagnon(e);
  const p = Math.round((COMPAGNON.mult[s] - 1) * 100);
  const ph = T.cmpPhrases[t][cmpPhrase++ % T.cmpPhrases[t].length];
  const r: Record<string, string> = { n: T.cmpNom, s: T.cmpStades[s - 1], t: T.cmpTraits[t], ph, b: p ? T.cmpBonus.replace('{p}', String(p)) : T.cmpAucunBonus, x: T.cmpProchain[s] };
  toast(T.cmpToast.replace(/\{(\w+)\}/g, (m, k: string) => r[k] ?? m));
});

let guideVu = false;
let guideFinJusqua = 0;
function majTuto(): void {
  const bulle = $('#bulle');
  let txt = '';
  if (e.tuto < 1) {
    txt = e.tuto === 0 ? T.tuto[0] : '';
    if (e.patates >= 15 && e.objets['OBJ-01'] === 0) e.tuto = 1;
  }
  if (e.tuto === 1) txt = T.tuto[1];
  if (e.tuto === 2) {
    txt = T.tuto[2];
    tutoFinA ||= e.temps + 4;
    if (e.temps > tutoFinA) e.tuto = 3;
  }
  // T306 : parcours guidé des premières minutes (5 objectifs), puis un mot de fin pendant 6 s
  let guide = false;
  if (!txt && e.tuto >= 3) {
    const g = etapeGuide(e);
    $('[data-onglet="ameliorations"]').classList.toggle('clignote', g === 4 && onglet !== 'ameliorations');
    if (g !== null) { txt = T.guide[g]; guide = true; guideVu = true; }
    else if (guideVu) { guideFinJusqua ||= e.temps + 6; if (e.temps < guideFinJusqua) { txt = T.guideFini; guide = true; } }
  }
  bulle.classList.toggle('guide', guide);
  if (bulle.textContent !== txt) bulle.textContent = txt;
  bulle.hidden = !txt;
}

/* ---------- boucle ---------- */
let avant = performance.now();
let accListe = 0;
function image(maintenant: number): void {
  const dt = Math.min((maintenant - avant) / 1000, 5);
  avant = maintenant;
  if (enJeu) {
    boucle.advance(dt, (pas) => {
      tick(e, pas);
      ecranNuit.pas(pas);
    });
    if (enNuit) {
      ecranNuit.animReduites = scene.animReduites;
      ecranNuit.intensiteSecousse = e.reglages.secousse;
      ecranNuit.dessiner();
      $('#nuit-patates').textContent = formater(e.patates, e.reglages.langue);
      accListe += dt;
      if (accListe > 0.1) {
        accListe = 0;
        ecranNuit.majPanneau();
      }
      requestAnimationFrame(image);
      return;
    }
    if (e.gaston.visible && !gastonVu) scene.placerGaston();
    gastonVu = e.gaston.visible;
    majDefis();
    majPuree();
    majEvt();
    majMaitrises();
    for (const s of verifierSucces(e)) {
      jouer('succes');
      toast(`${T.succesDebloque} : ${T.SUC[s][0]}`);
      scene.fete();
    }
    $('#nb-patates').textContent = formater(e.patates, e.reglages.langue);
    $('#nb-pps').textContent = formater(pps(e), e.reglages.langue, 1);
    // T281 : titre porté dans le bandeau
    const tit = titreActif(e);
    const tt = tit ? `🚩 ${T.TIT[tit][0]}` : '';
    if ($('#titre-ferme').textContent !== tt) { $('#titre-ferme').textContent = tt; $('#titre-ferme').hidden = !tit; }
    const saison = T.saisons[saisonCourante(e.temps)];
    if ($('#saison').textContent !== saison) {
      $('#saison').textContent = saison;
      $('#saison').title = T.saisonsAide[saisonCourante(e.temps)];
      // T237 : bandeau illustré de la saison (T244), repli sur la couleur unie
      const nom = SAISONS_DECOR[saisonCourante(e.temps)];
      // T254 : bandeau animé (2 images) sauf en animations réduites
      const u = (scene.animReduites ? undefined : url(`decor/bandeau-${nom}-anime.webp`)) ?? url(`decor/bandeau-${nom}.webp`);
      $('.bandeau').style.backgroundImage = u ? `url("${u}")` : '';
    }
    // T285 : fête de la saison (à célébrer, puis compte à rebours)
    const fd = feteDisponible(e);
    const bf = $<HTMLButtonElement>('#btn-fete');
    bf.hidden = !fd;
    if (fd) { const t = T.feteBouton.replace('{f}', T.FET[fd][0]); if (bf.textContent !== t) bf.textContent = t; }
    const fa = e.fete && e.temps < e.fete.fin ? e.fete : null;
    $('#fete').hidden = !fa;
    if (fa) { const t = T.feteEnCours.replace('{f}', T.FET[fa.id][0]).replace('{s}', String(Math.ceil(fa.fin - e.temps))); if ($('#fete').textContent !== t) $('#fete').textContent = t; }
    const festin = festinActif(e);
    $('#festin').hidden = !festin;
    $('#btn-gaston').hidden = !e.gaston.visible;
    $('#btn-planter').hidden = !mjDisponible(e);
    $('#btn-eclair').hidden = !eclairDisponible(e);
    $('#btn-croisement').hidden = !croisementDebloque(e);
    majRpg();
    majVillage();
    majMonde();
    majFin();
    annoncerNouveautes();
    $('#btn-mildiou').hidden = !mildiouDisponible(e);
    $('#btn-marche').hidden = !marcheDisponible(e);
    $('#btn-defis').hidden = !defisDebloques(e);
    // T284 : mini-jeux MJ-06..08 (prêts) et quêtes du jour (dès le Tonton Râteau)
    for (const id of MJ2_IDS) $(`#btn-mj0${id.slice(-1)}`).hidden = !mj2Pret(e, id);
    majQuo(e.quo, compteursQuo(e), dateDuJour(Date.now()), ppsHorsSaison(e));
    const quoPretes = QUO_IDS.some((q) => quoPrete(e.quo, compteursQuo(e), q));
    const bq = $('#btn-quo');
    bq.hidden = e.objets['OBJ-02'] < 1 && !e.quo.faites.length;
    $('#btn-deco').hidden = !ornementsDebloques(e).length && !e.deco.some((x) => x);
    majCompagnon();
    const debutant = e.objets['OBJ-01'] < 1 && !e.saisonsJouees && !e.ameliorations.length;
    for (const o of ['ameliorations', 'succes']) {
      const t = $(`[data-onglet="${o}"]`);
      if (t.hidden !== debutant) t.hidden = debutant;
    }
    const ppsCache = e.objets['OBJ-01'] < 1 && !e.saisonsJouees;
    if ($('#nb-pps').parentElement!.hidden !== ppsCache) $('#nb-pps').parentElement!.hidden = ppsCache;
    const ba = $('#btn-auto');
    ba.hidden = !autoDebloque(e);
    ba.classList.toggle('actif', e.auto.producteurs || e.auto.ameliorations);
    bq.classList.toggle('clignote', quoPretes);
    majRegroupement();
    $('#btn-nuit').hidden = !NUIT_DEBLOQUEE();
    majBoutonNuit();
    const culture = e.temps < e.culture.fin && e.culture.mult > 1;
    const fete = e.temps < e.nuitBonusFin;
    const mildiou = e.temps < e.mildiou.fin && e.mildiou.mult > 1;
    $('#culture').hidden = (!culture && !fete && !mildiou) || festin;
    const txtBonus = [
      culture ? T.mjActif.replace('{m}', formater(e.culture.mult, e.reglages.langue, 1)) : '',
      mildiou ? T.mildiouActif.replace('{m}', formater(e.mildiou.mult, e.reglages.langue, 1)) : '',
      fete ? T.nuitFete.replace('{m}', formater(NUIT.victoireMult, e.reglages.langue, 1)) : '',
    ].filter(Boolean).join(' · ');
    if ($('#culture').textContent !== txtBonus) $('#culture').textContent = txtBonus;
    accListe += dt;
    if (accListe > 0.1) {
      accListe = 0;
      const pr = festin ? '' : prochainObjectif();
      if ($('#prochain').textContent !== pr) $('#prochain').textContent = pr;
      majListe();
      majTuto();
    }
    scene.dessiner(e, dt);
  }
  requestAnimationFrame(image);
}

/* ---------- sauvegarde et hors ligne ---------- */
function sauvegarder(): void {
  if (enJeu) sauver(stock, e);
}
function reprise(): void {
  const g = horsLigne(e, Date.now());
  if (g >= 1) {
    $('#gain-retour').textContent = formater(g, e.reglages.langue);
    $('#retour-sugg').replaceChildren(...suggestionsRetour(e, dateDuJour(Date.now()), NUIT_DEBLOQUEE()).map((k) => { const li = document.createElement('li'); li.textContent = T.retourSugg[k]; return li; }));
    $<HTMLDialogElement>('#dlg-retour').showModal();
  }
}
setInterval(sauvegarder, 10_000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sauvegarder();
  else if (enJeu) reprise();
});
window.addEventListener('pagehide', sauvegarder);

/* ---------- écrans ---------- */
/** ECR-01 (maquette T222) : logo PNG, potager et Patator au repos ; repli texte si une image manque. */
function habillerTitre(): void {
  const logo = url('ui/logo.png');
  if (logo) {
    const img = $<HTMLImageElement>('#titre-logo');
    img.src = logo;
    img.width = 640;
    img.height = 137;
    img.hidden = false;
    $('#titre-texte').hidden = true;
  }
  const decor = url('decor/potager.png');
  if (decor) $('#titre-vitrine').style.backgroundImage = `url("${decor}")`;
  const p = url('sprites/patator.png');
  if (p) $('#titre-patator').style.backgroundImage = `url("${p}")`;
  else $('#titre-patator').hidden = true;
}
habillerTitre();

/* ---------- T302 écran d'accueil (GDD §34) ---------- */
function majAccueil(): void {
  const L = e.reglages.langue;
  const li = T.accueilNouv.slice(0, 3).map((t) => { const x = document.createElement('li'); x.textContent = t; return x; });
  $('#accueil-nouv').replaceChildren(...li);
  // T313 : notes de version de la V1 finale, rangées par thème
  $('#accueil-notes-corps').replaceChildren(...T.accueilNotes.flatMap(([theme, lignes]) => {
    const h = document.createElement('h3'); h.textContent = theme;
    const ul = document.createElement('ul'); ul.className = 'accueil-nouv';
    ul.append(...lignes.map((t) => { const x = document.createElement('li'); x.textContent = t; return x; }));
    return [h, ul];
  }));
  const avecPartie = !!chargement.etat;
  $('#accueil-astuce').textContent = T.astuces[astuceDuJour(dateDuJour(Date.now()), T.astuces.length)];
  $('#accueil-progres').hidden = !avecPartie;
  if (avecPartie) {
    const pr = progressionAccueil(e);
    const ligne = (x: Progres) => {
      const d = document.createElement('div');
      d.className = 'progres';
      const l = document.createElement('span');
      l.textContent = T.progres[x.cle];
      const v = document.createElement('strong');
      v.textContent = x.cle === 'saison' ? `${Math.floor((x.v / x.max) * 100)} %` : `${x.v} / ${x.max}`;
      const b = document.createElement('progress');
      b.max = x.max; b.value = x.v;
      b.setAttribute('aria-label', `${T.progres[x.cle]} : ${v.textContent}`);
      d.append(l, v, b);
      return d;
    };
    $('#progres-objectifs').replaceChildren(...pr.objectifs.map(ligne));
    $('#progres-collection').replaceChildren(...pr.collection.map(ligne));
    // galerie : vignettes de ce qui est obtenu (12 au plus), images déjà présentes dans le jeu
    const vign = (chemin: string, nom: string): HTMLLIElement | null => {
      const u = url(chemin);
      if (!u) return null;
      const li = document.createElement('li');
      const i = document.createElement('img');
      i.src = u; i.alt = nom; i.title = nom; i.width = 24; i.height = 24;
      li.append(i);
      return li;
    };
    const items: (HTMLLIElement | null)[] = [
      ...e.rares.map((r) => vign(`sprites/varietes/${r}.png`, r)),
      ...e.varietes2.map((v) => (v in VARIETES2 ? vign(`sprites/varietes/${v.toLowerCase()}.png`, v) : null)),
      ...e.varietes.map((v) => { const b = (HYBRIDES[v as HybrideId] as readonly string[] | undefined)?.[0]; return b ? vign(`sprites/varietes/${b}.png`, v) : null; }),
      ...ornementsDebloques(e).map((o) => vign(`sprites/ornements/orn-${o.slice(-2)}.png`, T.ORN[o][0])),
      ...titresObtenus(e).map((t) => {
        const li = document.createElement('li');
        const f = document.createElement('span');
        f.className = 'titre-fanion';
        f.style.backgroundColor = TITRES[t].couleur;
        f.title = T.TIT[t][0];
        f.setAttribute('role', 'img');
        f.setAttribute('aria-label', T.TIT[t][0]);
        li.append(f);
        return li;
      }),
    ];
    const g = items.filter((x): x is HTMLLIElement => !!x).slice(0, 12);
    $('#galerie').replaceChildren(...g);
    $('#galerie').hidden = !g.length;
  }
  $('#accueil').hidden = !avecPartie;
  $('#btn-journal-titre').hidden = !avecPartie;
  $('#btn-stats-titre').hidden = !avecPartie;
  $('.accueil-acces').classList.toggle('cinq', avecPartie);
  if (!avecPartie) return;
  const r = resumeAccueil(e, dateDuJour(Date.now()));
  const R = T.accueilResume;
  const lignes: [string, string][] = [[R.patates, formater(r.patates, L)], [R.pps, formater(r.pps, L, 1)], [R.graines, formater(r.graines, L)],
    [R.saisons, String(r.saisons)], [R.nuits, String(r.nuits)], [R.quetes, String(r.quetes)], [R.succes, String(r.succes)], [R.temps, duree(r.tempsJeu)], [R.pepin, T.cmpStades[r.stade - 1]]];
  $('#accueil-resume').replaceChildren(...lignes.flatMap(([k, v]) => { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; return [dt, dd]; }));
  $('#accueil-defi').textContent = T.accueilDefi[r.defiJour].replace('{b}', String(QUOTIDIEN.bonus));
  $('#btn-defi-titre').hidden = r.defiJour !== 'dispo';
}
$('#btn-aide-titre').addEventListener('click', () => $('#r-aide').click());
/* ---------- T308 carte de ferme partageable (GDD §34.6) ---------- */
async function ouvrirCarte(): Promise<void> {
  const L = e.reglages.langue;
  const c = carteFerme(e, L);
  const d = $<HTMLDialogElement>('#dlg-carte');
  for (const x of $$('dialog[open]')) if (x !== d) (x as HTMLDialogElement).close();
  if (!d.open) d.showModal();
  await dessinerCarte($<HTMLCanvasElement>('#carte-apercu'), {
    titre: T.carteTitre,
    lignes: c.lignes.map(([k, v]) => [T.carte[k], k === 'pps' ? `${v}${T.parSec}` : v]),
    stade: T.carteStade.replace('{s}', T.cmpStades[c.stade - 1]),
    titreFerme: c.titre ? T.TIT[c.titre][0] : '',
    pied: T.cartePied,
  }, c.titre ? TITRES[c.titre].couleur : null);
}
$('#btn-carte-stats').addEventListener('click', () => void ouvrirCarte());
$('#btn-carte-fin').addEventListener('click', () => void ouvrirCarte());
$('#btn-carte-telecharger').addEventListener('click', () => telechargerCarte($<HTMLCanvasElement>('#carte-apercu'), `patator-ma-ferme-${new Date().toISOString().slice(0, 10)}.png`));
$('#btn-nouv-tout').addEventListener('click', () => $('#r-aide').click());
$('#btn-journal-titre').addEventListener('click', () => ouvrirJournal());
$('#btn-stats-titre').addEventListener('click', () => $('#r-stats').click());
$('#btn-defi-titre').addEventListener('click', () => { $('#btn-jouer').click(); ouvrirDefis(); });

$('#btn-jouer').addEventListener('click', () => {
  debloquerAudio();
  $('#ecr-titre').hidden = true;
  $('#ecr-jeu').hidden = false;
  enJeu = true;
  avant = performance.now();
  if (chargement.etat) reprise();
  else e.t = Date.now();
  majListe();
});
for (const d of $$('dialog')) {
  d.querySelector('.fermer')?.addEventListener('click', () => (d as HTMLDialogElement).close());
}
function ouvrirReglages(): void {
  $<HTMLInputElement>('#r-son').checked = e.reglages.son;
  $<HTMLInputElement>('#r-musique').checked = e.reglages.musique;
  $<HTMLInputElement>('#r-anim').checked = e.reglages.animReduites;
  $<HTMLInputElement>('#r-raccourcis').checked = e.reglages.raccourcis;
  $<HTMLSelectElement>('#r-texte').value = String(e.reglages.texte);
  $<HTMLInputElement>('#r-contraste').checked = e.reglages.contraste;
  $<HTMLInputElement>('#r-daltonien').checked = e.reglages.daltonien;
  $<HTMLInputElement>('#r-vol-son').value = String(Math.round(e.reglages.volSon * 100));
  $<HTMLInputElement>('#r-vol-musique').value = String(Math.round(e.reglages.volMusique * 100));
  $<HTMLInputElement>('#r-secousse').value = String(Math.round(e.reglages.secousse * 100));
  $<HTMLSelectElement>('#r-langue').value = e.reglages.langue;
  $('#r-msg').textContent = '';
  $<HTMLDialogElement>('#dlg-reglages').showModal();
}
$('#btn-reglages').addEventListener('click', ouvrirReglages);
$('#btn-reglages-titre').addEventListener('click', ouvrirReglages);
$('#btn-credits').addEventListener('click', () => {
  // le bilan V1 doit être accessible dès l'écran titre, avant que la boucle de jeu ne tourne (recette #2086)
  $('#btn-fin-revoir').hidden = !e.finVue;
  $<HTMLDialogElement>('#dlg-credits').showModal();
});
/** curseurs 0..100 → réglages 0..1, appliqués en direct pendant le glissement */
function lireCurseurs(): void {
  const v = (id: string) => Math.min(1, Math.max(0, Number($<HTMLInputElement>(id).value) / 100));
  e.reglages.volSon = v('#r-vol-son');
  e.reglages.volMusique = v('#r-vol-musique');
  e.reglages.secousse = v('#r-secousse');
  reglagesSon.volSon = e.reglages.volSon;
  reglagesSon.volMusique = e.reglages.volMusique;
  scene.intensiteSecousse = e.reglages.secousse;
  ecranNuit.intensiteSecousse = e.reglages.secousse;
  majVolumes();
  if (e.reglages.secousse > 0) scene.secouer(4); // aperçu de l'intensité choisie
}
$('#dlg-reglages').addEventListener('input', lireCurseurs);
$('#dlg-reglages').addEventListener('change', () => {
  e.reglages.son = $<HTMLInputElement>('#r-son').checked;
  e.reglages.musique = $<HTMLInputElement>('#r-musique').checked;
  e.reglages.animReduites = $<HTMLInputElement>('#r-anim').checked;
  e.reglages.raccourcis = $<HTMLInputElement>('#r-raccourcis').checked;
  const tx = Number($<HTMLSelectElement>('#r-texte').value);
  e.reglages.texte = TAILLES_TEXTE.includes(tx) ? tx : 1;
  e.reglages.contraste = $<HTMLInputElement>('#r-contraste').checked;
  e.reglages.daltonien = $<HTMLInputElement>('#r-daltonien').checked;
  lireCurseurs();
  e.reglages.langue = $<HTMLSelectElement>('#r-langue').value === 'en' ? 'en' : 'fr';
  appliquerReglages();
  sauver(stock, e);
});
$('#r-exporter').addEventListener('click', () => {
  $<HTMLTextAreaElement>('#r-code').value = exporter(e);
  $<HTMLTextAreaElement>('#r-code').select();
  $('#r-msg').textContent = T.exportOk;
});
$('#r-importer').addEventListener('click', () => {
  try {
    e = importer($<HTMLTextAreaElement>('#r-code').value);
    sauver(stock, e);
    appliquerReglages();
    $('#r-msg').textContent = T.importOk;
  } catch {
    $('#r-msg').textContent = T.importKo;
  }
});
// T257 : sauvegarde en fichier (Blob local, aucune ressource externe)
$('#r-telecharger').addEventListener('click', () => {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([exporter(e)], { type: 'text/plain' }));
  lien.download = `patator-sauvegarde-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  $('#r-msg').textContent = T.telechargeOk;
});
$('#r-fichier').addEventListener('click', () => $<HTMLInputElement>('#r-fichier-choix').click());
$('#r-fichier-choix').addEventListener('change', async (ev) => {
  ev.stopPropagation(); // pas de relecture des réglages sur ce change
  const choix = $<HTMLInputElement>('#r-fichier-choix');
  const fichier = choix.files?.[0];
  choix.value = '';
  if (!fichier || fichier.size > 1_000_000) { $('#r-msg').textContent = T.importKo; return; }
  $<HTMLTextAreaElement>('#r-code').value = (await fichier.text()).trim();
  $<HTMLButtonElement>('#r-importer').click();
});
// T257 : écran Statistiques
/** T273 : page Aide (sections repliables) */
$('#r-aide').addEventListener('click', () => {
  const gl = document.createElement('details');
  gl.className = 'glossaire';
  const gs = document.createElement('summary');
  gs.textContent = T.glossaireTitre;
  const dl = document.createElement('dl');
  for (const [mot, def] of T.glossaire) {
    const dt = document.createElement('dt'); dt.textContent = mot;
    const dd = document.createElement('dd'); dd.textContent = def;
    dl.append(dt, dd);
  }
  gl.append(gs, dl);
  $('#aide-liste').replaceChildren(gl, ...T.aide.map(([titre, texte]) => {
    const d = document.createElement('details');
    const s = document.createElement('summary');
    s.textContent = titre;
    const p = document.createElement('p');
    p.textContent = texte;
    d.append(s, p);
    return d;
  }));
  $<HTMLInputElement>('#aide-recherche').value = '';
  filtrerAide();
  $<HTMLDialogElement>('#dlg-aide').showModal();
});
$('#r-stats').addEventListener('click', () => {
  const liste = $('#stats-liste');
  liste.replaceChildren();
  for (const l of statistiques(e, e.reglages.langue)) {
    const dt = document.createElement('dt');
    dt.textContent = T.stat[l.cle];
    const dd = document.createElement('dd');
    dd.textContent = l.valeur;
    liste.append(dt, dd);
  }
  $<HTMLDialogElement>('#dlg-stats').showModal();
  // T293 : graphiques dessinés une fois le dialogue affiché (tailles CSS connues)
  const L_ = e.reglages.langue;
  const h = e.histo;
  const resume = T.grapheResume.replace('{a}', formater(pps(e), L_)).replace('{m}', formater(Math.max(0, ...h.map((q) => q.p)), L_))
    .replace('{d}', String(h.length > 1 ? Math.round((h[h.length - 1].t - h[0].t) / 60) : 0)).replace('{n}', String(e.histoPrestiges.length))
    .replace('{g}', String(Math.max(0, ...e.histoPrestiges.map((q) => q.g))));
  $('#stats-resume').textContent = resume;
  const G = T.statGraphe;
  for (const [k, v] of [[G.maintenant, `${formater(pps(e), L_)}${T.parSec}`], [G.record, `${formater(Math.max(0, ...h.map((q) => q.p)), L_)}${T.parSec}`],
    [G.duree, duree(h.length > 1 ? h[h.length - 1].t - h[0].t : 0)], [G.prestiges, String(e.histoPrestiges.length)], [G.meilleur, String(Math.max(0, ...e.histoPrestiges.map((q) => q.g)))]]) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    liste.append(dt, dd);
  }
  const cp = $<HTMLCanvasElement>('#stats-courbe');
  cp.setAttribute('aria-label', resume);
  dessinerProduction(cp, h, e.histoPrestiges, (p) => `${formater(p, L_)}/s`, T.grapheVide);
  const cg = $<HTMLCanvasElement>('#stats-prestiges');
  cg.setAttribute('aria-label', T.graphePrestiges);
  dessinerPrestiges(cg, e.histoPrestiges, T.grapheVide);
});
$('#r-effacer').addEventListener('click', () => {
  $<HTMLDialogElement>('#dlg-reglages').close();
  confirmer(T.confirmerEffacer, effacerTout);
});
function effacerTout(): void {
  const langue = e.reglages.langue;
  e = etatInitial();
  e.reglages.langue = langue;
  sauver(stock, e);
  appliquerReglages();
}
window.addEventListener('resize', () => {
  scene.redimensionner();
  ecranNuit.redimensionner();
});

/** T311 : au-delà de 5 icônes, la rangée se replie (les icônes qui clignotent ou sont nouvelles restent) */
function majRegroupement(): void {
  const plus = $<HTMLButtonElement>('#btn-mj-plus');
  const tous = $$('.mj-boutons .btn-planter:not(#btn-mj-plus)');
  const vis = tous.filter((b) => !b.hidden);
  const r = regrouper(vis.map((b) => ({ id: b.id, prio: b.classList.contains('clignote') || b.classList.contains('nouveau') })), mjReplie);
  const montres = new Set(r.montres);
  for (const b of tous) { const c = !b.hidden && !montres.has(b.id); if (b.classList.contains('mj-replie') !== c) b.classList.toggle('mj-replie', c); }
  if (plus.hidden === r.repliable) plus.hidden = !r.repliable;
  const txt = mjReplie ? `+${r.caches}` : '−';
  if (plus.textContent !== txt) plus.textContent = txt;
  const lab = mjReplie ? T.mjPlus.replace('{n}', String(r.caches)) : T.mjMoins;
  if (plus.title !== lab) { plus.title = lab; plus.setAttribute('aria-label', lab); plus.setAttribute('aria-expanded', String(!mjReplie)); }
}
$('#btn-mj-plus').addEventListener('click', () => {
  mjReplie = !mjReplie;
  try { window.localStorage.setItem(CLE_RACCOURCIS, mjReplie ? 'replie' : 'deplie'); } catch { /* stockage fermé */ }
  majRegroupement();
});

chargerPolices();
appliquerReglages();
if (chargement.corrompue) {
  $('#msg-titre').textContent = T.sauvegardeCorrompue;
  $('#titre-alerte').hidden = false;
}
// T305 (UX-T303 n° 1) : la copie mise de côté se télécharge telle quelle
$('#btn-corrompue').addEventListener('click', () => {
  const brut = localStorage.getItem(CLE_CORROMPUE) ?? '';
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([brut], { type: 'text/plain' }));
  lien.download = `patator-sauvegarde-illisible-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
});
requestAnimationFrame(image);
// T257 PWA : jeu jouable hors ligne (sw.js est généré au build ; absent en dev, l'échec est ignoré)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // #2762 : adresse versionnée (sw.js?v=…) : un sw.js gardé en cache par le CDN ne bloque plus l'installation ni la mise à jour
  const v = document.querySelector<HTMLMetaElement>('meta[name="sw-version"]')?.content ?? '';
  window.addEventListener('load', () => { navigator.serviceWorker.register(`./sw.js?v=${encodeURIComponent(v)}`).catch(() => undefined); });
}
// T259 : la bannière d'événement s'efface 3 s après le lancement de la nuit
$('#nuit-panneau').addEventListener('click', (ev) => {
  if (!(ev.target as HTMLElement).closest('[data-a="lancer"]')) return;
  const b = $('#nuit-banniere');
  if (b.hidden) return;
  setTimeout(() => {
    b.classList.add('part');
    setTimeout(() => { b.hidden = true; }, scene.animReduites ? 0 : 600);
  }, 3000);
});

// T311 : écran de chargement retiré une fois le jeu prêt (fondu court, rien si animations réduites)
{ const chg = document.getElementById('chargement'); if (chg) { chg.classList.add('fini'); setTimeout(() => chg.remove(), scene.animReduites || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350); } }
