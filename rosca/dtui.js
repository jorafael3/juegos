'use strict';
/* Modo DIRECTOR TÉCNICO, parte 2: pantallas y partido visto desde arriba. La lógica está en dt.js.
   Cada pantalla son dos columnas de 216: en una PC se ven las dos; en el teléfono, una, y un botón cambia a la otra. */

const isDt = () => !!DT[S.mode], dtWide = () => W >= 440;
const dtX = i => DT[S.mode].length < 2 ? Math.floor((W - PANEL) / 2) : S.mode === 'dtmatch' && dtWide() ? (i ? W - 220 : Math.floor((W - 440) / 2)) : dtWide() ? W / 2 - 220 + i * 224 : Math.floor((W - PANEL) / 2);
const DIM = '#8a7f9c', SOFT = '#c9bfe0', MINT = '#7ef0a8', TEAL = '#4fd1c5', LILAC = '#b98af0', CARD = '#33264a', CARD2 = '#5a4468';
const clubTeam = i => teamByName(dt.g.clubs[i].name), myClub = () => dt.g.clubs[dt.g.me];
const T1 = (s, x, y, c = CREAM, a = 'l') => text(String(s), x, y, 1, c, a, null), T2 = (s, x, y, c = CREAM, a = 'l') => text(String(s), x, y, 2, c, a, null);
function fit(s, x, y, max, c = CREAM, a = 'l') { if (textWidth(s, 2) <= max) T2(s, x, y, c, a); else T1(s, x, y + 3, c, a); } // en grande si cabe
const card = (x, y, w, h, c = CARD) => { px(INK, x - 1, y - 1, w + 2, h + 2); px(c, x, y, w, h); };
const shieldAt = (i, x, y, s) => drawFlag(clubTeam(i).flag, x, y, s, s);
const enCol = v => v >= 80 ? MINT : v >= 62 ? GOLD : CORAL, qCol = v => v >= 82 ? MINT : v >= 75 ? GOLD : '#e8976a';
const FORM_COL = { g: '#2f9a55', e: '#8a7f9c', p: '#c8402f' };

// ---------- Entrada al modo ----------
function dtChosen(team) { dt.pick = false; dt.g = newCareer(team, region); dt.g.coach.name = dt.name; dt.g.news = ['BIENVENIDO, ' + dt.name + '. REVISA EL PLANTEL ANTES DE DEBUTAR']; dtSave(); sfx.whistle(); dtGo('dthub'); }
function dtGo(mode, col = 0) { if (mode === 'dthub' && dt.g && dt.g.fired) { mode = 'dtfired'; sfx.over(); } Object.assign(dt, { say: null, col, sel: -1, note: '', ask: '' }); setMode(mode); }

// ---------- Oficina ----------
function drawOffice() {
  const g = dt.g, c = myClub(), t = table(g), place = t.findIndex(q => q.i === g.me) + 1, tie = cupTie(g), f = tie ? [tie.h, tie.a] : myFixture(g), final = tie && g.cup.stage === 3;
  T1('DT', 6, 6, SOFT); T1(coachName(g), 6, 14, GOLD); shieldAt(g.me, 6, 30, 20); fit(c.name, 32, 31, 180);
  T1('TEMPORADA ' + g.season + '  -  FECHA ' + (g.round + 1) + ' DE ' + g.fix.length + '  -  MEDIA ' + clubMedia(c), 32, 45, SOFT);
  card(6, 58, 204, 58); T1(tie ? 'COPA: ' + CUP.names[g.cup.stage] : 'PRÓXIMO PARTIDO', 12, 63, GOLD);
  const home = f[0] === g.me, rv = home ? f[1] : f[0], r = g.clubs[rv], rp = t.findIndex(q => q.i === rv) + 1; T1(final ? 'CANCHA NEUTRAL' : home ? 'DE LOCAL' : 'DE VISITA', 204, 63, final ? GOLD : home ? MINT : CORAL, 'r');
  shieldAt(rv, 12, 74, 18); fit(r.name, 36, 75, 168); T1((g.round ? 'VA ' + rp + '. ' : '') + 'MEDIA ' + clubMedia(r) + ' - JUEGA ' + r.form, 36, 88, SOFT);
  T1('SUELE JUGAR: ' + ['AL TOQUE', 'DIRECTO', 'DE CONTRA'][usual(r)], 36, 97, SOFT);
  card(6, 122, 204, 42); T1('LA DIRECTIVA PIDE', 12, 127, GOLD); T1(trustText(g.coach.trust), 158, 127, trustCol(g.coach.trust), 'r'); trustBar(162, 127, 42); if (g.coach.ult) T1(ultText(g.coach.ult), 12, 143, CORAL); T1(goalText(g), 12, 135);
  const ok = place <= g.goal; T1(g.round ? 'VAS ' + place + ' DE ' + g.clubs.length + (ok ? ': CUMPLIENDO' : ': HAY QUE MEJORAR') : 'EMPIEZA LA LIGA', 12, 153, !g.round ? SOFT : ok ? MINT : CORAL);
  (t[place - 1].form.slice(-5)).forEach((w, i) => { px(FORM_COL[w], 154 + i * 10, 149, 9, 9); T1(w, 158.5 + i * 10, 151, CREAM, 'c'); });
  card(6, 170, 204, 26); T1('PARA FICHAR: ' + cashOf(boardLimit(g)), 12, 175, boardLimit(g) ? GOLD : CORAL); if (windowLeft(g)) T1('PEDIDOS ' + asksLeft(g) + ' DE ' + ASK.max, 204, 175, asksLeft(g) ? MINT : DIM, 'r'); T1('MERCADO ' + windowText(g), 12, 186, windowLeft(g) ? MINT : SOFT);
  let y = 202; const tired = c.xi.filter(id => id !== null && byId(c, id).en < 78).length, out = c.sq.filter(p => p.inj || p.sus);
  const lines = [...g.news]; if (tired) lines.push(tired + (tired === 1 ? ' TITULAR CANSADO' : ' TITULARES CANSADOS')); if (out.length) lines.push('FUERA: ' + out.map(p => p.name + ' ' + Math.max(p.inj, p.sus)).join(', '));
  if (home || final) { const cr = crowdNext(g); lines.push('SE ESPERAN ' + people(cr.n) + ' PERSONAS' + (cr.wet ? ', CON LLUVIA' : '')); }
  if (g.last && g.last.head) lines.unshift('"' + g.last.head + '"');
  const room = Math.floor((H - 92 - y) / 8); lines.flatMap(l => wrapText(l, 1, 202)).slice(0, room).forEach((l, i) => T1(l, 7, y + i * 8, i === 0 && g.last ? CREAM : SOFT));
  if (dt.note) T1(dt.note, 108, H - 9, CORAL, 'c');
}
function officeButtons() {
  const y = H - 88; return [
    { x: 11, y: 104, w: 194, h: 11, label: 'VER INFORME DEL RIVAL', col: TEAL, size: 1, act: openSpy },
    { x: 6, y, w: 135, h: 26, label: cupTie(dt.g) ? 'JUGAR COPA' : 'JUGAR FECHA', col: GOLD, size: 2, act: startDtMatch }, { x: 144, y, w: 66, h: 26, label: 'ENTRENO', sub: PLANS[dt.g.train.plan].name, col: MINT, size: 1, act: () => dtGo('dttrain') },
    { x: 6, y: y + 31, w: 66, h: 22, label: 'PLANTEL', col: TEAL, size: 2, act: () => dtGo('dtteam') }, { x: 75, y: y + 31, w: 66, h: 22, label: 'TÁCTICA', col: TEAL, size: 2, act: () => dtGo('dtteam', 1) },
    { x: 144, y: y + 31, w: 66, h: 22, label: 'MERCADO', col: dt.g.mk.offers.length ? MINT : LILAC, size: 2, act: () => openShop(dt.g.mk.offers.length ? 1 : 0) },
    { x: 144, y: y + 58, w: 66, h: 14, label: 'COPA', col: cupTie(dt.g) ? MINT : LILAC, size: 1, act: () => dtGo('dtcup') },
    { x: 6, y: y + 58, w: 135, h: 14, label: deskCount(dt.g) ? 'MENSAJES (' + deskCount(dt.g) + ')' : 'MENSAJES Y PERFIL', col: deskCount(dt.g) ? MINT : LILAC, size: 1, act: () => dtGo('dtmsg') },
  ];
}
function drawTable(rows, title) {
  const g = dt.g; T2(title, 6, 8, GOLD); const h = Math.min(18, Math.floor((H - (rows ? 124 : 44)) / g.clubs.length)); let y = 30;
  ['PJ', 'G', 'E', 'P', 'DG'].forEach((s, i) => T1(s, 122 + i * 15 + (i === 4 ? 5 : 0), y, SOFT, 'c')); T1('PTS', 208, y, SOFT, 'r'); y += 9;
  (dt.finalTable || table(g)).forEach((q, i) => {
    const me = q.i === g.me; px(me ? '#7a5f94' : i % 2 ? '#2b2040' : CARD, 4, y, 208, h - 1); px(i === 0 ? GOLD : i >= g.clubs.length - 2 ? CORAL : '#00000000', 4, y, 2, h - 1); const ty = y + Math.floor((h - 6) / 2);
    T1(i + 1, 14, ty, SOFT, 'r'); shieldAt(q.i, 18, y + Math.floor((h - 11) / 2), 10); T1(q.c.name, 32, ty, me ? GOLD : CREAM);
    [q.pj, q.g, q.e, q.p, (q.gf > q.gc ? '+' : '') + (q.gf - q.gc)].forEach((v, k) => T1(v, 122 + k * 15 + (k === 4 ? 5 : 0), ty, SOFT, 'c')); T1(q.pts, 208, ty, CREAM, 'r'); y += h;
  });
  return y;
}
function drawStandings() {
  let y = drawTable(true, 'POSICIONES') + 6; const top = scorers(dt.g, Math.min(8, Math.floor((H - y - 14) / 9))); T1('GOLEADORES', 6, y, GOLD); y += 10;
  if (!top.length) T1('TODAVÍA NO HAY GOLES', 6, y, DIM);
  top.forEach(s => { shieldAt(s.i, 6, y - 1, 7); T1(s.p.name, 18, y, s.i === dt.g.me ? GOLD : CREAM); T1(dt.g.clubs[s.i].name, 100, y, DIM); T1(s.p.goals, 208, y, CREAM, 'r'); y += 9; });
}

