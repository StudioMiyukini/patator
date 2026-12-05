/* MSCM
@id     patator.ui.nuit
@do     afficher_et_piloter_la_defense_de_nuit
@role   interface
@layer  presentation
@human  ECR-05 Nuit : canvas 390×300 (chemin, emplacements, tours, vermines, tirs) et panneau DOM (poser, améliorer, vendre, lancer, bilan). Logique dans logique/nuit.ts.
*/
import { CHEMIN, EMPLACEMENTS, multMut, MUT_IDS, NUIT, TOURS, VERMINES, type MutId, type TourId, type VermineId } from '../donnees/nuit';

/** T279 : derniers mutateurs choisis (mémoire de session) */
let mutChoix: MutId[] = [];
import type { Textes } from '../donnees/lang-fr';
import { formater } from '../logique/format';
import {
  ameliorerTour, coutAmelioration, coutTour, defenseDe, finirNuit, nouvelleNuit, porteeTour, positionSur, poserTour, tickNuit, vendreTour,
  type BilanNuit, type Bourse, type Defense, type Nuit,
} from '../logique/nuit';
import { image } from './ressources';
import { nouveauRush, type BilanRush } from '../logique/rush';
import { RUSH } from '../donnees/rush';

const L = 390;
const H = 300;
const REPLI_V: Record<VermineId, string> = { doryphore: '🪲', limace: '🐌', rat: '🐀', taupe: '🟤', corbeau: '🐦', mildiou: '🍄', 'rat-garou': '🐺', 'limace-reine': '🐌', grenouille: '🐸', moustique: '🦟' };
const REPLI_T: Record<TourId, string> = { epouvantail: '🎃', arroseur: '💦', poule: '🐔', piege: '🪤', ruche: '🐝' };
const ORDRE: TourId[] = ['epouvantail', 'arroseur', 'poule', 'piege', 'ruche'];

export interface ContexteNuit {
  T: () => Textes;
  langue: () => 'fr' | 'en';
  bourse: Bourse;
  pps: () => number;
  /** TAL-03 : remise sur les tours */
  remise: () => number;
  /** T289 : monde courant = Marais brumeux */
  marais?: () => boolean;
  /** T290 : fin d'un boss-rush (score, graines, récompenses) appliquée par l'appelant */
  finRush?: (n: Nuit) => BilanRush;
  son: (s: 'placer' | 'coup' | 'mort' | 'boss' | 'jingle' | 'succes') => void;
  /** message court (toast) pendant la nuit, ex. changement de phase du boss */
  annonce?: (txt: string) => void;
  /** patates produites depuis l'ouverture de la nuit (pour la part de récolte) */
  recolte: () => number;
  /** bilan appliqué par l'appelant (patates, statistiques) ; renvoie rien */
  fin: (r: BilanNuit) => void;
  quitter: () => void;
  defense: () => Defense;
  /** appelé à chaque changement de tour (pose, niveau, revente) */
  majDefense: (d: Defense) => void;
}

export class EcranNuit {
  nuit: Nuit | null = null;
  lancee = false;
  private sel = -1;
  private signature = '';
  private ctx: CanvasRenderingContext2D;
  private bilan: BilanNuit | null = null;
  private bilanRush: BilanRush | null = null;
  animReduites = false;
  /** T237 : réglage de secousse (0..1), amplitude courante (px) et éclats pixel */
  intensiteSecousse = 0.6;
  /** T286 : barre de vie à fort contraste (jaune cerclé) */
  daltonien = false;
  private secousse = 0;
  private eclats: { x: number; y: number; vx: number; vy: number; vie: number; c: string }[] = [];
  private derniere = 0;

