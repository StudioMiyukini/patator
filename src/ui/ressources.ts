/* MSCM
@id     patator.ui.ressources
@do     charger_sprites_sons_polices
@role   chargement
@layer  ui
@human  Ressources du designer (assets/sprites, decor, ui, audio, polices) découvertes à la construction : seuls les fichiers présents sont servis, donc jamais de 404.
*/
/**
 * T249 : seuls les fichiers atteignables par le code partent dans dist/. Exclus : copies de travail du designer
 * (nuit/effets/t-*, v-*, nuit/animations/* hors phases du boss), variantes non branchées (élites,
 * potager-nuit, credits, fin-v1) et images d'interface non utilisées. À retirer de la liste dès qu'on les branche.
 */
const URLS = import.meta.glob([
  '../../assets/{sprites,decor,ui,audio,polices}/**/*.{png,webp,ogg,mp3,woff2}',
  '!../../assets/sprites/nuit/effets/{t,v}-*.png',
  '!../../assets/sprites/nuit/animations/{arroseur,corbeau,doryphore,epouvantail,limace,mildiou-roi,piege-taupe,poule,rat,taupe}.png',
  '!../../assets/sprites/nuit/*-elite.png',
  '!../../assets/decor/{potager-nuit,credits}.*',
  // musiques OGG du designer (T237) : non lues, la musique est synthétisée (donnees/musique.ts) ; à réinclure si le chef les préfère
  '!../../assets/audio/musique/*',
  '!../../assets/ui/{acces-defense,acces-mini-jeux,banniere-nuit,boss-mildiou,cadre-niveau,icone-usine,icone-vague,partage-patator,pwa-192,pwa-512}.*',
], {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

/** url d'une ressource par chemin relatif à assets/ (ex. 'sprites/patator.png'), ou undefined. */
export function url(chemin: string): string | undefined {
  return URLS['../../assets/' + chemin];
}

const images = new Map<string, HTMLImageElement | null>();
/** Image chargée et prête, sinon null (le rendu dessine alors une forme de repli). */
export function image(chemin: string): HTMLImageElement | null {
  if (!images.has(chemin)) {
    const u = url(chemin);
    images.set(chemin, null);
    if (u) {
      const img = new Image();
      img.onload = () => images.set(chemin, img);
      img.src = u;
    }
  }
  return images.get(chemin) ?? null;
}

export function chargerPolices(): void {
  const polices: [string, string][] = [['Baloo 2', 'polices/baloo2.woff2'], ['Nunito', 'polices/nunito.woff2']];
  for (const [nom, chemin] of polices) {
    const u = url(chemin);
    if (!u) continue;
    const f = new FontFace(nom, `url(${u})`, { weight: '400 800' });
    f.load().then((ff) => document.fonts.add(ff)).catch(() => undefined);
  }
}