// ---------- Plantel y táctica (también durante el partido) ----------
const live = () => dt.m && !dt.m.done ? dt.m.t[dt.m.mine] : null; // tu equipo en el partido en curso
const xiList = () => live() ? live().xi : myClub().xi.map(id => id === null ? null : byId(myClub(), id));
const plan = () => live() || myClub(); // de aquí salen formación y táctica
function squadRows() {
  const c = myClub(), xi = xiList(), on = xi.map((p, i) => ({ p, at: formPos(plan().form)[i], slot: i })), rest = c.sq.filter(p => !xi.includes(p)).sort((a, b) => POSITIONS.indexOf(a.pos) - POSITIONS.indexOf(b.pos) || b.q - a.q);
  return [...on, ...rest.map(p => ({ p, at: '', slot: -1 }))];
}
const rowH = () => clamp(Math.floor((H - 74) / squadRows().length), 12, 19), rowY = i => 36 + i * rowH() + (i > 10 ? 4 : 0);
function tapRow(i) {
  const rows = squadRows(), b = rows[i], a = rows[dt.sel]; dt.note = '';
  if (dt.sel < 0) { dt.sel = i; return; } dt.sel = -1; if (a === b || !a) return;
  if (a.slot < 0 && b.slot < 0) { dt.sel = i; return; }
  const into = [a, b].find(r => r.slot < 0); if (into && !canPlay(into.p)) { dt.note = into.p.name + ' NO PUEDE JUGAR'; return; }
  const L = live(), out = into === a ? b : a;
  if (into && L) { if (L.off.includes(into.p)) dt.note = into.p.name + ' YA SALIÓ'; else if (L.subs >= SIM.subs) dt.note = 'YA HICISTE LOS 5 CAMBIOS'; else if (!out.p) dt.note = 'ESE LUGAR QUEDÓ VACÍO POR EXPULSIÓN O LESIÓN'; else { order({ c: 'sub', i: out.slot, id: into.p.id }); sfx.whistle(); } return; }
  if (into) { myClub().xi[out.slot] = into.p.id; return dtKeep(); } order({ c: 'swap', a: a.slot, b: b.slot });
}
const dtKeep = () => { if (!dt.g.net) dtSave(); }; // los partidos en red no tocan tu carrera
// Toda decisión pasa por aquí: antes del partido cambia tu plan; durante, se aplica al partido (en red, lo hace la PC que creó la sala)
function order(o) {
  if (!live()) { if (dt.g.net && dt.g.ready) { dt.note = 'YA DIJISTE LISTO'; return; } const P = myClub(); obey({ ...P, get xi() { return P.xi; } }, o, P); return dtKeep(); }
  if (dt.g.net && net.me === 1) return netSend({ t: 'orden', o }); obeyLive(dt.m, dt.m.mine, o);
}
function obeyLive(m, s, o) { if (o.c === 'sub' || o.c === 'unsub') queueSub(m, s, o); else obey(m.t[s], o, m.t[s]); m.dirty = true; if (dt.g.net) dtNetState(m); }
function obey(_, o, P) { // P: club (xi con números) o equipo en juego (xi con jugadores)
  const slot = i => Number.isInteger(i) && i >= 0 && i < 11;
  if (o.c === 'swap' && slot(o.a) && slot(o.b)) [P.xi[o.a], P.xi[o.b]] = [P.xi[o.b], P.xi[o.a]];
  if (o.c === 'tac' && [0, 1, 2].includes(o.k) && [0, 1, 2].includes(o.v)) P.tac[o.k] = o.v;
  if (o.c === 'form' && FORM_NAMES.includes(o.f)) { const inPlay = !!P.c, who = P.xi.map(x => x === null || inPlay ? x : byId(P, x)), xi = arrange(who.filter(Boolean), o.f); P.form = o.f; P.xi = inPlay ? xi : xi.map(p => p && p.id); }
}
function drawSquad() {
  const L = live(); T2(L ? 'CAMBIOS ' + L.subs + '/5' : 'PLANTEL', 6, 8, GOLD); const rows = squadRows(), h = rowH(), ty = Math.floor((h - 6) / 2);
  ['NOTA', 'EDAD', 'FÍSICO', 'GOL'].forEach((s, i) => T1(s, [116, 138, 166, 206][i], 29, SOFT, i === 3 ? 'r' : 'c'));
  rows.forEach(({ p, at, slot }, i) => {
    const y = rowY(i), hot = i === dt.sel; px(hot ? '#7a5f94' : slot >= 0 ? CARD2 : '#2b2040', 4, y, 208, h - 1); if (hot) { px(GOLD, 4, y, 208, 1); px(GOLD, 4, y + h - 2, 208, 1); }
    if (!p) { T1(at, 7, y + ty, GOLD); T1('LUGAR VACÍO', 28, y + ty, CORAL); return; }
    const wrong = slot >= 0 && p.pos !== at, gone = L && L.off.includes(p); T1(at || '-', 7, y + ty, slot >= 0 ? GOLD : DIM); T1(p.name, 26, y + ty, gone || !canPlay(p) ? DIM : p.mad ? '#e8976a' : p.leg ? GOLD : CREAM); T1(p.pos, 90, y + ty, wrong ? CORAL : SOFT);
    T1(p.q, 116, y + ty, qCol(p.q), 'c'); T1(p.age, 138, y + ty, SOFT, 'c'); px(INK, 151, y + ty, 31, 5); px(enCol(p.en), 152, y + ty + 1, 29 * p.en / 100, 3);
    if (gone) T1('SALIÓ', 208, y + ty, DIM, 'r'); else if (p.inj) T1('LES ' + p.inj, 208, y + ty, CORAL, 'r'); else if (p.sus) T1('SUSP', 208, y + ty, CORAL, 'r'); else { if (L && L.yel[p.id]) px(GOLD, 190, y + ty, 4, 5); T1(p.goals || '-', 206, y + ty, SOFT, 'r'); }
  });
  T1(dt.note || (dt.sel >= 0 ? 'AHORA TOCA CON QUIÉN' : dt.g.net && !L ? dtNetHint() : 'TOCA DOS PARA CAMBIARLOS'), 108, H - 33, dt.note.startsWith('LISTO') ? MINT : dt.note ? CORAL : SOFT, 'c');
}
const backLabel = () => live() ? 'AL PARTIDO' : dt.g.ready ? 'ESPERANDO...' : 'LISTO';
function leavePlan() { if (dt.g.net && !live()) return dtNetReady(); dtGo(live() ? 'dtmatch' : 'dthub'); }
function squadUi() {
  const h = rowH(), list = squadRows().map((r, i) => ({ x: 4, y: rowY(i), w: 208, h, ghost: true, act: () => tapRow(i) }));
  if (!live()) list.push({ x: 6, y: H - 24, w: 100, h: 20, label: 'MEJOR ONCE', col: LILAC, size: 1, act: () => { if (dt.g.ready) return; const c = myClub(); c.xi = bestXI(c, c.form); dt.sel = -1; dt.note = 'LISTO: LOS MEJORES DISPONIBLES'; dtKeep(); } });
  list.push({ x: live() ? 6 : 110, y: H - 24, w: live() ? 204 : 100, h: 20, label: backLabel(), col: GOLD, size: 2, act: leavePlan }); return list;
}
const boardH = () => Math.min(H - 176, 230);
function drawBoard() { // pizarra
  const P = plan(), xi = xiList(), h = boardH(), pos = formPos(P.form); T2('TÁCTICA', 6, 8, GOLD); pitch(4, 28, 208, h);
  formSpots(P.form).forEach((s, i) => { const p = xi[i], x = 108 + s.x * 88, y = 28 + (0.92 - s.y * 1.1) * h; if (!p) return; little(x, y, clubTeam(dt.g.me).kit, p, 0); const bad = p.pos !== pos[i]; text(p.name.replace(/^.\. /, ''), clamp(x, 22, 194), y + 4, 1, bad ? CORAL : CREAM, 'c'); });
  const l = linesOf(live() || makeSide(myClub())); let y = 28 + h + 5; [['ATAQUE', l.a], ['MEDIO', l.m], ['DEFENSA', l.d], ['ARCO', l.gk]].forEach(([s, v], i) => { const x = 6 + i * 52; T1(s, x, y, SOFT); T1(Math.round(v), x + 46, y, qCol(v), 'r'); });
  T1(TIPS[dt.tip || 0], 108, H - 33, TEAL, 'c');
}
const TIPS = ['TOCA CADA OPCIÓN PARA CAMBIARLA', 'OFENSIVA: MÁS GOLES A FAVOR Y EN CONTRA', 'ALTA: ROBAS MÁS AL QUE TOCA, PERO CANSA', 'BAJA: DESCANSAS Y FRENAS EL PASE LARGO', 'DIRECTO: BUENO CONTRA PRESIÓN ALTA', 'TOQUE: BUENO CONTRA PRESIÓN BAJA', 'CONTRA: CASTIGA A RIVALES OFENSIVOS', 'DEFENSIVA: PARTIDO CERRADO, POCOS GOLES'];
function boardButtons() {
  const y = 28 + boardH() + 16, P = plan(), list = [{ x: 6, y, w: 204, h: 19, label: 'FORMACIÓN ' + P.form, col: LILAC, size: 2, act: () => changeForm(FORM_NAMES[(FORM_NAMES.indexOf(P.form) + 1) % FORM_NAMES.length]) }];
  TACTICS.forEach(([name, opts], k) => list.push({ x: 6, y: y + 24 + k * 21, w: 204, h: 17, label: name + ': ' + opts[P.tac[k]], col: [CORAL, GOLD, TEAL][k], size: 1, act: () => { const v = (P.tac[k] + 1) % 3; dt.tip = [[7, 0, 1], [3, 0, 2], [5, 4, 6]][k][v]; order({ c: 'tac', k, v }); } }));
  list.push({ x: 6, y: H - 24, w: 204, h: 20, label: backLabel(), col: GOLD, size: 2, act: leavePlan }); return list;
}
const changeForm = f => { dt.sel = -1; order({ c: 'form', f }); };
function arrange(pool, f) { // los mismos once, cada uno lo más cerca posible de su puesto
  const need = formPos(f), xi = Array(11).fill(null), left = [...pool];
  for (const at of ['POR', 'DEF', 'DEL', 'MED']) need.forEach((q, i) => { if (q !== at || !left.length) return; left.sort((a, b) => value(b, at) - misfit(b.pos, at) * 3 - value(a, at) + misfit(a.pos, at) * 3); xi[i] = left.shift(); });
  return xi;
}

