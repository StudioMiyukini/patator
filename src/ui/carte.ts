/**
@id patator.ui.carte
@do Dessine la carte de ferme partageable (1200×630) sur un canvas et la télécharge en PNG, sans serveur (T308, GDD §34.6).
@role ui
@layer présentation
@human Images du jeu seulement (même origine, canvas non contaminé) ; repli sur des aplats si une image manque.
*/
import { url } from './ressources';

export interface TextesCarte { titre: string; lignes: [string, string][]; stade: string; titreFerme: string; pied: string }
export const CARTE = { l: 1200, h: 630 };

function charger(chemin: string): Promise<HTMLImageElement | null> {
  const u = url(chemin);
  if (!u) return Promise.resolve(null);
  return new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = u;
  });
}

export async function dessinerCarte(c: HTMLCanvasElement, t: TextesCarte, couleurTitre: string | null): Promise<void> {
  c.width = CARTE.l; c.height = CARTE.h;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const [fond, logo, patate] = await Promise.all([charger('decor/potager.png'), charger('ui/logo.png'), charger('sprites/patator.png')]);
  const police = getComputedStyle(document.body).fontFamily || 'sans-serif';
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, 0, CARTE.l, CARTE.h);
  if (fond) ctx.drawImage(fond, 0, 0, CARTE.l, CARTE.h);
  // Patator (1re image de la planche 4×2) à gauche
  if (patate) ctx.drawImage(patate, 0, 0, patate.naturalWidth / 4, patate.naturalHeight / 2, 90, 230, 320, 320);
  if (logo) ctx.drawImage(logo, 40, 30, 480, 103);
  else { ctx.fillStyle = '#3b2a1a'; ctx.font = `800 80px ${police}`; ctx.fillText('Patator', 60, 120); }
  // panneau crème à droite
  ctx.fillStyle = 'rgba(255, 246, 224, 0.94)';
  ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(600, 40, 560, 550, 24); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8b5a2b'; ctx.font = `800 40px ${police}`; ctx.textBaseline = 'alphabetic';
  ctx.fillText(t.titre, 640, 105);
  let y = 165;
  if (t.titreFerme) {
    if (couleurTitre) { ctx.fillStyle = couleurTitre; ctx.beginPath(); ctx.moveTo(640, y - 24); ctx.lineTo(676, y - 12); ctx.lineTo(640, y); ctx.fill(); }
    ctx.fillStyle = '#3b2a1a'; ctx.font = `700 28px ${police}`; ctx.fillText(t.titreFerme, 690, y);
    y += 50;
  }
  for (const [k, v] of [...t.lignes, [t.stade, ''] as [string, string]]) {
    ctx.fillStyle = '#3b2a1a'; ctx.font = `400 28px ${police}`; ctx.textAlign = 'left';
    ctx.fillText(k, 640, y);
    ctx.font = `800 30px ${police}`; ctx.textAlign = 'right';
    ctx.fillText(v, 1120, y);
    ctx.textAlign = 'left';
    y += 50;
  }
  ctx.fillStyle = '#6b4a2b'; ctx.font = `700 22px ${police}`;
  ctx.fillText(t.pied, 640, 565);
}

export function telechargerCarte(c: HTMLCanvasElement, nom: string): void {
  c.toBlob((b) => {
    if (!b) return;
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(b);
    lien.download = nom;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  }, 'image/png');
}
