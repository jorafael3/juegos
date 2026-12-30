'use strict';
/* Modos de juego: reto (3 fallos), cup (torneo) y free (libre), con su menú, botones y marcadores.
   Usa el estado S y las utilidades de game.js. */

const ROUNDS = ['CUARTOS', 'SEMIFINAL', 'FINAL'];
const CUP_SHOTS = 5, CUP_LEVEL = [2, 7, 12], CUP_RIVAL_SKILL = [0.42, 0.52, 0.62]; // dificultad por ronda
const isCup = () => S.game === 'cup' || S.game === 'net', isFree = () => S.game === 'free';
const count = list => list.filter(Boolean).length;

// ---------- Menú ----------
function goTitle() {
  netLeave(); Object.assign(dt, { g: null, m: null, pick: false }); // la carrera ya está guardada
  Object.assign(S, { game: 'reto', turn: 'me', goals: 0, streak: 0, banner: 0, parts: [], cup: null });
  nextKick(); setMode('title');
}
function startMode(game) {
  if (game === 'net') { net.dt = S.menu === 'dt'; return openLobby(); }
  if (game === 'dt') return openDt();
  Object.assign(S, { game, turn: 'me', score: 0, goals: 0, lives: LIVES, streak: 0, newBest: false, shots: 0, parts: [], cup: null, free: null });
  S.wkey = null; S.saves = 0; S.gkTeam = null; // partida nueva, clima nuevo
  if (game === 'gk') S.turn = 'riv';
  if (game === 'cup' || game === 'clubs') { S.game = 'reto'; clubMode = game === 'clubs'; region = 0; return setMode('select'); } // el torneo empieza al elegir equipo
  if (game === 'free') S.free = { wall: true, keeper: true, goals: 0, shots: 0, move: true, rv: RIVALS[0], lv: 1 };
  nextKick(); if (game === 'reto') S.banner = 2; sfx.whistle();
}

// Elige la jugada y el rival del próximo tiro según el modo
function setupKick() {
  let sc; S.kicker = S.keeperLook = null;
  if (isNet()) return netSetup();
  if (isGk()) { sc = gkSetup(); sc.noKeeper = true; return sc; }
  const key = isCup() ? 'c' + S.cup.round : isFree() ? 'f' : 'r' + Math.floor(S.goals / GOALS_PER_RIVAL);
  if (S.wkey !== key || (isFree() && S.free.move)) { S.wkey = key; rollWeather(); }
  if (isCup()) { // los cinco tiradores se van turnando
    const c = S.cup, mine = S.turn === 'me', squad = mine ? myShooters() : roster(rivalName()).players.slice(0, CUP_SHOTS), p = squad[(mine ? c.me : c.riv).length % squad.length];
    S.kicker = { ...p, num: String(p.num) }; S.goalie = mine ? roster(rivalName()).keepers[0] : myKeeper(); S.keeperLook = S.goalie.look;
  }
  if (isFree()) {
    const f = S.free;
    if (f.move) {
      sc = makeScenario(f.lv); applyWeather(sc); sc.star = null; sc.fullWall = sc.wall; f.move = false;
    } else { sc = S.sc; sc.keeper.misread = keeperRead(f.lv); } // mismo lugar hasta pedir otro, pero el portero lee cada tiro de nuevo
    sc.wall = f.wall ? sc.fullWall : []; sc.noKeeper = !f.keeper; S.rv = f.rv;
  } else if (isCup()) { sc = makeScenario(CUP_LEVEL[S.cup.round]); applyWeather(sc); applyKeeper(sc, S.goalie); if (S.turn === 'me') sc.skill = shooterSkill(S.kicker); sc.star = null; S.rv = S.cup.path[S.cup.round]; if (gkOn()) sc.noKeeper = true; }
  else { sc = makeScenario(S.goals); applyWeather(sc); S.rv = rival(); }
  return sc;
}

