/*
 * @id     mge.engine.fsm
 * @do     machines_etats_ia
 * @role   moteur
 * @layer  domaine
 * @human  Décision et comportement, purs et sans DOM : machine à états (entrée / mise à jour / sortie, transitions
 *         gardées évaluées à chaque pas, temps passé dans l'état, historique, retour à l'état précédent) pour l'IA,
 *         les menus ou les phases de jeu ; arbre de comportement compact (séquence, sélecteur, inverseur, répétition,
 *         action, condition, attente) pour des IA plus riches.
 */

export type StateDef<S extends string, C> = {
  enter?: (ctx: C, from: S | undefined) => void;
  update?: (ctx: C, dt: number, time: number) => void;
  exit?: (ctx: C, to: S) => void;
};

export type Transition<S extends string, C> = { from: S | '*'; to: S; when: (ctx: C, time: number) => boolean };

export class StateMachine<S extends string, C = unknown> {
  current: S;
  /** Temps passé dans l'état courant (s). */
  time = 0;
  readonly history: S[] = [];
  private transitions: Transition<S, C>[] = [];

  constructor(readonly states: Readonly<Record<S, StateDef<S, C>>>, initial: S, readonly ctx: C, readonly historySize = 16) {
    this.current = initial;
    states[initial].enter?.(ctx, undefined);
  }

  /** Transition automatique (`'*'` : depuis n'importe quel état), testée dans l'ordre d'ajout à chaque `update`. */
  when(from: S | '*', to: S, guard: (ctx: C, time: number) => boolean) {
    this.transitions.push({ from, to, when: guard });
    return this;
  }

  /** Change d'état (sortie puis entrée), même vers l'état courant (le relance). */
  go(to: S) {
    const from = this.current;
    this.states[from].exit?.(this.ctx, to);
    this.history.push(from);
    if (this.history.length > this.historySize) this.history.shift();
    this.current = to;
    this.time = 0;
    this.states[to].enter?.(this.ctx, from);
  }

  /** Revient à l'état précédent (menu « Retour », fin d'étourdissement…). */
  back() {
    const prev = this.history.pop();
    if (prev === undefined) return false;
    const from = this.current;
    this.states[from].exit?.(this.ctx, prev);
    this.current = prev;
    this.time = 0;
    this.states[prev].enter?.(this.ctx, from);
    return true;
  }

  is(...states: S[]) {
    return states.includes(this.current);
  }

  /** Une transition au plus par pas (pas de cascade infinie), puis mise à jour de l'état courant. */
  update(dt: number) {
    this.time += dt;
    for (const t of this.transitions) {
      if ((t.from === '*' || t.from === this.current) && t.to !== this.current && t.when(this.ctx, this.time)) {
        this.go(t.to);
        break;
      }
    }
    this.states[this.current].update?.(this.ctx, dt, this.time);
  }
}

// ——— Arbre de comportement ———

export type Status = 'success' | 'failure' | 'running';
export type BtNode<C> = { tick(ctx: C, dt: number): Status; reset?(): void };

/** Feuille d'action : la fonction renvoie le statut (une action longue renvoie 'running' tant qu'elle dure). */
export const action = <C>(fn: (ctx: C, dt: number) => Status): BtNode<C> => ({ tick: fn });

/** Condition : succès si vrai, échec sinon. */
export const condition = <C>(fn: (ctx: C) => boolean): BtNode<C> => ({ tick: ctx => (fn(ctx) ? 'success' : 'failure') });

/** Séquence : enchaîne ses enfants tant qu'ils réussissent ; reprend l'enfant en cours au pas suivant. */
export function sequence<C>(...children: BtNode<C>[]): BtNode<C> {
  let i = 0;
  return {
    tick(ctx, dt) {
      while (i < children.length) {
        const s = children[i].tick(ctx, dt);
        if (s === 'running') return s;
        if (s === 'failure') { this.reset!(); return s; }
        i++;
      }
      this.reset!();
      return 'success';
    },
    reset() { i = 0; children.forEach(c => c.reset?.()); },
  };
}

/** Sélecteur : essaie ses enfants dans l'ordre jusqu'au premier qui réussit (priorités d'IA). */
export function selector<C>(...children: BtNode<C>[]): BtNode<C> {
  let i = 0;
  return {
    tick(ctx, dt) {
      while (i < children.length) {
        const s = children[i].tick(ctx, dt);
        if (s === 'running') return s;
        if (s === 'success') { this.reset!(); return s; }
        i++;
      }
      this.reset!();
      return 'failure';
    },
    reset() { i = 0; children.forEach(c => c.reset?.()); },
  };
}

export const invert = <C>(child: BtNode<C>): BtNode<C> => ({
  tick: (ctx, dt) => { const s = child.tick(ctx, dt); return s === 'running' ? s : s === 'success' ? 'failure' : 'success'; },
  reset: () => child.reset?.(),
});

/** Répète l'enfant `times` fois (Infinity : toujours ; renvoie alors 'running'). */
export function repeat<C>(child: BtNode<C>, times = Infinity): BtNode<C> {
  let n = 0;
  return {
    tick(ctx, dt) {
      const s = child.tick(ctx, dt);
      if (s === 'running') return s;
      if (s === 'failure') { n = 0; return s; }
      n++;
      child.reset?.();
      if (n >= times) { n = 0; return 'success'; }
      return 'running';
    },
    reset() { n = 0; child.reset?.(); },
  };
}

/** Attente de `seconds` (running puis success). */
export function wait<C>(seconds: number): BtNode<C> {
  let t = 0;
  return {
    tick(_ctx, dt) { t += dt; if (t >= seconds) { t = 0; return 'success'; } return 'running'; },
    reset() { t = 0; },
  };
}
