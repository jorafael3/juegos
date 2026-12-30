'use strict';
/* DIRECTOR TÉCNICO de a dos en la misma red. Quien crea la sala simula el partido y manda cada jugada; el otro la muestra
   y envía sus órdenes. Usa las salas de red.js y las pantallas de dtui.js.
   Orden: club (los dos) -> plan (los dos) -> saque -> d (cada jugada) con ordenes en medio -> dotra (revancha).
   No hay pausas: la táctica cambia al instante y los cambios de jugador esperan a que el juego se detenga. */

const HALF_TIME = 15; // segundos de entretiempo; sigue antes si los dos quieren

// ---------- Antes del partido ----------
function dtNetClub() { // el último club usado en red, o el de tu carrera
  const g = dtLoad(), name = localStorage.getItem('rosca.red.dt') || (g ? g.clubs[g.me].name : 'EMELEKO'); return CLUBS.find(c => c.name === name) || CLUBS[0];
}
function dtNetSquad(team) { // si diriges ese club en tu carrera, juegas con ese plantel, descansado
  const g = dtLoad(), own = g && g.clubs[g.me].name === team.name ? g.clubs[g.me] : null;
  const c = own ? { name: own.name, sq: own.sq, form: own.form, tac: own.tac, xi: own.xi } : { name: team.name, sq: dtSquad({ nid: 1, names: {} }, team, CLUB_REGIONS.some((r, i) => inEurope(i) && r.teams.includes(team))), form: '4-4-2', tac: [1, 1, 0], xi: [] };
  for (const p of c.sq) Object.assign(p, { en: 100, inj: 0, sus: 0, goals: 0, apps: 0, mad: 0, leg: 0 }); if (own) repairXI(c); else { const b = bestForm(c); c.form = b.f; c.xi = b.xi; } return c;
}
function dtNetHello() { net.mine = dtNetSquad(net.club); net.home = Math.random() < 0.5 ? 0 : 1; if (net.me === 1) netSend({ t: 'club', c: net.mine }); }
const whole = (v, a, b) => { if (!Number.isInteger(v) || v < a || v > b) throw Error('número'); return v; };
const words = v => { if (typeof v !== 'string' || !v || v.length > 40) throw Error('texto'); return v; };
function checkPlan(p, sq) { // plan recibido del otro: formación, táctica y once distintos de su plantel
  if (!FORM_NAMES.includes(p.form) || p.xi.length !== 11 || new Set(p.xi).size !== 11 || !p.xi.every(id => sq.some(q => q.id === id))) throw Error('plan');
  return { form: p.form, tac: [0, 1, 2].map(i => whole(p.tac[i], 0, 2)), xi: [...p.xi] };
}
function checkClub(c) {
  const team = CLUBS.find(t => t.name === c.name); if (!team || !Array.isArray(c.sq) || c.sq.length < 14 || c.sq.length > 30) throw Error('club');
  const sq = c.sq.map(p => { if (!POSITIONS.includes(p.pos)) throw Error('puesto'); return { id: whole(p.id, 0, 1e6), name: words(p.name), num: whole(p.num, 0, 99), pos: p.pos, q: whole(p.q, 40, 99), age: whole(p.age, 15, 60), en: 100, inj: 0, sus: 0, goals: 0, apps: 0 }; });
  if (new Set(sq.map(p => p.id)).size !== sq.length) throw Error('repetidos'); return { name: team.name, sq, ...checkPlan(c, sq) };
}
function dtNetPrep() { // los dos arman su equipo; el club 0 es el de quien creó la sala
  const clubs = net.me === 0 ? [net.mine, net.other] : [net.other, net.mine]; for (const c of clubs) for (const p of c.sq) Object.assign(p, { en: 100, inj: 0, sus: 0, goals: 0 });
  dt.g = { net: true, me: net.me, clubs, fix: [[[net.home, 1 - net.home]]], res: [], round: 0, ready: false, otherReady: false }; dt.m = null; net.again = net.rivalAgain = false; net.queue = []; sfx.whistle(); dtGo('dtteam');
}
function dtNetHint() { const c = dt.g.clubs[1 - dt.g.me], where = dt.g.fix[0][0][0] === dt.g.me ? 'DE LOCAL' : 'DE VISITA'; return dt.g.otherReady ? c.name + ' YA ESTÁ LISTO' : where + ' CONTRA ' + c.name + ', MEDIA ' + clubMedia(c); }
function dtNetReady() {
  const g = dt.g, c = myClub(); if (g.ready) return; g.ready = true; dt.sel = -1; dt.note = ''; netSend({ t: 'plan', form: c.form, tac: c.tac, xi: c.xi }); dtNetStart();
}
function dtNetStart() { if (net.me !== 0 || !dt.g.ready || !dt.g.otherReady) return; netSend({ t: 'saque' }); dtNetKick(); dtNetState(dt.m); }
function dtNetKick() { beginMatch(); const m = dt.m; m.pz = { left: 0, ok: [false, false] }; dt.note = ''; m.sent = 0; m.quiet = 0; m.ev = []; if (net.me === 0) m.ev.push({ k: 'start', min: 1, s: 0, name: '' }); }

