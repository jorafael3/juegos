'use strict';
/* Dos jugadores en la misma red. Uno patea y el otro ataja, por turnos, cada uno en su PC.
   Quien patea decide la jugada y el tiro; quien ataja decide si llegó. sala.php solo lleva los mensajes.
   Orden de cada tiro: jugada -> listo -> tiro -> va -> guantes (varias veces) -> fin. */

const NET_LEVEL = 5; // dificultad de las jugadas (distancia y barrera)
const net = { id: null, token: null, me: 0, after: 0, run: 0, out: [], busy: false, fails: 0, rooms: [], ip: null, note: '', team: null, pick: false,
  rival: null, m: 0, key: '', plays: {}, ends: {}, ready: '', sent: false, g: { x: 0, z: 1 }, gv: { x: 0, z: 1 }, clock: 0, again: false, rivalAgain: false, why: '', quiet: 0, dt: false, club: null };
const isNet = () => S.game === 'net', netBusy = () => isNet() && S.turn === 'me' && (net.sent || net.ready !== net.key);

async function netCall(data) {
  const r = await fetch('sala.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }), j = await r.json();
  if (!r.ok) throw Error(j.error || 'red'); return j;
}
function netSend(m) {
  if (!net.id) return;
  if (m.t === 'g') net.out = net.out.filter(q => q.t !== 'g'); // de los guantes solo importa la última posición
  net.out.push(m); netFlush();
}
async function netFlush() { // de uno en uno, para que lleguen en orden
  if (net.busy || !net.out.length || !net.id) return; const run = net.run, msgs = net.out.splice(0, 30); net.busy = true;
  try { await netCall({ a: 'send', id: net.id, token: net.token, msgs }); if (run === net.run) net.fails = 0; }
  catch (e) { if (run === net.run) { net.out = [...msgs, ...net.out]; await new Promise(ok => setTimeout(ok, 300)); } }
  if (run === net.run) { net.busy = false; netFlush(); }
}
async function netListen(run) {
  while (run === net.run) {
    try {
      const r = await netCall({ a: 'poll', id: net.id, token: net.token, after: net.after }); if (run !== net.run) return;
      net.after = r.after; net.fails = 0;
      for (const m of r.msgs) { try { netGet(m); } catch (e) { console.warn('Mensaje de red ignorado:', e.message); } if (run !== net.run) return; }
      if (r.full && !r.alive) return netLost('EL RIVAL SE DESCONECTÓ');
    } catch (e) {
      if (run !== net.run) return;
      if (e.message === 'cerrada') return netLost(net.rival ? 'EL RIVAL SALIÓ' : 'LA SALA SE CERRÓ');
      if (++net.fails > 6) return netLost('SE PERDIÓ LA CONEXIÓN'); await new Promise(ok => setTimeout(ok, 500));
    }
  }
}
function netReset() { net.run++; Object.assign(net, { id: null, token: null, after: 0, out: [], busy: false, fails: 0, rival: null, m: 0, key: '', plays: {}, ends: {}, ready: '', sent: false, again: false, rivalAgain: false }); }
function netLeave() {
  if (net.id) navigator.sendBeacon('sala.php', new Blob([JSON.stringify({ a: 'leave', id: net.id, token: net.token })], { type: 'application/json' }));
  net.pick = false; netReset(); if (dt.g && dt.g.net) dt.g = dt.m = null;
}
addEventListener('pagehide', netLeave);
function netLost(why) {
  if (net.dt && dt.g && dt.g.net) { netReset(); return dtNetLost(why); }
  const playing = isNet(); netReset(); net.why = why;
  if (playing) { S.stroke = null; pid = null; S.turn = 'me'; setCam(false); setMode('netend'); sfx.over(); } else net.note = why;
}

// ---------- Sala ----------
function openLobby() {
  if (!net.team) { try { net.team = teamByName(localStorage.getItem('rosca.red') || 'ECUADOR'); } catch (_) { net.team = TEAMS[0]; } }
  if (!net.club) net.club = dtNetClub();
  net.note = ''; net.clock = 9; setMode('lobby');
}
function netPick(clubs) { net.pick = true; clubMode = clubs; region = 0; setMode('select'); }
function netPicked(team) { net.pick = false; if (net.dt) { net.club = team; localStorage.setItem('rosca.red.dt', team.name); return openLobby(); } net.team = team; localStorage.setItem('rosca.red', team.name); openLobby(); }
async function netOpen(data) { // crear sala o entrar en una
  if (net.busy) return; net.busy = true; const run = net.run; net.note = 'CONECTANDO...';
  try {
    const r = await netCall(data); if (run !== net.run) return;
    netReset(); Object.assign(net, { id: r.id, token: r.token, me: r.me, note: '', ip: r.ip || net.ip }); netListen(net.run);
    if (net.dt) dtNetHello(); else if (r.me === 1) netSend({ t: 'hola', ...netCard() });
  } catch (e) { if (run === net.run) { net.busy = false; net.note = { ocupada: 'ESA SALA YA ESTÁ LLENA', cerrada: 'ESA SALA YA NO EXISTE' }[e.message] || 'NO SE PUDO CONECTAR'; } }
}
const netCard = () => ({ team: net.team.name, lineup: loadLineup(net.team) });
function netRival(m) { // equipo y alineación del otro, comprobados
  const team = teamByName(m.team), o = m.lineup && m.lineup.order; if (!Array.isArray(o) || [...o].sort().join() !== '0,1,2,3,4,5,6') throw Error('alineación');
  return { team, lineup: { order: o.map(Number), gk: m.lineup.gk === 1 ? 1 : 0 } };
}
function netKickoff() { // solo quien creó la sala: decide cancha, clima y quién empieza
  const w = pick(WEATHERS); net.first = net.m ? 1 - net.first : Math.random() < 0.5 ? 0 : 1;
  const m = { t: 'inicio', ...netCard(), field: Math.floor(rand(0, RIVALS.length)), weather: w.id, windDir: Math.random() < 0.5 ? -1 : 1, first: net.first, m: net.m + 1 };
  netSend(m); netStart(m);
}
function netStart(m) {
  const w = WEATHERS.find(q => q.id === m.weather), field = RIVALS[m.field]; if (!w || !field || !net.rival) throw Error('inicio');
  Object.assign(net, { m: m.m, first: m.first, plays: {}, ends: {}, ready: '', sent: false, again: false, rivalAgain: false });
  Object.assign(S, { game: 'net', turn: 'me', score: 0, goals: 0, streak: 0, shots: 0, parts: [], free: null, weather: w, windDir: m.windDir < 0 ? -1 : 1 });
  S.rv = makeRival(net.rival.team, field, net.team);
  S.cup = { net: true, team: net.team, lineup: loadLineup(net.team), rivalLineup: net.rival.lineup, round: 0, path: [S.rv], me: [], riv: [], shots: [], rivTypes: [], results: [], second: m.first !== net.me };
  sfx.whistle(); netAdvance(); S.banner = 2;
}

// ---------- Partido ----------
function netAdvance() { // siguiente tiro: el mío, o el del rival cuando ya llegó su jugada
  const c = S.cup, mine = c.second ? c.riv.length > c.me.length : c.me.length <= c.riv.length;
  net.key = net.m + ':' + (c.me.length + c.riv.length); net.sent = false; net.g = { x: 0, z: 1 }; net.gv = { x: 0, z: 1 };
  if (!mine && !net.plays[net.key]) return setMode('netwait');
  S.turn = mine ? 'me' : 'riv'; nextKick();
}
function netSetup() { // la llama setupKick
  const c = S.cup, mine = S.turn === 'me', line = mine ? c.lineup : c.rivalLineup, keep = mine ? c.rivalLineup : c.lineup;
  const from = roster(mine ? c.team.name : S.rv.name), to = roster(mine ? S.rv.name : c.team.name), p = from.players[line.order[(mine ? c.me : c.riv).length % CUP_SHOTS]];
  S.kicker = { ...p, num: String(p.num) }; S.goalie = to.keepers[keep.gk]; S.keeperLook = S.goalie.look; let sc;
  if (mine) { sc = makeScenario(NET_LEVEL); applyWeather(sc); sc.star = null; sc.noKeeper = true; netSend({ t: 'jugada', k: net.key, sc }); sc.skill = shooterSkill(S.kicker); }
  else { sc = net.plays[net.key]; netSend({ t: 'listo', k: net.key }); }
  return sc;
}
const nums = (o, keys) => Object.fromEntries(keys.map(k => { if (!Number.isFinite(o[k])) throw Error('dato ' + k); return [k, o[k]]; }));
function netScene(m) {
  const sc = { ...nums(m, ['lv', 'D', 'bx', 'side', 'wind']), wall: m.wall.slice(0, 5).map(Number), keeper: { x0: 0, react: 0.4, v: 3, misread: 0.2, reach: 0.7 }, wet: !!m.wet, star: null, noKeeper: true };
  if (sc.D < 10 || sc.D > 40 || !sc.wall.every(Number.isFinite)) throw Error('jugada'); return sc;
}
function netShoot() { net.sent = true; netSend({ t: 'tiro', k: net.key, sh: S.shot }); } // el balón sale cuando el portero lo recibe
function netHold() { // el balón llega a la línea: hay que saber qué hizo el portero
  if (!isNet() || S.turn !== 'me' || S.res.type !== 'goal') return false;
  const e = net.ends[net.key]; if (!e) return true; if (e.save) S.res.type = 'save'; return false;
}
function netContact() { if (isNet()) { netSend({ t: 'g', x: gkp.x, z: gkp.z }); netSend({ t: 'fin', k: net.key, save: S.res.type === 'save' }); } }
function netGet(m) {
  if (net.dt) return dtNetGet(m);
  switch (m.t) {
    case 'hola': if (net.me === 0 && !net.rival) { net.rival = netRival(m); netKickoff(); } break;
    case 'inicio': if (net.me === 1) { net.rival = netRival(m); netStart(m); } break;
    case 'jugada': net.plays[m.k] = netScene(m.sc); if (S.mode === 'netwait' && m.k === net.key) netAdvance(); break;
    case 'listo': net.ready = m.k; break;
    case 'tiro': {
      if (m.k !== net.key || S.turn !== 'riv' || S.mode !== 'aim') return;
      S.shot = nums(m.sh, ['p', 'C', 'T', 'tx', 'tz']); S.shot.T = clamp(S.shot.T, 0.4, 3); S.res = resolve(S.sc, S.shot); S.shots++; netSend({ t: 'va', k: net.key }); setMode('run'); break;
    }
    case 'va': if (m.k === net.key && net.sent && S.mode === 'aim') { S.shots++; setMode('run'); } break;
    case 'g': net.g = nums(m, ['x', 'z']); break;
    case 'fin': net.ends[m.k] = { save: !!m.save }; break;
    case 'otra': net.rivalAgain = true; netRematch(); break;
  }
}
function netEnd() { S.turn = 'me'; setCam(false); net.why = ''; setMode('netend'); if (count(S.cup.me) > count(S.cup.riv)) { sfx.goal(); sfx.star(); } else sfx.over(); }
function netRematch() { if (net.again && net.rivalAgain && net.me === 0) netKickoff(); }
function netTick(dt) {
  net.clock += dt;
  if (S.mode === 'lobby' && !net.id && net.clock > 1.5) { net.clock = 0; const run = net.run; netCall({ a: 'list' }).then(r => { if (run === net.run) { net.rooms = r.rooms; net.ip = r.ip; } }, () => { net.note = 'EL SERVIDOR NO RESPONDE'; }); }
  if (!isNet()) return;
  if (gkOn() && ['aim', 'run', 'fly'].includes(S.mode) && net.clock > 0.07) { net.clock = 0; const { x, z } = gkp; if (Math.hypot(x - net.g.x, z - net.g.z) > 0.03) { net.g = { x, z }; netSend({ t: 'g', x, z }); } }
  const k = Math.min(1, dt * 16); net.gv.x += (net.g.x - net.gv.x) * k; net.gv.z += (net.g.z - net.gv.z) * k;
}

// ---------- Dibujo ----------
function drawNetKeeper() { // el portero del rival, visto por quien patea
  const { x, z } = net.gv, kc = '#4fd1c5', busy = S.view === 'fly' || S.view === 'after', rot = busy ? clamp(x * 0.3, -1.1, 1.1) : 0, high = z > 1.45, lift = busy ? clamp(z - 1.7, 0, 0.9) * 0.7 : 0;
  const bx = x - Math.sin(rot) * 0.8, up = Math.abs(rot) > 0.4 || high, h = up ? 1.1 : clamp(z / 1.85, 0.3, 0.95), p = proj(bx, S.sc.D - 0.3, lift);
  shadow(bx, S.sc.D - 0.3, 0.45);
  man(p.x, p.y, 1.85 * p.s, { shirt: kc, sleeve: kc, shorts: '#26323f', socks: kc, trim: tint(kc, 0.55), pat: 'yoke' }, S.keeperLook || lookFor(S.rv.name), { hands: up ? [[-0.09, h], [0.09, h + 0.03]] : [[-0.2, h], [0.2, h]], feet: [[-0.14, 0], [0.14, 0]], dip: up ? 0 : 0.05 }, { rot, gloves: GOLD });
}
const netAddress = () => ((/^(localhost|127\.|\[)/.test(location.hostname) ? net.ip || 'IP DE ESTA PC' : location.hostname) + (location.port ? ':' + location.port : '') + location.pathname.replace(/\/(index\.html)?$/, '')).toUpperCase();
function lobbyButtons() {
  if (net.id) return [{ x: 58, y: 250, w: 100, h: 24, label: 'CANCELAR', col: CORAL, size: 2, act: () => { netLeave(); openLobby(); } }];
  const kind = (x, label, on) => ({ x, y: 80, w: 91, h: 17, label, col: net.dt === on ? GOLD : '#8a7f9c', size: 1, act: () => { net.dt = on; net.note = ''; } });
  return [
    kind(16, 'TIROS LIBRES', false), kind(109, 'DIRECTOR TÉCNICO', true),
    ...(net.dt ? [{ x: 16, y: 102, w: 184, h: 20, label: 'CAMBIAR CLUB', col: '#4fd1c5', size: 2, act: () => netPick(true) }]
      : [{ x: 16, y: 102, w: 88, h: 20, label: 'PAÍS', col: '#4fd1c5', size: 2, act: () => netPick(false) }, { x: 112, y: 102, w: 88, h: 20, label: 'CLUB', col: '#4fd1c5', size: 2, act: () => netPick(true) }]),
    { x: 16, y: 128, w: 184, h: 26, label: 'CREAR SALA', col: GOLD, size: 2, act: () => netOpen({ a: 'create', team: netTeam().name, kind: net.dt ? 'dt' : 'tiros' }) },
    ...netRooms().map((r, i) => ({ x: 16, y: 174 + i * 25, w: 184, h: 22, ghost: true, act: () => netOpen({ a: 'join', id: r.id }) })),
  ];
}
const netTeam = () => net.dt ? net.club : net.team, netRooms = () => net.rooms.filter(r => (r.kind === 'dt') === net.dt).slice(0, 5); // solo las salas del juego elegido
function drawLobby() {
  shade('#1a1326f0'); text('EN RED', W / 2, 26, 4, GOLD, 'c');
  const n = netTeam().name, tw = textWidth(n, 2) + 24; drawFlag(netTeam().flag, (W - tw) / 2, 62, 16, 11); text(n, (W - tw) / 2 + 24, 63, 2, CREAM);
  if (net.id) {
    text('ESPERANDO RIVAL' + '.'.repeat(Math.floor(S.time * 2) % 4), W / 2 - textWidth('ESPERANDO RIVAL', 2) / 2, 110, 2, CREAM);
    text('EN LA OTRA PC, CON LA MISMA RED, ABRE:', W / 2, 146, 1, '#c9bfe0', 'c', null); const a = netAddress(); px(INK, 6, 160, 204, 24); text(a, W / 2, textWidth(a, 2) > 196 ? 170 : 167, textWidth(a, 2) > 196 ? 1 : 2, '#7ef0a8', 'c', null);
    text(net.dt ? 'LUEGO: EN RED, DIRECTOR TÉCNICO Y TU SALA' : 'LUEGO TOCA EN RED Y ELIGE TU SALA', W / 2, 196, 1, '#c9bfe0', 'c', null);
  } else {
    text('SALAS ABIERTAS', 16, 163, 1, GOLD, 'l', null); const other = net.rooms.length - net.rooms.filter(r => (r.kind === 'dt') === net.dt).length;
    if (!netRooms().length) text(other ? 'HAY SALAS DE ' + (net.dt ? 'TIROS LIBRES' : 'DIRECTOR TÉCNICO') : 'TODAVÍA NO HAY. CREA UNA O ESPERA AQUÍ', W / 2, 182, 1, other ? '#7ef0a8' : '#8a7f9c', 'c', null);
    netRooms().forEach((r, i) => { const y = 174 + i * 25, t = ALL_TEAMS.find(q => q.name === r.team); px(INK, 15, y - 1, 186, 24); px('#5a4468', 16, y, 184, 22); if (t) { drawFlag(t.flag, 21, y + 6, 14, 10); text(t.name, 42, y + 6, textWidth(t.name, 2) > 112 ? 1 : 2, CREAM, 'l', null); } text('ENTRAR', 195, y + 8, 1, GOLD, 'r', null); });
  }
  text(net.note, W / 2, H - 22, 1, CORAL, 'c', null);
}
function netEndButtons() {
  const y = Math.round(H * 0.62), out = { x: 58, y: y + 34, w: 100, h: 24, label: 'SALIR', col: '#8a7f9c', size: 2, act: goTitle };
  return net.id && !net.again ? [{ x: 38, y, w: 140, h: 26, label: 'REVANCHA', col: GOLD, size: 2, act: () => { net.again = true; netSend({ t: 'otra' }); netRematch(); } }, out] : [out];
}
function drawNetEnd() {
  const c = S.cup, a = count(c.me), b = count(c.riv), y = Math.round(H * 0.14), won = a > b; shade('#1a1326d8');
  text(net.why ? 'FIN' : won ? '¡GANASTE!' : 'PERDISTE', W / 2, y, 5, won && !net.why ? GOLD : CORAL, 'c');
  [[c.team, a], [S.rv, b]].forEach(([t, n], i) => { const yy = y + 50 + i * 34; px(INK, 15, yy - 1, 186, 30); px('#5a4468', 16, yy, 184, 28); drawFlag(t.flag, 22, yy + 7, 20, 14); text(t.name, 50, yy + 9, textWidth(t.name, 2) > 118 ? 1 : 2, CREAM, 'l', null); text(String(n), 194, yy + 7, 3, GOLD, 'r', null); });
  const s = net.why || (net.again ? 'ESPERANDO QUE EL RIVAL ACEPTE' : net.rivalAgain ? 'EL RIVAL QUIERE LA REVANCHA' : ''); text(s, W / 2, y + 128, 1, CREAM, 'c');
}
function drawNetWait() { // avisos durante el partido
  if (S.mode === 'netwait') { shade('#1a1326f0'); drawFlag(S.rv.flag, W / 2 - 14, H * 0.36, 28, 20); text('TIRO DE ' + S.rv.name, W / 2, H * 0.47, textWidth('TIRO DE ' + S.rv.name, 2) > 204 ? 1 : 2, CREAM, 'c'); text('PREPÁRATE PARA ATAJAR', W / 2, H * 0.53, 1, GOLD, 'c'); }
  else if (S.mode === 'aim' && S.turn === 'me' && !net.sent && netBusy()) text('ESPERANDO AL PORTERO', W / 2, H - 50, 2, GOLD, 'c');
}
