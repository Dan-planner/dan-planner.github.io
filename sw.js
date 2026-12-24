/* Guarda la app para abrirla sin internet. Solo sirve sus propios archivos; nunca ve tus datos. */
'use strict';
const VERSION = '6dd2af0823';
const CACHE = `mylife-${VERSION}`;
const FILES = ['manifest.webmanifest', 'icon.png', 'icon-192.png', 'icon-maskable.png'];
const fresh = (file) => new Request(file, { cache: 'reload' });

/** Descarga la página y comprueba que sea la de esta versión: un servidor puede tardar en repartir todos los archivos. */
async function savePage(cache) {
  const page = await fetch(fresh('./'));
  const digest = await crypto.subtle.digest('SHA-256', await page.clone().arrayBuffer());
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (!page.ok || !hash.startsWith(VERSION)) throw new Error('La versión nueva todavía no llega completa');
  await cache.put('index.html', page.clone());
  await cache.put('./', page);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all([savePage(cache), cache.addAll(FILES.map(fresh))]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mylife-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true }))
      .then((hit) => hit || fetch(event.request)),
  );
});

// tocar el aviso de Concentración regresa a la app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then((pages) => (pages[0] ? pages[0].focus() : self.clients.openWindow('./#/concentracion'))));
});
