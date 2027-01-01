'use strict';
/* ROSCA - fútbol en pixel art. Todo (dibujos, fuente y sonidos) se genera por código.
   Mundo en metros: x lateral, y profundidad (0 = balón, D = línea de gol), z altura. */

// ---------- Ajustes de juego ----------
const GOAL_W = 3.66, GOAL_H = 2.44, WALL_Y = 9.15, G = 9.8;
const LIVES = 3, GOALS_PER_RIVAL = 4;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const INK = '#1a1326', CREAM = '#fff4dc', CORAL = '#ff5a4e', GOLD = '#ffc93c';

const HOME = { shirt: '#ff5a4e', sleeve: '#fff4dc', shorts: '#fff4dc', socks: '#ff5a4e', trim: '#a82f3c', num: '#fff4dc' };
const RIVALS = [
  { name: 'DEP. NIEBLA', place: 'LA LOMA', scene: 'hills', sky: ['#5b4a8a', '#c86b85', '#ffb27a'], far: '#4a3d70', near: '#352b55',
    grass: ['#4f9d4a', '#479143'], kit: { shirt: '#8f86c9', sleeve: '#5c5299', shorts: '#2f2a52', socks: '#8f86c9', pat: 'sash' } },
  { name: 'UNIÓN CACTUS', place: 'EL ARENAL', scene: 'desert', sky: ['#3fa7d6', '#8fd3e8', '#ffe9b8'], far: '#d98b52', near: '#b8683c',
    grass: ['#7fa845', '#749c3e'], kit: { shirt: '#ffd23f', sleeve: '#2c6e49', shorts: '#2c6e49', socks: '#ffd23f', pat: 'stripes', num: '#1a1326' } },
  { name: 'REAL VOLCÁN', place: 'LA CALDERA', scene: 'volcano', sky: ['#120d24', '#2b1638', '#6b1f3a'], far: '#2a1830', near: '#1c1022',
    grass: ['#2f7d4f', '#297147'], kit: { shirt: '#2b2b38', sleeve: '#c0392b', shorts: '#2b2b38', socks: '#c0392b', pat: 'hoops' } },
  { name: 'SPORTING FARO', place: 'EL MUELLE', scene: 'sea', sky: ['#2f6fb5', '#6fb7e0', '#d5f0ee'], far: '#2a7f9e', near: '#1f5f80',
    grass: ['#55a855', '#4c9c4d'], kit: { shirt: '#f3f7fa', sleeve: '#2166ac', shorts: '#2166ac', socks: '#f3f7fa', pat: 'yoke', num: '#2166ac' } },
  { name: 'ATL. TRUENO', place: 'NEON PARK', scene: 'city', sky: ['#0c1030', '#1d1a55', '#4b2a80'], far: '#1b1c4a', near: '#11123a',
    grass: ['#2b7f6b', '#267361'], kit: { shirt: '#6a35c9', sleeve: '#ffe14d', shorts: '#191233', socks: '#ffe14d', pat: 'bolt' } },
];
const SKINS = ['#f2c29b', '#d99a6c', '#a9683f', '#6f4228'];
const HAIRS = ['#2a1a18', '#5b3420', '#d9a441', '#1a1326'];

// ---------- Lienzo ----------
const cv = document.getElementById('c'), g = cv.getContext('2d');
const PANEL = 216; // ancho de los menús (y de la pantalla en un teléfono); en PC la cancha ocupa más
let W = PANEL, H = 384, panX = 0;
const cam = { x: 0, h: 7, d: 14.4, f: 510, hz: 52 };
const bg = document.createElement('canvas'), bgx = bg.getContext('2d');

function resize() {
  const dpr = window.devicePixelRatio || 1, vw = innerWidth * dpr, vh = innerHeight * dpr;
  let k = Math.min(vw / PANEL, vh / 340);
  if (k >= 3) k = Math.floor(k);
  H = Math.round(clamp(vh / k, 340, 480));
  W = clamp(Math.ceil(vw / k / 2) * 2, PANEL, Math.round(H * 1.2) * 2); // siempre par, para centrar bien
  sky.drops = []; sky.leaves = []; // se reparten de nuevo en el ancho actual
  cv.width = W; cv.height = H;
  cv.style.width = W * k / dpr + 'px'; cv.style.height = H * k / dpr + 'px';
  g.imageSmoothingEnabled = false;
  setCam(S.close);
}
// Cámara normal (detrás del balón) o de cerca (teleobjetivo a la portería, solo en la repetición)
function setCam(close) {
  const { D, bx } = S.sc, off = H - 384; S.close = close;
  if (gkOn()) { Object.assign(cam, GK_CAM, { x: 0, hz: Math.round(H * 0.42) }); return paintBackground(); }
  Object.assign(cam, { h: 7, d: 14.4 });
  if (close) Object.assign(cam, { f: 20.5 * (D + cam.d), hz: Math.round(24 + off * 0.42), x: clamp(bx * 0.3, -0.9, 0.9) });
  else Object.assign(cam, { f: 510, hz: Math.round(52 + off * 0.5), x: bx * 0.6 });
  paintBackground();
}
// Las pantallas de menú se dibujan en una columna de 216 centrada; shade oscurece toda la pantalla
function panel(f) { const w = W; panX = (w - PANEL) / 2; W = PANEL; g.save(); g.translate(panX, 0); f(); g.restore(); W = w; panX = 0; }
const shade = col => px(col, -panX, 0, W + panX * 2, H);
const many = n => Math.round(n * W / PANEL); // adornos en proporción al ancho
const scaleAt = y => cam.f / (y + cam.d);
function proj(x, y, z) {
  const s = scaleAt(y);
  return { x: W / 2 + (x - cam.x) * s, y: cam.hz + (cam.h - z) * s, s };
}

// ---------- Fuente de píxeles ----------
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '1000111011101011000110001', N: '10011101101110011001', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '1000110001101011101110001', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '111001011001111',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '!': '11101', '¡': '10111', '.': '00001', '?': '110001010000010', '¿': '010000010100011', '%': '101001010100101', '$': '011110010011110', '(': '0110101001', ')': '1001010110', '"': '101101000000000', ':': '01010', '-': '000000111000000', '=': '000111000111000','+': '000010111010000',
  "'": '11000', '/': '001001010100100', '>': '100010001010100', '<': '001010100010001', ',': '0000000110', ' ': '0000000000',
};
function glyphs(str) {
  const out = [];
  for (const ch of str.toUpperCase().normalize('NFD')) {
    if (ch === '\u0301' || ch === '\u0303' || ch === '\u0308') { if (out.length) out[out.length - 1].mark = ch; continue; }
    const b = FONT[ch] || FONT[' ']; out.push({ b, w: Math.floor(b.length / 5) });
  }
  return out;
}
function textWidth(str, s) { return glyphs(str).reduce((a, q) => a + (q.w + 1) * s, -s); }
function text(str, x, y, s, col, align = 'l', outline = INK) {
  const gl = glyphs(str), w = textWidth(str, s);
  x = Math.round(align === 'c' ? x - w / 2 : align === 'r' ? x - w : x); y = Math.round(y);
  const pass = (ox, oy, c) => {
    g.fillStyle = c; let cx = x + ox;
    for (const q of gl) {
      for (let i = 0; i < q.w * 5; i++) if (q.b[i] === '1') g.fillRect(cx + (i % q.w) * s, y + oy + Math.floor(i / q.w) * s, s, s);
      if (q.mark === '\u0301') g.fillRect(cx + s, y + oy - 2 * s, s, s);
      if (q.mark === '\u0308') { g.fillRect(cx, y + oy - 2 * s, s, s); g.fillRect(cx + 2 * s, y + oy - 2 * s, s, s); }
      if (q.mark === '\u0303') g.fillRect(cx, y + oy - 2 * s, q.w * s, s);
      cx += (q.w + 1) * s;
    }
  };
  if (outline) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2]]) pass(a, b, outline);
  pass(0, 0, col);
}

