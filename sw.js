const CACHE = 'daily-timer-shell-static-v29';
const FILES = ['/', '/index.html', '/style.css','/pixel.css','/pixel.js','/classic.css','/dials.js', '/app.js','/chime.js','/game-sound.js','/kitchen.js', '/commerce.js', '/share.js', '/metrics.js', '/timer.js', '/i18n.js', '/privacy.html', '/fonts/plex-sans-400.woff2', '/fonts/plex-sans-500.woff2', '/fonts/plex-sans-600.woff2', '/fonts/plex-sans-700.woff2', '/fonts/plex-mono-500.woff2', '/icon.svg', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest'];
self.addEventListener('install', e => {e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(() => self.skipWaiting()));});
self.addEventListener('activate', e => {e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('daily-timer-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));});
self.addEventListener('fetch', e => {
  const url=new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !FILES.includes(url.pathname) && !url.pathname.startsWith('/guides/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && !url.search) {const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy));}
    return r;
  }).catch(() => caches.match(e.request,{ignoreSearch:true}).then(r => r || (e.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
