'use strict';
/* Portero en primera persona: cámara, guantes, atajadas y modo PORTERO.
   Se usa en el modo propio (S.game 'gk') y en los tiros rivales del torneo, si el jugador elige tapar.
   En esta vista el mundo está girado: la derecha de la pantalla es la x negativa y la profundidad se mide desde la portería. */

// ---------- Ajustes ----------
const GK = { speed: 6.4, reach: 26, ring: 0.42, follow: 0.55, catch: 11 }; // velocidad (m/s), radio del círculo de atajada (píxeles), cuándo sale, giro de cámara, radio para atrapar
const GK_CAM = { f: 360, d: 6, h: 1.55 }, GK_SCALE = GK_CAM.f / GK_CAM.d;
const NEUTRAL = { name: 'TÚ', stats: [77, 77, 77] };
let gkSelf = localStorage.getItem('rosca.atajar') !== '0'; // en el torneo: tapar tú o dejarlo en automático
const isGk = () => S.game === 'gk';
const gkOn = () => S.turn === 'riv' && (isGk() || isNet() || (isCup() && gkSelf));
const viewWind = () => gkOn() ? -S.sc.wind : S.sc.wind; // el viento también se ve girado
function toggleGk() { gkSelf = !gkSelf; localStorage.setItem('rosca.atajar', gkSelf ? '1' : '0'); }

const gkp = { x: 0, z: 1, tx: 0, tz: 1 }, keys = new Set();
const resetGloves = () => Object.assign(gkp, { x: 0, z: 1, tx: 0, tz: 1 });
function gkGrades() { return (isCup() ? S.goalie : NEUTRAL).stats.map(grade); }

// ---------- Modo PORTERO ----------
function gkSetup() { // cada cinco tiros llega otro equipo, y todo se acelera con las atajadas
  const turn = Math.floor(S.shots / 5);
  if (!S.gkTeam || S.gkTurn !== turn) { S.gkTurn = turn; S.gkTeam = pick(ALL_TEAMS.filter(t => t !== S.gkTeam)); S.gkField = pick(RIVALS); rollWeather(); S.banner = 1.6; }
  const p = roster(S.gkTeam.name).players[S.shots % 5]; S.kicker = { ...p, num: String(p.num) };
  const sc = makeScenario(S.saves * 0.8); applyWeather(sc); sc.star = null; S.rv = makeRival(S.gkTeam, S.gkField, { kit: HOME }); return sc;
}
// El rival busca un tiro real; casi siempre va a puerta y a menudo al lado que dejas libre
function gkShoot() {
  const sc = S.sc, k = Math.min(1, sc.lv / 14), sk = shooterSkill(S.kicker), on = Math.random() < lerp(0.82, 0.94, k) + (1 - sk.error) * 0.15;
  const open = Math.abs(gkp.x) > 0.5 && Math.random() < 0.65 ? -Math.sign(gkp.x) : Math.random() < 0.5 ? -1 : 1; let sh, r;
  for (let i = 0; i < 900; i++) {
    const p = rand(lerp(0.08, 0.4, k), lerp(0.4, 0.9, k));
    sh = { p, C: sc.side * rand(0, 4) * sk.curve, T: (1.5 - 0.72 * p) * (0.7 + 0.3 * sc.D / 22) * sk.time, tx: on ? open * rand(0, 5) : rand(-5.5, 5.5), tz: on ? rand(0.2, 2.3) : rand(0.2, 3.5) };
    r = resolve(sc, sh); if ((r.type === 'goal') === on && (!on || (r.x * open > 0 && Math.abs(r.x) < lerp(2.5, 3.5, k)))) break;
  }
  S.shot = sh; S.res = r; S.shots++; setMode('run');
}
// El círculo que se ve es la zona real: si el centro de los guantes está dentro, es atajada
const gkReach = () => GK.reach + 3 * gkGrades()[1] - (S.sc.wet ? 2 : 0);
const gkGap = (x, z) => Math.hypot((S.res.x - x) * GK_SCALE * (1 - GK.follow), (S.res.z - z) * GK_SCALE); // distancia en pantalla al centro del círculo
function updateGloves(dt) {
  if (S.ball.held) { Object.assign(S.ball, { x: gkp.x, z: gkp.z, y: S.sc.D - 0.1 }); }
  const kx = (keys.has('ArrowLeft') || keys.has('a')) - (keys.has('ArrowRight') || keys.has('d')), kz = (keys.has('ArrowUp') || keys.has('w')) - (keys.has('ArrowDown') || keys.has('s'));
  const v = GK.speed * (1 + 0.12 * gkGrades()[0]) * dt;
  if (kx) gkp.tx = gkp.x + kx * v; if (kz) gkp.tz = gkp.z + kz * v;
  gkp.tx = clamp(gkp.tx, -3.6, 3.6); gkp.tz = clamp(gkp.tz, 0.15, 2.45);
  // estirada final: si ya estás en el círculo, los guantes van solos al balón
  const grab = S.mode === 'fly' && S.res.type === 'goal' && S.res.t - S.ft < 0.16 && gkGap(gkp.x, gkp.z) < gkReach();
  const dx = (grab ? S.res.x : gkp.tx) - gkp.x, dz = (grab ? S.res.z : gkp.tz) - gkp.z, d = Math.hypot(dx, dz), k = d > v ? v / d : 1; gkp.x += dx * k; gkp.z += dz * k;
}
function gkContact() { // ¿llegaron los guantes (o el cuerpo) cuando el balón cruza la línea?
  const r = S.res; if (r.type !== 'goal') return;

  const body = Math.abs(r.x - gkp.x) < 0.28 && r.z < gkp.z;
  if (gkGap(gkp.x, gkp.z) < gkReach() || body) { r.type = 'save'; r.held = gkGap(gkp.tx, gkp.tz) < GK.catch && !S.sc.wet; } // atrapar pide apuntar bien
}
function finishGk() { // puntos del modo propio
  if (S.res.type === 'goal') { S.lives--; S.streak = 0; return ''; }
  if (S.res.type !== 'save') return 'NO IBA A PUERTA';
  S.saves++; S.streak++; const pts = Math.round((S.res.held ? 150 : 100) * (1 + 0.5 * Math.floor(S.streak / 3)) / 5) * 5; S.score += pts;
  return '+' + pts + (S.streak >= 3 ? ' EN RACHA' : '');
}