// ---------- Sonido ----------
let ac = null, muted = localStorage.getItem('rosca.mute') === '1';
function audio() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
  if (ac && ac.state === 'suspended') ac.resume();
}
function tone(f0, f1, dur, type = 'square', vol = 0.12, when = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + when, o = ac.createOscillator(), a = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(a).connect(ac.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, freq, vol, attack = 0.01) {
  if (!ac || muted) return;
  const t = ac.currentTime, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.6;
  a.gain.setValueAtTime(0.0008, t); a.gain.exponentialRampToValueAtTime(vol, t + attack); a.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f).connect(a).connect(ac.destination); s.start(t);
}
const sfx = {
  whistle() { tone(2300, 2250, 0.12, 'square', 0.04); tone(2350, 2200, 0.25, 'square', 0.04, 0.15); },
  kick() { tone(190, 45, 0.14, 'sine', 0.5); noise(0.06, 1500, 0.25); },
  goal() { noise(1.9, 900, 0.5, 0.15); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'square', 0.07, 0.08 * i)); },
  groan() { noise(0.9, 420, 0.35, 0.12); tone(260, 150, 0.4, 'triangle', 0.1); },
  post() { tone(1250, 1180, 0.4, 'triangle', 0.3); tone(1890, 1800, 0.25, 'sine', 0.12); },
  thud() { tone(130, 55, 0.12, 'sine', 0.45); noise(0.08, 600, 0.2); },
  star() { [988, 1319, 1760].forEach((f, i) => tone(f, f, 0.1, 'square', 0.06, 0.35 + 0.07 * i)); },
  rewind() { tone(280, 1500, 0.7, 'sawtooth', 0.035); noise(0.7, 2600, 0.07, 0.05); },
  net() { noise(0.35, 3200, 0.2); noise(1.2, 900, 0.22, 0.15); },
  over() { [392, 330, 262].forEach((f, i) => tone(f, f * 0.98, 0.25, 'square', 0.08, 0.22 * i)); },
};

// ---------- Reglas puras: generar jugada y resolver tiro ----------
// Cuánto engaña la curva al portero en este tiro (0 = nada). Varía en cada uno: unas veces la lee y otras cae
function keeperRead(lv) {
  const k = Math.min(1, lv / 18); return rand(lerp(0.15, 0.06, k), lerp(0.37, 0.33, k));
}
function makeScenario(lv) {
  const D = lv === 0 ? 19 : rand(18, 20 + Math.min(8, lv * 0.6));
  const bx = lv === 0 ? 0 : rand(-1, 1) * Math.min(5, 1.5 + lv * 0.4);
  const side = bx === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(bx);
  const n = lv === 0 ? 3 : 3 + (lv > 3) + (lv > 9);
  const cx = lerp(bx, side * 1.8, WALL_Y / D);
  const wall = []; for (let i = 0; i < n; i++) wall.push(cx + (i - (n - 1) / 2) * 0.56);

  const star = lv >= 1 && Math.random() < 0.6
    ? { x: (Math.random() < 0.5 ? -1 : 1) * rand(2, 3), z: Math.random() < 0.5 ? rand(1.6, 2) : rand(0.4, 0.8) } : null;
  const k = Math.min(1, lv / 18);
  return { lv, D, bx, side, wall, wind: 0, star, // el viento lo pone el clima
    keeper: { x0: -side * 0.7, react: lerp(0.46, 0.32, k), v: lerp(2.6, 3.2, k), misread: keeperRead(lv), reach: lerp(0.74, 0.8, k) } };
}
function ballAt(sc, sh, t) {
  const s = t / sh.T;
  return { x: lerp(sc.bx, sh.tx, s) + sh.C * 4 * s * (1 - s) + windDrift(sc, t),
    y: sc.D * s, z: lerp(0.11, sh.tz, s) + 0.5 * G * sh.T * sh.T * s * (1 - s) };
}
const wallJump = t => t > 0.12 && t < 0.78 ? 0.42 * Math.sin((t - 0.12) / 0.66 * Math.PI) : 0;
function keeperX(sc, sh, t) {
  const k = sc.keeper, end = ballAt(sc, sh, sh.T).x;
  const est = clamp(end + sh.C * k.misread, -3.5, 3.5), dx = est - k.x0;
  return k.x0 + Math.sign(dx) * Math.min(Math.abs(dx), Math.max(0, t - k.react) * k.v);
}
function resolve(sc, sh) {
  const tw = sh.T * WALL_Y / sc.D, w = ballAt(sc, sh, tw);
  if (w.z < 1.82 + wallJump(tw) && sc.wall.some(x => Math.abs(x - w.x) < 0.4)) return { type: 'wall', t: tw };
  const p = ballAt(sc, sh, sh.T), ax = Math.abs(p.x), r = { t: sh.T, x: p.x, z: p.z };
  const post = ax > GOAL_W - 0.06 && ax < GOAL_W + 0.17 && p.z < GOAL_H + 0.1;
  const bar = p.z > GOAL_H - 0.06 && p.z < GOAL_H + 0.16 && ax < GOAL_W + 0.1;
  if (post || bar) return { ...r, type: 'post' };
  if (ax > GOAL_W || p.z > GOAL_H) return { ...r, type: 'out' };
  const kx = keeperX(sc, sh, sh.T);
  if (!sc.noKeeper && Math.hypot(p.x - kx, Math.max(0, p.z - 1.5) * 1.1) < sc.keeper.reach) return { ...r, type: 'save' };
  return { ...r, type: 'goal' };
}
// Trazo del jugador (puntos {x,y,t} en píxeles) -> tiro
function strokePower(pts, now) {
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return clamp((len / Math.max(0.05, (now - pts[0].t) / 1000) - 130) / 750, 0, 1);
}
function strokeToShot(sc, pts, now) {
  const a = proj(sc.bx, 0, 0), gl = proj(0, sc.D, 0);
  let e = pts[pts.length - 1];
  const p = strokePower(pts, now);
  let dev = 0;
  for (const q of pts) {
    const k = clamp((q.y - a.y) / ((e.y - a.y) || -1), 0, 1), d = q.x - lerp(a.x, e.x, k);
    if (Math.abs(d) > Math.abs(dev)) dev = d;
  }
  if (e.y > gl.y) { const k = (gl.y - a.y) / (e.y - a.y); e = { x: a.x + (e.x - a.x) * k, y: gl.y }; } // trazo corto: se prolonga
  const sk = sc.skill || { error: 1, time: 1, curve: 1 }; // notas de quien patea (solo en el torneo)
  const err = (0.06 + 0.32 * p * p) * (sc.wet ? WET_ERROR : 1) * sk.error;
  return { p, C: Math.abs(dev) < 5 ? 0 : clamp(dev / 17, -4.5, 4.5) * sk.curve, T: (1.5 - 0.72 * p) * (0.7 + 0.3 * sc.D / 22) * sk.time,
    tx: (e.x - W / 2) / gl.s + cam.x + rand(-err, err),
    tz: Math.max(0.12, cam.h - (e.y - cam.hz) / gl.s + rand(-err, err) * 0.6) };
}