// ---------- Partido ----------
const SPEEDS = [1, 2, 4];
function startDtMatch() {
  const g = dt.g, c = myClub(); if (c.xi.some(id => id === null || !canPlay(byId(c, id)))) { repairXI(c); if (c.xi.some(id => id === null)) { dt.note = 'NO TIENES 11 JUGADORES DISPONIBLES'; return; } }
  dt.note = ''; beginMatch();
}
function beginMatch() {
  const g = dt.g, tie = g.net ? null : cupTie(g), m = dt.m = newMatch(g, tie ? [tie.h, tie.a] : myFixture(g)); if (tie) m.cup = g.cup.stage + 1; if (g.mk) { if (!g.mk.cl.spon) signDeal(g, 0); m.crowd = crowdNext(g); } m.mine = m.h === g.me ? 0 : 1; const kits = [clubTeam(m.h).kit, clubTeam(m.a).kit]; kits[1 - m.mine] = rivalKit(kits[1 - m.mine], kits[m.mine]);
  m.v = { kits, dots: [0, 1].map(() => Array(11).fill(null)), ball: { x: 0, y: 0.5, h: 0 }, from: null, acc: 0, dur: 0.6, paused: false, flash: 0, ev: null }; m.t.forEach((t, s) => { t.l = linesOf(t); for (let i = 0; i < 11; i++) m.v.dots[s][i] = spotNow(m, s, i); });
  m.had = m.s; m.t.forEach(t => { t.queue = []; }); Object.assign(dt, { panel: dtWide(), who: null, msg: '' });
  if (m.crowd && m.crowd.n) m.v.tv = { lines: [{ s: 0, t: 'PÚBLICO: ' + people(m.crowd.n) + (m.crowd.fill > 0.995 ? ', ESTADIO LLENO' : ' DE ' + people(m.crowd.cap)) }], t: 4, subs: true }; if (m.hello) { m.v.tv = m.v.tv || { lines: [], t: 4, subs: true }; m.v.tv.lines.push({ s: 1 - m.mine, t: m.hello }); m.v.tv.t = 6; } dt.speed = dt.speed || 1; dtGo('dtmatch'); sfx.whistle(); m.ev.push({ k: 'start', min: 1, s: 0, name: '' });
}
// Cancha en coordenadas propias: x de -1 a 1 e y de 0 (tu arco, abajo) a 1. Tu equipo siempre ataca hacia arriba.
const flip = (m, s, p) => s === m.mine ? { x: p.x, y: p.y } : { x: -p.x, y: 1 - p.y };
function spotNow(m, s, i) {
  const spot = formSpots(m.t[s].form)[i], b = m.vis, by = b.s === s ? b.y : 1 - b.y, bx = b.s === s ? b.x : -b.x, has = b.s === s; if (i === 0) return flip(m, s, { x: bx * 0.12, y: 0.035 + Math.max(0, by - 0.4) * 0.06 });
  if (has && b.p === i) return flip(m, s, { x: b.x, y: b.y - 0.012 });
  return flip(m, s, { x: spot.x * (has ? 1.02 : 0.88) + (bx - spot.x) * 0.16, y: clamp(spot.y + (by - 0.5) * 0.42 + (has ? 0.05 : -0.04) + [0, 0.025, -0.02][m.tick % 3 && i % 3], 0.09, 0.93) });
}
function dtTick(dtime) {
  const m = dt.m, online = dt.g && dt.g.net; if (!m || (S.mode !== 'dtmatch' && !online)) return; if (online) dtNetTick(dtime); const v = m.v, sp = online ? dtNetPace() : SPEEDS[dt.speed - 1] || 1, k = 1 - Math.exp(-dtime * 5 * sp);
  v.flash = Math.max(0, v.flash - dtime); if (v.tv) v.tv.t -= dtime; if (m.done && m.pens) pensTick(m, dtime); if (v.paused || m.done) return;
  v.acc += dtime * sp; const b = flip(m, m.vis.s, m.vis), q = clamp(v.acc / Math.min(v.dur, 0.4), 0, 1); if (v.from) { v.ball.x = lerp(v.from.x, b.x, q); v.ball.y = lerp(v.from.y, b.y, q); v.ball.h = Math.sin(q * Math.PI) * v.arc; }
  m.t.forEach((t, s) => t.xi.forEach((p, i) => { const d = v.dots[s][i], to = spotNow(m, s, i); stride(d, (to.x - d.x) * k, (to.y - d.y) * k); }));
  v.ref = v.ref || { x: 0.2, y: 0.5 }; stride(v.ref, (clamp(v.ball.x * 0.6 + (v.ball.x > 0.2 ? -0.3 : 0.3), -0.8, 0.8) - v.ref.x) * k * 0.5, (clamp(v.ball.y * 0.8 + 0.06, 0.15, 0.85) - v.ref.y) * k * 0.5);
  if (v.acc < v.dur) return; if (online && net.me === 1) return dtNetNext(m);
  const from = { x: v.ball.x, y: v.ball.y }, e = step(m); present(m, e, from); if (online) dtNetStep(m, e); else if (!m.done) deadBall(m, e);
}
function stride(d, x, y) { // mueve un muñequito y guarda paso y mirada para dibujarlo
  d.x += x; d.y += y; const wide = arenaW() >= 330, side = wide ? y : x, go = Math.hypot(x, y); d.ph = (d.ph || 0) + Math.min(0.3, go * 34); if (go < 0.0006) d.ph = 0; if (Math.abs(side) > 0.0008) d.f = Math.abs(side) > Math.abs(wide ? x : y) * 0.5 ? Math.sign(side) : 0;
}
function present(m, e, from) { // lo que se ve y se oye de una jugada ya resuelta
  const v = m.v, online = dt.g.net; v.acc = 0; v.from = from; v.ev = e; const far = Math.abs(flip(m, m.vis.s, m.vis).y - v.from.y); v.arc = far > 0.3 ? 14 : 3; v.dur = 0.4;
  if (!online && FOE.think.includes(m.tick)) m.help = true; // el rival hará sus cambios en la próxima pelota parada
  if (!e) return; if (['goal', 'save', 'post', 'out'].includes(e.k)) { v.dur = e.k === 'goal' ? 2.1 : 0.9; sfx.kick(); }
  if (e.k === 'goal') { v.flash = 2; S.cheer = 2; if (e.s === m.mine) sfx.goal(); else sfx.groan(); buzz(e.s === m.mine ? 'goal' : 'against'); } if (e.k === 'post') sfx.post(); if (e.k === 'save' && e.big) sfx.thud();
  if (['yellow', 'red', 'injury', 'half', 'end'].includes(e.k)) { sfx.whistle(); v.dur = 1.1; }
  if (online) return;
  if (e.k === 'half' || ((e.k === 'injury' || e.k === 'red') && e.s === m.mine)) v.stop = true;
  if (e.k === 'half') { v.paused = true; dt.note = 'ENTRETIEMPO'; } if ((e.k === 'injury' || e.k === 'red') && e.s === m.mine) { v.paused = true; dt.note = e.k === 'red' ? 'TE QUEDASTE CON UNO MENOS' : e.sub ? 'CAMBIO POR LESIÓN' : 'LESIONADO Y SIN CAMBIO'; }
}
function pitch(x, y, w, h) { px(INK, x - 1, y - 1, w + 2, h + 2); g.drawImage(turfBoard(w, Math.round(h)), x, y); }
const arenaW = () => dtWide() ? W - 224 : W, ARENA_Y = 26, arenaH = () => Math.min(H - 92, 420);
function arena() { // estadio del local; la hora depende del cruce, igual en las dos PC
  const m = dt.m, a = clubTeam(m.h), b = clubTeam(m.a); let n = dt.g.round || 0; for (const ch of a.name + b.name) n += ch.charCodeAt(0); return stadium(arenaW(), arenaH(), a, b, TIMES[n % 3], m.crowd ? m.crowd.fill : 1);
}
function drawMatch() {
  const m = dt.m, v = m.v, A = arena(), ox = -dtX(0), P = A.P, hold = m.vis.p, goal = v.flash > 0 && v.ev && v.ev.k === 'goal' ? v.ev.s : -1, mid = panelOn(0) ? Math.round((ARENA_Y + panelY()) / 2) : ARENA_Y + A.h / 2;
  const at = d => A.tall ? { x: ox + P.x + (d.x + 1) / 2 * P.w, y: ARENA_Y + P.y + (1 - d.y) * P.h } : { x: ox + P.x + d.y * P.w, y: ARENA_Y + P.y + (d.x + 1) / 2 * P.h };
  shieldAt(m.h, 6, 5, 15); text(m.t[0].goals + '-' + m.t[1].goals, 43, 5, 3, v.flash && S.time % 0.3 < 0.15 ? GOLD : CREAM, 'c', null); shieldAt(m.a, 65, 5, 15); T2(minuteOf(m) + "'", 86, 8, GOLD);
  drawStadium(A, ox, ARENA_Y, goal); const all = []; m.t.forEach((t, s) => t.xi.forEach((p, i) => { if (p) all.push({ p, s, i, d: v.dots[s][i], ...at(v.dots[s][i]) }); }));
  if (v.ref) all.push({ p: { id: 5 }, s: -1, d: v.ref, ...at(v.ref) }); all.sort((a, b) => a.y - b.y); const moving = !v.paused && !m.done;
  const kit = (s, i) => s < 0 ? REF_KIT : i ? v.kits[s] : KEEPER_KITS[s === m.mine ? 0 : 1], b = at(v.ball), bx = Math.round(b.x), by = Math.round(b.y), has = all.find(q => q.s === m.vis.s && q.i === hold);
  if (has) { px('#ffffff70', has.x - 5, has.y - 1, 11, 1); px('#ffffff70', has.x - 5, has.y + 3, 11, 1); px('#ffffff70', has.x - 6, has.y, 1, 3); px('#ffffff70', has.x + 6, has.y, 1, 3); } // quién lleva el balón
  for (const q of all) little(q.x, q.y, kit(q.s, q.i), q.p, moving, q.d);
  const bh = Math.round(v.ball.h || 0); px('#0a1a2850', bx - 1, by + 1, 4, 2); if (bh > 4 && v.from) { const f = at(v.from), l = Math.hypot(b.x - f.x, b.y - f.y) || 1; for (let i = 1; i < 4; i++) px('#ffffff' + ['60', '38', '1c'][i - 1], bx - (b.x - f.x) / l * i * 4, by - 1 - bh - (b.y - f.y) / l * i * 4, 2, 2); }
  px(INK, bx - 2, by - 2 - bh, 5, 5); px('#ffffff', bx - 1, by - 2 - bh, 3, 5); px('#ffffff', bx - 2, by - 1 - bh, 5, 3); px('#3a3348', bx + (moving ? Math.floor(S.time * 10) % 3 - 1 : 0), by - bh, 1, 1);
  if (has) text(has.p.name.replace(/^.\. /, ''), clamp(has.x, ox + 28, ox + A.w - 28), has.y + 6, 1, has.s === m.mine ? GOLD : CREAM, 'c');
  if (goal >= 0) drawConfetti(A, ox, ARENA_Y, goal, 2 - v.flash);
  const e = v.ev, band = k => { px('#1a1326d0', ox, mid - k, A.w, k * 2); px(GOLD, ox, mid - k, A.w, 1); px(GOLD, ox, mid + k - 1, A.w, 1); };
  if (e && e.k === 'goal') { band(23); text('¡GOL!', 108, mid - 17, 4, e.s === m.mine ? GOLD : CORAL, 'c'); T1(e.name + (e.mate ? ' - PASE DE ' + e.mate : ''), 108, mid + 11, CREAM, 'c'); }
  else if (m.done && m.pens) drawPens(m, mid, ox, A.w);
  else if (v.paused || m.done) { band(14); (dt.g.net ? T1 : T2)(m.done ? 'FINAL DEL PARTIDO' : dt.g.net ? dtNetPauseText() : dt.note || 'EN PAUSA', 108, mid - (dt.g.net && !m.done ? 2 : 5), GOLD, 'c'); }
  if (m.crowd && m.crowd.wet) drawRain(ox, ARENA_Y, A.w, A.h);
  drawNotice(ox, A.w); if (panelOn(0)) drawPanel();
  const last = m.ev.filter(q => q.k !== 'end').slice(-3); last.forEach((q, i) => T1(q.min + "' " + tell(q), 6, ARENA_Y + A.h + 7 + i * 9, i === last.length - 1 ? CREAM : DIM));
}
const REF_KIT = { shirt: '#23232e', sleeve: '#d8f24a', shorts: '#23232e', socks: '#23232e', trim: '#d8f24a', pat: 'yoke' };
const KEEPER_KITS = [{ shirt: LILAC, sleeve: '#ffcb3d', shorts: '#26323f', socks: '#26323f' }, { shirt: '#ff9a3c', sleeve: '#26323f', shorts: '#26323f', socks: '#ff9a3c' }];
const ownName = (m, s) => dt.g.clubs[s ? m.a : m.h].name;
function tell(e) { // relato corto
  const m = dt.m, big = e.big ? '¡UF! ' : '';
  switch (e.k) {
    case 'start': return 'RUEDA EL BALÓN'; case 'half': return 'ENTRETIEMPO'; case 'end': return 'FINAL';
    case 'goal': return '¡GOL DE ' + e.name + '! ' + e.score.join('-'); case 'save': return big + 'REMATA ' + e.name + ', TAPA ' + e.gk; case 'post': return '¡AL PALO! ' + e.name + ' CASI';
    case 'out': return big + e.name + ' REMATA AFUERA'; case 'yellow': return 'AMARILLA PARA ' + e.name; case 'red': return (e.second ? 'DOBLE AMARILLA: ' : '¡ROJA! ') + 'FUERA ' + e.name;
    case 'injury': return 'SE LESIONA ' + e.name + (e.sub ? '. ENTRA ' + e.sub : ''); case 'sub': return 'ENTRA ' + e.name + ' POR ' + e.out; case 'plan': return e.txt;
  } return m ? '' : '';
}
function matchButtons() {
  if (dt.g.net) return dtNetButtons();
  const m = dt.m, v = m.v, y = H - 24; if (m.done) return [pensDone(m) ? { x: 6, y, w: 204, h: 20, label: 'CONTINUAR', col: GOLD, size: 2, act: m.cup ? finishCupMatch : finishDtMatch } : { x: 6, y, w: 204, h: 20, label: 'VER EL FINAL', col: DIM, size: 2, act: () => { m.pens.t = 999; } }];
  return [{ x: 6, y, w: 62, h: 20, label: v.paused ? 'SEGUIR' : 'PAUSA', col: v.paused ? GOLD : DIM, size: v.paused ? 2 : 2, act: () => { v.paused = !v.paused; v.stop = false; dt.note = ''; } }, { x: 72, y, w: 24, h: 20, label: 'X' + (SPEEDS[dt.speed - 1] || 1), col: LILAC, size: 2, act: () => { dt.speed = dt.speed % 3 + 1; } },
    { x: 100, y, w: 66, h: 20, label: dt.panel ? 'CERRAR' : 'CAMBIOS', col: TEAL, size: 2, act: togglePanel }, { x: 170, y, w: 40, h: 20, label: 'FINAL', col: CORAL, size: 1, act: () => { runQueue(m); runMatch(m); v.ev = null; v.paused = false; sfx.whistle(); } }];
}
const togglePanel = () => { dt.panel = !dt.panel; dt.who = null; dt.msg = ''; };
function drawStats() {
  const m = dt.m; T2('DATOS', 6, 8, GOLD); fit(ownName(m, 0), 6, 30, 100); fit(ownName(m, 1), 210, 30, 100, CREAM, 'r'); const all = Math.max(1, m.t[0].poss + m.t[1].poss);
  [['POSESIÓN', m.t.map(t => Math.round(100 * t.poss / all)), '%'], ['TIROS', m.t.map(t => t.shots), ''], ['AL ARCO', m.t.map(t => t.on), ''], ['CAMBIOS', m.t.map(t => t.subs), '']].forEach(([s, [a, b], u], i) => { const y = 50 + i * 16, sum = Math.max(1, a + b); T1(s, 108, y, SOFT, 'c'); T1(a + u, 6, y); T1(b + u, 210, y, CREAM, 'r'); px(CARD, 6, y + 8, 204, 3); px(GOLD, 6, y + 8, 204 * (a + b ? a / sum : 0.5), 3); px(TEAL, 6 + 204 * (a + b ? a / sum : 0.5), y + 8, 204 * (a + b ? b / sum : 0.5), 3); });
  T1('RIVAL: ' + m.t[1 - m.mine].form + ', ' + TACTICS.map(([, o], k) => o[m.t[1 - m.mine].tac[k]]).join(', '), 108, 117, TEAL, 'c'); T1('RELATO', 6, 129, GOLD);
  const n = Math.floor((H - 145) / 10); m.ev.slice(-n).reverse().forEach((e, i) => { const y = 140 + i * 10, c = e.k === 'goal' ? GOLD : ['red', 'injury'].includes(e.k) ? CORAL : i ? SOFT : CREAM; T1(e.min + "'", 18, y, DIM, 'r'); px(['half', 'end', 'start'].includes(e.k) ? DIM : m.v.kits[e.s].shirt, 21, y, 3, 5); T1(tell(e), 28, y, c); });
}
function finishDtMatch() {
  const g = dt.g; closeRound(g, dt.m); dt.m = null; dtSave(); dtGo('dtres'); const l = g.last, me = l.h === g.me ? 0 : 1; if (l.score[me] > l.score[1 - me]) sfx.star();
}

