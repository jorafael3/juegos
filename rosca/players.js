'use strict';
/* Dibujo de los jugadores. Usa utilidades de game.js (g, lerp, clamp, proj, px, pline, text, INK).
   Cada figura es un esqueleto en unidades de su altura: x hacia la derecha, y hacia arriba, pies en 0. */

const tintCache = {};
function tint(hex, k) { // k < 1 oscurece, k > 1 aclara
  const id = hex + k;
  return tintCache[id] || (tintCache[id] = '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join(''));
}
// Segmento que se estrecha de w0 a w1, con puntas redondeadas
function limb(c, a, b, w0, w1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); g.fillStyle = c;
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = Math.max(1, Math.round(lerp(w0, w1, t)));
    const x = Math.round(lerp(a[0], b[0], t) - w / 2), y = Math.round(lerp(a[1], b[1], t) - w / 2);
    if (w >= 4) { g.fillRect(x + 1, y, w - 2, w); g.fillRect(x, y + 1, w, w - 2); } else g.fillRect(x, y, w, w);
  }
}
function poly(c, pts) {
  g.fillStyle = c; const ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = [], cy = y + 0.5;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if ((p[1] <= cy) !== (q[1] <= cy)) xs.push(p[0] + (cy - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) { const x = Math.round(xs[i]); g.fillRect(x, y, Math.max(1, Math.round(xs[i + 1]) - x), 1); }
  }
}
function oval(c, x, y, rx, ry) {
  g.fillStyle = c;
  for (let j = Math.round(y - ry); j < Math.round(y + ry); j++) {
    const k = (j + 0.5 - y) / ry, w = rx * Math.sqrt(Math.max(0, 1 - k * k)); if (w < 0.4) continue;
    const l = Math.round(x - w); g.fillRect(l, j, Math.max(1, Math.round(x + w) - l), 1);
  }
}
function shadow(x, y, r) { const p = proj(x, y, 0), w = r * p.s; oval('#0000003c', p.x + w * 0.25, p.y, w * 1.15, Math.max(1.5, w * 0.3)); }

// Articulación intermedia (codo o rodilla) entre a y b; dir = lado hacia el que se dobla
function joint(a, b, len, dir, bend = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001;
  const h = Math.sqrt(Math.max(0, len * len - d * d / 4)) * bend; let nx = -dy / d, ny = dx / d;
  if (nx * dir < 0) { nx = -nx; ny = -ny; }
  return [(a[0] + b[0]) / 2 + nx * h, (a[1] + b[1]) / 2 + ny * h];
}

/* kit: shirt, sleeve, shorts, socks, pat (sash | stripes | hoops | yoke | bolt), trim
   look: skin, hair, style (short | curly | long | fade | bald), boot
   pose: hands[2], feet[2], dip (flexión de piernas)
   o: rot, back, num, gloves */