// ---------- Estado ----------
const S = { mode: 'title', menu: '', time: 0, pt: 0, score: 0, goals: 0, lives: LIVES, streak: 0, best: +localStorage.getItem('rosca.best') || 0,
  sc: null, shot: null, res: null, ball: null, stroke: null, trail: [], msg: null, parts: [], shake: 0, cheer: 0, net: null, newBest: false, shots: 0,
  game: 'reto', turn: 'me', cup: null, free: null, saves: 0, bestGk: +localStorage.getItem('rosca.bestGk') || 0, cups: +localStorage.getItem('rosca.cups') || 0 };
const rival = () => RIVALS[Math.floor(S.goals / GOALS_PER_RIVAL) % RIVALS.length];

const STORY_MODES = ['select', 'draw', 'paper', 'bracket', 'team', 'slots', 'lobby', 'netwait', 'netend', ...Object.keys(DT)]; // pantallas del torneo sin marcador
function setMode(m) { S.mode = m; S.pt = 0; autoSave(m); }
function nextKick() {
  S.sc = setupKick();
  if (!S.sc.looks) S.sc.looks = (S.sc.fullWall || S.sc.wall).map((_, i) => ({ skin: SKINS[(i * 3 + S.shots) % 4], hair: HAIRS[(i + S.shots) % 4],
    style: ['short', 'curly', 'fade', 'long', 'bald', 'short'][(i * 5 + S.shots) % 6], boot: ['#2a2233', '#e8e4f0', '#e0533d'][(i + S.shots) % 3], tall: 1 + ((i * 7 + S.shots) % 5 - 2) * 0.014 }));
  Object.assign(S, { shot: null, res: null, rp: null, land: null, stroke: null, trail: [], msg: null, net: null, cheer: 0 });
  S.ball = { x: S.sc.bx, y: 0, z: 0.11, vx: 0, vy: 0, vz: 0, spin: 0, free: false }; resetGloves();
  setCam(false); setMode('aim');
}
function shoot(pts, now) {
  S.shot = strokeToShot(S.sc, pts, now); S.res = resolve(S.sc, S.shot); if (isNet()) return netShoot(); S.shots++;
  setMode('run');
}
function finish() {
  const r = S.res, sc = S.sc, sh = S.shot, b = S.ball;
  const e = 0.01, p0 = ballAt(sc, sh, r.t - e), p1 = ballAt(sc, sh, r.t);
  const v = { x: (p1.x - p0.x) / e, y: (p1.y - p0.y) / e, z: (p1.z - p0.z) / e };
  Object.assign(b, p1, { free: true, vx: v.x, vy: v.y, vz: v.z });
  let title, sub = '', col = CREAM;
  if (isFree()) { S.free.shots++; if (r.type === 'goal') S.free.goals++; }
  if (isCup() && S.turn === 'me') { S.cup.me.push(r.type === 'goal'); logShot(r, sh); }
  if (S.turn === 'riv') ({ title, sub, col } = finishRival(b, v));
  else if (r.type === 'goal') {
    const reto = S.game === 'reto'; S.streak++;
    const corner = Math.abs(r.x) > 2.6 && r.z > 1.5, curved = Math.abs(sh.C) > 1.6;
    const star = sc.star && Math.hypot(r.x - sc.star.x, r.z - sc.star.z) < 0.6;
    const mult = (star ? 2 : 1) * (1 + 0.5 * Math.floor(S.streak / 3));
    const pts = Math.round((100 + (sc.D - 18) * 10 + Math.abs(sh.C) * 20 + (corner ? 50 : 0)) * mult / 5) * 5;
    if (reto) { S.score += pts; S.goals++; }
    title = corner || curved ? '¡GOLAZO!' : '¡GOL!'; col = GOLD;
    sub = '+' + pts + (star ? ' ESTRELLA X2' : S.streak >= 3 ? ' EN RACHA' : corner ? ' ESCUADRA' : curved ? ' CON ROSCA' : '');
    if (!reto) sub = corner ? 'A LA ESCUADRA' : curved ? 'CON ROSCA' : S.streak >= 3 ? 'EN RACHA' : 'BIEN COLOCADO';
    if (S.kicker) sub = S.kicker.name;
    if (reto && S.goals % GOALS_PER_RIVAL === 0) { S.lives = Math.min(LIVES, S.lives + 1); S.banner = 2.2; }
    S.shake = 0.35; S.cheer = 2.5; S.net = { x: r.x, z: r.z, t: 0 };
    sfx.goal(); if (star) sfx.star();
    const q = proj(r.x, sc.D, r.z);
    for (let i = 0; i < 46; i++) S.parts.push({ x: q.x, y: q.y, vx: rand(-90, 90), vy: rand(-130, 20), life: rand(0.6, 1.5), c: [CORAL, GOLD, CREAM, '#4fd1c5'][i % 4] });
  } else {
    S.streak = 0; if (S.game === 'reto') S.lives--; bounceBall(b, v);
    if (r.type === 'wall') { title = '¡BARRERA!'; sfx.thud(); sub = 'MÁS CURVA O MÁS ALTO'; }
    if (r.type === 'save') { title = '¡PARADA!'; sfx.thud(); sub = 'BUSCA LAS ESQUINAS'; }
    if (r.type === 'post') { title = '¡AL PALO!'; S.shake = 0.2; sfx.post(); sub = 'POR UN PELO'; }
    if (r.type === 'out') { title = '¡FUERA!'; sub = r.z > GOAL_H ? 'SE FUE ALTO' : driftText(sc, r.t) || 'SE FUE ANCHO'; }
    sfx.groan();
  }
  buzzShot();
  S.land = { ...b }; // estado del balón al llegar, para la repetición
  S.msg = { title, sub, col, kmh: Math.round(sc.D / sh.T * 3.6 * 1.15) };
  setMode('after');
}
function bounceBall(b, v) { // rebote según contra qué dio el balón
  const r = S.res; b.vx *= 0.4;
  if (r.type === 'wall') { b.vx += rand(-3, 3); b.vy *= -0.25; b.vz = rand(1, 4); }
  if (r.type === 'save') { b.vx = Math.sign(r.x || 1) * rand(2, 4); b.vy = -rand(3, 5); b.vz = 2.5; }
  if (r.type === 'post') { b.vy *= -0.4; b.vz = 1; }
  if (r.type === 'out') b.vx = v.x;
}
function gameOver() {
  const key = isGk() ? 'bestGk' : 'best';
  if (S.score > S[key]) { S[key] = S.score; S.newBest = true; localStorage.setItem('rosca.' + key, S.score); }
  sfx.over(); setMode('over');
}