// ---------- Después de la fecha y fin de temporada ----------
function drawResult() {
  const g = dt.g, l = g.last; T2('FECHA ' + (l.round + 1), 6, 8, GOLD); card(6, 28, 204, 44); shieldAt(l.h, 14, 34, 22); shieldAt(l.a, 180, 34, 22); text(l.score.join('-'), 108, 35, 5, CREAM, 'c', null); T1(g.clubs[l.h].name, 14, 63, SOFT); T1(g.clubs[l.a].name, 202, 63, SOFT, 'r');
  let y = 78; const rows = [0, 1].map(s => l.ev.filter(e => e.s === s)), max = Math.max(1, Math.min(7, Math.max(...rows.map(r => r.length))));
  rows.forEach((r, s) => r.slice(0, 7).forEach((e, i) => T1((s ? '' : e.min + "' ") + e.name + (e.k === 'red' ? ' ROJA' : e.k === 'injury' ? ' LESIÓN' : '') + (s ? ' ' + e.min + "'" : ''), s ? 208 : 8, y + i * 8, e.k === 'goal' ? CREAM : CORAL, s ? 'r' : 'l')));
  y += max * 8 + 4; if (crowdLine(l)) { T1(crowdLine(l), 108, y, MINT, 'c'); y += 10; } px('#f1e8d2', 6, y, 204, 23); T1('DIARIO LA ROSCA', 108, y + 4, '#6d6272', 'c'); T1(l.head, 108, y + 13, '#2a2233', 'c'); y += 30;
  T1('OTROS RESULTADOS', 8, y, GOLD); y += 9; g.fix[l.round].forEach(([a, b], k) => { if (a === g.me || b === g.me || y > H - 34) return; const [p, q] = g.res[l.round][k]; T1(g.clubs[a].name, 94, y, SOFT, 'r'); T1(p + '-' + q, 108, y, CREAM, 'c'); T1(g.clubs[b].name, 122, y, SOFT); y += 9; });
  g.news.slice(0, 3).forEach(n => { if (y < H - 32) T1(n, 8, y + 3, n.startsWith('OFERTA') || n.startsWith('CUMPLISTE') || n.includes('MEJORÓ') ? MINT : CORAL); y += 9; });
}
const resultButtons = () => [{ x: 6, y: H - 24, w: 204, h: 20, label: seasonOver(dt.g) ? 'FIN DE TEMPORADA' : 'CONTINUAR', col: GOLD, size: 2, act: () => { if (seasonOver(dt.g)) { closeSeason(dt.g); dtSave(); if (dt.g.sum.place === 1) { sfx.goal(); sfx.star(); } dtGo('dtend'); } else dtGo('dthub'); } }];
function drawSeasonEnd() {
  const g = dt.g, s = g.sum, champ = s.place === 1; T2('TEMPORADA ' + s.season, 6, 8, GOLD); text(champ ? '¡CAMPEÓN!' : 'PUESTO ' + s.place, 108, 32, 4, champ ? GOLD : CREAM, 'c'); fit(myClub().name, 108, 58, 200, SOFT, 'c'); let y = 76;
  if (champ) { drawTrophy(108, y); y += 52; } else { T1('CAMPEÓN: ' + s.champ, 108, y, CREAM, 'c'); y += 12; }
  card(6, y, 204, 34, s.ok ? '#24513a' : '#5c2a33'); T1('PEDIDO: ' + s.goal, 108, y + 6, SOFT, 'c'); T2(s.ok ? 'OBJETIVO CUMPLIDO' : g.fired ? 'TE DESPIDIERON' : 'OBJETIVO FALLADO', 108, y + 17, s.ok ? MINT : CORAL, 'c'); y += 41;
  T1(s.pts + ' PUNTOS', 8, y, SOFT); if (s.top) T1('GOLEADOR: ' + s.top.name + ' ' + s.top.goals, 208, y, SOFT, 'r'); y += 12;
  if (s.money) { const m = s.money; T1('PREMIOS ' + signed(m.prize + m.bonus), 8, y, MINT); T1('FICHAJES ' + signed(m.sell - m.buy), 108, y, m.sell < m.buy ? CORAL : MINT, 'c'); T1('CAJA ' + cashOf(m.cash), 208, y, m.cash < 0 ? CORAL : GOLD, 'r'); y += 12; if (m.brand) { T1('EL PATROCINADOR PAGÓ ' + cashOf(m.brand) + ' POR LLEGAR A LA META', 8, y, MINT); y += 12; } }
  if (s.cup) { T1('COPA: ' + (s.cup.won ? s.cup.text : s.cup.text + '. GANÓ ' + s.cup.champ), 8, y, s.cup.won ? GOLD : SOFT); y += 12; }
  T1('TU HISTORIA', 8, y, GOLD); y += 10; g.hist.slice(-Math.max(1, Math.floor((H - 54 - y) / 9))).reverse().forEach(h => { T1('TEMP. ' + h.season + ': ' + (h.place === 1 ? 'CAMPEÓN' : 'PUESTO ' + h.place) + (h.cup ? ' Y COPA' : ''), 8, y, h.place === 1 ? GOLD : CREAM); T1(h.fired ? 'DESPEDIDO' : 'GANÓ ' + h.champ, 208, y, h.fired ? CORAL : DIM, 'r'); y += 9; });
}
function drawChanges() {
  const s = dt.g.sum, out = s.moves.filter(m => m.t === 'out'), mod = s.moves.filter(m => m.t === 'mod').sort((a, b) => b.d - a.d); let y = 32; T2('EL PLANTEL', 6, 8, GOLD); T1('TODOS CUMPLIERON UN AÑO MÁS', 6, y, SOFT); y += 14;
  T1('SE RETIRAN', 6, y, GOLD); y += 10; if (!out.length) { T1('NADIE', 6, y, DIM); y += 10; } out.forEach(m => { T1(m.name, 6, y, CORAL); T1('SUBE ' + m.by + ' ' + m.q, 208, y, MINT, 'r'); y += 10; }); y += 6; T1('CAMBIOS DE NIVEL', 6, y, GOLD); y += 10;
  mod.forEach(m => { if (y > H - 12) return; T1(m.name, 6, y); T1((m.d > 0 ? '+' : '') + m.d, 120, y, m.d > 0 ? MINT : CORAL, 'r'); T1('QUEDA EN ' + m.q, 208, y, SOFT, 'r'); y += 9; });
}
const endButtons = () => [...(dt.g.jobs.length && !dt.g.fired ? [{ x: 6, y: H - 45, w: 204, h: 16, label: dt.g.jobs.length === 1 ? 'UN CLUB TE QUIERE COMO DT' : dt.g.jobs.length + ' CLUBES TE QUIEREN COMO DT', col: MINT, size: 1, act: () => dtGo('dtmsg') }] : []), { x: 6, y: H - 24, w: 204, h: 20, label: dt.g.fired ? 'CONTINUAR' : 'NUEVA TEMPORADA', col: GOLD, size: 2, act: () => { delete dt.g.sum; dt.g.news = ['EMPIEZA LA TEMPORADA ' + dt.g.season]; dtSave(); sfx.whistle(); dtGo('dthub'); } }];

