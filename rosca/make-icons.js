'use strict';
/* Genera los iconos PNG de la PWA al estilo del juego (balon con estela en rosca).
   No usa librerias: dibuja en un buffer RGBA y lo codifica como PNG con zlib.
   Uso:  node make-icons.js   -> iconos de la PWA (icon-*.png) y de la APK (android/.../res) */
const zlib = require('zlib'), fs = require('fs');

// ---- Paleta del juego ----
const INK = [26, 19, 38], CORAL = [255, 90, 78], CREAM = [255, 244, 220], GOLD = [255, 201, 60], VIOLET = [47, 32, 76];

// ---- Lienzo RGBA ----
function canvas(size) {
  const buf = Buffer.alloc(size * size * 4);
  const set = (x, y, c) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
  };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const disc = (cx, cy, r, c) => {
    for (let j = Math.ceil(-r); j <= r; j++) { const w = Math.sqrt(Math.max(0, r * r - j * j)); for (let i = -w; i <= w; i++) set(cx + i, cy + j, c); }
  };
  return { buf, size, set, rect, disc };
}

// r0: radio del balon respecto al lado; bg: fondo lleno, redondo o transparente ('full' | 'round' | '')
function drawIcon(S, r0, bg) {
  const cv = canvas(S), r = r0 * S, cx = S * 0.5, cy = S * 0.48;
  if (bg) for (let y = 0; y < S; y++) { // degradado morado -> ink, como el cielo del juego
    const t = y / S, c = VIOLET.map((v, i) => Math.round(v + (INK[i] - v) * t)), w = bg === 'round' ? Math.sqrt(Math.max(0, S * S / 4 - (y + 0.5 - S / 2) ** 2)) : S / 2;
    cv.rect(Math.round(S / 2 - w), y, Math.round(w * 2), 1, c);
  }
  // Estela en rosca: nace lejos a la izquierda, pasa por debajo y termina pegada al balon
  const steps = 160, line = Math.max(1, S / 90);
  for (const edge of [true, false]) for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = Math.PI * (1.15 - 1.35 * t), rad = r * (1.75 - 0.6 * t), w = r * (0.05 + 0.15 * t);
    cv.disc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, edge ? w + line : w, edge ? INK : i % 20 < 10 ? CORAL : GOLD);
  }
  cv.disc(cx, cy, r + line, INK); cv.disc(cx, cy, r, CREAM);
  for (let k = 0; k < 5; k++) { const a = k * (Math.PI * 2 / 5) - Math.PI / 2; cv.disc(cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58, r * 0.16, CORAL); }
  cv.disc(cx, cy, r * 0.17, INK);
  return encodePNG(cv.buf, S, S);
}

// ---- Codificador PNG minimo (RGBA, sin filtro) ----
function encodePNG(rgba, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return c ^ 0xffffffff; }

fs.writeFileSync('icon-192.png', drawIcon(192, 0.25, 'full'));
fs.writeFileSync('icon-512.png', drawIcon(512, 0.25, 'full'));
fs.writeFileSync('icon-maskable.png', drawIcon(512, 0.2, 'full')); // mas margen: el sistema recorta las esquinas
// Iconos y pantalla de carga de la APK
const RES = 'android/app/src/main/res/';
for (const [dpi, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  const dir = RES + 'mipmap-' + dpi + '/';
  fs.writeFileSync(dir + 'ic_launcher.png', drawIcon(48 * k, 0.25, 'full'));
  fs.writeFileSync(dir + 'ic_launcher_round.png', drawIcon(48 * k, 0.22, 'round'));
  fs.writeFileSync(dir + 'ic_launcher_foreground.png', drawIcon(108 * k, 0.155, ''));
}
fs.mkdirSync(RES + 'drawable-nodpi', { recursive: true });
fs.writeFileSync(RES + 'drawable-nodpi/splash_icon.png', drawIcon(1152, 0.165, ''));
console.log('Iconos generados (web y Android)');