function update(dt) {
  S.time += dt; S.pt += dt; updateWeather(dt); netTick(dt); dtTick(dt);
  S.shake = Math.max(0, S.shake - dt); S.cheer = Math.max(0, S.cheer - dt);
  if (S.net) S.net.t += dt;
  for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; p.life -= dt; }
  S.parts = S.parts.filter(p => p.life > 0);
  if (S.mode === 'draw') updateDraw();
  if (S.mode === 'aim' && S.banner > 0) S.banner -= dt;
  if (gkOn() && S.mode !== 'fly' && S.mode !== 'over') updateGloves(dt);
  if (S.mode === 'aim' && S.turn === 'riv' && !isNet() && S.pt > (gkOn() ? (isGk() && S.shots === 0 ? 3.4 : 1.7) : 0.8)) { if (gkOn()) gkShoot(); else rivalShoot(); }
  else if (S.mode === 'run' && S.pt > 0.42) { sfx.kick(); if (S.turn === 'me') buzz('kick'); S.ft = 0; setMode('fly'); }
  else if (S.mode === 'fly') {
    const slow = S.res.type !== 'wall' && S.shot.T - S.ft < 0.2 ? 0.4 : 1; // cámara lenta al llegar
    S.ft += dt * slow; if (gkOn()) updateGloves(dt * slow);
    if (S.ft >= S.res.t && netHold()) S.ft = S.res.t - 0.002; // falta saber si el otro jugador la atajó
    else if (S.ft >= S.res.t) { S.ft = S.res.t; if (gkOn()) { gkContact(); netContact(); } finish(); }
    else Object.assign(S.ball, ballAt(S.sc, S.shot, S.ft));
    S.ball.spin += dt * (8 + Math.abs(S.shot.C) * 4);
    pushTrail();
  } else if (S.mode === 'after') {
    moveLooseBall(dt);
    if (S.res.type === 'goal' && S.turn === 'me') { if (S.pt > 1.6) startReplay(); }
    else if (S.pt > 2.1) afterDone();
  } else if (S.mode === 'replay') updateReplay(dt);
}
function pushTrail() { const { x, y, z } = S.ball; S.trail.push({ x, y, z }); }
function moveLooseBall(dt) {
  const b = S.ball, back = S.sc.D + 5; if (b.held) return; // atrapada entre los guantes
  b.vz -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.spin += dt * 5;
  if (b.z < 0.11) { b.z = 0.11; b.vz = Math.abs(b.vz) * 0.5; b.vx *= 0.75; b.vy *= 0.75; }
  if (S.res.type === 'goal') {
    if (b.y > S.sc.D + 1.5) { b.y = S.sc.D + 1.5; b.vy = 0; b.vx *= 0.2; }
    b.x = clamp(b.x, -GOAL_W + 0.2, GOAL_W - 0.2);
  } else if (b.y > back && b.z < 1.1 && b.vy > 0) { b.y = back; b.vy *= -0.4; }
  else if (b.y > back + 4) b.gone = true;
}

// ---------- Repetición del gol ----------
// Solo vuelve a mostrar el tiro ya resuelto: no cambia puntos, vidas ni resultado.
const REWIND_TIME = 0.75, SLOW_FAR = 0.55, SLOW_CLOSE = 0.3;
function startReplay() {
  S.rp = { phase: 'rewind', view: 'fly', vt: 0, wait: 0.25 };
  S.net = null; S.cheer = 0; S.ft = S.shot.T; sfx.rewind(); setMode('replay');
}
function updateReplay(dt) {
  const r = S.rp, T = S.shot.T, b = S.ball;
  if (r.phase === 'rewind') {
    S.ft = Math.max(0, S.ft - dt * T / REWIND_TIME); Object.assign(b, ballAt(S.sc, S.shot, S.ft)); b.spin -= dt * 20;
    S.trail = S.trail.filter(p => p.y <= b.y);
    if (S.ft === 0 && (r.wait -= dt) <= 0) { r.phase = 'play'; S.trail = []; sfx.kick(); }
  } else if (r.phase === 'play') {
    S.ft += dt * (S.close ? SLOW_CLOSE : SLOW_FAR); b.spin += dt * 5;
    if (!S.close && S.ft > T * 0.5) setCam(true); // cambio de plano al pasar la barrera
    if (S.ft >= T) {
      S.ft = T; Object.assign(b, S.land); Object.assign(r, { phase: 'end', view: 'after' });
      S.net = { x: S.res.x, z: S.res.z, t: 0 }; S.cheer = 1.5; sfx.net();
    } else Object.assign(b, ballAt(S.sc, S.shot, S.ft));
    pushTrail();
  } else {
    r.vt += dt * 0.5; moveLooseBall(dt * 0.5);
    if (r.vt > 0.6) afterDone();
  }
}
function drawReplayOverlay() {
  const back = S.rp.phase === 'rewind';
  if (back) for (let i = 0; i < 7; i++) px('#ffffff30', 0, (i * 71 + S.time * 420) % H, W, 1 + i % 3);
  px(INK, 0, 0, W, 25); px(INK, 0, H - 20, W, 20);
  for (const o of back ? [0, 8] : [0]) for (let i = 0; i < 7; i++) px(CORAL, 8 + o + i, back ? 12 - i : 6 + i, 1, back ? 1 + i * 2 : 13 - i * 2);
  if (S.time % 0.8 < 0.55) text('REPETICIÓN', 30, 8, 2, CREAM, 'l', null);
  text('TOCA PARA SEGUIR', W / 2, H - 12, 1, '#c9bfe0', 'c', null);
}
function afterDone() {
  if (isCup()) cupAfterShot(); else if (S.lives <= 0) gameOver(); else nextKick();
}

// ---------- Dibujo ----------
const px = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
function pline(c, x0, y0, x1, y1, w = 1, ctx = g) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = (w - 1) / 2;
  ctx.fillStyle = c;
  for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(lerp(x0, x1, i / n) - o), Math.round(lerp(y0, y1, i / n) - o), w, w);
}
function disc(c, x, y, r) {
  g.fillStyle = c;
  for (let j = Math.floor(-r); j <= r; j++) {
    const w = Math.sqrt(Math.max(0, r * r - j * j)); g.fillRect(Math.round(x - w), Math.round(y + j), Math.max(1, Math.round(w * 2)), 1);
  }
}

