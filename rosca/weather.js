'use strict';
/* Clima: se sortea en cada partido (Torneo), rival (Reto) o lugar (Libre).
   wind = fuerza mínima y máxima. Cada punto desvía unos 35 cm por segundo² de vuelo: los tiros lentos se desvían más.
   wet = lluvia: el tiro es menos preciso y el portero alcanza un poco menos. */

const WEATHERS = [
  { id: 'calm', name: 'CALMA', wind: [0, 0.4] },
  { id: 'sun', name: 'SOLEADO', wind: [0.5, 1.3] },
  { id: 'night', name: 'NOCHE', wind: [1.3, 2.2], night: true, sky: ['#0c1030', '#1d1a55', '#40306e'] },
  { id: 'rain', name: 'LLUVIA', wind: [1.6, 2.6], wet: true, sky: ['#56657a', '#7a8898', '#a5afb8'] },
  { id: 'storm', name: 'TORMENTA', wind: [2.4, 3.4], wet: true, night: true, sky: ['#0b0d18', '#1a1d2e', '#343a50'] },
];
const WET_ERROR = 1.6, WET_REACH = 0.05;

function rollWeather() {
  const options = WEATHERS.filter(w => w !== S.weather); // nunca repite el anterior
  S.weather = options[Math.floor(Math.random() * options.length)]; S.windDir = Math.random() < 0.5 ? -1 : 1;
}
// La dirección se mantiene todo el partido; la fuerza cambia un poco en cada tiro
function applyWeather(sc) {
  const w = S.weather; sc.wind = Math.round(rand(...w.wind) * 10) / 10 * S.windDir || 0; sc.wet = !!w.wet;
  if (w.wet) sc.keeper.reach -= WET_REACH;
}
const windDrift = (sc, t) => sc.wind * 0.35 * t * t; // metros desviados tras t segundos

// Paleta de la cancha según el clima
function sceneLook(rv) {
  const w = S.weather, dark = rv.scene === 'volcano' || rv.scene === 'city';
  let sky = w.sky || (w.id === 'sun' ? ['#3fa7d6', '#8fd3e8', '#ffe9b8'] : dark ? ['#5b4a8a', '#c86b85', '#ffb27a'] : rv.sky);
  if (w.id === 'night' && dark) sky = rv.sky;
  const land = w.night ? (dark ? 1 : 0.5) : (dark ? 2.1 : 1) * (w.wet ? 0.75 : 1), turf = (w.night ? (dark ? 1 : 0.74) : dark ? 1.25 : 1) * (w.wet ? 0.88 : 1);
  return { sky, far: tint(rv.far, land), near: tint(rv.near, land), grass: rv.grass.map(c => tint(c, turf)), night: !!w.night, wet: !!w.wet };
}
// Sol, luna o nubes, y torres de luz por la noche. R pinta un rectángulo en el fondo
function paintSky(R, look, stand, rnd) {
  const ball = (col, x, y, r) => { for (let j = -r; j <= r; j++) { const k = Math.round(Math.sqrt(r * r - j * j)); R(col, x - k, y + j, k * 2 + 1, 1); } };
  if (S.weather.id === 'sun') { ball('#ffe9a033', 34, 48, 15); ball('#ffe27a', 34, 48, 9); ball('#fff4c4', 33, 47, 6); }
  if (S.weather.id === 'night') { ball('#f3efd8', 40, 50, 8); ball(look.sky[0], 44, 47, 7); }
  if (look.wet) for (let i = 0; i < many(9); i++) {
    const x = i * 27 - 14 + rnd() * 10, y = 26 + rnd() * 14, c = look.night ? '#262a3c' : '#66727f';
    R(c, x, y, 40, 8); R(c, x + 6, y - 5, 24, 5); R(tint(c, 0.82), x + 3, y + 6, 32, 4);
  }
}
function paintLamps(R, look, stand) {
  if (!look.night) return;
  for (const x of W > 300 ? [Math.round(W * 0.24), Math.round(W * 0.76)] : [20, W - 21]) { // en ancho, lejos de los textos de las esquinas
    R('#3a3f55', x, stand - 26, 2, 30); R('#fff6c814', x - 22, stand - 44, 46, 34); R('#fff6c824', x - 13, stand - 39, 28, 22);
    R(INK, x - 9, stand - 34, 20, 11); for (let i = 0; i < 6; i++) R('#fffbe0', x - 7 + (i % 3) * 6, stand - 32 + Math.floor(i / 3) * 4, 4, 3);
  }
}

