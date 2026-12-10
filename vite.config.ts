import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** T257 PWA (+ #2762 version dans index.html) : écrit dist/sw.js depuis sw/sw.js avec la liste des fichiers de dist/ et une version (hash du contenu). */
function serviceWorker(): Plugin {
  return {
    name: 'patator-sw',
    apply: 'build',
    closeBundle() {
      const dist = 'dist';
      const tous = (d: string): string[] => readdirSync(d).flatMap((f) => {
        const p = join(d, f);
        return statSync(p).isDirectory() ? tous(p) : [p];
      });
      const fichiers = tous(dist).filter((p) => !p.endsWith('sw.js')).sort();
      const h = createHash('sha256');
      for (const p of fichiers) h.update(p).update(readFileSync(p));
      const liste = ['./', ...fichiers.map((p) => './' + relative(dist, p).split('\\').join('/'))];
      const version = h.digest('hex').slice(0, 12);
      const sw = readFileSync('sw/sw.js', 'utf-8')
        .replace('__VERSION__', version)
        .replace('__FICHIERS__', JSON.stringify(liste));
      writeFileSync(join(dist, 'sw.js'), sw);
      // #2762 : adresse versionnée du service worker et du manifeste (un cache CDN de sw.js ne bloque plus une mise à jour)
      const page = join(dist, 'index.html');
      const html = readFileSync(page, 'utf-8');
      const neuf = html.replace('<meta name="sw-version" content="dev">', `<meta name="sw-version" content="${version}">`)
        .replace('href="./manifest.webmanifest"', `href="./manifest.webmanifest?v=${version}"`);
      if (neuf === html) throw new Error('patator-sw : balise sw-version introuvable dans index.html');
      writeFileSync(page, neuf);
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: 'public',
  plugins: [serviceWorker()],
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0, target: 'es2020', modulePreload: { polyfill: false } },
  test: { include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] },
} as never);