let crowd = [];
function paintBackground() {
  const rv = S.rv, look = sceneLook(rv), sc = S.sc, c = bgx; bg.width = W; bg.height = H;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const gk = gkOn(), base = gk ? cam.hz + 9 : Math.round(proj(0, sc.D + 5, 0).y), bh = gk ? 11 : Math.round(scaleAt(sc.D + 5) * 1.1), top = base - bh, stand = top - STAND_H;
  // cielo en bandas con tramado
  const bands = 9, mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
  const night = look.night;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1), col = t < 0.5 ? mix(look.sky[0], look.sky[1], t * 2) : mix(look.sky[1], look.sky[2], t * 2 - 1), h = top / bands;
    R(col, 0, i * h, W, h + 1);
    if (i) for (let x = 0; x < W; x += 2) R(col, x, i * h - 1, 1, 1);
  }
  if (look.wet) { /* sin estrellas: cielo cubierto */ }
  else if (night) for (let i = 0; i < many(50); i++) R(rnd() < 0.3 ? GOLD : '#cfd3ff', rnd() * W, rnd() * stand, 1, 1);
  else for (let i = 0; i < many(4); i++) { const x = rnd() * W, y = 30 + rnd() * 25; R('#ffffff88', x, y, 26, 3); R('#ffffff88', x + 6, y - 3, 13, 3); }
  paintSky(R, look, stand, rnd);
  // horizonte propio de cada cancha
  if (rv.scene === 'volcano') {
    const v = W / 2 + 12; for (let j = 0; j < 46; j++) R(look.far, v - 10 - j * 1.3, stand - 38 + j, 20 + j * 2.6, 1);
    R(CORAL, v - 9, stand - 38, 18, 2); R(GOLD, v - 3, stand - 38, 4, 14); R(CORAL, v + 1, stand - 36, 3, 24);
  } else if (rv.scene === 'sea') {
    R(look.far, 0, stand - 14, W, 30); const v = W / 2 + 62; for (let i = 0; i < many(30); i++) R('#8fd6e0', rnd() * W, stand - 13 + rnd() * 13, 5, 1);
    R(CREAM, v, stand - 44, 10, 44); R(CORAL, v, stand - 36, 10, 7); R(CORAL, v, stand - 20, 10, 7); R(INK, v - 2, stand - 47, 14, 3); R(GOLD, v + 1, stand - 53, 8, 6); R(CORAL, v - 1, stand - 56, 12, 3);
  } else if (rv.scene === 'city') {
    for (let x = 0; x < W;) {
      const w = 12 + rnd() * 16, h = 14 + rnd() * 34; R(rnd() < 0.5 ? look.far : look.near, x, stand - h, w, h + 5);
      for (let a = x + 2; a < x + w - 2; a += 4) for (let b = stand - h + 3; b < stand; b += 5) if (rnd() < 0.45) R(rnd() < 0.5 ? '#ff6ad5' : '#5ff0e0', a, b, 2, 2);
      x += w;
    }
  } else {
    for (let x = 0; x < W; x++) {
      const a = rv.scene === 'desert' ? 14 + 10 * Math.sign(Math.sin(x / 19)) : 22 + 12 * Math.sin(x / 31) + 5 * Math.sin(x / 11);
      R(look.far, x, stand - a, 1, a + 4); const b = 8 + 6 * Math.sin(x / 23 + 2); R(look.near, x, stand - b, 1, b + 4);
    }
    if (rv.scene === 'desert') for (let n = 0, x; (x = [22, 96, 182][n % 3] + 216 * Math.floor(n / 3)) < W; n++) { R('#2c6e49', x, stand - 26, 5, 28); R('#2c6e49', x - 6, stand - 18, 7, 3); R('#2c6e49', x - 6, stand - 23, 3, 6); R('#2c6e49', x + 4, stand - 14, 7, 3); R('#2c6e49', x + 9, stand - 20, 3, 7); }
    else for (let i = 0; i < many(16); i++) { const x = rnd() * W, y = stand - 4 - rnd() * 10; R(['#e8a87c', '#c86b85', '#f3d9a4'][i % 3], x, y, 9, 8); R(INK, x - 1, y - 2, 11, 2); R(GOLD, x + 3, y + 3, 2, 2); }
  }
  paintLamps(R, look, stand + 12);
  crowd = paintStand(R, look, stand, top); S.standTop = top; // tribuna y público: estadio.js
  // vallas
  R(INK, 0, top - 1, W, bh + 1);
  const ads = [['TACOS LUPE', CORAL], ['ROSCA', '#2b7a78'], ['CAFÉ BRUMA', '#7a4b2a'], ['LLANTAS PACO', '#33508f']];
  let ax = -((cam.x * 8 + 30) % 60); const keep = S.boards = [];
  for (let i = 0; ax < W; i++) { const [t, col] = ads[i % 4], w = textWidth(t, 1) + 14; R(col, ax, top + 1, w - 1, bh - 2); R('#ffffff38', ax, top + 1, w - 1, 1); R('#00000030', ax, top + bh - 3, w - 1, 2); keep.push({ t, x: ax + w / 2, y: top + Math.round(bh / 2) - 2 }); ax += w; }
  // césped
  for (let y = base; y < H; y++) {
    const wy = cam.f * cam.h / (y - cam.hz) - cam.d, k = Math.floor((sc.D - wy + 100) / 3.2) % 2; R(look.grass[k], 0, y, W, 1);
  }
  for (let i = 0; i < many(520); i++) {
    const y = base + 2 + Math.pow(rnd(), 0.8) * (H - base), w = 1 + (y - base) / 90; R(rnd() < 0.5 ? '#ffffff16' : '#00000020', rnd() * W, y, w * 2, 1); if (rnd() < 0.3) R('#00000020', rnd() * W, y, 1, w * 1.5);
  }
  paintLawn(c, look, base, gk);
  if (gk) return; // sus líneas se mueven con la cámara: las dibuja keeper.js
  paintPress(R, base + 1, proj(-6.5, sc.D + 4, 0).x, proj(6.5, sc.D + 4, 0).x);
  // líneas de cal
  const L = (x0, y0, x1, y1) => {
    for (let i = 0; i < 24; i++) {
      const ya = lerp(y0, y1, i / 24), yb = lerp(y0, y1, (i + 1) / 24); if (Math.min(ya, yb) < -9) continue;
      const a = proj(lerp(x0, x1, i / 24), ya, 0), b = proj(lerp(x0, x1, (i + 1) / 24), yb, 0);
      if (Math.max(a.x, b.x) < -40 || Math.min(a.x, b.x) > W + 40) continue; pline('#f4f7e8', a.x, a.y, b.x, b.y, a.s > 24 ? 2 : 1, c);
    }
  };
  const D = sc.D; L(-34, D, 34, D);
  for (const [w, d] of [[9.16, 5.5], [20.16, 16.5]]) { L(-w, D, -w, D - d); L(w, D, w, D - d); L(-w, D - d, w, D - d); }
  for (let i = 0; i < 12; i++) { const f = a => [Math.sin(a) * 9.15, D - 11 - Math.cos(a) * 9.15], a = f(lerp(-0.92, 0.92, i / 12)), b = f(lerp(-0.92, 0.92, (i + 1) / 12)); L(a[0], a[1], b[0], b[1]); }
  const sp = proj(0, D - 11, 0); R('#f4f7e8', sp.x - 1, sp.y, 3, 1);
}


