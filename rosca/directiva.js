'use strict';
/* Modo DIRECTOR TÉCNICO, parte 8: la directiva. Su confianza (0 a 100) sube o baja con cada partido, tu puesto y las deudas.
   Si cae mucho hay un ultimátum: sumar puntos en pocas fechas. Si fallas, te despiden (g.fired) y eliges entre los clubes que te llaman. */

const BOARD = {
  start: 60, win: 4, draw: -0.5, loss: -3.5, place: 0.7, debt: -2, // confianza al llegar y lo que mueve cada cosa
  cupWin: 3, cupOut: -2, cup: 15, ok: 18, fail: -14, champ: 15,    // copa y fin de temporada
  doubt: 30, last: 14, back: 34, grace: 6,                         // desde cuándo duda, desde cuándo hay ultimátum, con cuánto quedas si lo cumples y partidos de gracia
  need: 4, days: 3, fame: 2,                                       // puntos y fechas del ultimátum, y prestigio que pierdes
};
function boardInit(g) { Object.assign(g.coach, { trust: BOARD.start, here: 0, ult: null }); }
function boardFix(g) { // carreras de antes, o con datos raros
  const c = g.coach, u = c.ult, f = g.fired; if (!Number.isFinite(c.trust) || !Number.isFinite(c.here) || (u && ![u.left, u.pts].every(Number.isFinite))) boardInit(g);
  if (f && (typeof f.club !== 'string' || typeof f.why !== 'string' || !g.jobs.length)) delete g.fired;
}
function trustMove(g, d) { const c = g.coach; c.trust = clamp(c.trust + d, 0, 100); }
function boardRound(g) { // tras cada fecha de liga; devuelve las noticias
  const c = g.coach, l = g.last; if (!l || g.fired) return []; const me = l.h === g.me ? 0 : 1, d = l.score[me] - l.score[1 - me], place = placeOf(g, g.me), was = c.trust; c.here++;
  trustMove(g, (d > 0 ? BOARD.win : d < 0 ? BOARD.loss : BOARD.draw) + (g.round > 3 ? clamp((g.goal - place) * BOARD.place, -2.5, 2) : 0) + (g.mk.cash[g.me] < 0 ? BOARD.debt : 0));
  if (c.ult) {
    c.ult.pts += d > 0 ? 3 : d === 0 ? 1 : 0; c.ult.left--; if (c.ult.pts >= BOARD.need) { c.ult = null; c.trust = Math.max(c.trust, BOARD.back); return ['CUMPLISTE EL ULTIMÁTUM: LA DIRECTIVA TE DA AIRE']; }
    if (c.ult.left <= 0 || c.ult.pts + c.ult.left * 3 < BOARD.need) { if (!seasonOver(g)) return fire(g, 'NO CUMPLISTE EL ULTIMÁTUM'); c.trust = 0; } return [];
  }
  if (c.trust <= BOARD.last && c.here >= BOARD.grace && g.fix.length - g.round >= BOARD.days) { c.ult = { left: BOARD.days, pts: 0 }; return ['ULTIMÁTUM: SUMA ' + BOARD.need + ' PUNTOS EN ' + BOARD.days + ' FECHAS O TE VAS']; }
  return c.trust < BOARD.doubt && was >= BOARD.doubt ? ['LA DIRECTIVA EMPIEZA A DUDAR DE TI'] : [];
}
const boardCup = (g, l) => trustMove(g, l.win ? l.stage === 3 ? BOARD.cup : BOARD.cupWin : l.stage === 3 ? BOARD.cupWin : BOARD.cupOut);
function boardYear(g, place, ok) { // al cerrar el año: cumplir da aire; fallar puede ser el final
  const c = g.coach; trustMove(g, (ok ? BOARD.ok : BOARD.fail) + (place === 1 ? BOARD.champ : 0)); c.ult = null; if (!ok && c.trust <= BOARD.last && c.here >= BOARD.grace) fire(g, 'NO CUMPLISTE EL OBJETIVO DEL AÑO', true);
}
function fire(g, why, yearEnd) {
  const name = myClubOf(g).name, place = placeOf(g, g.me), c = g.coach; g.fired = { club: name, why, place, here: c.here }; c.lv = Math.max(66, c.lv - BOARD.fame); c.ult = null;
  if (yearEnd) g.hist[g.hist.length - 1].fired = true; else g.hist.push({ season: g.season, place, champ: '', ok: false, club: name, fired: true }); g.jobs = rescueJobs(g, !yearEnd); return ['TE DESPIDIERON DE ' + name];
}
function rescueJobs(g, mid) { // siempre hay tres clubes dispuestos, casi todos más modestos; en plena liga, al menos uno es de tu liga
  const tab = table(g), c = g.coach, all = jobPool(g), fit2 = t => Math.abs(t.level - (c.lv - 1.5)) + Math.max(0, t.level - c.lv) * 3 + (mid && t.lg === g.lg && tab.findIndex(q => q.c.name === t.name) < tab.length / 2 ? 6 : 0) + rand(0, 2.5), best = list => list.map(t => ({ t, v: fit2(t) })).sort((a, b) => a.v - b.v).map(q => q.t);
  const near = best(all.filter(t => t.lg === g.lg)), out = near.slice(0, mid ? 2 : 1); for (const t of best(all)) if (out.length < 3 && !out.includes(t)) out.push(t); return out.map(({ name, lg }) => ({ name, lg }));
}
const trustText = v => v >= 75 ? 'TE ADORAN' : v >= 50 ? 'CONFORMES' : v >= BOARD.doubt ? 'ATENTOS' : v > BOARD.last ? 'DUDAN DE TI' : 'AL BORDE';

