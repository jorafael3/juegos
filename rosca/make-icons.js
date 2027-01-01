'use strict';
/* Genera los iconos PNG de la PWA al estilo del juego (balon con estela en rosca).
   No usa librerias: dibuja en un buffer RGBA y lo codifica como PNG con zlib.
   Uso:  node make-icons.js   -> escribe icon-192.png, icon-512.png, icon-maskable.png */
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
    for (let j = -r; j <= r; j++) { const w = Math.sqrt(Math.max(0, r * r - j * j)); for (let i = -w; i <= w; i++) set(cx + i, cy + j, c); }
  };
  return { buf, size, set, rect, disc };
}

function drawIcon(size, pad) {
  const cv = canvas(size), S = size;
  // Fondo: degradado morado -> ink en bandas (como el cielo del juego)
  for (let y = 0; y < S; y++) {
    const t = y / S, c = [Math.round(VIOLET[0] + (INK[0] - VIOLET[0]) * t), Math.round(VIOLET[1] + (INK[1] - VIOLET[1]) * t), Math.round(VIOLET[2] + (INK[2] - VIOLET[2]) * t)];
    cv.rect(0, y, S, 1, c);
  }
  const m = pad * S;                 // margen seguro para version maskable
  const cx = S * 0.54, cy = S * 0.52, r = (S / 2 - m) * 0.42;
  // Estela en rosca: arco curvo que entra desde abajo-izquierda
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = Math.PI * (1.15 - 1.5 * t), rad = r * (2.5 - 1.3 * t);
    const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad + r * 0.6;
    const w = Math.max(2, (S / 40) * (0.3 + t));
    cv.disc(x, y, w + 2, INK);
    cv.disc(x, y, w, i % 8 < 4 ? CORAL : GOLD);
  }
  // Balon
  cv.disc(cx, cy, r + Math.max(2, S / 90), INK);
  cv.disc(cx, cy, r, CREAM);
  // Parches del balon (estilo pixel del juego)
  for (let k = 0; k < 5; k++) {
    const a = k * (Math.PI * 2 / 5) - Math.PI / 2;
    cv.disc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, Math.max(2, r * 0.16), CORAL);
  }
  cv.disc(cx, cy, Math.max(2, r * 0.17), INK);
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

fs.writeFileSync('icon-192.png', drawIcon(192, 0.04));
fs.writeFileSync('icon-512.png', drawIcon(512, 0.04));
fs.writeFileSync('icon-maskable.png', drawIcon(512, 0.14)); // mas margen: el sistema recorta las esquinas
console.log('Iconos generados: icon-192.png, icon-512.png, icon-maskable.png');