// ---------- Mensajes ----------
function dtNetGet(m) {
  const g = dt.g, playing = g && g.net;
  switch (m.t) {
    case 'club': if (net.other) return; net.other = checkClub(m.c); if (net.me === 0) netSend({ t: 'club', c: net.mine, home: net.home }); else net.home = whole(m.home, 0, 1); net.rival = { team: teamByName(net.other.name) }; dtNetPrep(); break;
    case 'plan': if (!playing || live()) return; Object.assign(g.clubs[1 - g.me], checkPlan(m, g.clubs[1 - g.me].sq)); g.otherReady = true; dtNetStart(); break;
    case 'saque': if (net.me === 1 && playing && !dt.m) dtNetKick(); break;
    case 'd': if (net.me === 1 && dt.m) net.queue.push(m); break;
    case 'orden': if (net.me === 0 && live() && m.o) obeyLive(dt.m, 1 - dt.m.mine, m.o); break;
    case 'sigue': if (net.me === 0 && live()) dtNetGo(dt.m, 1 - dt.m.mine); break;
    case 'dotra': net.rivalAgain = true; dtNetAgain(); break;
  }
}

// ---------- Quien creó la sala: manda el estado ----------
const sideState = t => ({ xi: t.xi.map(p => p && p.id), off: t.off.map(p => p.id), n: [t.subs, t.goals, t.shots, t.on], yel: Object.keys(t.yel).map(Number), form: t.form, tac: t.tac, qu: t.queue.map(q => [q.out, q.id]), en: t.c.sq.map(p => Math.round(p.en)), gl: t.c.sq.map(p => p.goals) });
function dtNetPack(m, full) {
  const d = { t: 'd', k: m.tick, q: m.t.map(t => t.poss), P: { on: m.v.paused, ...m.pz, left: Math.ceil(m.pz.left) } }, fresh = m.ev.slice(m.sent); m.sent = m.ev.length;
  if (fresh.length) d.E = fresh; if (full || fresh.length || m.tick % 9 === 0) d.T = m.t.map(sideState); if (m.done) d.done = true; return d;
}
function dtNetState(m) { if (net.me === 0) netSend(dtNetPack(m, true)); } // cambio fuera de una jugada
function dtNetStep(m, e) {
  const dead = deadBall(m, e);
  if (dead === 'half') { m.v.paused = m.v.stop = true; Object.assign(m.pz, { left: HALF_TIME, ok: [false, false] }); }
  const v = m.vis; netSend({ ...dtNetPack(m, false), b: dead, v: [v.s, v.p, +v.x.toFixed(3), +v.y.toFixed(3)], e: e ? 1 : 0 }); if (m.done) dtNetDone();
}
function dtNetGo(m, s) { if (m.done || !m.v.paused) return; m.pz.ok[s] = true; if (m.pz.ok[0] && m.pz.ok[1]) m.v.paused = false; dtNetState(m); } // terminar antes el entretiempo
function dtNetAsk() { if (!live()) return; if (net.me === 0) dtNetGo(dt.m, dt.m.mine); else netSend({ t: 'sigue' }); }