function drawGoal() {
  const D = S.sc.D, n = S.net, q = (x, y, z) => proj(x, y, z), back = (x, z) => {
    let b = 1.7; if (n) b += 1.6 * Math.exp(-((x - n.x) ** 2 + (z - n.z) ** 2)) * Math.exp(-n.t * 2.5) * Math.cos(n.t * 9);
    const p = q(x, D + b, z); if (n) p.y -= 3 * Math.exp(-((x - n.x) ** 2 + (z - n.z) ** 2)) * Math.exp(-n.t * 3); return p;
  };
  const N = '#ffffff70', L = (a, b, c = N, w = 1) => pline(c, a.x, a.y, b.x, b.y, w);
  for (let i = 0; i <= 12; i++) { const x = lerp(-GOAL_W, GOAL_W, i / 12); for (let j = 0; j < 4; j++) L(back(x, j * 0.58), back(x, (j + 1) * 0.58)); L(back(x, 2.32), q(x, D, GOAL_H)); }
  for (let j = 0; j <= 4; j++) for (let i = 0; i < 12; i++) L(back(lerp(-GOAL_W, GOAL_W, i / 12), j * 0.58), back(lerp(-GOAL_W, GOAL_W, (i + 1) / 12), j * 0.58));
  for (const s of [-1, 1]) for (let j = 0; j <= 4; j++) L(q(s * GOAL_W, D, j * 0.6), back(s * GOAL_W, j * 0.58));
  const a = q(-GOAL_W, D, 0), b = q(-GOAL_W, D, GOAL_H), c = q(GOAL_W, D, GOAL_H), d = q(GOAL_W, D, 0);
  for (const [w, col] of [[4, INK], [2, '#ffffff']]) { L(a, b, col, w); L(b, c, col, w); L(c, d, col, w); }
  const st = S.sc.star;
  if (st && S.view !== 'after') { const p = q(st.x, D, st.z), t = Math.floor(S.time * 4) % 2; for (const [r, col] of [[6 + t, INK], [5 + t, GOLD]]) { px(col, p.x - r, p.y - 1, r * 2 + 1, 3); px(col, p.x - 1, p.y - r, 3, r * 2 + 1); px(col, p.x - 3, p.y - 3, 7, 7); } px(CREAM, p.x - 1, p.y - 1, 3, 3); }
}
function drawKeeper() {
  if (isNet()) return drawNetKeeper();
  if (S.sc.noKeeper) return;
  const kc = S.turn === 'riv' ? '#b98af0' : '#4fd1c5'; // nuestro portero viste de violeta
  const sc = S.sc, flying = S.view === 'fly' || S.view === 'after' || S.view === 'over', hit = S.res && S.res.type !== 'wall';
  let x = sc.keeper.x0, rot = 0, lift = 0, hands = [[-0.27, 0.6], [0.27, 0.6]], feet = [[-0.15, 0], [0.15, 0]], dip = 0.055;
  if (flying && S.shot) {
    const t = S.view === 'fly' ? S.ft : S.res.t; x = keeperX(sc, S.shot, t);
    const dir = Math.sign(x - sc.keeper.x0) || 1, far = Math.abs(keeperX(sc, S.shot, S.shot.T) - sc.keeper.x0) > 0.6;
    const k = hit ? clamp(1 - (S.shot.T - t) / 0.32, 0, 1) : 0;
    if (far && k > 0) { dip = 0; rot = dir * k * 1.2; hands = [[-0.09, 1.1], [0.09, 1.13]]; feet = dir > 0 ? [[-0.13, 0.12], [0.06, 0]] : [[-0.06, 0], [0.13, 0.12]]; lift = clamp((S.res.z || 0) - 0.5, 0, 1.1) * k; if (S.view !== 'fly') lift *= Math.max(0, 1 - S.vt * 3); }
    else if (k > 0) hands = [[-0.12, lerp(0.6, 1.08, k)], [0.12, lerp(0.6, 1.08, k)]];
    else if (t > sc.keeper.react) { const q = Math.sin(S.time * 22) * 0.06; feet = [[-0.15 + q, Math.max(0, q)], [0.15 + q, Math.max(0, -q)]]; }
  } else { x += Math.sin(S.time * 2.4) * 0.15; lift = Math.abs(Math.sin(S.time * 5)) * 0.05; }
  shadow(x, sc.D - 0.3, 0.45);
  const p = proj(x, sc.D - 0.3, lift - (rot && S.view !== 'fly' ? Math.min(0.5, S.vt * 2) : 0));
  man(p.x, p.y, 1.85 * p.s, { shirt: kc, sleeve: kc, shorts: '#26323f', socks: kc, trim: tint(kc, 0.55), pat: 'yoke' }, S.keeperLook || { skin: SKINS[1], hair: HAIRS[1], style: 'short', boot: '#e8e4f0' }, { hands, feet, dip }, { rot, gloves: GOLD });
}
function drawWall() {
  const sc = S.sc, t = S.view === 'fly' ? S.ft : S.view === 'after' ? Math.min(9, S.res.t + S.vt) : 0;
  sc.wall.forEach((x, i) => {
    const j = wallJump(t), p = proj(x, WALL_Y, j), br = j ? 0 : Math.sin(S.time * 3 + i) * 0.006; shadow(x, WALL_Y, 0.36);
    const f = j ? 0.07 : 0, o = (i % 2 ? 1 : -1) * 0.008, arms = i % 3 === 2 && !j ? [[-0.06, 0.62 + br], [0.06, 0.6 + br]] : [[-0.028, 0.47 + br], [0.028, 0.455 + br]];
    man(p.x, p.y, 1.82 * p.s * sc.looks[i].tall, S.turn === 'riv' ? homeKit() : S.rv.kit, sc.looks[i], { hands: arms, feet: [[-0.075 + o, f], [0.075 + o, f * 0.4]], dip: j ? 0 : 0.008 }, { rot: o * 2 });
  });
}
function drawKicker() {
  const sc = S.sc; let k = S.view === 'run' ? clamp(S.vt / 0.42, 0, 1) : ['fly', 'after', 'over'].includes(S.view) ? 1 : 0;
  const x = lerp(sc.bx - 1.5, sc.bx - 0.42, k), y = lerp(-1.7, -0.25, k), p = proj(x, y, 0); shadow(x, y, 0.42);
  const br = Math.sin(S.time * 2.6) * 0.006; let rot = 0, pose = { hands: [[-0.19, 0.48 + br], [0.19, 0.48 + br]], feet: [[-0.125, 0], [0.125, 0]], dip: 0.012 - br };
  if (S.view === 'run') { const q = Math.sin(S.vt * 24) * 0.15; rot = 0.08; pose = { hands: [[-0.2, 0.6 + q], [0.2, 0.6 - q]], feet: [[-0.06, Math.max(0, q) * 1.3], [0.06, Math.max(0, -q) * 1.3]], dip: 0.02 }; }
  else if (S.view === 'fly' && S.ft < 0.5) { const q = clamp(S.ft / 0.12, 0, 1), e = clamp((S.ft - 0.25) / 0.25, 0, 1); rot = -0.16 * q * (1 - e); pose = { hands: [[lerp(-0.36, -0.22, e), lerp(0.84, 0.55, e)], [lerp(0.3, 0.22, e), 0.58]], feet: [[-0.07, 0], [lerp(lerp(0.12, 0.24, q), 0.11, e), lerp(0.06, 0.32, q) * (1 - e)]], dip: 0.015 }; }
  else if (S.view === 'after' && S.res.type === 'goal') pose = { hands: [[-0.28, 1.08 + Math.sin(S.time * 14) * 0.04], [0.28, 1.08]], feet: [[-0.12, 0], [0.12, 0]] };
  else if (S.view === 'after') pose = { hands: [[-0.1, 0.98], [0.1, 0.98]], feet: [[-0.1, 0], [0.1, 0]] };
  const lift = S.view === 'after' && S.res.type === 'goal' ? Math.abs(Math.sin(S.vt * 8)) * 8 : 0;
  if (S.kicker) man(p.x, p.y - lift, 1.8 * p.s, S.turn === 'riv' ? S.rv.kit : homeKit(), S.kicker.look, pose, { back: true, num: S.kicker.num, rot });
  else man(p.x, p.y - lift, 1.8 * p.s, HOME, { skin: SKINS[2], hair: HAIRS[0], style: 'curly', boot: '#ffc93c' }, pose, { back: true, num: '7', rot });
}
function drawBall() {
  const b = S.ball; if (b.gone) return;
  const p = proj(b.x, b.y, b.z), r = Math.max(2.2, 0.14 * p.s); shadow(b.x, b.y, 0.14);
  disc(INK, p.x, p.y, r + 1); disc('#ffffff', p.x, p.y, r);
  for (let i = 0; i < 3; i++) { const a = b.spin + i * 2.1; px(CORAL, p.x + Math.cos(a) * r * 0.55 - 0.5, p.y + Math.sin(a) * r * 0.55 - 0.5, r > 3.5 ? 2 : 1, r > 3.5 ? 2 : 1); }
}
function drawTrail() {
  const pts = S.trail.map(p => proj(p.x, p.y, p.z)), n = pts.length;
  for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i], c = S.streak >= 2 ? (i % 6 < 3 ? CORAL : GOLD) : CREAM; pline(c, a.x, a.y, b.x, b.y, i > n * 0.6 ? 1 : 2); }
}
function drawStroke() {
  const pts = S.stroke; if (!pts || pts.length < 2) return;
  const p = strokePower(pts, performance.now()), col = p > 0.7 ? CORAL : p > 0.35 ? GOLD : '#7ef0e0', e = pts[pts.length - 1];
  for (let i = 1; i < pts.length; i++) pline(INK, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, 4);
  for (let i = 1; i < pts.length; i++) pline(col, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, 2);
  for (const [w, c] of [[3, INK], [1, col]]) { pline(c, e.x - 7, e.y, e.x - 3, e.y, w); pline(c, e.x + 3, e.y, e.x + 7, e.y, w); pline(c, e.x, e.y - 7, e.x, e.y - 3, w); pline(c, e.x, e.y + 3, e.x, e.y + 7, w); }
  const y = H - 16; px(INK, W / 2 - 51, y - 1, 102, 8); px(col, W / 2 - 50, y, 100 * p, 6); text('POTENCIA', W / 2, y - 9, 1, CREAM, 'c');
}
function drawTutorial() {
  const a = proj(S.sc.bx, 0, 0), side = -S.sc.side, e = proj(side * -2.6, S.sc.D, 1.8), t = (S.time % 2) / 1.5, bend = S.sc.side * 46;
  const at = k => ({ x: lerp(a.x, e.x, k) + bend * 4 * k * (1 - k) * 0.9, y: lerp(a.y, e.y, k) });
  for (let k = 0; k < Math.min(1, t); k += 0.06) { const p = at(k); px(INK, p.x - 2, p.y - 2, 4, 4); px(CREAM, p.x - 1, p.y - 1, 2, 2); }
  const h = at(clamp(t, 0, 1)); px(INK, h.x - 1, h.y - 1, 6, 11); px(INK, h.x - 1, h.y + 5, 13, 11); px(CREAM, h.x, h.y, 4, 14); px(CREAM, h.x + 1, h.y + 6, 10, 9);
  const y = H - (S.game === 'reto' ? 40 : 68);
  text('DIBUJA EL TIRO', W / 2, y, 2, CREAM, 'c'); text('CURVA = EFECTO', W / 2, y + 16, 1, GOLD, 'c'); text('RÁPIDO = POTENCIA', W / 2, y + 27, 1, GOLD, 'c');
}
function drawHud() {
  if (S.game !== 'reto') return drawModeHud();
  px('#1a1326d0', 0, 0, W, 25); text(String(S.score), 6, 5, 3, CREAM, 'l', null);
  for (let i = 0; i < LIVES; i++) { const x = W / 2 - 14 + i * 14; disc(i < S.lives ? '#ffffff' : '#4c395b', x, 9, 4); if (i < S.lives) px(CORAL, x - 1, 8, 2, 2); }
  text(Math.round(S.sc.D) + ' M', W / 2, 17, 1, '#c9bfe0', 'c', null);
  drawWeatherHud();
  if (S.streak >= 2) text('RACHA X' + S.streak, 6, 31, 1, GOLD);
}
function drawMute() {
  const x = W - 20, y = 7; px(CREAM, x, y + 3, 4, 5); pline(CREAM, x + 4, y + 2, x + 4, y + 8); pline(CREAM, x + 6, y, x + 6, y + 10, 2);
  if (muted) { pline(CORAL, x + 10, y + 3, x + 14, y + 7); pline(CORAL, x + 14, y + 3, x + 10, y + 7); } else { pline(CREAM, x + 10, y + 3, x + 10, y + 7); pline(CREAM, x + 13, y + 1, x + 13, y + 9); }
}