  private secouer(force: number): void {
    if (!this.animReduites) this.secousse = Math.max(this.secousse, force * this.intensiteSecousse);
  }
  private eclater(x: number, y: number, n: number, couleurs: string[]): void {
    if (this.animReduites) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 90;
      this.eclats.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, vie: 0.6, c: couleurs[i % couleurs.length] });
    }
    if (this.eclats.length > 200) this.eclats.splice(0, this.eclats.length - 200);
  }

  constructor(readonly canvas: HTMLCanvasElement, readonly panneau: HTMLElement, readonly c: ContexteNuit) {
    this.ctx = canvas.getContext('2d')!;
    this.redimensionner();
    canvas.addEventListener('pointerdown', (ev) => this.tap(ev));
    panneau.addEventListener('click', (ev) => this.action(ev));
  }

  redimensionner(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = L * dpr;
    this.canvas.height = H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  ouvrir(n: number): void {
    this.nuit = nouvelleNuit(n, this.c.pps(), this.c.defense(), this.c.remise(), mutChoix, this.c.marais?.() ?? false);
    this.lancee = false;
    this.sel = -1;
    this.bilan = null;
    this.bilanRush = null;
    this.majPanneau();
  }

  /** T290 : boss-rush de la semaine (tours du joueur, boss enchaînés) */
  ouvrirRush(semaine: number, nuits: number): void {
    this.ouvrir(nuits + 1);
    this.nuit = nouveauRush(semaine, nuits, this.c.pps(), this.c.defense(), this.c.remise(), this.c.marais?.() ?? false);
    this.majPanneau();
  }

  /** pas fixe de simulation (appelé par la FixedLoop du jeu) */
  pas(dt: number): void {
    const n = this.nuit;
    if (!n || !this.lancee || this.bilan) return;
    const avant = n.tues;
    const bossAvant = n.vermines.some((m) => VERMINES[m.v].boss);
    const phaseAvant = Math.max(0, ...n.vermines.map((m) => (VERMINES[m.v].boss ? m.phase : 0)));
    const vagueAvant = n.vague;
    const tirs = n.tours.map((t) => t?.tir?.t);
    const vivantes = new Map(n.vermines.map((m) => [m.uid, m]));
    const fuitesAvant = n.fuites;
    tickNuit(n, dt);
    // T237 : éclats à la mort (verts, or pour le boss), secousse sur fuite
    const restent = new Set(n.vermines.map((m) => m.uid));
    for (const [uid, m] of vivantes) {
      if (restent.has(uid) || m.pv > 0) continue;
      const q = positionSur(m.d);
      const boss = VERMINES[m.v].boss;
      this.eclater(q.x, q.y, boss ? 40 : 8, boss ? ['#F2B134', '#9BE15D', '#FFF6E0'] : ['#9BE15D', '#5FA83A', '#FFF6E0']);
      if (boss) this.secouer(7);
    }
    if (n.fuites > fuitesAvant) this.secouer(2.5);
    if (n.tues > avant) this.c.son('mort');
    else if (n.tours.some((t, i) => t?.tir && t.tir.t !== tirs[i])) this.c.son('coup');
    if (!bossAvant && n.vermines.some((m) => VERMINES[m.v].boss)) { this.c.son('jingle'); this.secouer(5); }
    const phase = Math.max(0, ...n.vermines.map((m) => (VERMINES[m.v].boss ? m.phase : 0)));
    if (bossAvant && phase > phaseAvant) {
      this.c.son('boss');
      this.secouer(6);
      this.c.annonce?.(this.c.T().nuitPhase.replace('{p}', String(phase)));
    }
    if (n.vague !== vagueAvant) this.majPanneau();
    if (n.finie) this.terminer();
  }

  private terminer(): void {
    const n = this.nuit!;
    if (n.rush) {
      // T290 : pas de vol ni de butin ; score, graines et récompenses
      this.bilanRush = this.c.finRush?.(n) ?? null;
      this.bilan = { victoire: n.bossTues >= RUSH.boss.length, vol: 0, gain: 0, graines: this.bilanRush?.graines ?? 0, boss: n.bossTues };
    } else {
      this.bilan = finirNuit(n, this.c.recolte(), this.c.pps());
      this.c.fin(this.bilan);
    }
    if (this.bilan.victoire) this.c.son('succes');
    this.majPanneau();
  }

  private tap(ev: PointerEvent): void {
    if (!this.nuit || this.bilan) return;
    const r = this.canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * L;
    const y = ((ev.clientY - r.top) / r.height) * H;
    let best = -1;
    EMPLACEMENTS.forEach((p, i) => {
      if (Math.hypot(p.x - x, p.y - y) < 30 && (best < 0 || Math.hypot(p.x - x, p.y - y) < Math.hypot(EMPLACEMENTS[best].x - x, EMPLACEMENTS[best].y - y))) best = i;
    });
    this.sel = best;
    this.majPanneau();
  }

  private action(ev: Event): void {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-a]');
    const n = this.nuit;
    if (!b || b.disabled || !n) return;
    const a = b.dataset.a!;
    if (a === 'choisir') {
      // alternative clavier au toucher du canvas
      this.sel = Number(b.dataset.t);
      this.majPanneau();
      return;
    }
    if (a === 'poser' && poserTour(n, this.c.bourse, this.sel, b.dataset.t as TourId)) this.c.son('placer');
    else if (a === 'ameliorer' && ameliorerTour(n, this.c.bourse, this.sel)) this.c.son('placer');
    else if (a === 'vendre') vendreTour(n, this.c.bourse, this.sel);
    if (a === 'poser' || a === 'ameliorer' || a === 'vendre') this.c.majDefense(defenseDe(n));
    else if (a === 'lancer') { this.lancee = true; this.sel = -1; }
    else if (a === 'mutateur' && !this.lancee) {
      // T279 : bascule d'un mutateur (retenu pour les nuits suivantes de la session)
      const m = b.dataset.t as MutId;
      n.mutateurs = MUT_IDS.filter((x) => (x === m ? !n.mutateurs.includes(x) : n.mutateurs.includes(x)));
      mutChoix = [...n.mutateurs];
    }
    else if (a === 'abandonner') {
      if (!this.lancee) {
        this.nuit = null; // rien n'a commencé : on repart sans pénalité, les tours restent
        this.c.quitter();
        return;
      }
      n.fuites += n.file.length + n.vermines.length;
      n.file = [];
      n.vermines = [];
      n.finie = true;
      this.terminer();
      return;
    } else if (a === 'retour') {
      this.nuit = null;
      this.c.quitter();
      return;
    }
    this.majPanneau();
  }

  /** reconstruit le panneau sous le canvas (appelé aux changements et ~10/s pour les coûts) */
  majPanneau(): void {
    const n = this.nuit;
    const T = this.c.T();
    const L_ = this.c.langue();
    const p = this.panneau;
    if (!n) return;
    const el: (string | HTMLElement)[] = [];
    const bouton = (txt: string, a: string, opts: { t?: string; off?: boolean; cl?: string } = {}) => {
      const b = document.createElement('button');
      b.textContent = txt;
      b.dataset.a = a;
      if (opts.t) b.dataset.t = opts.t;
      b.disabled = !!opts.off;
      if (opts.cl) b.className = opts.cl;
      return b;
    };
    const ligne = (txt: string, cl = 'nuit-info') => {
      const d = document.createElement('p');
      d.className = cl;
      d.textContent = txt;
      return d;
    };
    if (this.bilan && n.rush) {
      const br = this.bilanRush;
      el.push(ligne(T.rushFin.replace('{b}', String(n.bossTues)).replace('{n}', String(RUSH.boss.length)), 'nuit-titre'));
      if (br) {
        el.push(ligne(T.rushScore.replace('{s}', String(br.score)).replace('{r}', String(br.rang))));
        if (br.graines) el.push(ligne(T.rushGraines.replace('{g}', String(br.graines))));
        for (const r of br.nouvelles) el.push(ligne(T.rushRecompense.replace('{r}', T.REC[r][0]), 'nuit-titre'));
      }
      el.push(bouton(T.retourFerme, 'retour', { cl: 'gros' }));
    } else if (this.bilan) {
      el.push(ligne(this.bilan.victoire ? T.nuitVictoire : T.nuitDefaite.replace('{f}', String(n.fuites)), 'nuit-titre'));
      el.push(ligne(T.nuitBilan.replace('{g}', formater(this.bilan.gain, L_)).replace('{v}', formater(this.bilan.vol, L_))));
      if (this.bilan.victoire) el.push(ligne(T.nuitBonus + (this.bilan.graines ? ` · +${this.bilan.graines} 🌰` : '')));
      el.push(bouton(T.retourFerme, 'retour', { cl: 'gros' }));
    } else {
      const restantes = n.file.length + n.vermines.length;
      if (n.rush && this.lancee) el.push(ligne(T.rushEnCours.replace('{v}', String(Math.max(1, n.vague))).replace('{n}', String(RUSH.boss.length)).replace('{b}', String(n.bossTues)).replace('{f}', String(n.fuites))));
      else el.push(ligne(this.lancee ? T.nuitEnCours.replace('{v}', String(Math.max(1, n.vague))).replace('{n}', String(NUIT.vaguesParNuit)).replace('{r}', String(restantes)).replace('{f}', String(n.fuites)) : T.nuitPrep));
      // emplacements au clavier (le canvas reste la voie tactile)
      const emps = document.createElement('div');
      emps.className = 'nuit-emps';
      emps.append(T.nuitEmplacements);
      n.tours.forEach((tr, i) => {
        const b = bouton(tr ? REPLI_T[tr.id] : String(i + 1), 'choisir', { t: String(i) });
        b.setAttribute('aria-label', T.nuitEmplacement.replace('{n}', String(i + 1)) + (tr ? ` · ${T.TOURS[tr.id][0]}` : ''));
        b.setAttribute('aria-pressed', String(i === this.sel));
        emps.append(b);
      });
      el.push(emps);
      const t = this.sel >= 0 ? n.tours[this.sel] : null;
      if (this.sel >= 0 && !t) {
        const g = document.createElement('div');
        g.className = 'nuit-tours';
        for (const id of ORDRE) {
          const c = coutTour(id, n.pps, n.remise);
          const b = bouton(`${REPLI_T[id]} ${T.TOURS[id][0]} · ${formater(c, L_)} 🥔`, 'poser', { t: id, off: c > this.c.bourse.patates });
          b.title = T.TOURS[id][1];
          g.append(b);
        }
        el.push(g);
      } else if (t) {
        const c = coutAmelioration(n, this.sel);
        el.push(ligne(`${REPLI_T[t.id]} ${T.TOURS[t.id][0]} · ${T.niveau.replace('{n}', String(t.niveau))} — ${T.TOURS[t.id][1]}`));
        const g = document.createElement('div');
        g.className = 'ligne';
        g.append(
          bouton(c === null ? T.niveauMax : `${T.ameliorer} · ${formater(c, L_)} 🥔`, 'ameliorer', { off: c === null || c > this.c.bourse.patates }),
          bouton(T.vendre, 'vendre'),
        );
        el.push(g);
      }
      if (!this.lancee && !n.rush) {
        // T279 : mutateurs au choix avant le lancement
        const gm = document.createElement('div');
        gm.className = 'nuit-mutateurs';
        const titre = document.createElement('p');
        titre.textContent = T.nuitMutateurs.replace('{b}', String(Math.round(multMut(n.mutateurs, 'butin') * 100) / 100).replace('.', T.virgule));
        gm.append(titre);
        for (const m of MUT_IDS) {
          const bm = bouton(`${T.MUT[m][0]} · ${T.MUT[m][1]}`, 'mutateur', { t: m });
          bm.setAttribute('aria-pressed', String(n.mutateurs.includes(m)));
          gm.append(bm);
        }
        el.push(gm);
      }
      const g = document.createElement('div');
      g.className = 'ligne';
      if (!this.lancee) g.append(bouton(T.nuitDemarrer, 'lancer', { cl: 'gros' }), bouton(T.bestiaireOuvrir, 'bestiaire', { cl: 'btn-bestiaire' }));
      g.append(bouton(this.lancee ? T.abandonner : T.retourFerme, 'abandonner', { cl: 'danger' }));
      el.push(g);
    }
    const sig = el.map((x) => (typeof x === 'string' ? x : x.outerHTML)).join('');
    if (sig === this.signature) return;
    this.signature = sig;
    // garder le focus clavier sur le bouton équivalent après le nouveau rendu
    const f = document.activeElement as HTMLElement | null;
    const cle = f && p.contains(f) ? `button[data-a="${f.dataset.a}"]${f.dataset.t ? `[data-t="${f.dataset.t}"]` : ''}` : '';
    p.replaceChildren(...el);
    if (cle) p.querySelector<HTMLElement>(cle)?.focus();
  }

  dessiner(): void {
    const c = this.ctx;
    const n = this.nuit;
    const maintenant = performance.now() / 1000;
    const dt = Math.min(0.1, this.derniere ? maintenant - this.derniere : 0);
    this.derniere = maintenant;
    this.secousse *= Math.exp(-8 * dt);
    if (this.secousse < 0.3) this.secousse = 0;
    c.save();
    if (this.secousse > 0) c.translate(Math.round((Math.random() * 2 - 1) * this.secousse), Math.round((Math.random() * 2 - 1) * this.secousse));
    this.dessinerScene(c, n);
    for (const p of this.eclats) {
      p.vie -= dt;
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      c.globalAlpha = Math.max(0, Math.min(1, p.vie * 2));
      c.fillStyle = p.c;
      c.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
    }
    c.globalAlpha = 1;
    this.eclats = this.eclats.filter((p) => p.vie > 0);
    c.restore();
  }

  private dessinerScene(c: CanvasRenderingContext2D, n: Nuit | null): void {
    const fond = image('decor/nuit.png');
    if (fond) c.drawImage(fond, 0, 0, L, H);
    else {
      c.fillStyle = '#1d2b3a';
      c.fillRect(0, 0, L, H);
      c.strokeStyle = '#6b4a2b';
      c.lineWidth = 26;
      c.lineJoin = 'round';
      c.beginPath();
      CHEMIN.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.stroke();
      c.fillStyle = '#c9a36b';
      c.font = '26px sans-serif';
      c.textAlign = 'center';
      c.fillText('🏚️', 372, 218);
    }
    if (!n) return;
    if (n.evenement) this.dessinerEvenement(c, n);
    // T289 : brume verte des Marais brumeux (bandes lentes, figées si animations réduites)
    if (n.marais) {
      c.fillStyle = 'rgba(40,90,60,0.18)';
      c.fillRect(0, 0, L, H);
      const dx = this.animReduites ? 0 : (n.t * 6) % 60;
      c.fillStyle = 'rgba(200,230,210,0.10)';
      for (let y = 40; y < H; y += 70) c.fillRect(-60 + dx, y, L + 60, 14);
    }
    EMPLACEMENTS.forEach((p, i) => {
      const t = n.tours[i];
      if (i === this.sel) {
        c.strokeStyle = '#f2b134';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(p.x, p.y, t ? porteeTour(t) : 18, 0, Math.PI * 2);
        c.stroke();
      }
      if (!t) {
        if (fond) {
          // le décor dessine la case ; repère clair « + » pour la rendre lisible sur le bleu nuit (revue T229)
          c.strokeStyle = 'rgba(255,246,224,0.75)';
          c.lineWidth = 1.5;
          c.setLineDash([3, 3]);
          c.beginPath();
          c.arc(p.x, p.y + 10, 11, 0, Math.PI * 2);
          c.stroke();
          c.setLineDash([]);
          c.fillStyle = 'rgba(255,246,224,0.9)';
          c.font = 'bold 14px sans-serif';
          c.textAlign = 'center';
          c.fillText('+', p.x, p.y + 15);
          return;
        }
        c.fillStyle = 'rgba(242,177,52,0.25)';
        c.beginPath();
        c.arc(p.x, p.y, 16, 0, Math.PI * 2);
        c.fill();
        return;
      }
      const recent = t.tir && n.t - t.tir.t < 0.15;
      // T266 : sprite par niveau (n2, n3 générés ; n4 du designer), sinon le sprite de base
      const nv = t.id === 'ruche' ? `sprites/nuit/ruche-n${Math.min(4, t.niveau)}.png` : t.niveau >= 2 ? `sprites/nuit/${t.id === 'piege' ? 'piege-taupe' : t.id}-n${Math.min(4, t.niveau)}.png` : '';
      const dessine = nv && image(nv) ? this.sprite(nv, 32, 32, 0, 1, p.x, p.y + 16, n.t) : this.sprite(`sprites/t-${t.id}.png`, 32, 48, recent ? 1 : 0, 2, p.x, p.y + 16, n.t);
      if (!dessine) {
        c.font = '26px sans-serif';
        c.textAlign = 'center';
        c.fillText(REPLI_T[t.id], p.x, p.y + 9);
      }
      c.fillStyle = '#f2b134';
      c.font = 'bold 10px sans-serif';
      c.fillText('★'.repeat(t.niveau), p.x, p.y + 24);
      if (recent && !this.animReduites) {
        c.strokeStyle = TOURS[t.id].zone ? 'rgba(120,190,255,.8)' : 'rgba(255,240,180,.9)';
        c.lineWidth = 2;
        for (const q of t.tir!.cibles) {
          c.beginPath();
          c.moveTo(p.x, p.y - 6);
          c.lineTo(q.x, q.y);
          c.stroke();
        }
      }
    });
    for (const m of n.vermines) {
      const q = positionSur(m.d);
      const v = VERMINES[m.v];
      const taille = v.boss ? 64 : 32;
      c.globalAlpha = v.souterrain ? 0.7 : 1;
      // T258 : boss variantes dessinés depuis leur feuille élite 32 px, agrandie ×2
      if (v.sprite) this.aura(c, q.x, q.y, m.v === 'rat-garou' ? '220,40,40' : '242,177,52', n.t);
      // T266 : animation propre à la phase (64 px, une ligne d'images), sinon la feuille 32 px agrandie
      const fPhase = v.sprite ? `sprites/nuit/animations/${m.v}-phase-${m.phase}.png` : '';
      const iPhase = fPhase ? image(fPhase) : undefined;
      const propre = !!v.sprite && (iPhase
        ? this.sprite(fPhase, 64, 64, 0, Math.max(1, Math.floor(iPhase.width / 64)), q.x, q.y + 32, n.t)
        : this.sprite(v.sprite, 32, 32, 0, 4, q.x, q.y + 32, n.t, 2));
      if (propre) this.couronne(c, q.x, q.y - 24);
      const anim = !propre && m.v === 'mildiou' && image(`sprites/nuit/animations/mildiou-roi-phase-${m.phase}.png`)
        ? this.sprite(`sprites/nuit/animations/mildiou-roi-phase-${m.phase}.png`, 64, 64, 0, 6, q.x, q.y + 32, n.t) : false;
      if (!propre && !anim && !this.sprite(`sprites/v-${m.v}.png`, taille, taille, 0, 4, q.x, q.y + taille / 2 - (v.vole ? 10 : 0), n.t)) {
        c.font = v.boss ? '40px sans-serif' : '22px sans-serif';
        c.textAlign = 'center';
        c.fillText(REPLI_V[m.v], q.x, q.y + (v.boss ? 14 : 8) - (v.vole ? 10 : 0));
      }
      c.globalAlpha = 1;
      const w = v.boss ? 40 : 22;
      c.fillStyle = this.daltonien ? '#000' : '#300';
      c.fillRect(q.x - w / 2 - (this.daltonien ? 1 : 0), q.y - taille / 2 - 6 - (this.daltonien ? 1 : 0), w + (this.daltonien ? 2 : 0), this.daltonien ? 5 : 3);
      c.fillStyle = this.daltonien ? '#ffd400' : '#e44';
      c.fillRect(q.x - w / 2, q.y - taille / 2 - 6, (w * Math.max(0, m.pv)) / m.pvMax, 3);
    }
  }

  /** T258 : ambiance des nuits-événements (voile coloré + lune rouge ou pluie des effets du designer) */
  private dessinerEvenement(c: CanvasRenderingContext2D, n: Nuit): void {
    c.fillStyle = n.evenement === 'lune-rouge' ? 'rgba(150,20,20,0.24)' : 'rgba(25,10,45,0.22)';
    c.fillRect(0, 0, L, H);
    if (n.evenement === 'lune-rouge') {
      // lune pleine rouge et son halo (la lune du designer est un croissant doré : gardée pour les nuits ordinaires)
      // T259 : lune pleine rouge en pixels de 4 px (charte pixel art), halo, cratères
      const cx = L - 44, cy = 38, p = 4;
      for (const [r, coul] of [[34, 'rgba(200,40,40,0.14)'], [28, 'rgba(200,40,40,0.22)'], [22, '#c8322e']] as const) {
        c.fillStyle = coul;
        for (let y = -r; y < r; y += p) for (let x = -r; x < r; x += p) if ((x + p / 2) ** 2 + (y + p / 2) ** 2 <= r * r) c.fillRect(cx + x, cy + y, p, p);
      }
      c.fillStyle = '#e8584a'; // reflet
      for (const [x, y] of [[-16, -12], [-12, -16], [-16, -8], [-8, -16]]) c.fillRect(cx + x, cy + y, p, p);
      c.fillStyle = '#8e1b22'; // cratères
      for (const [x, y] of [[-8, -4], [-4, -4], [-8, 0], [4, 4], [8, 4], [4, 8], [0, 12]]) c.fillRect(cx + x, cy + y, p, p);
      return;
    }
    const pluie = image('sprites/nuit/effets/pluie.png');
    if (!pluie) return;
    const dy = this.animReduites ? 0 : Math.floor(n.t * 90) % 64;
    c.globalAlpha = 0.35;
    for (let x = 0; x < L; x += 64) for (let y = -64; y < H; y += 64) c.drawImage(pluie, x, y + dy);
    c.globalAlpha = 1;
  }

  /** T259 : halo pulsé sous les boss variantes (fixe si animations réduites) */
  private aura(c: CanvasRenderingContext2D, x: number, y: number, rgb: string, t: number): void {
    const a = this.animReduites ? 0.3 : 0.22 + 0.12 * Math.sin(t * 4);
    for (const [r, k] of [[34, 0.5], [26, 1]] as const) {
      c.fillStyle = `rgba(${rgb},${a * k})`;
      c.beginPath();
      c.ellipse(x, y + 4, r, r * 0.8, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  /** T259 : petite couronne en pixels (3 px) au-dessus des boss variantes */
  private couronne(c: CanvasRenderingContext2D, x: number, y: number): void {
    const motif = ['X...X...X', 'XX.XXX.XX', 'XXXXXXXXX', 'XXXXXXXXX'];
    const p = 3, x0 = Math.round(x - (motif[0].length * p) / 2);
    for (const contour of [true, false]) {
      motif.forEach((ligne, j) => [...ligne].forEach((ch, i) => {
        if (ch !== 'X') return;
        c.fillStyle = contour ? '#2b1b0e' : j === 2 && i === 4 ? '#c8322e' : '#f2b134';
        const d = contour ? 1 : 0;
        c.fillRect(x0 + i * p - d, y + j * p - d, p + 2 * d, p + 2 * d);
      }));
    }
  }

  private sprite(f: string, w: number, h: number, ligne: number, nb: number, x: number, y: number, t: number, echelle = 1): boolean {
    const img = image(f);
    if (!img) return false;
    const k = this.animReduites ? 0 : Math.floor(t * 6) % nb;
    const W = w * echelle, Hh = h * echelle;
    this.ctx.drawImage(img, k * w, ligne * h, w, h, Math.round(x - W / 2), Math.round(y - Hh), W, Hh);
    return true;
  }
}