// ---------- Pantallas ----------
const trustCol = v => v >= 50 ? MINT : v >= BOARD.doubt ? GOLD : CORAL;
function trustBar(x, y, w) { const v = dt.g.coach.trust; px(INK, x, y, w, 5); px(trustCol(v), x + 1, y + 1, Math.round((w - 2) * v / 100), 3); }
const ultText = u => 'ULTIMÁTUM: ' + (BOARD.need - u.pts) + (BOARD.need - u.pts === 1 ? ' PUNTO' : ' PUNTOS') + ' EN ' + u.left + (u.left === 1 ? ' FECHA' : ' FECHAS') + ' O TE VAS';
function drawFired() {
  const g = dt.g, f = g.fired; T2('DESPEDIDO', 6, 8, CORAL); px('#f1e8d2', 6, 30, 204, 44); T1('DIARIO LA ROSCA', 108, 34, '#6d6272', 'c'); px('#6d6272', 12, 41, 192, 1); T1(f.club + ' ECHA A SU DT', 108, 46, '#2a2233', 'c'); T1(f.why, 108, 55, '#2a2233', 'c'); T1('DEJÓ AL EQUIPO ' + f.place + '. TRAS ' + f.here + ' FECHAS DE LIGA', 108, 64, '#6d6272', 'c');
  T1('ESTOS CLUBES TE DAN OTRA OPORTUNIDAD', 108, 82, GOLD, 'c');
  g.jobs.slice(0, 3).forEach((j, i) => { const q = jobInfo(g, j), y = 92 + i * 57; card(6, y, 204, 52); px(LILAC, 6, y, 2, 52); drawFlag(q.team.flag, 192, y + 4, 14, 14); T1(j.name, 12, y + 5, LILAC); T1(q.league + '. MEDIA ' + q.media + (q.same ? '. CAJA ' + cashOf(q.cash) : ''), 12, y + 14); T1('PIDEN: ' + q.goal, 12, y + 23, SOFT); });
  T1('TU PRESTIGIO BAJÓ, PERO TU HISTORIA SIGUE', 108, 268, SOFT, 'c');
}
function firedButtons() {
  const g = dt.g, late = g.round > 0; return g.jobs.slice(0, 3).map((j, i) => { const key = 'dt' + j.name, same = j.lg === g.lg, hot = dt.ask === key; return { x: 10, y: 92 + i * 57 + 34, w: 196, h: 14, label: hot ? 'TOCA OTRA VEZ PARA FIRMAR' : late ? same ? 'TOMARLO YA, EN LA FECHA ' + (g.round + 1) : 'EMPEZAR AHÍ LA PRÓXIMA TEMPORADA' : 'FIRMAR', col: hot ? CORAL : GOLD, size: 1, act: () => { if (!hot) { dt.ask = key; return; } dt.g = takeJob(g, j); dtSave(); sfx.whistle(); dtGo('dthub'); } }; });
}
