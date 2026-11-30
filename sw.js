importScripts('./version.js');

const scope = new URL(self.registration.scope);
const isLocalDevelopment = ['localhost', '127.0.0.1', '[::1]'].includes(self.location.hostname);
const cachePrefix = `ruinas:${scope.pathname}:v`;
const cacheName = cachePrefix + GAME_VERSION;
const indexURL = new URL('index.html', scope);
const APP_FILES = [
  'index.html',
  'manifest.webmanifest',
  'version.js',
  'audio/graves-under-the-pale-moon.m4a',
  'audio/empty-throne.m4a',
  'dragon-studio-deep-sea-monster-roar-329857.mp3',
  'universfield-sword-blade-slicing-flesh-352708.mp3',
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

async function serveByteRange(response, range) {
  const bounds = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!bounds || (!bounds[1] && !bounds[2])) return response;

  const [, first, last] = bounds;
  const blob = await response.blob();
  const size = blob.size;
  const start = first ? Number(first) : Math.max(size - Number(last), 0);
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }

  return new Response(blob.slice(start, end + 1, blob.type), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`
    }
  });
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    if (isLocalDevelopment) {
      await self.skipWaiting();
      return;
    }
    const cache = await caches.open(cacheName);
    await cache.addAll([...appURLs].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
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
  if (isLocalDevelopment) return;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  const isGameNavigation = request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === indexURL.pathname);
  const cacheKey = isGameNavigation ? indexURL.href : url.href;
  if (!appURLs.has(cacheKey)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(cacheKey);
    if (!response) return fetch(request);
    const range = request.headers.get('Range');
    return range ? serveByteRange(response, range) : response;
  })());
});
