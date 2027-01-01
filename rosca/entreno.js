'use strict';
/* Modo DIRECTOR TÉCNICO, parte 13: el entrenamiento de la semana. Se aplica al cerrar cada fecha de liga y dura hasta la siguiente.
   Da dos cosas: una ayuda para los próximos partidos (g.train.got) y mejora de a poco a los jugadores (p.tr, de 0 a 1; al llenarse, +1 de nota).
   A cambio cansa y, si es fuerte, puede lesionar. Además eliges a un jugador para trabajar aparte (g.train.star). */

const TRAIN = {
  grow: 0.05, star: 1.5,            // mejora por semana de un jugador de 24 a 28 y cuánto más rápido va el elegido
  age: a => a <= 20 ? 2 : a <= 23 ? 1.5 : a <= 28 ? 1 : a <= 31 ? 0.4 : 0.1,
  load: [0.6, 1, 1.5], tire: [0, 2, 7], hurt: [0, 0.01, 0.07], // SUAVE, NORMAL y FUERTE: efecto, físico que quita y riesgo de lesión por semana
  rest: 5,                          // físico que devuelve una semana de descanso
};
// who: cuánto mejora cada puesto; plus: puntos que suma a cada línea; fit: parte del cansancio que ahorra en el partido
const PLANS = [
  { name: 'FÍSICO', sub: 'SE CANSAN MENOS EN EL PARTIDO', col: '#7ef0a8', who: { POR: 0.5, DEF: 0.5, MED: 0.5, DEL: 0.5 }, fit: 0.2 },
  { name: 'ATAQUE', sub: 'MEJORAN DELANTEROS Y MEDIOS', col: '#ff5a4e', who: { POR: 0, DEF: 0.2, MED: 0.9, DEL: 1.3 }, plus: { a: 2.2 } },
  { name: 'DEFENSA', sub: 'MEJORAN ARQUEROS Y DEFENSAS', col: '#4fd1c5', who: { POR: 1.3, DEF: 1.3, MED: 0.3, DEL: 0 }, plus: { d: 2, gk: 1 } },
  { name: 'TÁCTICA', sub: 'TODO EL EQUIPO JUEGA MÁS JUNTO', col: '#ffc93c', who: { POR: 0.3, DEF: 0.3, MED: 0.3, DEL: 0.3 }, plus: { d: 1, m: 1.6, a: 1 } },
  { name: 'DESCANSO', sub: 'RECUPERAN FÍSICO, NADIE MEJORA', col: '#b98af0', who: null },
], LOADS = ['SUAVE', 'NORMAL', 'FUERTE'], RESTING = PLANS.length - 1;

const newTrain = () => ({ plan: 0, load: 1, star: 0, got: null });
function trainFix(g) { // carreras de antes, o con datos raros
  const t = g.train, ok = t && PLANS[t.plan] && LOADS[t.load] && Number.isFinite(t.star) && (!t.got || (PLANS[t.got.plan] && LOADS[t.got.load])); if (!ok) g.train = newTrain();
}
const growOf = (p, t) => !PLANS[t.plan].who || p.inj || p.leg ? 0 : TRAIN.grow * TRAIN.age(p.age) * PLANS[t.plan].who[p.pos] * TRAIN.load[t.load] * clamp((94 - p.q) / 14, 0.1, 1); // cuanto mejor es, más cuesta
const starGrow = (p, t) => p.id !== t.star ? growOf(p, t) : t.plan === RESTING || p.inj || p.leg ? 0 : TRAIN.grow * TRAIN.age(p.age) * TRAIN.star * TRAIN.load[t.load] * clamp((94 - p.q) / 14, 0.1, 1); // el elegido mejora entrene lo que entrene el equipo

function trainWeek(g) { // ya se recuperaron del partido; devuelve las noticias
  const t = g.train, c = myClubOf(g), news = [], rest = t.plan === RESTING;
  for (const p of c.sq) {
    p.en = Math.round(clamp(p.en + (rest ? TRAIN.rest : -TRAIN.tire[t.load]), 20, 100)); p.tr = (p.tr || 0) + starGrow(p, t);
    if (p.tr >= 1) { p.tr -= 1; if (p.q < 95) { p.q++; news.push(p.name + ' MEJORÓ ENTRENANDO: AHORA ES ' + p.q); } }
  }
  if (!rest && Math.random() < TRAIN.hurt[t.load]) { const fit = c.sq.filter(canPlay), p = fit.sort((a, b) => a.en - b.en)[between(0, Math.min(5, fit.length - 1))]; if (p) { p.inj = between(1, 3); news.unshift('SE LESIONÓ ENTRENANDO: ' + p.name); } } // suelen ser los más cansados
  t.got = { plan: t.plan, load: t.load }; return news;
}
function readyUp(g, m) { // lo entrenado llega al partido
  const q = g.train && g.train.got, s = [m.h, m.a].indexOf(g.me); if (!q || s < 0) return; const P = PLANS[q.plan], k = TRAIN.load[q.load];
  if (P.fit) m.t[s].fit = 1 - P.fit * k; if (P.plus) m.t[s].plus = Object.fromEntries(Object.entries(P.plus).map(([l, v]) => [l, v * k]));
}

