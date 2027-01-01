'use strict';
/* Service worker de ROSCA: guarda el juego para que abra sin conexion una vez instalado.
   Al cambiar archivos, sube VER (y el ?v= de index.html) para que se recache todo. */
const VER = 'rosca-v69';
// Mismos archivos (y versiones) que carga index.html, para que la cache sea exacta
const V = 69;
const ASSETS = [
  './', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable.png',
  'players.js', 'teams.js', 'ligas.js', 'clubs.js', 'weather.js', 'story.js', 'squad.js',
  'save.js', 'modes.js', 'keeper.js', 'red.js', 'dt.js', 'mercado.js', 'exterior.js',
  'club.js', 'copa.js', 'despacho.js', 'directiva.js', 'rivales.js', 'carreras.js', 'pedidos.js', 'entreno.js',
  'dtred.js', 'estadio.js', 'dtui.js', 'app.js', 'game.js',
].map(p => p.endsWith('.js') ? `${p}?v=${V}` : p);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                 // el multijugador (POST a sala.php) siempre va a la red
  const url = new URL(req.url);
  if (url.pathname.endsWith('sala.php')) return;     // sala de red: nunca se cachea
  // Cache primero; si no esta, red y se guarda para la proxima
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok && url.origin === location.origin) { const copy = res.clone(); caches.open(VER).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit))
  );
});