function draw() {
  // view/vt: qué pose muestran los muñecos; en la repetición no coincide con el modo real
  S.view = S.mode === 'replay' ? S.rp.view : S.mode; S.vt = S.mode === 'replay' ? S.rp.vt : S.pt;
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (isDt()) { drawDt(); drawButtons(); return drawMute(); } // el modo director técnico no usa la cancha en 3D
  if (S.shake > 0) g.translate(Math.round(rand(-2, 2)), Math.round(rand(-2, 2)));
  g.drawImage(bg, 0, 0);
  drawFans(crowd);
  for (const b of S.boards) text(b.t, b.x, b.y, 1, CREAM, 'c', null);
  const by = S.ball.y, D = S.sc.D;
  const items = [[D + 1.6, drawGoal], [D - 0.3, drawKeeper], [WALL_Y, drawWall], [-0.3, drawKicker], [by, drawBall]];
  if (gkOn()) drawGkView();
  else if (S.mode === 'title') { drawGoal(); drawKeeper(); }
  else {
    items.sort((a, b) => b[0] - a[0]);
    // el balón que se va por detrás de la portería se pinta antes que ella
    for (const [, f] of items) { if (f === drawKicker) drawTrail(); f(); }
  }
  drawPaperRain(S.standTop); drawWeather();
  for (const p of S.parts) px(p.c, p.x, p.y, 2, 2);
  drawStroke();
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (S.mode === 'title') {
    px('#1a132699', 0, 0, W, H); const y = H * 0.24;
    text('ROSCA', W / 2 + 2, y + 3, 9, CORAL, 'c'); text('ROSCA', W / 2, y, 9, CREAM, 'c'); if (S.menu) text(MENUS[S.menu], W / 2, y + 60, 3, GOLD, 'c');
    const rec = [S.best && 'RÉCORD ' + S.best, S.bestGk && 'PORTERO ' + S.bestGk, S.cups && 'COPAS ' + S.cups].filter(Boolean).join('   ');
    if (rec && S.menu === 'tiro') text(rec, W / 2, menuTop() + 158, 1, GOLD, 'c');
  } else {
    if (S.mode === 'replay') drawReplayOverlay(); else if (!STORY_MODES.includes(S.mode)) drawHud();
    if (S.mode === 'aim' && !S.stroke) {
      if (S.turn === 'riv') { /* el rival no necesita ayudas */ }
      else if (S.shots === 0) drawTutorial();
      else { const p = proj(S.sc.bx, 0, 0.11), r = 9 + Math.sin(S.time * 6) * 2; for (let i = 0; i < 8; i++) px(CREAM, p.x + Math.cos(i * 0.785 + S.time) * r, p.y + Math.sin(i * 0.785 + S.time) * r, 2, 2); }
      if (S.banner > 0) { const y = cam.hz + 118; px(INK, 0, y - 8, W, 38); px(S.rv.kit.shirt, 0, y - 8, W, 2); px(S.rv.kit.shirt, 0, y + 28, W, 2); text('VS ' + S.rv.name, W / 2, y, 2, CREAM, 'c', null); text(S.rv.place + ' - ' + S.weather.name, W / 2, y + 17, 1, GOLD, 'c', null); }
    }
    if (S.mode === 'after' && S.msg) {
      const m = S.msg, k = clamp(S.pt / 0.12, 0, 1), y = cam.hz + 130 + (1 - k) * 20; text(m.title, W / 2, y, 5, m.col, 'c'); text(m.sub, W / 2, y + 34, m.sub.length > 17 ? 1 : 2, CREAM, 'c'); text(m.kmh + ' KM/H', W / 2, y + 51, 1, '#c9bfe0', 'c');
    }
    if (S.mode === 'over') {
      px('#1a1326c0', 0, 25, W, H); const y = H * 0.26; text('FINAL', W / 2, y, 6, CORAL, 'c'); text('PUNTOS', W / 2, y + 52, 2, '#c9bfe0', 'c'); text(String(S.score), W / 2, y + 68, 6, CREAM, 'c');
      text(isGk() ? S.saves + (S.saves === 1 ? ' ATAJADA' : ' ATAJADAS') : S.goals + (S.goals === 1 ? ' GOL' : ' GOLES'), W / 2, y + 110, 2, CREAM, 'c');
      if (!S.newBest || S.time % 0.6 < 0.4) text(S.newBest ? '¡NUEVO RÉCORD!' : 'RÉCORD ' + (isGk() ? S.bestGk : S.best), W / 2, y + 130, 2, GOLD, 'c');
      if (S.pt > 0.6 && S.time % 1 < 0.65) text('OTRA VEZ', W / 2, y + 165, 3, CREAM, 'c');
    }
    const menu = { bracket: drawBracket, select: drawSelect, draw: drawDraw, paper: drawPaper, team: drawTeam, slots: drawSlots, lobby: drawLobby, netend: drawNetEnd }[S.mode];
    if (menu) panel(menu);
    if (isNet()) drawNetWait();
  }
  drawButtons(); drawMute();
}