// ---------- Lluvia, hojas y relámpagos ----------
const sky = { drops: [], leaves: [], flash: 0, next: 5 };
function updateWeather(dt) {
  const w = S.weather, wind = viewWind();
  if (!sky.drops.length) for (let i = 0; i < many(70); i++) sky.drops.push({ x: rand(0, W), y: rand(0, H), v: rand(330, 460) });
  if (!sky.leaves.length) for (let i = 0; i < many(9); i++) sky.leaves.push({ x: rand(0, W), y: rand(70, H), p: rand(0, 6), v: rand(0.7, 1.3) });
  if (w.wet) for (const d of sky.drops) {
    d.y += d.v * dt; d.x += wind * 42 * dt;
    if (d.y > H) { d.y = -8; d.x = rand(-30, W + 30); } if (d.x < -40) d.x += W + 80; if (d.x > W + 40) d.x -= W + 80;
  }
  else for (const l of sky.leaves) {
    l.x += wind * 30 * l.v * dt; l.y += Math.sin(S.time * 3 + l.p) * 10 * dt;
    if (l.x < -6) { l.x = W + 5; l.y = rand(70, H); } if (l.x > W + 6) { l.x = -5; l.y = rand(70, H); }
  }
  sky.flash = Math.max(0, sky.flash - dt);
  if (w.id === 'storm' && S.mode !== 'title' && (sky.next -= dt) < 0) { sky.next = rand(8, 15); sky.flash = 0.35; if (!STORY_MODES.includes(S.mode)) noise(1.6, 90, 0.5, 0.2); }
  ambience();
}
function drawWeather() {
  const wind = viewWind();
  if (S.weather.wet) {
    for (const d of sky.drops) pline(S.weather.night ? '#9fb0d888' : '#dfe9f4aa', d.x, d.y, d.x + wind * 1.1, d.y + 8);
    for (let i = 0; i < many(12); i++) { const k = Math.floor(S.time * 7 + i * 0.6), r = n => { const v = Math.sin(n * 127.1 + i * 311.7) * 43758.5; return v - Math.floor(v); }; px('#e8f0fa66', r(k) * W, H * 0.45 + r(k + 9) * H * 0.55, 3, 1); }
  } else if (Math.abs(wind) >= 0.5) for (const l of sky.leaves) { // el viento se ve en las hojas
    const y = l.y + Math.sin(S.time * 5 + l.p) * 3; px(S.weather.night ? '#8fa66a' : '#c9a23a', l.x, y, 3, 1); px(S.weather.night ? '#6f8752' : '#a87f28', l.x + 1, y + 1, 2, 1);
  }
  if (sky.flash > 0) { g.globalAlpha = sky.flash * 0.5; px('#dfe6ff', 0, 0, W, H); g.globalAlpha = 1; } // destello suave y espaciado
}

// Sonido ambiente continuo: lluvia y viento
let amb = null;
function ambience() {
  if (!ac) return;
  if (!amb) {
    const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const mk = (type, f) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = buf; s.loop = true; q.type = type; q.frequency.value = f; a.gain.value = 0; s.connect(q).connect(a).connect(ac.destination); s.start(); return a.gain; };
    amb = { rain: mk('highpass', 2500), wind: mk('lowpass', 320) };
  }
  const on = !muted && !['title', 'over', ...STORY_MODES].includes(S.mode);
  amb.rain.value = on && S.weather.wet ? 0.035 : 0; amb.wind.value = on ? Math.abs(S.sc.wind) * 0.02 * (1 + 0.4 * Math.sin(S.time * 0.9)) : 0;
}

// ---------- Marcador ----------
function drawWeatherHud() {
  const v = viewWind(), a = Math.abs(v); text(S.weather.name, W - 6, 30, 1, CREAM, 'r');
  if (a < 0.2) return text('SIN VIENTO', W - 6, 40, 1, '#c9bfe0', 'r');
  text(Math.round(a * 12) + ' KM/H', W - 6, 40, 1, GOLD, 'r');
  const n = Math.ceil(a), dir = Math.sign(v), x0 = W - 44 - n * 8, slide = Math.floor(S.time * 6) % 3; // flechas en la dirección del viento
  for (let i = 0; i < n; i++) for (const [c, o] of [[INK, 1], [i === (dir > 0 ? slide : n - 1 - slide) ? CREAM : GOLD, 0]]) for (let j = -3; j <= 3; j++) px(c, x0 + i * 8 + (dir > 0 ? 3 - Math.abs(j) : Math.abs(j)) + o, 42 + j + o, 2, 1);
}
function driftText(sc, t) { // explica el fallo cuando el viento tuvo la culpa
  const d = windDrift(sc, t); return Math.abs(d) < 0.5 ? '' : 'EL VIENTO LO MOVIÓ ' + Math.abs(d).toFixed(1) + ' M A LA ' + (d > 0 ? 'DERECHA' : 'IZQUIERDA');
}