// ---------- Armado de pantallas ----------
const none = () => [];
// ---------- Pelota parada: los cambios esperan a que el juego se detenga ----------
const DEAD = { goal: 1, out: 1, yellow: 1, red: 1, injury: 1, half: 1 }; // jugadas que detienen el juego, además de 'throw' (saque de banda) y 'foul'
function deadBall(m, e) { // tras cada jugada: si el juego paró, entran los cambios pedidos; devuelve por qué paró
  let dead = e && DEAD[e.k] ? e.k : ''; const lost = m.had !== m.s, r = Math.random(), from = m.ev.length; m.had = m.s;
  if (!e && lost && r < 0.24) { dead = 'throw'; m.vis.x = m.vis.x < 0 ? -0.98 : 0.98; } else if (!e && !lost && r < 0.07) dead = 'foul'; // solo se ven: no cambian quién gana
  if (!dead) return ''; if (m.help) { m.help = false; assistant(m, 1 - m.mine); } runQueue(m); announce(m, dead, m.ev.slice(from)); return dead;
}
function runQueue(m) { // pelota parada: entran los cambios que estaban esperando
  const from = m.ev.length; m.t.forEach((T, s) => { for (const q of T.queue) { const i = T.xi.findIndex(p => p && p.id === q.out), p = T.c.sq.find(k => k.id === q.id); if (i >= 0 && p) makeSub(m, s, i, p); } T.queue = []; }); return m.ev.slice(from);
}
function queueSub(m, s, o) { // pedido de cambio; si el jugador ya estaba en la lista, reemplaza ese pedido
  const T = m.t[s], left = T.queue.filter(q => q.out !== o.out && q.id !== o.id);
  if (o.c === 'sub') { if (!T.xi.some(p => p && p.id === o.out) || !benchOf(T).some(p => p.id === o.id) || T.subs + left.length >= SIM.subs) return; left.push({ out: o.out, id: o.id }); } T.queue = left;
  if (m.v.paused && m.v.stop) announce(m, '', runQueue(m)); // el juego ya está detenido: entra enseguida
}
function announce(m, dead, subs) { // cartelito de pelota parada o de cambios
  const v = m.v, lines = subs.map(e => ({ s: e.s, t: e.k === 'plan' ? e.txt : 'ENTRA ' + e.name + ' POR ' + e.out })); if (!lines.length && ['throw', 'foul'].includes(dead)) lines.push({ s: m.vis.s, t: dead === 'throw' ? 'SAQUE DE BANDA' : 'FALTA: TIRO LIBRE' }); if (!lines.length) return;
  if (subs.length || !v.tv || v.tv.t <= 0 || !v.tv.subs) v.tv = { lines, t: subs.length ? 3.4 : 1.3, subs: subs.length > 0 }; v.dur = Math.max(v.dur, subs.length ? 2 : 0.8); if (subs.length || dead === 'foul') sfx.whistle();
}

