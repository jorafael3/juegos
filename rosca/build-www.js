'use strict';
/* Copia los archivos del juego a www/ (lo que Capacitor embebe en la app nativa).
   No incluye sala.php: en la APK no hay PHP, asi que el modo red queda fuera. */
const fs = require('fs'), path = require('path');

const WEB = [
  'index.html', 'manifest.json', 'sw.js',
  'icon-192.png', 'icon-512.png', 'icon-maskable.png',
  'players.js', 'teams.js', 'ligas.js', 'clubs.js', 'weather.js', 'story.js', 'squad.js',
  'save.js', 'modes.js', 'keeper.js', 'red.js', 'dt.js', 'mercado.js', 'exterior.js',
  'club.js', 'copa.js', 'despacho.js', 'directiva.js', 'rivales.js', 'carreras.js', 'pedidos.js', 'entreno.js',
  'dtred.js', 'estadio.js', 'dtui.js', 'app.js', 'game.js',
];

const out = path.join(__dirname, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let n = 0;
for (const f of WEB) {
  const src = path.join(__dirname, f);
  if (!fs.existsSync(src)) { console.warn('  (falta, se omite):', f); continue; }
  fs.copyFileSync(src, path.join(out, f)); n++;
}
console.log(`www/ listo: ${n} archivos copiados.`);