// ---------- Torneo ----------
function cupDecided(c) {
  const total = Math.max(CUP_SHOTS, c.me.length, c.riv.length), a = count(c.me), b = count(c.riv);
  return a > b + total - c.riv.length || b > a + total - c.me.length;
}
function cupAfterShot() {
  const c = S.cup;
  if (isNet()) return cupDecided(c) ? netEnd() : netAdvance();
  if (cupDecided(c)) return cupMatchEnd();
  S.turn = c.me.length > c.riv.length ? 'riv' : 'me'; nextKick();
}
function cupMatchEnd() {
  const c = S.cup, a = count(c.me), b = count(c.riv); c.results.push(a + '-' + b); S.turn = 'me'; S.streak = 0;
  playOthers(a > b);
  const next = a > b && c.round < 2 ? c.alive[c.alive.indexOf(c.team) ^ 1] : null;
  c.paper = makePaper(a > b ? 'win' : 'loss', next); // se redacta antes de pasar de ronda
  if (a < b) { c.state = 'lost'; sfx.over(); }
  else if (c.round === 2) {
    c.state = 'champ'; S.cups++; localStorage.setItem('rosca.cups', S.cups); sfx.goal(); sfx.star();
  } else { c.round++; c.state = 'next'; c.me = []; c.riv = []; c.shots = []; c.rivTypes = []; setRival(); sfx.star(); }
  setCam(false); if (c.state === 'next') nextKick(); // prepara la cancha del siguiente rival
  setMode('paper');
}
function bracketTap() {
  if (S.pt < 0.5) return;
  if (S.cup.state !== 'next') goTitle(); // si falta partido, se usan los botones
}
function playMatch() { nextKick(); S.banner = 2; sfx.whistle(); }
// El rival tira con las mismas reglas: se busca un tiro real que acabe como dicta su puntería
function rivalShoot() {
  const sc = S.sc, want = Math.random() < rivalOdds(); let sh, r;
  for (let i = 0; i < 600; i++) {
    const p = rand(0.3, 0.9);
    sh = { p, C: sc.side * rand(0, 4), T: (1.5 - 0.72 * p) * (0.7 + 0.3 * sc.D / 22), tx: rand(-4.1, 4.1), tz: rand(0.3, 2.6) };
    r = resolve(sc, sh); if ((r.type === 'goal') === want) break;
  }
  S.shot = sh; S.res = r; setMode('run');
}
function finishRival(b, v) { // resultado del tiro rival, visto desde nuestro lado
  const t = S.res.type, goal = t === 'goal'; let extra = '';
  if (isGk()) extra = finishGk(); else { S.cup.riv.push(goal); S.cup.rivTypes.push(t); }
  if (goal) { S.net = { x: S.res.x, z: S.res.z, t: 0 }; sfx.net(); sfx.groan(); }
  else { bounceBall(b, v); if (t === 'post') sfx.post(); else if (t !== 'out') sfx.thud(); sfx.net(); S.cheer = 1.4; if (S.res.held) b.held = true; }
  return { title: goal ? '¡GOL RIVAL!' : S.res.held ? '¡ATRAPADA!' : { wall: '¡BLOQUEADO!', save: '¡ATAJADA!', post: '¡AL PALO!', out: '¡LA FALLÓ!' }[t], sub: extra || S.kicker.name, col: goal ? CORAL : '#4fd1c5' };
}

// ---------- Menú de inicio: primero el modo, después cómo jugarlo ----------
const MENUS = { dt: 'DIRECTOR TÉCNICO', tiro: 'TIRO LIBRE' }, menuTop = () => Math.round(H * 0.485);
function titleButtons() {
  const y = menuTop(), go = id => () => { S.menu = id; }, b = (x, dy, w, h, label, sub, col, act, size = 2) => ({ x, y: y + dy, w, h, label, sub, col, size, act }), play = id => () => startMode(id);
  if (S.menu === 'dt') return [b(38, 6, 140, 34, 'CARRERA', 'DIRIGE UN CLUB EN SU LIGA', GOLD, play('dt')), b(38, 46, 140, 34, 'EN RED', '2 JUGADORES', '#7ef0a8', play('net')), b(38, 90, 140, 19, 'VOLVER', '', '#8a7f9c', go(''))];
  if (S.menu === 'tiro') return [
    b(38, 0, 68, 29, 'PAÍSES', 'TORNEO', GOLD, play('cup')), b(110, 0, 68, 29, 'CLUBES', 'TORNEO', GOLD, play('clubs')), b(38, 34, 68, 29, 'RETO', '3 FALLOS', CORAL, play('reto')), b(110, 34, 68, 29, 'LIBRE', 'SIN PRESIÓN', '#4fd1c5', play('free')),
    b(38, 68, 68, 29, 'PORTERO', 'PRIMERA PERSONA', '#7ef0a8', play('gk')), b(110, 68, 68, 29, 'EN RED', '2 JUGADORES', '#7ef0a8', play('net')), b(38, 103, 140, 19, 'CARGAR PARTIDA', '', '#b98af0', () => openSlots(false)), b(38, 128, 140, 19, 'VOLVER', '', '#8a7f9c', go(''))];
  return [b(6, 4, 204, 46, MENUS.dt, 'TU CLUB, TU TÁCTICA Y TUS FICHAJES', GOLD, go('dt'), 3), b(6, 60, 204, 46, MENUS.tiro, 'PATEA, ATAJA Y GANA TORNEOS', '#4fd1c5', go('tiro'), 3)];
}