// ---------- Mini panel: tu equipo en vivo, sin detener el partido ----------
const panelOn = col => !!(dt.panel && live() && dtWide() === (col === 1)); // en PC va al costado; en el teléfono, sobre la parte baja de la cancha
const panelRow = () => dtWide() ? 18 : 14, panelH = () => 14 + 11 * panelRow() + 32, panelY = () => dtWide() ? 30 : ARENA_Y + arenaH() - panelH();
function panelCells() { // izquierda, los que juegan; derecha, la banca
  const T = live(), pos = formPos(T.form), h = panelRow(), y = panelY() + 13, on = T.xi.map((p, i) => ({ p, at: pos[i], out: true, slot: i })).filter(q => q.p), off = benchOf(T).sort((a, b) => POSITIONS.indexOf(a.pos) - POSITIONS.indexOf(b.pos) || b.q - a.q).map(p => ({ p, at: p.pos, out: false }));
  return [on, off.slice(0, 11)].flatMap((l, c) => l.map((q, i) => ({ ...q, x: 4 + c * 105, y: y + i * h, w: 103, h })));
}
function tapCell(q) {
  const T = live(), id = q.p.id, k = T.queue.find(e => e.out === id || e.id === id); dt.msg = ''; dt.msgAt = S.time;
  if (k) { dt.who = null; dt.msg = 'CAMBIO ANULADO'; return order({ c: 'unsub', out: k.out, id: k.id }); }
  const w = dt.who; if (w && w.out && q.out && w.id !== id) { dt.who = null; dt.msg = 'CAMBIARON DE PUESTO'; return order({ c: 'swap', a: T.xi.findIndex(e => e && e.id === w.id), b: q.slot }); }
  if (!w || w.out === q.out) { dt.who = w && w.id === id ? null : { id, out: q.out }; return; }
  dt.who = null; if (T.subs + T.queue.length >= SIM.subs) { dt.msg = 'NO TE QUEDAN CAMBIOS'; return; } order({ c: 'sub', out: w.out ? w.id : id, id: w.out ? id : w.id });
}
function drawPanel() {
  const T = live(), y0 = panelY(), n = T.queue.length, w = dt.who, msg = S.time - dt.msgAt < 3 ? dt.msg : ''; if (dtWide()) T2('CAMBIOS ' + T.subs + '/5', 6, 8, GOLD); else { px('#1a1326e8', 0, y0 - 2, 216, panelH() + 2); px(GOLD, 0, y0 - 2, 216, 1); }
  T1(msg || (w ? w.out ? 'TOCA AL QUE ENTRA, O A OTRO PARA CAMBIAR PUESTO' : 'AHORA TOCA AL QUE SALE' : n ? (n > 1 ? n + ' CAMBIOS ESPERAN' : '1 CAMBIO ESPERA') + ' QUE PARE EL JUEGO' : 'TOCA AL QUE SALE Y AL QUE ENTRA'), 108, y0 + 3, msg ? (msg.startsWith('NO') ? CORAL : MINT) : n && !w ? MINT : SOFT, 'c');
  for (const { p, at, out, x, y, w: cw, h } of panelCells()) {
    const k = T.queue.some(q => q.out === p.id || q.id === p.id), hot = w && w.id === p.id, c = out ? CORAL : MINT; px(hot ? '#7a5f94' : k ? (out ? '#5c2f3a' : '#245044') : out ? CARD2 : '#2b2040', x, y, cw, h - 1); if (hot) { px(GOLD, x, y, cw, 1); px(GOLD, x, y + h - 2, cw, 1); }
    const t = y + Math.max(1, Math.floor((h - 13) / 2)); T1(at, x + 3, t, out && p.pos !== at ? CORAL : GOLD); T1(p.name, x + 19, t); if (T.yel[p.id]) px(GOLD, x + 97, t, 4, 5);
    const e = Math.round(p.en); px(INK, x + 17, t + 7, 50, 4); px(enCol(e), x + 18, t + 8, 48 * e / 100, 2); T1(e + '%', x + 71, t + 6, enCol(e)); T1(p.q, x + 101, t + 6, qCol(p.q), 'r');
    if (k) for (let i = 0; i < 3; i++) px(c, x + 5 + i, t + 7 + (out ? i : 2 - i), 5 - i * 2, 1); // flecha: sale o entra
  }
}
function panelButtons() {
  const T = live(), y = panelY() + 14 + 11 * panelRow() + 1, b = (i, label, col, act) => ({ x: 4 + i % 2 * 105, y: y + (i >> 1) * 15, w: 103, h: 13, label, col, size: 1, act });
  return [...panelCells().map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h, ghost: true, act: () => tapCell(q) })), b(0, 'FORMACIÓN: ' + T.form, LILAC, () => changeForm(FORM_NAMES[(FORM_NAMES.indexOf(T.form) + 1) % FORM_NAMES.length])),
    ...TACTICS.map(([name, opts], k) => b(k + 1, name + ': ' + opts[T.tac[k]], [CORAL, GOLD, TEAL][k], () => order({ c: 'tac', k, v: (T.tac[k] + 1) % 3 })))];
}
function drawNotice(ox, w) { // cartelito sobre la tribuna de arriba
  const tv = dt.m.v.tv; if (!tv || tv.t <= 0) return; const n = tv.lines.length, tw = Math.max(...tv.lines.map(l => textWidth(l.t, 1))) + 22, x = ox + Math.round((w - tw) / 2), y = ARENA_Y + 3; px(INK, x - 1, y - 1, tw + 2, n * 10 + 4); px('#33264a', x, y, tw, n * 10 + 2);
  tv.lines.forEach((l, i) => { px(dt.m.v.kits[l.s].shirt, x + 4, y + 3 + i * 10, 6, 6); T1(l.t, x + 15, y + 4 + i * 10, tv.subs ? MINT : CREAM); });
}
function drawNetResult() {
  const g = dt.g, m = dt.m, a = m.t[m.mine].goals, b = m.t[1 - m.mine].goals; T2('EN RED', 6, 8, GOLD); text(net.why ? 'FIN' : a > b ? '¡GANASTE!' : a < b ? 'PERDISTE' : 'EMPATE', 108, 34, 4, net.why || a < b ? CORAL : GOLD, 'c');
  card(6, 62, 204, 44); shieldAt(m.h, 14, 68, 22); shieldAt(m.a, 180, 68, 22); text(m.t.map(t => t.goals).join('-'), 108, 69, 5, CREAM, 'c', null); T1(g.clubs[m.h].name + (m.mine ? '' : ' (TÚ)'), 14, 97, m.mine ? SOFT : GOLD); T1(g.clubs[m.a].name + (m.mine ? ' (TÚ)' : ''), 202, 97, m.mine ? GOLD : SOFT, 'r');
  [0, 1].forEach(s => m.ev.filter(e => e.s === s && ['goal', 'red'].includes(e.k)).slice(0, 12).forEach((e, i) => T1((s ? '' : e.min + "' ") + e.name + (e.k === 'red' ? ' ROJA' : '') + (s ? ' ' + e.min + "'" : ''), s ? 208 : 8, 114 + i * 9, e.k === 'red' ? CORAL : CREAM, s ? 'r' : 'l')));
  T1(net.why || (net.again ? 'ESPERANDO QUE EL RIVAL ACEPTE' : net.rivalAgain ? 'EL RIVAL QUIERE LA REVANCHA' : ''), 108, H - 60, net.why ? CORAL : MINT, 'c');
}
function netResultButtons() {
  const out = { x: 58, y: H - 24, w: 100, h: 20, label: 'SALIR', col: DIM, size: 2, act: goTitle }; return net.id && !net.again ? [{ x: 6, y: H - 50, w: 204, h: 22, label: 'REVANCHA', col: GOLD, size: 2, act: () => { net.again = true; netSend({ t: 'dotra' }); dtNetAgain(); } }, out] : [out];
}
function dtNetAgain() { if (net.again && net.rivalAgain && dt.m && dt.m.done) { net.home = 1 - net.home; dtNetPrep(); } }
function dtNetLost(why) { net.why = why; sfx.over(); if (dt.m) { dt.m.done = true; dt.m.v.paused = false; dtGo('dtneta'); } else { dt.g = null; openLobby(); net.note = why; } }

