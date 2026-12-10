/* MSCM
@id     patator.sw
@do     servir_le_jeu_hors_ligne
@role   infrastructure
@layer  client
@human  T257 PWA : service worker. Précharge tous les fichiers de dist/ (liste et version injectées au build par vite.config.ts),
        page en réseau d'abord (mise à jour rapide, repli sur le cache), fichiers hachés en cache d'abord. Même origine seulement.
*/
const VERSION = '__VERSION__';
const FICHIERS = __FICHIERS__;
const CACHE = 'patator-' + VERSION;

self.addEventListener('install', (ev) => {
  // #2762 : fichier par fichier, sans le cache HTTP du navigateur ; un fichier manquant n'empêche plus l'installation
  ev.waitUntil(caches.open(CACHE)
    .then((c) => Promise.allSettled(FICHIERS.map((f) => fetch(f, { cache: 'reload' }).then((r) => (r.ok ? c.put(f, r) : undefined)))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k.startsWith('patator-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    ev.respondWith(
      fetch(req)
        .then((r) => { if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copie)); } return r; })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }
  ev.respondWith(
    caches.match(req, { ignoreSearch: true }).then((trouve) => trouve || fetch(req).then((r) => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return r;
    })),
  );
});
