importScripts('./version.js');

const scope = new URL(self.registration.scope);
const cachePrefix = `ruinas:${scope.pathname}:v`;
const cacheName = cachePrefix + GAME_VERSION;
const indexURL = new URL('index.html', scope);
const APP_FILES = [
  'index.html',
  'manifest.webmanifest',
  'version.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'personagem/atlas.js',
  'personagem/personagem.js',
  'personagem/assets/walk.png',
  'personagem/assets/dash.png',
  'personagem/assets/attack.png',
  'personagem/assets/death.png',
  'personagem/assets/health-ornament.png',
  'capitulos/capitulo-1/boss/boss.js',
  'capitulos/capitulo-1/boss/assets/enemy-sprites-atlas.png',
  'capitulos/capitulo-1/mapa/cemetery-arena-map.jpg',
  'roman_antique/RomanAntique.ttf',
  'roman_antique/RomanAntique-Italic.ttf'
];
const appURLs = new Set(APP_FILES.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...appURLs].map(url => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const obsolete = names.filter(name => name.startsWith(cachePrefix) && name !== cacheName);
    await Promise.all(obsolete.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  const isGameNavigation = request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === indexURL.pathname);
  const cacheKey = isGameNavigation ? indexURL.href : url.href;
  if (!appURLs.has(cacheKey)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(cacheKey) ?? fetch(request);
  })());
});