const DT = { // modo: [columna A, columna B] con [dibujo, botones, nombre corto para el botón del teléfono]
  dthub: [[drawOffice, officeButtons, 'OFICINA'], [drawStandings, none, 'TABLA']],
  dtspy: [[drawSpy, spyButtons, 'INFORME'], [drawBoard, boardButtons, 'TÁCTICA']],
  dtteam: [[drawSquad, squadUi, 'PLANTEL'], [drawBoard, boardButtons, 'TÁCTICA']],
  dtcup: [[drawCup, cupBack, 'CUADRO'], [drawCupInfo, none, 'PREMIOS']],
  dtcupres: [[drawCupResult, cupBack, 'RESULTADO'], [drawCup, none, 'CUADRO']],
  dtmsg: [[drawDesk, deskButtons, 'MENSAJES'], [drawCoach, coachButtons, 'PERFIL']],
  dtfired: [[drawFired, firedButtons, 'OFERTAS'], [drawCoach, coachButtons, 'PERFIL']],
  dttrain: [[drawTrain, trainButtons, 'PLAN'], [drawStar, starButtons, 'APARTE']],
  dtname: [[drawName, nameButtons, 'NOMBRE']],
  dtslots: [[drawCareers, careerButtons, 'CARRERAS']],
  dtclub: [[drawClub, clubButtons, 'CLUB'], [drawMoney, none, 'CUENTAS']],
  dtmkt: [[drawBuy, buyButtons, 'PEDIR'], [drawSell, sellButtons, 'VENTAS']],
  dtmatch: [[drawMatch, () => [...(panelOn(0) ? panelButtons() : []), ...matchButtons()], 'CANCHA'], [() => panelOn(1) ? drawPanel() : drawStats(), () => panelOn(1) ? panelButtons() : [], 'DATOS']],
  dtres: [[drawResult, resultButtons, 'RESULTADO'], [drawStandings, none, 'TABLA']],
  dtneta: [[drawNetResult, netResultButtons, 'RESULTADO'], [drawStats, none, 'DATOS']],
  dtend: [[drawSeasonEnd, endButtons, 'BALANCE'], [drawChanges, none, 'PLANTEL']],
};
const dtCols = () => DT[S.mode].map((c, i) => [c, i]).filter(([, i]) => dtWide() || i === dt.col);
function drawDt() {
  px('#1f1633', 0, 0, W, H); for (let y = 26; y < H; y += 24) px('#221839', 0, y, W, 12); px('#1a1326', 0, 0, W, 25); px('#4a3860', 0, 25, W, 1);
  for (const [c, i] of dtCols()) { g.save(); g.translate(dtX(i), 0); c[0](); g.restore(); }
  if (dt.lost && S.time % 1 < 0.7) text('EL NAVEGADOR NO DEJÓ GUARDAR', W / 2, 27, 1, CORAL, 'c');
}
function dtButtons() {
  const list = dtCols().flatMap(([c, i]) => c[1]().map(b => ({ ...b, x: b.x + dtX(i) })));
  if (!dtWide() && DT[S.mode].length > 1) list.push({ x: dtX(0) + 112, y: 4, w: 54, h: 17, label: DT[S.mode][1 - dt.col][2], col: LILAC, size: 1, act: () => { dt.col = 1 - dt.col; dt.sel = -1; } });
  return list;
}