// ---------- Pantalla: a la izquierda el plan de la semana, a la derecha el jugador elegido ----------
const teamFit = g => { const c = myClubOf(g), xi = c.xi.map(id => id === null ? null : byId(c, id)).filter(Boolean); return Math.round(xi.reduce((a, p) => a + p.en, 0) / Math.max(1, xi.length)); };
function drawTrain() {
  const g = dt.g, t = g.train, rest = t.plan === RESTING, en = teamFit(g), y = 212, star = byId(myClubOf(g), t.star), k = TRAIN.tire[t.load]; T2('ENTRENO', 6, 8, GOLD);
  PLANS.forEach((P, i) => { const on = i === t.plan, yy = 30 + i * 30; card(6, yy, 204, 26, on ? CARD2 : CARD); px(on ? P.col : DIM, 6, yy, on ? 4 : 2, 26); T2(P.name, 16, yy + 4, on ? P.col : SOFT); T1(P.sub, 16, yy + 18, on ? CREAM : DIM); if (on) T1('ELEGIDO', 204, yy + 7, P.col, 'r'); });
  card(6, y, 204, 62); T1('FÍSICO DE LOS TITULARES', 12, y + 5, SOFT); T1(en + '%', 204, y + 5, enCol(en), 'r'); px(INK, 12, y + 13, 192, 5); px(enCol(en), 13, y + 14, 190 * en / 100, 3);
  T1(rest ? 'RECUPERAN ' + TRAIN.rest + ' DE FÍSICO, PERO NADIE MEJORA' : k ? 'ESTA SEMANA LES QUITA ' + k + ' DE FÍSICO' : 'NO LOS CANSA, PERO MEJORAN MENOS', 12, y + 24, rest || !k ? MINT : k > 5 ? CORAL : CREAM);
  T1(rest || !t.load ? 'SIN RIESGO DE LESIÓN' : t.load === 2 ? 'RIESGO: ALGUIEN SE PUEDE LESIONAR' : 'RIESGO DE LESIÓN MUY BAJO', 12, y + 34, t.load === 2 && !rest ? CORAL : SOFT);
  T1('TRABAJO APARTE: ' + (star ? star.name + ' (' + star.pos + ' ' + star.q + ')' : 'NADIE'), 12, y + 46, star ? GOLD : DIM);
  if (H > 370) T1(t.got ? 'LA SEMANA PASADA: ' + PLANS[t.got.plan].name + (t.got.plan === RESTING ? '' : ' ' + LOADS[t.got.load]) : 'SE APLICA DESPUÉS DE CADA FECHA DE LIGA', 108, y + 72, TEAL, 'c');
}
function trainButtons() {
  const t = dt.g.train, set = (k, v) => () => { t[k] = v; dtSave(); }, rest = t.plan === RESTING;
  return [...PLANS.map((_, i) => ({ x: 6, y: 30 + i * 30, w: 204, h: 26, ghost: true, act: set('plan', i) })),
    ...LOADS.map((l, i) => ({ x: 6 + i * 69, y: 184, w: 66, h: 20, label: l, col: rest ? '#4c395b' : i === t.load ? [MINT, GOLD, CORAL][i] : DIM, size: 1, act: rest ? () => {} : set('load', i) })), shopBack()];
}
const starList = () => [...myClubOf(dt.g).sq].sort((a, b) => a.age - b.age || b.q - a.q), starH = () => Math.min(14, Math.floor((H - 82) / starList().length)); // los más jóvenes primero: son los que más mejoran
function drawStar() {
  const g = dt.g, t = g.train, h = starH(); T2('APARTE', 6, 8, GOLD); T1('ELIGE A UNO: MEJORA MUCHO MÁS RÁPIDO', 108, 29, SOFT, 'c'); T1('EDAD', 104, 40, SOFT, 'c'); T1('NOTA', 126, 40, SOFT, 'c'); T1('PRÓXIMA MEJORA', 208, 40, SOFT, 'r');
  starList().forEach((p, i) => { const y = 48 + i * h, ty = y + Math.floor((h - 6) / 2), on = p.id === t.star; px(on ? '#7a5f94' : i % 2 ? '#2b2040' : CARD, 4, y, 208, h - 1); T1(p.pos, 7, ty, on ? GOLD : DIM); T1(p.name, 26, ty, on ? GOLD : p.inj || p.leg ? DIM : CREAM); T1(p.age, 104, ty, p.age <= 20 ? MINT : SOFT, 'c'); T1(p.q, 126, ty, qCol(p.q), 'c'); if (p.leg || p.inj) T1(p.leg ? 'LEYENDA' : 'LESIONADO', 208, ty, DIM, 'r'); else { px(INK, 146, ty, 62, 5); px(starGrow(p, t) ? MINT : DIM, 147, ty + 1, 60 * clamp(p.tr || 0, 0, 1), 3); } });
}
function starButtons() {
  const t = dt.g.train, h = starH(); return [...starList().map((p, i) => ({ x: 4, y: 48 + i * h, w: 208, h, ghost: true, act: () => { if (p.leg) return; t.star = t.star === p.id ? 0 : p.id; dtSave(); } })), shopBack()];
}