// ---------- Entrada ----------
function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, t: performance.now() }; }
let pid = null;
cv.addEventListener('pointerdown', e => {
  if (pid !== null) return; e.preventDefault(); audio(); const p = pos(e);
  if (p.x > W - 30 && p.y < 26) { muted = !muted; localStorage.setItem('rosca.mute', muted ? '1' : '0'); return; }
  if (tapButton(p) || S.mode === 'title' || isDt()) return;
  if (S.mode === 'bracket') return bracketTap();
  if (S.mode === 'draw') return drawTap();
  if (S.mode === 'paper') { if (S.pt > 0.8) setMode('bracket'); return; }
  if (gkPlaying()) return gkPoint(p, e.pointerType === 'touch');
  if (S.mode === 'over') { if (S.pt > 0.6) startMode(S.game); return; }
  if (S.mode === 'after') { if (S.pt > 0.8) afterDone(); return; }
  if (S.mode === 'replay') { if (S.pt > 0.25) afterDone(); return; }
  if (S.mode !== 'aim' || S.turn === 'riv' || netBusy()) return;
  const b = proj(S.sc.bx, 0, 0.11); if (Math.hypot(p.x - b.x, p.y - b.y) > 45) return;
  pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (_) { /* puntero sintético */ }
  S.stroke = [{ x: b.x, y: b.y, t: p.t }];
});
cv.addEventListener('pointermove', e => { if (gkPlaying()) return gkPoint(pos(e), e.pointerType === 'touch'); if (e.pointerId !== pid || !S.stroke) return; const p = pos(e), l = S.stroke[S.stroke.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 1.5) S.stroke.push(p); });
cv.addEventListener('pointerup', e => {
  if (e.pointerId !== pid) return; pid = null; const s = S.stroke; S.stroke = null;
  if (s && s.length > 1 && s[0].y - s[s.length - 1].y > 40) shoot(s, performance.now()); // trazos cortos se cancelan
});
cv.addEventListener('pointercancel', e => { if (e.pointerId === pid) { pid = null; S.stroke = null; } });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', resize);

// ---------- Arranque ----------
nextKick(); setMode('title'); resize();
let last = performance.now();
function frame(now) { const dt = clamp((now - last) / 1000, 0, 0.033); last = now; update(dt); draw(); drawLeave(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