// ---------- Quien entró: muestra lo que llega ----------
function applyState(m, d) {
  whole(d.k, 0, SIM.ticks + 1); m.tick = d.k; m.t.forEach((t, i) => { t.poss = whole(d.q[i], 0, 999); });
  const P = d.P; m.v.paused = !!P.on; m.pz = { left: whole(P.left, 0, 999), ok: P.ok.map(Boolean) };
  if (d.T) m.t.forEach((t, i) => {
    const q = d.T[i], sq = t.c.sq, get = id => id === null ? null : sq.find(p => p.id === id) || null; if (!FORM_NAMES.includes(q.form) || q.xi.length !== 11) throw Error('estado');
    Object.assign(t, { xi: q.xi.map(get), off: q.off.map(get).filter(Boolean), subs: +q.n[0], goals: +q.n[1], shots: +q.n[2], on: +q.n[3], yel: Object.fromEntries(q.yel.map(id => [id, 1])), form: q.form, tac: q.tac.map(v => whole(v, 0, 2)), queue: q.qu.map(([out, id]) => ({ out: whole(out, 0, 1e6), id: whole(id, 0, 1e6) })) }); sq.forEach((p, k) => { p.en = clamp(+q.en[k] || 0, 0, 100); p.goals = +q.gl[k] || 0; });
  });
  let last = null; for (const e of d.E || []) if (typeof e.k === 'string' && (e.s === 0 || e.s === 1)) { m.ev.push(e); if (e.k !== 'sub') last = e; } return last;
}
function dtNetNext(m) { // siguiente jugada recibida
  const d = net.queue[0]; if (!d || !d.v) return; net.queue.shift(); const from = { x: m.v.ball.x, y: m.v.ball.y };
  const e = applyState(m, d); m.vis = { s: whole(d.v[0], 0, 1), p: whole(d.v[1], -1, 10), x: +d.v[2], y: +d.v[3] }; if (d.done) m.done = true; m.quiet = 0; present(m, d.e ? e : null, from); announce(m, String(d.b || ''), (d.E || []).filter(q => q.k === 'sub')); if (m.done) dtNetDone();
}
const dtNetPace = () => net.me === 1 && net.queue.length > 2 ? 1.6 : 1; // si se atrasó, se pone al día
function dtNetTick(dtime) {
  const m = dt.m, z = m.pz; if (m.done) return; m.quiet = m.v.paused ? 0 : m.quiet + dtime; if (z.left > 0) z.left = Math.max(0, z.left - dtime);
  if (net.me === 0) { if (m.v.paused && z.left === 0) { m.v.paused = false; dtNetState(m); } }
  else while (net.queue.length && !net.queue[0].v) { applyState(m, net.queue.shift()); m.quiet = 0; } // cambios y pausas entran enseguida
}
function dtNetDone() { dt.sel = -1; if (S.mode !== 'dtmatch') dtGo('dtmatch'); }

// ---------- Pantallas ----------
function dtNetPauseText() { const m = dt.m, z = m.pz; return (z.ok[m.mine] ? 'ENTRETIEMPO: ESPERANDO AL RIVAL' : z.ok[1 - m.mine] ? 'ENTRETIEMPO: EL RIVAL YA ESTÁ LISTO' : 'ENTRETIEMPO') + ' - ' + Math.ceil(z.left); }
function dtNetButtons() {
  const m = dt.m, y = H - 24, z = m.pz; if (m.done) return [{ x: 6, y, w: 204, h: 20, label: 'CONTINUAR', col: GOLD, size: 2, act: () => { const [a, b] = [m.mine, 1 - m.mine].map(s => m.t[s].goals); if (a > b) sfx.star(); dtGo('dtneta'); } }];
  const T = m.t[m.mine], half = m.v.paused, wait = T.queue.length, tag = dt.panel ? 'CERRAR' : 'CAMBIOS ' + (T.subs + wait) + '/5', open = { x: half ? 110 : 6, y, w: half ? 100 : 204, h: 20, label: tag, col: dt.panel ? DIM : TEAL, size: 2, act: togglePanel };
  return half ? [{ x: 6, y, w: 100, h: 20, label: z.ok[m.mine] ? 'LISTO' : 'SEGUIR', col: z.ok[m.mine] ? DIM : GOLD, size: 2, act: () => { if (!z.ok[m.mine]) dtNetAsk(); } }, open] : [open];
}
