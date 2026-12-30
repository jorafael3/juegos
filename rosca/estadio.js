'use strict';
/* Estadio visto desde arriba para el modo DIRECTOR TÉCNICO: césped con textura, tribunas, vallas, luces y muñequitos.
   Lo que no se mueve se pinta una sola vez en un lienzo aparte; cada cuadro solo dibuja lo vivo (público, banderines, papelitos). */

const TIMES = [ // hora del partido: tonos del césped (claro, oscuro), sombra de la tribuna y color del ambiente
  { id: 'dia', a: [98, 168, 76], b: [82, 150, 66], shade: 0.17, air: null },
  { id: 'tarde', a: [122, 160, 70], b: [104, 142, 60], shade: 0.26, air: '#ff9a4a1c' },
  { id: 'noche', a: [66, 142, 84], b: [54, 124, 74], shade: 0, air: '#1428501c' },
];
const ADS = [['TACOS LUPE', '#d8493c'], ['ROSCA', '#2b7a78'], ['CAFÉ BRUMA', '#7a4b2a'], ['LLANTAS PACO', '#33508f']];
const grain = (x, y) => { let n = Math.imul(x + 374, 374761393) ^ Math.imul(y + 91, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const venues = new Map(); // lienzos ya pintados

// ---------- Césped y líneas ----------
// P: rectángulo de juego; tall: arcos arriba y abajo (si no, a los lados); out: ancho de pasto fuera de las líneas
function paintTurf(c, P, tall, out, time) {
  const x0 = P.x - out, y0 = P.y - out, w = P.w + out * 2, h = P.h + out * 2, img = c.createImageData(w, h), D = img.data, len = tall ? P.h : P.w, wid = tall ? P.w : P.h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (tall ? y - out : x - out) / len, v = (tall ? x - out : y - out) / wid, inside = u >= 0 && u < 1 && v >= 0 && v < 1, base = (Math.floor(u * 14 + 14) % 2 ? time.b : time.a);
    let k = (Math.floor(v * 8 + 8) % 2 ? 3 : -3) + Math.sin(x * 0.061 + y * 0.037) * 3 + Math.sin(x * 0.023 - y * 0.071) * 3; // cortes cruzados y manchas suaves
    const n = grain(x, y), up = grain(x, y - 1); k += (n - 0.5) * 11; if (n < 0.06 || up < 0.045) k -= 15; else if (n > 0.95 || up > 0.965) k += 15; // briznas de uno o dos puntos
    if (!inside) k -= 14; let r = base[0] + k, gg = base[1] + k, b = base[2] + k * 0.7;
    const e = Math.min(u, 1 - u), worn = Math.max(1 - Math.hypot(e / 0.055, (v - 0.5) / 0.11), 0.7 - Math.hypot((e - 0.105) / 0.03, (v - 0.5) / 0.05), 0.75 - Math.hypot((u - 0.5) / 0.045, (v - 0.5) / 0.07));
    if (worn > 0 && grain(x + 500, y) < worn * 0.75) { r = r * 0.5 + 78; gg = gg * 0.6 + 56; b = b * 0.6 + 26; } // pasto gastado en las áreas y el centro
    const i = (y * w + x) * 4; D[i] = r; D[i + 1] = gg; D[i + 2] = b; D[i + 3] = 255;
  }
  c.putImageData(img, x0, y0);
  const dot = (x, y) => { c.fillStyle = grain(Math.round(x) + 77, Math.round(y)) < 0.16 ? '#e6f0dca0' : '#f0f7e8e8'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }; // cal un poco gastada
  const at = (u, v) => tall ? [P.x + v * (P.w - 1), P.y + u * (P.h - 1)] : [P.x + u * (P.w - 1), P.y + v * (P.h - 1)];
  const line = (u0, v0, u1, v1) => { const [a, b] = at(u0, v0), [p, q] = at(u1, v1), n = Math.ceil(Math.max(Math.abs(p - a), Math.abs(q - b))); for (let i = 0; i <= n; i++) dot(lerp(a, p, i / n), lerp(b, q, i / n)); };
  const ring = (u, v, r, ok) => { const [a, b] = at(u, v), n = Math.ceil(r * 7), seen = new Set(); for (let i = 0; i < n; i++) { const x = Math.round(a + Math.cos(i * 6.2832 / n) * r), y = Math.round(b + Math.sin(i * 6.2832 / n) * r), key = x + ',' + y; if (!seen.has(key) && ok(x, y)) { seen.add(key); dot(x, y); } } };
  const R = len * 0.087, inP = (x, y) => x >= P.x && x < P.x + P.w && y >= P.y && y < P.y + P.h, depth = (x, y) => tall ? Math.min(y - P.y, P.y + P.h - 1 - y) : Math.min(x - P.x, P.x + P.w - 1 - x);
  line(0, 0, 1, 0); line(0, 1, 1, 1); line(0, 0, 0, 1); line(1, 0, 1, 1); line(0.5, 0, 0.5, 1); ring(0.5, 0.5, R, () => true);
  for (const s of [0, 1]) {
    const U = u => s ? 1 - u : u; for (const [d, half] of [[0.157, 0.295], [0.052, 0.14]]) { line(U(0), 0.5 - half, U(d), 0.5 - half); line(U(0), 0.5 + half, U(d), 0.5 + half); line(U(d), 0.5 - half, U(d), 0.5 + half); }
    ring(U(0.105), 0.5, R, (x, y) => depth(x, y) > len * 0.157); for (const v of [0, 1]) ring(U(0), v, 4, inP); const [a, b] = at(U(0.105), 0.5); c.fillStyle = '#f4f7e8'; c.fillRect(Math.round(a), Math.round(b), 2, 2);
  }
  { const [a, b] = at(0.5, 0.5); c.fillStyle = '#f4f7e8'; c.fillRect(Math.round(a) - 1, Math.round(b) - 1, 3, 3); }
  const mouth = Math.round(wid * 0.17), deep = Math.min(7, out - 1); // arcos con red
  for (const s of [0, 1]) for (let i = 0; i < mouth; i++) for (let j = 0; j <= deep; j++) {
    const post = i === 0 || i === mouth - 1 || j === 0, v = i - mouth / 2, col = post ? '#ffffff' : (i + j) % 3 === 0 || (i - j + 30) % 3 === 0 ? '#ffffff88' : '#0a1a1440';
    c.fillStyle = col; const e = s ? j : -j; if (tall) c.fillRect(Math.round(P.x + P.w / 2 + v), P.y + (s ? P.h - 1 : 0) + e, 1, 1); else c.fillRect(P.x + (s ? P.w - 1 : 0) + e, Math.round(P.y + P.h / 2 + v), 1, 1);
  }
}

// ---------- Estadio completo ----------
function stamp(c, str, x, y, col) { let cx = x; c.fillStyle = col; for (const q of glyphs(str)) { for (let i = 0; i < q.w * 5; i++) if (q.b[i] === '1') c.fillRect(cx + i % q.w, y + Math.floor(i / q.w), 1, 1); if (q.mark) c.fillRect(cx + 1, y - 2, 1, 1); cx += q.w + 1; } }
function stadium(w, h, home, away, time, full = 1) { // full: qué parte de los asientos está ocupada
  // tribunas alrededor, todo en un lienzo de w x h
  const key = [w, h, home.name, away.name, time.id, Math.round(full * 20)].join(), old = venues.get(key); if (old) return old;
  const can = document.createElement('canvas'), c = can.getContext('2d'); can.width = w; can.height = h; const R = (col, x, y, a, b) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const tall = w < 330, out = 8, bd = 8, side = tall ? 6 : 24, up = tall ? 24 : 26, down = tall ? 12 : 13; // tribuna mínima a cada lado
  let pw = w - 2 * (side + bd + out), ph = h - up - down - 2 * (bd + out); if (tall) pw = Math.min(pw, Math.round(ph * 0.74)); else pw = Math.min(pw, Math.round(ph * 1.62)); pw -= pw % 2;
  const P = { x: Math.round((w - pw) / 2), y: up + bd + out, w: pw, h: ph }, B = { x: P.x - out - bd, y: P.y - out - bd, w: pw + 2 * (out + bd), h: ph + 2 * (out + bd) }, fans = [], step = 6;
  R('#2a1f3d', 0, 0, w, h);
  const kits = [home.kit, away.kit], rows = Math.ceil(Math.max(B.x, B.y, w - B.x - B.w, h - B.y - B.h) / step) + 1, night = time.id === 'noche';
  for (let r = rows; r >= 0; r--) { // de afuera hacia adentro: cada fila es un escalón más bajo
    const o = r * step, x0 = B.x - o - step, y0 = B.y - o - step, x1 = B.x + B.w + o + step, y1 = B.y + B.h + o + step, t = clamp(1 - r / 16, 0.35, 1), tone = r === 3 ? [122, 104, 140] : r % 2 ? [92, 74, 112] : [78, 62, 98]; R(`rgb(${tone.map(v => Math.round(v * (0.45 + t * 0.5) * (night ? 0.72 : 1))).join()})`, x0, y0, x1 - x0, y1 - y0); R('#00000038', x0, y0, x1 - x0, 1); R('#00000038', x0, y0, 1, y1 - y0);
    if (r === 3) continue; // pasillo entre bandejas
    const seat = (x, y, along, right) => {
      if (x < 1 || y < 4 || x > w - 4 || y > h - 1) return; if ((along + 4000) % 46 < 5) { R('#ffffff14', x - 1, y - 3, 5, 5); return; } // escaleras
      const n = grain(x, y), k = grain(y, x), guest = right && r < 9; if (n < 0.09 || grain(x + 31, y * 3 + 7) > full) { R('#00000030', x, y - 1, 4, 2); return; } const kit = kits[guest ? 1 : 0], col = k < 0.5 ? kit.shirt : k < 0.7 ? (kit.trim || kit.sleeve) : ['#f1e8d0', '#6b7a99', '#c86b85', '#3f8f86', '#e0b04a'][Math.floor(n * 97) % 5];
      const f = { x, y, c: tint(col, 0.5 + t * (night ? 0.34 : 0.48)), s: tint(SKINS[Math.floor(n * 53) % 4], 0.6 + t * 0.36), p: k * 40, g: guest ? 1 : 0 }; fans.push(f); R(f.c, x, y - 1, 4, 3); R(f.s, x + 1, y - 3, 2, 2);
    };
    const corner = tall ? 0.2 : 0.3; // la visita ocupa una esquina
    for (let x = x0 + 1 + r % 2 * 2; x < x1 - 3; x += 5) { seat(x, y0 + 4, x, x > B.x + B.w * (1 - corner) ); seat(x, y1 - 2, x, false); }
    for (let y = y0 + 9; y < y1 - 6; y += 5) { seat(x0 + 1, y, y, false); seat(x1 - 5, y, y, y < B.y + B.h * 0.32); }
  }
  // vallas de publicidad
  R(INK, B.x - 1, B.y - 1, B.w + 2, B.h + 2); let i = 0;
  for (const y of [B.y, B.y + B.h - bd]) for (let x = B.x; x < B.x + B.w;) { const [t, col] = ADS[i++ % 4], a = Math.min(textWidth(t, 1) + 12, B.x + B.w - x); R(col, x, y, a - 1, bd - 1); R('#ffffff30', x, y, a - 1, 1); if (a > textWidth(t, 1) + 4) stamp(c, t, x + Math.floor((a - textWidth(t, 1)) / 2), y + 1, '#fff6dc'); x += a; }
  for (const x of [B.x, B.x + B.w - bd]) for (let y = B.y + bd; y < B.y + B.h - bd; y += 26) { const a = Math.min(26, B.y + B.h - bd - y), col = ADS[i++ % 4][1]; R(col, x, y, bd - 1, a - 1); R('#ffffff30', x, y, 1, a - 1); for (let q = 4; q < a - 4; q += 4) R('#fff6dcb0', x + 3, y + q, 2, 2); }
  paintTurf(c, P, tall, out, time);
  // bancos de suplentes
  for (const [s, at] of [[0, 0.34], [1, 0.56]]) for (let q = 0; q < 1; q++) { const L = tall ? P.h : P.w, a = Math.round(at * L), n = Math.round(L * 0.1), kit = kits[s]; if (tall) { R(INK, P.x - out - 1, P.y + a - 1, 6, n + 2); R('#d6deea', P.x - out, P.y + a, 2, n); for (let k = 3; k < n - 1; k += 4) { R(kit.shirt, P.x - out + 2, P.y + a + k, 3, 2); R(SKINS[k % 4], P.x - out + 2, P.y + a + k - 1, 2, 1); } } else { R(INK, P.x + a - 1, P.y - out - 1, n + 2, 7); R('#d6deea', P.x + a, P.y - out, n, 2); for (let k = 2; k < n - 2; k += 4) { R(kit.shirt, P.x + a + k, P.y - out + 4, 3, 2); R(SKINS[k % 4], P.x + a + k + 1, P.y - out + 2, 2, 2); } } }
  // luz: sombra de la tribuna de día, torres encendidas de noche
  const T = { x: B.x + bd, y: B.y + bd, w: B.w - bd * 2, h: B.h - bd * 2 }; c.save(); c.beginPath(); c.rect(T.x, T.y, T.w, T.h); c.clip();
  if (time.shade) { c.fillStyle = '#10204c42'; const d = T.h * time.shade; for (let x = 0; x < T.w; x++) c.fillRect(T.x + x, T.y, 1, Math.round(d + (x / T.w - 0.5) * d * 0.5) + (Math.floor(x / 9) % 2)); }
  if (night) for (const [x, y] of [[B.x, B.y], [B.x + B.w, B.y], [B.x, B.y + B.h], [B.x + B.w, B.y + B.h]]) { const rad = Math.max(P.w, P.h) * 0.55, gr = c.createRadialGradient(x, y, 4, x, y, rad); gr.addColorStop(0, '#fff6d04a'); gr.addColorStop(0.35, '#f4fbdc20'); gr.addColorStop(1, '#fff6d000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }
  c.restore();
  if (time.air) R(time.air, 0, 0, w, h);
  if (!tall) for (const [x, y] of [[B.x - 14, B.y - 12], [B.x + B.w + 4, B.y - 12]]) { R(INK, x - 1, y - 1, 12, 9); for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) R(night ? '#fffbe0' : '#b9c4d6', x + a * 4, y + b * 4, 2, 3); R('#3a3348', x + 4, y + 8, 2, 6); }
  const v = { can, P, B, fans, tall, w, h, kits, night }; if (venues.size > 3) venues.delete(venues.keys().next().value); venues.set(key, v); return v;
}
function drawStadium(v, x, y, goal) { // goal: 0 o 1 si acaba de marcar el local o la visita; -1 si no
  g.drawImage(v.can, x, y); const t = S.time;
  for (const f of v.fans) {
    if (goal === f.g) { const j = Math.round(Math.abs(Math.sin(t * 9 + f.p)) * 3); if (j) { px(f.c, x + f.x, y + f.y - 1 - j, 4, 4); px(f.s, x + f.x + 1, y + f.y - 3 - j, 2, 2); if (f.p > 14) { px(f.s, x + f.x - 1, y + f.y - 3 - j, 1, 2); px(f.s, x + f.x + 4, y + f.y - 3 - j, 1, 2); } } }
    else if (Math.sin(t * 1.4 + f.p) > 0.97) { px(f.c, x + f.x, y + f.y - 2, 4, 3); px(f.s, x + f.x + 1, y + f.y - 4, 2, 2); }
  }
  const P = v.P, w = Math.floor(t * 5) % 2; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const fx = x + P.x + a * (P.w - 1), fy = y + P.y + b * (P.h - 1); px('#f4f7e8', fx, fy - 6, 1, 7); px(CORAL, fx + 1, fy - 6 + w * (a ^ b), 3, 2); } // banderines
  const n = v.night ? 2 : 1, shots = goal >= 0 ? 9 : n, k = Math.floor(t * 7); for (let i = 0; i < shots; i++) { const f = v.fans[Math.floor(grain(k, i) * v.fans.length)]; if (f && grain(i, k) < (goal >= 0 ? 0.9 : 0.25)) { px('#ffffff', x + f.x + 1, y + f.y - 3, 2, 2); px('#ffffff80', x + f.x - 1, y + f.y - 2, 6, 1); px('#ffffff80', x + f.x + 2, y + f.y - 5, 1, 6); } } // flashes
}
function drawConfetti(v, x, y, goal, age) { // papelitos del equipo que marcó
  const kit = v.kits[goal]; for (let i = 0; i < 70; i++) { const s = 34 + grain(i, 3) * 40, py = grain(i, 1) * v.h * 0.7 - 20 + age * s, a = grain(i, 2) * v.w + Math.sin(age * 4 + i) * 5; if (py < 0 || py > v.h - 2 || a < 0 || a > v.w - 2) continue; const flat = Math.floor(age * 8 + i) % 2; px([kit.shirt, kit.trim || kit.sleeve, CREAM][i % 3], x + a, y + py, flat ? 2 : 1, flat ? 1 : 2); }
}

// ---------- Jugadores ----------
function little(x, y, kit, p, run, d) { // muñequito; d (opcional): paso y hacia dónde mira
  x = Math.round(x); y = Math.round(y); const f = d && d.f || 0, st = run && d ? Math.floor(d.ph || 0) % 4 : 0, a = [0, 2, 0, -2][st], up = st % 2 ? 1 : 0, skin = SKINS[p.id % 4], dark = '#1a1326', tr = kit.trim || kit.sleeve;
  px('#0a1a2838', x - 4, y, 9, 2); px('#0a1a2838', x - 3, y - 1, 8, 4);
  const leg = (lx, o) => { px(skin, lx, y - 4, 2, 2); px(kit.socks, lx + (f ? o * f / 2 : 0), y - 2 - (f ? 0 : Math.max(0, o / 2)), 2, 2); px(dark, lx + (f ? o * f / 2 : 0), y - (f ? 0 : Math.max(0, o / 2)), f ? 3 : 2, 1); }; leg(x - 2, a); leg(x + 1, -a);
  const b = y - 11 - up; px(dark, x - 4, b, 9, 6); px(dark, x - 3, b + 5, 7, 3); px(kit.shorts, x - 2, b + 5, 5, 3); px(kit.shirt, x - 3, b, 7, 5);
  if (kit.pat === 'stripes') { px(tr, x - 2, b, 1, 5); px(tr, x, b, 1, 5); px(tr, x + 2, b, 1, 5); } else if (kit.pat === 'hoops') { px(tr, x - 2, b + 1, 5, 1); px(tr, x - 2, b + 3, 5, 1); } else if (kit.pat === 'sash') for (let i = 0; i < 5; i++) px(tr, x - 2 + i, b + i, 1, 1); else if (kit.pat === 'yoke') px(tr, x - 2, b, 5, 1);
  px(kit.sleeve, x - 4, b, 2, 2); px(kit.sleeve, x + 3, b, 2, 2); px(skin, x - 4, b + 2 + (a > 0 ? 0 : 1), 1, 2); px(skin, x + 4, b + 2 + (a < 0 ? 0 : 1), 1, 2); px('#00000024', x + 2, b + 1, 1, 4);
  const h = b - 5; px(dark, x - 2, h - 1, 5, 6); px(skin, x - 1, h + 1, 3, 4); px(HAIRS[(p.id >> 2) % 4], x - 1, h, 3, 2); if (f) px(HAIRS[(p.id >> 2) % 4], x - f, h, 1, 4);
}
function turfBoard(w, h) { // césped sin tribunas, para la pizarra
  const key = 'pizarra' + w + ',' + h, old = venues.get(key); if (old) return old.can; const can = document.createElement('canvas'); can.width = w; can.height = h; paintTurf(can.getContext('2d'), { x: 5, y: 5, w: w - 10, h: h - 10 }, true, 5, TIMES[0]); if (venues.size > 3) venues.delete(venues.keys().next().value); venues.set(key, { can }); return can;
}

// ---------- El mismo estadio visto desde la cancha (tiros libres y portero) ----------
const STAND_H = 57; // alto de la tribuna del fondo
function paintStand(R, look, y0, y1) { // dos bandejas con pasillo; devuelve el público para animarlo
  const fans = [], kits = [homeKit(), S.rv.kit], dim = look.night ? 0.86 : look.wet ? 0.84 : 1, tone = c => tint(c, dim), split = W * 0.74, stair = x => (x + 4000 - Math.round(W / 2)) % 54 < 6, aisle = y0 + 24;
  R(tone('#33264a'), 0, y0, W, y1 - y0); R(tone('#8d7a9e'), 0, y0, W, 1); R('#1a1326', 0, y0 + 1, W, 1);
  const rows = [0, 1, 2].map(i => y0 + 8 + i * 7).concat([0, 1, 2, 3].map(i => aisle + 13 + i * 7));
  rows.forEach((y, r) => {
    if (y > y1 + 2) return; const lit = r < 3 ? 0.74 + r * 0.05 : 0.86 + (r - 3) * 0.05; R(tone(r % 2 ? '#5f4a70' : '#523f63'), 0, y - 1, W, 6); R('#00000030', 0, y + 4, W, 1);
    for (let x = -(r % 2) * 3; x < W; x += 6) {
      if (stair(x)) { R(tone('#a593b4'), x, y, 6, 1); R(tone('#7a678b'), x, y + 1, 6, 3); continue; } const n = grain(x + 60, r * 31), k = grain(r * 17, x + 60); if (n < 0.07) continue;
      const guest = x > split ? 1 : 0, kit = kits[guest], col = k < 0.52 ? kit.shirt : k < 0.74 ? kit.trim || kit.sleeve : ['#f1e8d0', '#6b7a99', '#c86b85', '#3f8f86', '#e0b04a'][Math.floor(n * 97) % 5];
      fans.push({ x, y, c: tint(col, lit * dim), s: tint(SKINS[Math.floor(n * 53) % 4], lit * dim), h: tint(HAIRS[Math.floor(n * 71) % 4], dim), p: k * 40, g: guest }); const f = fans[fans.length - 1]; R(f.c, x, y, 5, 4); R(f.s, x + 1, y - 3, 3, 3); R(f.h, x + 1, y - 4, 3, 1);
    }
  });
  R(tone('#9a86ab'), 0, aisle, W, 2); R(tone('#6d5a80'), 0, aisle + 2, W, 5); // baranda del pasillo, con telones y salidas
  for (let x = 0; x < W; x++) if (stair(x) && !stair(x - 1)) R('#1a1326', x, aisle + 2, 6, 5);
  for (let i = 0, x = Math.round(W / 2) % 54 + 10 - 54; x < W; x += 54, i++) { const kit = kits[x > split ? 1 : 0], a = tint(kit.shirt, dim), b = tint(kit.trim || kit.sleeve, dim); if (i % 3 === 1) continue; R(a, x, aisle + 1, 32, 6); for (let q = 0; q < 32; q += 8) R(b, x + q + (i % 2) * 4, aisle + 1, 3, 6); R('#ffffff30', x, aisle + 1, 32, 1); }
  return fans;
}
function paintPress(R, y, from, to) { // fotógrafos agachados detrás del arco, a los lados
  for (let i = 0; i < many(7); i++) { const x = Math.round((i + 0.5) * W / many(7) + (grain(i, 5) - 0.5) * 14); if (x > from && x < to) continue; R('#00000040', x - 3, y + 4, 9, 2); R(['#e0b04a', '#d8493c', '#3f8f86'][i % 3], x - 2, y - 1, 6, 5); R(INK, x - 2, y + 4, 6, 1); R(SKINS[i % 4], x - 1, y - 4, 4, 3); R(HAIRS[i % 4], x - 1, y - 5, 4, 2); R('#23232e', x + (i % 2 ? 3 : -3), y - 3, 3, 3); }
}
function paintLawn(c, look, base, gk) { // briznas, cortes a lo largo, pasto gastado, sombra de la tribuna y luz de las torres
  const y0 = Math.max(0, base), img = c.getImageData(0, y0, W, Math.max(1, H - y0)), D = img.data, goal = S.sc.D, bx = S.sc.bx, shade = !look.night && !look.wet && !gk;
  for (let y = 0; y < img.height; y++) {
    const near = y / img.height, cw = near > 0.55 ? 2 : 1, ch = 1 + Math.floor(near * 3.4), m = cam.h / Math.max(1, y + y0 - cam.hz), wy = cam.f * m - cam.d, dy = goal - wy, small = clamp(1.3 - Math.abs(cam.f / (wy + cam.d)) / 60, 0.35, 1);
    for (let x = 0; x < W; x++) {
      const qx = Math.floor(x / cw), qy = Math.floor((y + qx % 3) / ch), n = grain(qx, qy), i = (y * W + x) * 4, wx = (x - W / 2) * m + cam.x;
      let k = (n - 0.5) * (5 + near * 9) + (n < 0.05 ? -13 : n > 0.955 ? 14 : 0) + Math.sin(x * 0.05 + y * 0.11) * 2.5, r = D[i], gg = D[i + 1], b = D[i + 2];
      if (!gk) { // en el modo portero la cámara se mueve y estas marcas no la seguirían
        k += Math.floor((wx + 400) / 4) % 2 ? 5 : -5;
        const worn = Math.max(1 - Math.hypot((dy - 1.2) / 2.6, wx / 4.2), 0.7 - Math.hypot((dy - 11) / 1.3, wx / 1.1), 0.75 - Math.hypot(wy / 1.1, (wx - bx) / 1.5));
        if (worn > 0 && grain(qx + 500, qy) < worn * 0.7) { r = r * 0.62 + 50; gg = gg * 0.7 + 34; b = b * 0.66 + 18; }
      }
      let f = 1; if (shade && dy < 5.5 + wx * 0.12 + (Math.floor(wx * 1.5) % 2 ? 0.25 : 0)) f = 0.8; else if (look.night) f = 0.9 + 0.22 * Math.max(0, 1 - Math.hypot((x / W - 0.5) * 1.5, near - 0.35) * 1.3);
      D[i] = (r + k * small) * f; D[i + 1] = (gg + k * small) * f; D[i + 2] = (b + k * 0.7 * small) * f;
    }
  }
  c.putImageData(img, 0, y0);
}
function drawFans(fans) { // público vivo: salta la hinchada del que marcó
  const t = S.time, goal = S.cheer > 0, side = goal && S.turn === 'riv' && S.res && S.res.type === 'goal' ? 1 : 0; if (!fans.length) return;
  for (const f of fans) {
    const wild = goal && f.g === side, j = wild ? Math.round(Math.abs(Math.sin(t * 9 + f.p)) * 4) : Math.sin(t * 1.5 + f.p) > 0.94 ? 1 : 0, y = f.y - j; if (!j) continue; // los quietos ya están pintados en el fondo
    px(f.c, f.x, y, 5, 4); px(f.s, f.x + 1, y - 3, 3, 3); px(f.h, f.x + 1, y - 4, 3, 1); if (wild && j > 1) { px(f.s, f.x - 1, y - 4, 1, 4); px(f.s, f.x + 5, y - 4, 1, 4); }
  }
  const kits = [homeKit(), S.rv.kit]; for (let i = 0; i < many(4); i++) { // banderas al viento
    const f = fans[Math.floor((i + 0.35) / many(4) * fans.length * 0.42)], kit = kits[f.g], amp = goal && f.g === side ? 2.4 : 1.2, dir = viewWind() < 0 ? -1 : 1; if (f.x < 84 || f.x > W - 90) continue; px('#d8cfe6', f.x + 2, f.y - 17, 1, 15);
    for (let q = 0; q < 14; q++) { const w = Math.round(Math.sin(t * 6 + i * 2 - q * 0.45) * amp * q / 14); px(kit.shirt, f.x + 2 + dir * (q + 1), f.y - 17 + w, 1, 8); px(kit.trim || kit.sleeve, f.x + 2 + dir * (q + 1), f.y - 14 + w, 1, 2); }
  }
  const k = Math.floor(t * 7); for (let i = 0; i < (goal ? many(5) : many(1)); i++) if (grain(i, k) < (goal ? 0.9 : 0.3)) { const f = fans[Math.floor(grain(k, i) * fans.length)]; px('#ffffff', f.x + 1, f.y - 3, 2, 2); px('#ffffff80', f.x - 1, f.y - 2, 6, 1); px('#ffffff80', f.x + 2, f.y - 5, 1, 6); }
}
function drawPaperRain(top) { // papelitos que caen de la tribuna tras un gol
  if (S.cheer <= 0 || !S.res || S.res.type !== 'goal' || S.mode === 'title') return; const kit = S.turn === 'riv' ? S.rv.kit : homeKit(), age = 2.5 - S.cheer, cols = [kit.shirt, kit.trim || kit.sleeve, CREAM];
  for (let i = 0; i < many(45); i++) { const y = top - STAND_H + grain(i, 1) * 40 + age * (26 + grain(i, 3) * 34), x = grain(i, 2) * W + Math.sin(age * 4 + i) * 5, flat = Math.floor(age * 8 + i) % 2; px(cols[i % 3], x, y, flat ? 3 : 1, flat ? 1 : 2); }
}