// ---------- Botones (el mismo rectángulo sirve para dibujar y para tocar) ----------
function buttons() {
  const list = [];
  if (S.mode === 'title') {
    list.push(...titleButtons());
    return centered(list);
  }
  if (isDt()) return [...dtButtons(), { x: W - 44, y: 3, w: 18, h: 19, icon: 'home', act: goTitle }];
  if (S.mode === 'select') list.push(...teamButtons());
  if (S.mode === 'team') list.push(...squadButtons());
  if (S.mode === 'slots') list.push(...slotButtons());
  if (S.mode === 'lobby') list.push(...lobbyButtons());
  if (S.mode === 'netend') list.push(...netEndButtons());

  if (S.mode === 'bracket' && S.cup.state === 'next' && S.pt > 0.35) {
    const y = Math.round(H * 0.13) + 194;
    if (midMatch()) list.push({ x: 16, y, w: 184, h: 24, label: 'SEGUIR PARTIDO', col: GOLD, size: 2, act: playMatch }); // con el partido empezado ya no se cambia el equipo
    else list.push({ x: 16, y, w: 88, h: 24, label: 'MI EQUIPO', col: '#4fd1c5', size: 2, act: openTeam }, { x: 112, y, w: 88, h: 24, label: 'JUGAR', col: GOLD, size: 2, act: playMatch });
    list.push({ x: 16, y: y + 31, w: 184, h: 21, label: 'GUARDAR PARTIDA', col: '#b98af0', size: 2, act: () => openSlots(true) });
  }
  if (isFree() && S.mode === 'aim' && !S.stroke) {
    const f = S.free, y = H - 23, toggle = k => () => { f[k] = !f[k]; nextKick(); };
    list.push({ x: 5, y, w: 66, h: 18, label: 'OTRO LUGAR', col: GOLD, size: 1, act: () => { f.move = true; f.lv = Math.floor(rand(1, 15)); f.rv = RIVALS[Math.floor(rand(0, RIVALS.length))]; nextKick(); } });
    list.push({ x: 75, y, w: 66, h: 18, label: 'BARRERA ' + (f.wall ? 'SÍ' : 'NO'), col: f.wall ? '#4fd1c5' : '#8a7f9c', size: 1, act: toggle('wall') });
    list.push({ x: 145, y, w: 66, h: 18, label: 'PORTERO ' + (f.keeper ? 'SÍ' : 'NO'), col: f.keeper ? '#4fd1c5' : '#8a7f9c', size: 1, act: toggle('keeper') });
  }
  centered(list); // los de menú van en la columna central; los iconos, en la esquina
  if (isCup() && !isNet() && S.mode === 'aim' && S.turn === 'me' && !S.stroke) list.push({ x: W - 66, y: 3, w: 18, h: 19, icon: 'save', act: () => openSlots(true) });
  list.push({ x: W - 44, y: 3, w: 18, h: 19, icon: 'home', act: goTitle });
  return list;
}
const centered = list => { for (const b of list) b.x += (W - PANEL) / 2; return list; };
function tapButton(p) {
  const b = buttons().find(q => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h);
  if (b) { tone(660, 880, 0.07, 'square', 0.05); b.act(); }
  return !!b;
}
function drawButtons() {
  for (const b of buttons()) {
    if (b.ghost) continue; // filas que dibuja su propia pantalla
    if (b.icon === 'save') { // disquete: guardar partida
      const x = b.x + 3, y = b.y + 3; px(CREAM, x, y, 12, 12); px(INK, x + 3, y, 6, 4); px(CREAM, x + 6, y + 1, 2, 2); px(INK, x + 2, y + 7, 8, 5); px('#b98af0', x + 3, y + 8, 6, 4); continue;
    }
    if (b.icon) { // casita: volver al menú
      const x = b.x + 9, y = b.y + 3; for (let i = 0; i < 6; i++) px(CREAM, x - i, y + i, i * 2 + 1, 1);
      px(CREAM, x - 4, y + 6, 9, 6); px(INK, x - 1, y + 8, 3, 4); continue;
    }
    if (b.team) {
      px(INK, b.x - 1, b.y - 1, b.w + 2, b.h + 2); px('#4a3860', b.x, b.y, b.w, b.h); px('#6b5488', b.x, b.y, b.w, 1);
      drawFlag(b.team.flag, b.x + 3, b.y + 9, 14, 10); const big = textWidth(b.team.name, 2) <= 81; // los nombres largos van en letra pequeña
      text(b.team.name, b.x + 20, b.y + (big ? 10 : 12), big ? 2 : 1, CREAM, 'l', null); continue;
    }
    px(INK, b.x - 1, b.y - 1, b.w + 2, b.h + 3); px(tint(b.col, 0.6), b.x, b.y, b.w, b.h + 1); px(b.col, b.x, b.y, b.w, b.h - 2); px(tint(b.col, 1.25), b.x, b.y, b.w, 1);
    const cx = b.x + b.w / 2;
    if (b.sub) { const t = b.y + Math.floor((b.h - 9 - 5 * b.size - 10) / 2) + 5; text(b.label, cx, t, b.size, INK, 'c', null); text(b.sub, cx, t + 5 * b.size + 4, 1, INK, 'c', null); }
    else text(b.label, cx, b.y + Math.round((b.h - 2 - 5 * b.size) / 2) + 1, b.size, INK, 'c', null);
  }
}