// ---------- Control ----------
function gkPoint(p, touch) { // el guante va justo donde señalas; con el dedo, un poco más arriba para que se vea
  gkp.tx = (W / 2 - p.x) / (GK_SCALE * (1 - GK.follow)); gkp.tz = GK_CAM.h - (p.y - (touch ? 34 : 0) - cam.hz) / GK_SCALE;
}
const gkPlaying = () => gkOn() && ['aim', 'run', 'fly'].includes(S.mode);
const keyName = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; keys.add(keyName(e)); if (gkPlaying() && e.key.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(keyName(e)));
addEventListener('blur', () => keys.clear());

// ---------- Dibujo ----------
const gq = (x, y, z) => proj(-x, S.sc.D - y, z);
function gkLines() {
  const D = S.sc.D, L = (x0, y0, x1, y1) => {
    for (let i = 0; i < 16; i++) { const a = proj(lerp(x0, x1, i / 16), lerp(y0, y1, i / 16), 0), b = proj(lerp(x0, x1, (i + 1) / 16), lerp(y0, y1, (i + 1) / 16), 0); if (Math.max(a.x, b.x) > -5 && Math.min(a.x, b.x) < W + 5) pline('#f4f7e8', a.x, a.y, b.x, b.y, a.s > 45 ? 3 : a.s > 24 ? 2 : 1); }
  };
  // la línea de gol y el arco quedan a la espalda del portero: no se ven
  for (const [w, d] of [[9.16, 5.5], [20.16, 16.5]]) { L(-w, 0, -w, d); L(w, 0, w, d); L(-w, d, w, d); }
  for (let i = 0; i < 10; i++) { const f = a => [Math.sin(a) * 9.15, 11 + Math.cos(a) * 9.15], a = f(lerp(-0.92, 0.92, i / 10)), b = f(lerp(-0.92, 0.92, (i + 1) / 10)); L(a[0], a[1], b[0], b[1]); }
  const sp = proj(0, 11, 0); px('#f4f7e8', sp.x - 1, sp.y, 3, 2);
}
function gkKicker() {
  const sc = S.sc, k = S.mode === 'run' ? clamp(S.pt / 0.42, 0, 1) : S.mode === 'aim' ? 0 : 1, x = lerp(sc.bx - 1.5, sc.bx - 0.42, k), y = lerp(-1.7, -0.25, k), p = gq(x, y, 0);
  let pose = { hands: [[-0.19, 0.48], [0.19, 0.48]], feet: [[-0.125, 0], [0.125, 0]] }; const q = Math.sin(S.pt * 24) * 0.15;
  if (S.mode === 'run') pose = { hands: [[-0.2, 0.6 + q], [0.2, 0.6 - q]], feet: [[-0.06, Math.max(0, q) * 1.3], [0.06, Math.max(0, -q) * 1.3]], dip: 0.02 };
  else if (S.mode === 'fly' && S.ft < 0.4) pose = { hands: [[-0.3, 0.55], [0.34, 0.8]], feet: [[-0.22, 0.28], [0.07, 0]] };
  else if (S.mode === 'after') pose = S.res.type === 'goal' ? { hands: [[-0.28, 1.08], [0.28, 1.08]], feet: [[-0.12, 0], [0.12, 0]] } : { hands: [[-0.1, 0.98], [0.1, 0.98]], feet: [[-0.1, 0], [0.1, 0]] };
  shadow(-x, sc.D - y, 0.42); man(p.x, p.y, 1.8 * p.s, S.rv.kit, S.kicker.look, pose);
}
function gkWall() {
  const sc = S.sc, t = S.mode === 'fly' ? S.ft : S.mode === 'after' ? S.res.t + S.pt : 0, j = wallJump(t);
  sc.wall.forEach((x, i) => {
    const p = gq(x, WALL_Y, j); shadow(-x, sc.D - WALL_Y, 0.36);
    man(p.x, p.y, 1.82 * p.s * sc.looks[i].tall, homeKit(), sc.looks[i], { hands: [[-0.06, 0.5], [0.06, 0.5]], feet: [[-0.08, j ? 0.07 : 0], [0.08, 0]] }, { back: true, num: String([4, 5, 6, 8][i]) });
  });
}
function gkBall() {
  const b = S.ball; if (b.gone || S.sc.D - b.y + cam.d < 1) return;
  const p = gq(b.x, b.y, b.z), r = Math.max(2, 0.13 * p.s); if (b.y < S.sc.D) shadow(-b.x, S.sc.D - b.y, 0.14);
  disc(INK, p.x, p.y, r + 1); disc('#ffffff', p.x, p.y, r);
  for (let i = 0; i < 3; i++) { const a = b.spin + i * 2.1, w = Math.max(1, r * 0.35); px(CORAL, p.x + Math.cos(a) * r * 0.5 - w / 2, p.y + Math.sin(a) * r * 0.5 - w / 2, w, w); }
}
function gkMini() { // arco pequeño: en qué parte del arco están tus guantes, ya que el de verdad queda detrás
  const w = 54, h = 18, x = Math.round(W / 2 - w / 2), y = 52; px('#1a132699', x - 3, y - 3, w + 6, h + 5);
  for (let i = 1; i < 9; i++) px('#ffffff30', x + i * 6, y, 1, h); for (let j = 1; j < 3; j++) px('#ffffff30', x, y + j * 6, w, 1);
  px('#ffffff', x - 1, y - 1, w + 2, 2); px('#ffffff', x - 1, y - 1, 2, h + 2); px('#ffffff', x + w - 1, y - 1, 2, h + 2);
  const gx = W / 2 - gkp.x / GOAL_W * (w / 2 - 3), gy = y + h - gkp.z / GOAL_H * h; px(INK, gx - 4, gy - 2, 8, 6); px(GOLD, gx - 3, gy - 1, 2, 4); px(GOLD, gx + 1, gy - 1, 2, 4);
}
function gkRing() { // guía: marca a qué punto de la pantalla hay que llevar los guantes, así siempre queda a la vista
  if (S.mode !== 'fly' || S.res.type !== 'goal') return;
  const s = S.ft / S.res.t, from = GK.ring - 0.1 * gkGrades()[2]; if (s < from) return;
  const p = { x: W / 2 - S.res.x * GK_SCALE * (1 - GK.follow), y: gq(0, S.sc.D, S.res.z).y }, k = (s - from) / (1 - from), R = gkReach(), r = lerp(R + 22, R, k), col = gkGap(gkp.x, gkp.z) < R ? '#7ef0a8' : k > 0.6 ? CORAL : GOLD; // verde = ya llegaste
  for (const [c, w] of [[INK, 5], [col, 3]]) for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14; px(c, p.x + Math.cos(a) * r - w / 2, p.y + Math.sin(a) * r - w / 2, w, w); }
}
function gkGloves() {
  const p = gq(gkp.x, S.sc.D, gkp.z), kit = '#b98af0', dark = tint(kit, 0.62), closed = S.ball.held ? 14 : 11, sway = S.mode === 'aim' ? Math.sin(S.time * 4) * 1.5 : 0;
  const lean = clamp((W / 2 - p.x) * 0.12, -10, 10), long = 40, fade = 14; // antebrazo corto que se desvanece hacia el codo
  for (const s of [-1, 1]) {
    const hx = Math.round(p.x + s * closed), hy = Math.round(p.y + sway * s);
    for (let j = 0; j < long; j++) {
      const t = j / long, w = Math.round(lerp(12, 20, t)), x0 = Math.round(hx + (lean + s * 11) * t - w / 2), y = hy + 11 + j, out = (j - long + fade) / fade;
      for (let i = -1; i <= w; i++) {
        if (out > 0 && ((i & 1) * 2 + (((i >> 1) ^ y) & 1) + (y & 1) * 0.5) / 3.5 < out) continue; // tramado
        const edge = i < 0 || i === w, shade = s > 0 ? i > w * 0.68 : i < w * 0.3; px(edge ? INK : shade ? dark : kit, x0 + i, y, 1, 1);
      }
    }
    // guante: puño, palma, dedos y pulgar hacia dentro
    px(INK, hx - 8, hy - 7, 16, 19); px(INK, hx - 7, hy - 13, 14, 8); px(INK, hx + (s < 0 ? 6 : -11), hy - 4, 5, 10);
    px(GOLD, hx - 7, hy - 6, 14, 13); px(GOLD, hx + (s < 0 ? 6 : -10), hy - 3, 4, 7);
    for (let i = 0; i < 4; i++) { const tall = i === 0 || i === 3 ? 0 : 2; px(GOLD, hx - 7 + i * 4, hy - 11 - tall + 1, 3, 9 + tall); px(INK, hx - 4 + i * 4, hy - 10, 1, i < 3 ? 6 : 1); }
    px('#d9902a', hx - 7, hy + 4, 14, 3); px(CREAM, hx - 4, hy - 3, 8, 4); px('#5a3d8a', hx - 7, hy + 7, 14, 4);
  }
}
function drawGkView() {
  cam.x = gkp.x * -GK.follow; gkLines(); const b = S.ball, past = b.y > S.sc.D, behind = b.y < WALL_Y;
  gkKicker(); if (behind) gkBall(); gkWall(); if (!behind && !past) gkBall();
  gkRing(); gkGloves(); if (past || b.held) gkBall(); gkMini();
  if (S.mode === 'aim' && !(S.banner > 0)) { text('¡TE TOCA ATAJAR!', W / 2, cam.hz + 104, 2, GOLD, 'c'); text('MUEVE LOS GUANTES: DEDO, RATÓN O FLECHAS', W / 2, cam.hz + 120, 1, CREAM, 'c'); }
}
function drawGkHud() {
  text(String(S.score), 6, 5, 3, CREAM, 'l', null); for (let i = 0; i < LIVES; i++) { const x = W / 2 - 14 + i * 14; px(i < S.lives ? GOLD : '#4c395b', x - 4, 6, 8, 8); px(i < S.lives ? GOLD : '#4c395b', x - 3, 3, 6, 3); }
  text('ATAJADAS ' + S.saves, W / 2, 17, 1, '#c9bfe0', 'c', null); if (S.streak >= 2) text('RACHA X' + S.streak, 6, 31, 1, GOLD);
  if (S.mode !== 'after') text(S.kicker.name + ' - ' + S.rv.name, W / 2, H - 10, 1, CORAL, 'c');
}
