/**
@id patator.ui.graphe
@do Statistiques graphiques en canvas, sans ressource : courbe de production (échelle log, repères de prestige) et barres des graines par prestige (T293, GDD §30.2).
@role interface
@layer presentation
@human Couleurs lues sur le canvas (currentColor, accent CSS) : suit le haut contraste. Le texte de résumé est donné à part pour les lecteurs d'écran.
*/
import { cadrer, type PointHisto, type PrestigeHisto } from '../logique/histo';

function preparer(c: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number; encre: string; accent: string } | null {
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const w = c.clientWidth || 320, h = c.clientHeight || 160;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const st = getComputedStyle(c);
  ctx.font = `11px ${st.fontFamily || 'sans-serif'}`;
  return { ctx, w, h, encre: st.color || '#3b2a1a', accent: st.getPropertyValue('--accent').trim() || '#c8780a' };
}

const M = 22;
/** courbe de production ; lignes verticales pointillées aux prestiges ; étiquettes min/max */
export function dessinerProduction(c: HTMLCanvasElement, pts: PointHisto[], prestiges: PrestigeHisto[], etiquette: (p: number) => string, vide: string): void {
  const p = preparer(c);
  if (!p) return;
  const { ctx, w, h, encre, accent } = p;
  ctx.fillStyle = encre; ctx.strokeStyle = encre;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(M, M / 2); ctx.lineTo(M, h - M); ctx.lineTo(w - M / 2, h - M); ctx.stroke();
  if (pts.length < 2) { ctx.textAlign = 'center'; ctx.fillText(vide, w / 2, h / 2); return; }
  const t0 = pts[0].t, t1 = Math.max(t0 + 1, pts[pts.length - 1].t);
  ctx.setLineDash([3, 3]);
  for (const q of prestiges) {
    if (q.t < t0 || q.t > t1) continue;
    const x = M + ((q.t - t0) / (t1 - t0)) * (w - 2 * M);
    ctx.beginPath(); ctx.moveTo(x, M / 2); ctx.lineTo(x, h - M); ctx.stroke();
  }
  ctx.setLineDash([]);
  const xy = cadrer(pts, w, h, M);
  ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
  ctx.beginPath();
  xy.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
  const max = Math.max(...pts.map((q) => q.p));
  ctx.fillStyle = encre; ctx.textAlign = 'left';
  ctx.fillText(etiquette(max), M + 4, M / 2 + 10);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round((t1 - t0) / 60)} min`, w - M / 2, h - 6);
}

/** barres : graines gagnées à chaque prestige (les 20 derniers) */
export function dessinerPrestiges(c: HTMLCanvasElement, prestiges: PrestigeHisto[], vide: string): void {
  const p = preparer(c);
  if (!p) return;
  const { ctx, w, h, encre, accent } = p;
  ctx.fillStyle = encre; ctx.strokeStyle = encre;
  ctx.beginPath(); ctx.moveTo(M, h - M); ctx.lineTo(w - M / 2, h - M); ctx.stroke();
  const ps = prestiges.slice(-20);
  if (!ps.length) { ctx.textAlign = 'center'; ctx.fillText(vide, w / 2, h / 2); return; }
  const max = Math.max(1, ...ps.map((q) => q.g));
  const pas = (w - M * 1.5) / ps.length;
  ps.forEach((q, i) => {
    const bh = (q.g / max) * (h - M * 2);
    ctx.fillStyle = accent;
    ctx.fillRect(M + i * pas + 2, h - M - bh, Math.max(2, pas - 4), bh);
    ctx.fillStyle = encre; ctx.textAlign = 'center';
    if (pas >= 14) ctx.fillText(String(q.g), M + i * pas + pas / 2, h - M - bh - 3);
  });
}