// ---------- Marcadores y pantallas ----------
function drawModeHud() {
  px('#1a1326d0', 0, 0, W, 25); drawWeatherHud();
  if (isGk()) return drawGkHud();
  if (isFree()) {
    text(S.free.goals + '/' + S.free.shots, 6, 5, 3, CREAM, 'l', null); text('LIBRE', W / 2, 5, 2, '#4fd1c5', 'c', null); text(Math.round(S.sc.D) + ' M', W / 2, 18, 1, '#c9bfe0', 'c', null); return;
  }
  const c = S.cup; text(count(c.me) + '-' + count(c.riv), 6, 5, 3, CREAM, 'l', null);
  [[c.me, '#7ef0a8', 'me', c.team.flag], [c.riv, '#7ef0a8', 'riv', S.rv.flag]].forEach(([list, col, who, flag], j) => {
    drawFlag(flag, 58, 4 + j * 10, 10, 7);
    const n = Math.max(CUP_SHOTS, c.me.length, c.riv.length), y = 4 + j * 10;
    for (let i = 0; i < CUP_SHOTS; i++) { // en muerte súbita se ven los últimos cinco
      const r = list[n - CUP_SHOTS + i], x = 78 + i * 12;
      px('#4c395b', x, y, 8, 7); if (r === true) px(col, x, y, 8, 7); if (r === false) { pline('#8a7f9c', x + 2, y + 1, x + 6, y + 5); pline('#8a7f9c', x + 6, y + 1, x + 2, y + 5); }
    }
    if (S.turn === who) px(GOLD, 72, y + 2, 3, 3);
  });
  text((isNet() ? 'EN RED' : ROUNDS[c.round]) + (Math.min(c.me.length, c.riv.length) >= CUP_SHOTS ? ' MUERTE SÚBITA' : ''), 6, 31, 1, GOLD);

  if (S.mode !== 'after' && !S.stroke) {
    text((S.turn === 'riv' ? 'RIVAL: ' : '') + S.kicker.name, W / 2, H - 24, 2, S.turn === 'riv' ? CORAL : CREAM, 'c');
    const [a, f, v] = S.kicker.stats; text('N. ' + S.kicker.num + '  PRE ' + a + '  FUE ' + f + '  CUR ' + v, W / 2, H - 9, 1, '#c9bfe0', 'c');
    text('TAPA ' + S.goalie.name + ' ' + average(S.goalie), 6, 41, 1, CREAM);
  }
}
function drawTrophy(x, y) {
  const G2 = '#d9902a'; px(INK, x - 19, y - 1, 38, 20); px(INK, x - 13, y + 18, 26, 9); px(INK, x - 5, y + 24, 10, 12); px(INK, x - 13, y + 34, 26, 9);
  px(GOLD, x - 18, y + 2, 36, 3); px(GOLD, x - 18, y + 2, 3, 12); px(GOLD, x + 15, y + 2, 3, 12); px(GOLD, x - 16, y + 13, 32, 3);
  px(GOLD, x - 12, y, 24, 19); px(GOLD, x - 9, y + 19, 18, 5); px(GOLD, x - 4, y + 24, 8, 11); px(G2, x + 5, y, 7, 19); px(G2, x + 4, y + 19, 5, 5); px(G2, x + 1, y + 24, 3, 11);
  px('#fff4dc', x - 9, y + 3, 3, 10); px(CORAL, x - 12, y + 35, 24, 7);
}
function drawBracket() {
  const c = S.cup, champ = c.state === 'champ', lost = c.state === 'lost'; shade('#1a1326d8');
  if (champ && Math.random() < 0.5) S.parts.push({ x: rand(-panX, W + panX), y: -4, vx: rand(-20, 20), vy: rand(10, 50), life: 2.2, c: [CORAL, GOLD, CREAM, '#4fd1c5'][Math.floor(rand(0, 4))] });
  for (const p of S.parts) px(p.c, p.x, p.y, 2, 2);
  let y = H * 0.13;
  text(champ ? '¡CAMPEÓN!' : lost ? 'ELIMINADO' : c.round ? '¡AVANZAS!' : 'TORNEO', W / 2, y, 5, champ ? GOLD : lost ? CORAL : CREAM, 'c'); y += 34;
  const tw = textWidth(c.team.name, 2) + 20; drawFlag(c.team.flag, (W - tw) / 2, y, 14, 10); text(c.team.name, (W - tw) / 2 + 20, y, 2, CREAM); y += 18;
  if (champ) { drawTrophy(W / 2, y); y += 54; }
  c.path.forEach((known, i) => {
    const rv = known || { name: 'POR DEFINIR', flag: { h: ['#4c395b'] } };
    const done = i < c.results.length, now = !done && i === c.round && !lost, bad = done && lost && i === c.round;
    px(INK, 15, y - 1, 186, 36); px(now ? '#5a4468' : '#33264a', 16, y, 184, 34); drawFlag(rv.flag, 21, y + 10, 20, 14);
    text(ROUNDS[i], 48, y + 5, 1, now ? GOLD : '#c9bfe0', 'l', null); text(rv.name, 48, y + 20, 2, done || now ? CREAM : '#8a7f9c', 'l', null);
    if (done) text(c.results[i], 194, y + 5, 2, bad ? CORAL : '#7ef0a8', 'r', null);
    y += 41;
  });
  if (c.state === 'next') { text(midMatch() ? 'EN JUEGO: VAN ' + count(c.me) + '-' + count(c.riv) + ' - CLIMA: ' + S.weather.name : '5 TIROS POR EQUIPO - CLIMA: ' + S.weather.name, W / 2, y + 4, 1, '#c9bfe0', 'c'); y += 12; } else if (S.cups) { text('COPAS GANADAS ' + S.cups, W / 2, y + 4, 1, GOLD, 'c'); y += 12; }
  if (c.state !== 'next' && S.pt > 0.5 && S.time % 1 < 0.65) text('VOLVER AL MENÚ', W / 2, y + 12, 2, CREAM, 'c');
}