function man(x, y, h, kit, look, pose, o = {}) {
  const rot = o.rot || 0, sn = Math.sin(rot), cs = Math.cos(rot), piv = 0.45, dip = pose.dip || 0;
  const P = ([a, b]) => { const dy = b - piv; return [x + (a * cs + dy * sn) * h, y - (piv + dy * cs - a * sn) * h]; };
  const U = (a, b) => P([a, b - dip]);
  const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  // Pinta un grupo de segmentos: contorno, color y sombra en el lado derecho/inferior
  const paint = list => {
    for (const [a, b, w0, w1] of list) limb(INK, P(a), P(b), Math.max(1, w0 * h) + 2, Math.max(1, w1 * h) + 2);
    for (const [a, b, w0, w1, c] of list) {
      const p = P(a), q = P(b); limb(c, p, q, w0 * h, w1 * h);
      if (w0 * h < 2.6) continue;
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d;
      if (nx + ny * 0.5 < 0) { nx = -nx; ny = -ny; }
      const k = w => w * h * 0.32; limb(tint(c, 0.74), [p[0] + nx * k(w0), p[1] + ny * k(w0)], [q[0] + nx * k(w1), q[1] + ny * k(w1)], w0 * h * 0.34, w1 * h * 0.34);
    }
  };

  // Piernas: primero la más levantada, que queda detrás
  const order = pose.feet[0][1] > pose.feet[1][1] ? [0, 1] : [1, 0];
  for (const s of order) {
    const sg = s ? 1 : -1, hip = [sg * 0.055, 0.49 - dip], f = pose.feet[s], ank = [f[0], f[1] + 0.045], kn = joint(hip, ank, 0.232, sg, 0.45);
    paint([
      [mid(hip, kn, 0.5), kn, 0.092, 0.07, look.skin],
      [kn, mid(kn, ank, 0.25), 0.07, 0.075, look.skin],
      [mid(kn, ank, 0.22), mid(kn, ank, 0.5), 0.076, 0.074, kit.socks],
      [mid(kn, ank, 0.5), ank, 0.074, 0.05, kit.socks],
      [[f[0], f[1] + 0.025], [f[0] + sg * 0.03, f[1] + 0.01], 0.052, 0.042, look.boot || '#2a2233'],
      [hip, mid(hip, kn, 0.62), 0.115, 0.122, kit.shorts],
    ]);
    if (h > 34) { const t = mid(kn, ank, 0.24), a = P([t[0] - 0.03, t[1]]), b = P([t[0] + 0.03, t[1]]); limb(kit.trim || kit.sleeve, a, b, 1, 1); }
  }
  // Pantalón y tronco: hombros anchos, cintura estrecha
  const hips = [U(-0.1, 0.54), U(0.1, 0.54), U(0.112, 0.455), U(0.01, 0.44), U(-0.112, 0.455)];
  poly(kit.shorts, hips); poly(tint(kit.shorts, 0.74), [U(0.045, 0.54), U(0.1, 0.54), U(0.112, 0.455), U(0.06, 0.45)]);
  const body = [U(-0.138, 0.79), U(-0.105, 0.825), U(-0.045, 0.845), U(0.045, 0.845), U(0.105, 0.825), U(0.138, 0.79), U(0.12, 0.67), U(0.106, 0.58), U(0.112, 0.505), U(-0.112, 0.505), U(-0.106, 0.58), U(-0.12, 0.67)];
  body.forEach((p, i) => limb(INK, p, body[(i + 1) % body.length], 2.4, 2.4));
  poly(kit.shirt, body);
  const L = (c, a, b, w) => limb(c, U(...a), U(...b), Math.max(1, w * h), Math.max(1, w * h)), tr = kit.trim || kit.sleeve;
  if (kit.pat === 'sash') L(tr, [-0.085, 0.8], [0.075, 0.54], 0.05);
  if (kit.pat === 'stripes') for (const a of [-0.062, 0, 0.062]) L(tr, [a, 0.8], [a * 0.95, 0.52], 0.026);
  if (kit.pat === 'hoops') for (const b of [0.745, 0.655, 0.565]) L(tr, [-0.088, b], [0.088, b], 0.034);
  if (kit.pat === 'yoke') { L(tr, [-0.1, 0.795], [0.1, 0.795], 0.045); L(tr, [-0.07, 0.725], [0.07, 0.725], 0.02); }
  if (kit.pat === 'bolt') { L(tr, [0.04, 0.8], [-0.04, 0.67], 0.034); L(tr, [-0.04, 0.67], [0.04, 0.67], 0.03); L(tr, [0.04, 0.67], [-0.03, 0.54], 0.03); }
  // Volumen: costado en sombra, pliegues y luz en el hombro
  g.globalAlpha = 0.27; poly('#000000', [U(0.055, 0.84), U(0.105, 0.825), U(0.138, 0.79), U(0.12, 0.67), U(0.106, 0.58), U(0.112, 0.505), U(0.035, 0.505), U(0.05, 0.62)]);
  if (h > 34) { L('#000000', [-0.07, 0.575], [0.03, 0.555], 0.012); L('#000000', [-0.075, 0.52], [0.09, 0.512], 0.012); if (o.back) L('#000000', [0, 0.77], [0, 0.6], 0.012); }
  g.globalAlpha = 0.22; L('#ffffff', [-0.105, 0.79], [-0.085, 0.66], 0.03); g.globalAlpha = 1;
  if (o.num) { const p = U(0, 0.755), s = h > 56 ? 2 : 1, nw = textWidth(o.num, s);
    if (kit.pat) px(kit.shirt, p[0] - nw / 2, p[1] - 1, nw + 2, 5 * s + 2); // fondo liso para leer el dorsal
    text(o.num, p[0] + 1, p[1], s, kit.num || '#fff4dc', 'c', null); }
  else if (h > 34 && !o.back) { const p = U(0.05, 0.745); px(tr === kit.shirt ? INK : '#fff4dc', p[0], p[1], 1, 2); }

  // Cuello y cabeza
  const nk = [U(0, 0.83), U(0, 0.875)]; limb(INK, nk[0], nk[1], 0.075 * h + 1, 0.07 * h + 1); limb(tint(look.skin, 0.8), nk[0], nk[1], 0.07 * h, 0.065 * h);
  L(tr, [-0.035, 0.842], [0.035, 0.842], 0.016);
  const hd = U(0, 0.927), rx = Math.max(1.6, h * 0.054), ry = Math.max(2, h * 0.071), st = look.style || 'short', top = U(0, 0.962);
  const big = st === 'curly' ? 1.28 : st === 'long' ? 1.12 : 1.04, hair = st === 'bald' ? look.skin : look.hair;
  oval(INK, hd[0], hd[1], rx + 1, ry + 1); if (st !== 'bald') oval(INK, top[0], top[1], rx * big + 1, ry * 0.62 * big + 1);
  if (st === 'long') { const a = U(-0.045, 0.94), b = U(-0.052, 0.86), c = U(0.045, 0.94), d = U(0.052, 0.86); limb(INK, a, b, 0.05 * h + 1, 0.04 * h + 1); limb(INK, c, d, 0.05 * h + 1, 0.04 * h + 1); limb(hair, a, b, 0.045 * h, 0.03 * h); limb(hair, c, d, 0.045 * h, 0.03 * h); }
  oval(look.skin, hd[0], hd[1], rx, ry);
  oval(tint(look.skin, 0.8), hd[0] + rx * 0.62, hd[1] + ry * 0.1, rx * 0.4, ry * 0.75);
  if (o.back) {
    if (st !== 'bald') { const c = U(0, 0.94); oval(st === 'fade' ? tint(look.skin, 0.68) : hair, c[0], c[1], rx * 1.03, ry * 0.86); }
    if (h > 34) for (const s of [-1, 1]) { const e = U(s * 0.057, 0.915); limb(tint(look.skin, s > 0 ? 0.8 : 1), e, U(s * 0.057, 0.9), Math.max(1, h * 0.018), 1); }
  } else if (h > 30 && Math.abs(rot) < 0.5) {
    for (const s of [-1, 1]) { const e = U(s * 0.024, 0.92); px(INK, e[0] - 0.5, e[1], 1, 1); }
    const m = U(0, 0.88); px(tint(look.skin, 0.62), m[0] - 0.5, m[1] - 0.5, h > 44 ? 2 : 1, 1);
  }
  if (st !== 'bald') {
    oval(hair, top[0], top[1], rx * big, ry * 0.6 * big);
    if (h > 34) { const a = U(-0.03, 0.985), b = U(0.005, 0.99); limb(tint(hair, 1.55), a, b, 1, 1); }
    if (st === 'curly' && h > 34) for (const [a, b] of [[-0.05, 0.95], [0.055, 0.955], [-0.02, 1.005], [0.03, 1]]) { const q = U(a, b); px(hair, q[0] - 1, q[1] - 1, 2, 2); }
  }

  // Brazos por delante del cuerpo
  for (const s of [0, 1]) {
    const sg = s ? 1 : -1, sh = [sg * 0.128, 0.785 - dip], hand = [pose.hands[s][0], pose.hands[s][1] - dip], el = joint(sh, hand, 0.168, sg, pose.hands[s][1] < 0.56 ? 0.5 : 0.8);
    const fore = o.gloves ? kit.sleeve : look.skin, list = [
      [el, hand, 0.054, 0.04, fore], [mid(sh, el, 0.5), el, 0.06, 0.054, fore],
      [hand, mid(el, hand, 1.12), o.gloves ? 0.085 : 0.05, o.gloves ? 0.08 : 0.042, o.gloves || look.skin],
      [sh, mid(sh, el, 0.68), 0.082, 0.084, kit.sleeve]];
    paint(list);
    if (h > 34 && !o.gloves) { const c = mid(sh, el, 0.68), d = [el[0] - sh[0], el[1] - sh[1]], n = Math.hypot(...d) || 1, u = [-d[1] / n * 0.035, d[0] / n * 0.035]; limb(tr === kit.sleeve ? kit.shirt : tr, P([c[0] - u[0], c[1] - u[1]]), P([c[0] + u[0], c[1] + u[1]]), 1, 1); }
  }
}
