'use strict';
/* Modo DIRECTOR TÉCNICO, parte 10: los rivales. Estudian tus últimos partidos, preparan un plan, rotan si tienen algo importante cerca
   y cambian la táctica durante el juego. No tienen ventajas ocultas: calculan con las mismas fórmulas del partido (chances, en dt.js).
   También se anota por qué ganó o perdió cada club, que es lo que muestra el informe. */

const FOE = {
  think: [75, 135, 174, 210, 240], // jugadas en las que el rival revisa su plan (minutos 25, 45, 58, 70 y 80)
  doubt: 0.03, habit: 0.035, keep: 0.012, // cuánto se equivoca, cuánto pesa su costumbre y cuánto le cuesta cambiar en pleno partido
  memory: [5, 4, 3, 2, 1],         // peso de tus últimos partidos, del más nuevo al más viejo
  rest: 3, drop: 6,                // titulares que guarda y nota que acepta perder en cada puesto
};
const HOWS = ['JUGADA', 'PASE LARGO', 'CONTRA'], ALL_TACS = [...Array(27).keys()].map(i => [Math.floor(i / 9), Math.floor(i / 3) % 3, i % 3]);

// ---------- Cálculo: goles esperados por jugada ----------
function goalRates(la, ta, lb, tb, home, left) { // sigue la pelota por las zonas, sin azar, hasta que se estabiliza
  const L = [la, lb], T = [ta, tb], w = T.map(t => 1 - 0.0014 * SIM.drain * [0.82, 1, 1.32][t[1]] * left / 2), st = []; // w: cansancio medio de lo que queda
  for (let s = 0; s < 2; s++) for (let z = 0; z < 3; z++) for (let k = 0; k < 2; k++) {
    const o = 1 - s, A = L[s], B = L[o], diff = [A.d * w[s] - B.a * w[o], A.m * w[s] - B.m * w[o], A.a * w[s] - B.d * w[o]][z] + (s ? -home : home);
    const [a, l, long] = chances(z, !!k, diff, T[s], T[o]), far = long ? 0.3 : 0, adv = clamp(a, 0, 1), lose = clamp(l, 0, 1 - adv);
    st.push({ far, long: clamp(long, 0, 1), adv, lose, goal: z === 2 ? clamp(0.147 * (1 + (A.a * w[s] - B.gk * w[o]) * 0.022), 0.01, 0.75) : 0 });
  }
  let p = Array(12).fill(0), out = [0, 0]; p[2] = p[8] = 0.5;
  for (let n = 0; n < 22; n++) {
    const q = Array(12).fill(0); out = [0, 0];
    for (let i = 0; i < 12; i++) {
      const s = i < 6 ? 0 : 1, z = (i % 6) >> 1, k = i & 1, me = s * 6, op = 6 - me, e = st[i], v = p[i], near = v * (1 - e.far), miss = v * e.far * (1 - e.long) + near * e.lose;
      q[me + 4 + k] += v * e.far * e.long; q[op + Math.min(2 - z, 1) * 2 + 1] += miss; q[me + z * 2] += near * (1 - e.adv - e.lose);
      if (z < 2) q[me + (z + 1) * 2 + k] += near * e.adv; else { const g = near * e.adv * e.goal; out[s] += g; q[op + 2] += g; q[op] += near * e.adv - g; }
    }
    p = q;
  }
  return out;
}
function pointsFor(ra, rb, left, lead, cup) { // de 0 a 1: qué tan buen resultado espera, según el marcador y lo que falta
  const pois = r => { const l = r * left, a = [Math.exp(-l)]; for (let i = 1; i < 7; i++) a.push(a[i - 1] * l / i); return a; }, A = pois(ra), B = pois(rb); let win = 0, draw = 0;
  A.forEach((a, i) => B.forEach((b, j) => { const d = lead + i - j; if (d > 0) win += a * b; else if (!d) draw += a * b; })); return win + draw * (cup ? 0.5 : 1 / 3);
}
// Mejor táctica contra lo que espera: foes = [{ l: líneas, tac, w: peso }]
function bestTac(l, foes, o) {
  let best = null; const sum = foes.reduce((a, f) => a + f.w, 0);
  for (const tac of ALL_TACS) {
    let v = (o.bonus ? o.bonus(tac) : 0) + rand(-1, 1) * FOE.doubt;
    for (const f of foes) { const [a, b] = goalRates(l, tac, f.l, f.tac, o.home, o.left); v += pointsFor(a, b, o.left, o.lead, o.cup) * f.w / sum; }
    if (!best || v > best.v) best = { v, tac };
  }
  return best;
}
const sideLines = (c, form, xi = bestXI(c, form)) => linesOf({ form, xi: xi.map(id => id === null ? null : byId(c, id)) });
const sameTac = (a, b) => a.every((v, k) => v === b[k]), tacText = t => TACTICS.map(([, o], k) => o[t[k]]).join(', ');

// ---------- Antes del partido ----------
function myHabits(g) { // tus últimos planes, con más peso los recientes
  const past = g.coach.past || []; return past.length ? past.map((p, i) => ({ ...p, w: FOE.memory[i] || 1 })) : [{ form: '4-4-2', tac: [1, 1, 0], w: 1 }];
}
function cupSoon(g, i) { const c = g.cup; return !!c && c.stage < 4 && c.when[c.stage] === g.round + 1 && c.ties[c.stage].some(t => t.h === i || t.a === i); } // tras esta fecha juega copa
function bigGame(g, i, round) { // cruce entre dos de los tres primeros, ya avanzada la liga
  const f = round >= 6 && g.fix[round] && g.fix[round].find(q => q.includes(i)); if (!f) return false; const top = table(g).slice(0, 3).map(q => q.i); return f.every(k => top.includes(k));
}
const whyRest = (g, i) => cupDue(g) || bigGame(g, i, g.round) ? '' : cupSoon(g, i) ? 'LA COPA' : bigGame(g, i, g.round + 1) ? 'UN PARTIDO GRANDE' : '';
function rotate(c, form, xi, many) { // cambia titulares cansados, y algunos más si se guarda para otro partido; devuelve los que descansan
  const pos = formPos(form), out = []; const order = xi.map((id, i) => ({ i, p: id === null ? null : byId(c, id) })).filter(q => q.i && q.p).sort((a, b) => (b.p.q - b.p.en) - (a.p.q - a.p.en));
  for (const { i, p } of order) {
    const tired = p.en < 70; if (!tired && out.length >= many) continue;
    const sub = c.sq.filter(q => canPlay(q) && !xi.includes(q.id) && q.en > p.en - 5).sort((a, b) => value(b, pos[i]) - value(a, pos[i]))[0]; if (!sub || value(p, pos[i]) - value(sub, pos[i]) > (many ? FOE.drop : 3)) continue;
    xi[i] = sub.id; if (!tired || many) out.push(p.name);
  }
  return out;
}
function prepare(g, m) { // los clubes que no diriges arman su partido
  const ids = [m.h, m.a], cup = cupDue(g); m.you = ids.indexOf(g.me);
  ids.forEach((i, s) => {
    if (i === g.me) return; const c = g.clubs[i], T = m.t[s], rival = g.clubs[ids[1 - s]], vsYou = ids[1 - s] === g.me, style = c.tac[2], home = (s ? -1 : 1) * SIM.home, o = { home, left: SIM.ticks, lead: 0, cup };
    const foes = vsYou ? myHabits(g).map(p => ({ tac: p.tac, w: p.w, l: sideLines(rival, p.form) })) : [{ tac: [1, 1, rival.tac[2]], w: 1, l: sideLines(rival, rival.form, rival.xi) }];
    let form = c.form; if (vsYou) { // contra ti también elige la formación
      let best = null; const sum = foes.reduce((a, f) => a + f.w, 0); for (const f of FORM_NAMES) { const l = sideLines(c, f); let v = (f === c.form ? FOE.habit / 2 : 0) + rand(-1, 1) * FOE.doubt; for (const e of foes) { const [a, b] = goalRates(l, [1, 1, style], e.l, e.tac, home, o.left); v += pointsFor(a, b, o.left, 0, cup) * e.w / sum; } if (!best || v > best.v) best = { v, f }; } form = best.f;
    }
    const xi = bestXI(c, form), why = whyRest(g, i), rested = rotate(c, form, xi, why ? FOE.rest : 0); T.rest = why && rested.length ? { why, n: rested.length } : null;
    const plan = bestTac(sideLines(c, form, xi), foes, { ...o, bonus: t => t[2] === style ? FOE.habit : 0 }); Object.assign(T, { ai: true, form, tac: [...plan.tac], xi: xi.map(id => id === null ? null : byId(c, id)) });
    if (vsYou) m.hello = T.rest ? c.name + ' GUARDA ' + T.rest.n + ' PARA ' + T.rest.why : (g.coach.past || []).length > 1 ? 'TE ESTUDIARON: ' + form + ', ' + tacText(T.tac) : 'SALEN ' + form + ', ' + tacText(T.tac);
  });
  m.t.forEach(T => { T.form0 = T.form; T.tac0 = [...T.tac]; });
}

// ---------- Durante el partido ----------
function think(m, s) { // el rival revisa su plan según el marcador y lo que estás haciendo
  const T = m.t[s], B = m.t[1 - s], left = SIM.ticks - m.tick; if (left < 10 || (m.you < 0 && ![135, 210].includes(m.tick - m.tick % 15))) return;
  const plan = bestTac(linesOf(T), [{ tac: B.tac, w: 1, l: linesOf(B) }], { home: (s ? -1 : 1) * SIM.home * homeEdge(m), left, lead: T.goals - B.goals, cup: !!m.cup, bonus: t => t.reduce((a, v, k) => a + (v === T.tac[k] ? FOE.keep / 3 : 0), 0) });
  if (sameTac(plan.tac, T.tac)) return; const news = plan.tac.map((v, k) => v === T.tac[k] ? '' : [['SE CIERRA', 'SE EQUILIBRA', 'SE LANZA AL ATAQUE'], ['BAJA LA PRESIÓN', 'REGULA LA PRESIÓN', 'PRESIONA ARRIBA'], ['PASA AL TOQUE', 'PASA AL PASE LARGO', 'PASA A LA CONTRA']][k][v]).filter(Boolean);
  T.tac = [...plan.tac]; m.dirty = true; log(m, 'plan', s, null, { txt: 'EL RIVAL ' + news.slice(0, 2).join(' Y ') });
}

// ---------- Después: qué pasó y por qué ----------
function whyReport(g, m, s) {
  const T = m.t[s], B = m.t[1 - s], o = 1 - s, gf = T.goals, ga = B.goals, res = gf > ga ? 1 : gf < ga ? -1 : 0, goals = m.ev.filter(e => e.k === 'goal'), by = (q, k) => goals.filter(e => e.s === q && e.how === k).length;
  const list = [], say = (good, v, t) => list.push({ good, v, t }), L = T.l0 || linesOf(T), R = B.l0 || linesOf(B), n1 = (n, one, many) => n === 1 ? one : n + ' ' + many, all = Math.max(1, T.poss + B.poss), pos = Math.round(100 * T.poss / all), tired = q => { const on = q.xi.filter(Boolean); return on.reduce((a, p) => a + p.en, 0) / Math.max(1, on.length); };
  const late = q => goals.filter(e => e.s === q && e.min >= 70).length, red = q => m.ev.find(e => e.k === 'red' && e.s === q);
  if (by(o, 2)) say(false, 1 + by(o, 2) * 1.3, 'PERDIÓ LA PELOTA Y LE HICIERON ' + n1(by(o, 2), 'UNO', 'GOLES') + ' DE CONTRA'); if (by(s, 2)) say(true, 1 + by(s, 2) * 1.3, 'ROBÓ Y METIÓ ' + n1(by(s, 2), 'UNO', 'GOLES') + ' DE CONTRA');
  if (by(o, 1)) say(false, 1.2 + by(o, 1) * 1.3, 'LE HICIERON ' + n1(by(o, 1), 'UNO', 'GOLES') + ' CON PASES LARGOS'); if (by(s, 1)) say(true, 1.2 + by(s, 1) * 1.3, 'METIÓ ' + n1(by(s, 1), 'UNO', 'GOLES') + ' CON PASES LARGOS');
  for (const [d, good, bad] of [[L.m - R.m, 'GANÓ EL MEDIO CAMPO', 'PERDIÓ EL MEDIO CAMPO'], [L.a - R.d, 'SU ATAQUE SUPERÓ A LA DEFENSA', 'NO PUDO CON LA DEFENSA RIVAL'], [L.d - R.a, 'SU DEFENSA ANULÓ AL ATAQUE', 'SU DEFENSA SUFRIÓ AL ATAQUE RIVAL']]) if (Math.abs(d) >= 3 && !(good.includes('ATAQUE SUP') && d > 0 && !gf) && !(bad.includes('NO PUDO') && d < 0 && gf > 1) && !(good.includes('ANULÓ') && d > 0 && ga > 1) && !(bad.includes('SUFRIÓ') && d < 0 && !ga)) say(d > 0, 0.6 + Math.abs(d) * 0.28, d > 0 ? good : bad);
  if (B.on - gf >= 0 && T.on - gf >= 5) say(false, 1 + (T.on - gf) * 0.3, 'EL ARQUERO RIVAL LE TAPÓ ' + (T.on - gf)); if (B.on - ga >= 5) say(true, 1 + (B.on - ga) * 0.3, 'SU ARQUERO TAPÓ ' + (B.on - ga));
  if (T.shots >= 10 && gf * 10 <= T.shots) say(false, 2 + T.shots * 0.08, 'REMATÓ ' + T.shots + ' VECES' + (gf ? ' Y METIÓ ' + gf : ' SIN GOL')); if (gf >= 2 && T.shots <= gf * 4) say(true, 2.2, 'FUE EFECTIVO: ' + gf + ' GOLES EN ' + T.shots + ' TIROS');
  if (red(s)) say(false, 1.5 + (90 - red(s).min) / 25, 'JUGÓ CON UNO MENOS DESDE EL ' + red(s).min + "'"); if (red(o)) say(true, 1.5 + (90 - red(o).min) / 25, 'EL RIVAL SE QUEDÓ CON UNO MENOS');
  if (tired(T) < 69 && late(o)) say(false, 1.6 + late(o), 'TERMINÓ CANSADO Y LO PAGÓ AL FINAL'); else if (late(s) && tired(T) > tired(B) + 4) say(true, 1.4 + late(s), 'LLEGÓ MÁS ENTERO AL FINAL'); if (T.rest) say(false, 2.6, 'GUARDÓ ' + T.rest.n + ' TITULARES PARA ' + T.rest.why); if (pos >= 57) say(true, 1.2 + (pos - 57) * 0.12, 'TUVO MÁS LA PELOTA: ' + pos + '%');
  list.sort((a, b) => b.v - a.v); const main = list.filter(q => res ? q.good === (res > 0) : true).slice(0, res ? 2 : 3), other = res ? list.filter(q => q.good !== (res > 0)).slice(0, 3 - main.length) : [], why = [...main, ...other].map(q => [q.good ? 1 : 0, q.t]); // primero lo que decidió el resultado
  if (!main.length) why.unshift([res > 0 ? 1 : 0, res ? 'PARTIDO PAREJO: LO DEFINIÓ UN DETALLE' : 'PARTIDO CERRADO Y SIN DUEÑO']);
  return { season: g.season, round: g.round, cup: m.cup || 0, pens: m.pens ? [m.pens.n[s], m.pens.n[o]] : null, home: s === 0, foe: g.clubs[s ? m.h : m.a].name, gf, ga, sh: [T.shots, B.shots], pos, form: T.form0 || T.form, tac: T.tac0 || [...T.tac], why: why.slice(0, 3) };
}
const newTally = () => ({ f: [0, 0, 0], a: [0, 0, 0], s: [0, 0, 0] }); // goles a favor y en contra según cómo llegaron, y estilos usados
const usual = c => { const n = c.tally ? c.tally.s.map((v, k) => v + (k === c.tac[2] ? 0.5 : 0)) : [0, 0, 0].map((_, k) => +(k === c.tac[2])); return n.indexOf(Math.max(...n)); }; // el estilo que más usó este año
function filed(g, m) { // archiva el partido de los dos clubes, y tu plan para los que te estudian
  [m.h, m.a].forEach((i, s) => {
    const c = g.clubs[i], y = c.tally = c.tally || newTally(), st = m.t[s].use[2]; y.s[st.indexOf(Math.max(...st))]++; c.last = whyReport(g, m, s); for (const e of m.ev) if (e.k === 'goal') y[e.s === s ? 'f' : 'a'][e.how || 0]++;
    if (i === g.me && g.coach) { const T = m.t[s], most = T.use.map(u => u.indexOf(Math.max(...u))); g.coach.past = [{ form: T.form0 || T.form, tac: most }, ...(g.coach.past || [])].slice(0, FOE.memory.length); }
  });
}
function rivalFix(g) { // carreras de antes, o con datos raros
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite), tac = t => nums(t, 3) && t.every(v => [0, 1, 2].includes(v)), c = g.coach;
  if (!Array.isArray(c.past) || !c.past.every(p => p && FORMS[p.form] && tac(p.tac))) c.past = [];
  for (const k of g.clubs) { const l = k.last; if (!k.tally || !nums(k.tally.f, 3) || !nums(k.tally.a, 3) || !nums(k.tally.s, 3)) k.tally = newTally(); if (l && !(typeof l.foe === 'string' && FORMS[l.form] && tac(l.tac) && nums(l.sh, 2) && [l.gf, l.ga, l.pos, l.round, l.season].every(Number.isFinite) && Array.isArray(l.why) && l.why.every(w => Array.isArray(w) && typeof w[1] === 'string'))) delete k.last; }
}

// ---------- Pantalla: informe del rival (a la derecha, tu pizarra para responderle) ----------
function openSpy() { dt.spy = scout(dt.g); dtGo('dtspy'); }
function scout(g) { // todo lo que se sabe del próximo rival; no revela el plan que está preparando
  const tie = cupTie(g), f = tie ? [tie.h, tie.a] : myFixture(g), i = f[0] === g.me ? f[1] : f[0], c = g.clubs[i], good = [], bad = [], notes = [], lines = g.clubs.map(k => sideLines(k, k.form)), l = lines[i], avg = k => lines.reduce((a, q) => a + q[k], 0) / lines.length;
  const part = [['a', 'SU ATAQUE'], ['m', 'SU MEDIO CAMPO'], ['d', 'SU DEFENSA'], ['gk', 'SU ARQUERO']].map(([k, t]) => ({ t, v: l[k] - avg(k), n: Math.round(l[k]) })).sort((a, b) => b.v - a.v), y = c.tally || newTally(), sum = a => a.reduce((p, q) => p + q, 0), league = k => { const all = g.clubs.map(q => q.tally || newTally()), n = all.reduce((p, q) => p + sum(q.a), 0); return n ? all.reduce((p, q) => p + q.a[k], 0) / n : 0; };
  good.push(part[0].t + ' (' + part[0].n + ')' + (part[0].v > 1 ? ': DE LO MEJOR DE LA LIGA' : ': SU MEJOR LÍNEA')); bad.push(part[3].t + ' (' + part[3].n + '): ' + (part[3].v < -1 ? 'FLOJO PARA ESTA LIGA' : 'SU LÍNEA MÁS FLOJA'));
  for (const k of [2, 1]) { // goles de contra y con pases largos, comparados con lo normal de la liga
    const inn = sum(y.a), out = sum(y.f), base = league(k); if (y.a[k] >= 2 && inn >= 5 && y.a[k] / inn > base * 1.25) bad.push(y.a[k] + ' DE LOS ' + inn + ' GOLES QUE RECIBIÓ FUERON ' + (k === 2 ? 'DE CONTRA' : 'CON PASES LARGOS')); if (y.f[k] >= 2 && out >= 5 && y.f[k] / out > base * 1.25) good.push('METIÓ ' + y.f[k] + ' DE SUS ' + out + ' GOLES ' + (k === 2 ? 'DE CONTRA' : 'CON PASES LARGOS'));
  }
  bad.push(['SUELE TOCAR DESDE ATRÁS: LA PRESIÓN ALTA LE ROBA', 'SUELE JUGAR LARGO: LA PRESIÓN BAJA LO FRENA', 'SUELE ESPERAR TU ERROR: NO TE LANCES'][usual(c)]);
  const why = whyRest(g, i), xi = bestXI(c, c.form).map(id => id === null ? null : byId(c, id)).filter(Boolean), worn = xi.filter(p => p.en < 80).length, out = c.sq.filter(p => !canPlay(p) && p.q >= clubMedia(c)).map(p => p.name), past = g.coach.past || [];
  if (why) notes.push([MINT, 'PUEDE GUARDAR TITULARES: TIENE ' + why + ' DESPUÉS']); if (out.length) notes.push([MINT, (out.length > 1 ? 'NO JUEGAN: ' : 'NO JUEGA: ') + out.slice(0, 3).join(', ')]); if (worn >= 4) notes.push([MINT, worn + ' DE SUS TITULARES LLEGAN CANSADOS']);
  if (past.length) { const n = past.findIndex(p => p.form !== past[0].form || !sameTac(p.tac, past[0].tac)), rep = n < 0 ? past.length : n; notes.push(rep > 1 ? [CORAL, 'REPETISTE ' + past[0].form + ', ' + tacText(past[0].tac) + ' EN ' + rep + ' PARTIDOS: SE LO ESPERA'] : [SOFT, 'VIENES CAMBIANDO DE PLAN: LE CUESTA PREPARARSE']); }
  return { i, home: f[0] === g.me, l, good: good.slice(0, 2), bad: bad.slice(0, 3), notes };
}
function drawSpy() {
  const g = dt.g, s = dt.spy, c = g.clubs[s.i], t = table(g), at = t.findIndex(q => q.i === s.i), l = c.last, end = H - 28; T2('INFORME', 6, 8, GOLD); shieldAt(s.i, 6, 29, 18); fit(c.name, 30, 29, 120); T1('SUELE JUGAR ' + c.form + (g.round ? '. VA ' + (at + 1) : ''), 30, 42, SOFT);
  t[at].form.slice(-5).forEach((w, i, a) => { const x = 210 - (a.length - i) * 10; px(FORM_COL[w], x, 30, 9, 9); T1(w, x + 4.5, 32, CREAM, 'c'); });
  let y = 52; const put = (txt, x, max, col) => { for (const q of wrapText(txt, 1, max)) { if (y <= end - 7) T1(q, x, y, col); y += 8; } };
  if (l) {
    const d = l.gf - l.ga || (l.pens ? l.pens[0] - l.pens[1] : 0), why = l.why.map(([ok, w]) => ({ ok, q: wrapText(w, 1, 186) })), h = 53 + why.reduce((a, w) => a + w.q.length * 8, 0); card(6, y, 204, h); T1('ÚLTIMO PARTIDO: ' + (l.season !== g.season ? 'TEMPORADA ' + l.season : l.cup ? 'COPA' : 'FECHA ' + (l.round + 1)), 12, y + 5, GOLD); T1(l.cup === 4 ? 'NEUTRAL' : l.home ? 'EN SU CASA' : 'DE VISITA', 204, y + 5, SOFT, 'r');
    T1((d > 0 ? 'GANÓ ' : d < 0 ? 'PERDIÓ ' : 'EMPATÓ ') + l.gf + '-' + l.ga + (l.pens ? ' (' + l.pens.join('-') + ')' : '') + ' CON ' + l.foe, 12, y + 14, d > 0 ? CORAL : d < 0 ? MINT : CREAM); T1(l.form + ', ' + tacText(l.tac), 12, y + 23, TEAL); T1('TIROS ' + l.sh.join('-') + ', PELOTA ' + l.pos + '%', 12, y + 32, SOFT); T1('POR QUÉ ' + (d > 0 ? 'GANÓ' : d < 0 ? 'PERDIÓ' : 'EMPATÓ'), 12, y + 41, GOLD); y += 50;
    for (const w of why) for (let k = 0; k < w.q.length; k++) { if (!k) T1(w.ok ? '+' : '-', 12, y, w.ok ? CORAL : MINT); T1(w.q[k], 19, y); y += 8; } y += 7;
  } else { card(6, y, 204, 16); T1('TODAVÍA NO JUGÓ: ES UNA INCÓGNITA', 12, y + 5, SOFT); y += 20; }
  const L = linesOf(makeSide(myClub())); [['TU ATAQUE', L.a, 'SU DEFENSA', s.l.d], ['TU MEDIO', L.m, 'SU MEDIO', s.l.m], ['TU DEFENSA', L.d, 'SU ATAQUE', s.l.a]].forEach(([a, v, b, w]) => { const k = Math.round(v) - Math.round(w), col = k > 1 ? MINT : k < -1 ? CORAL : GOLD; T1(a, 8, y, SOFT); T1(Math.round(v), 86, y, col, 'r'); T1(k > 0 ? 'GANAS' : k < 0 ? 'PIERDES' : 'IGUAL', 108, y, col, 'c'); T1(Math.round(w), 130, y); T1(b, 208, y, SOFT, 'r'); y += 9; }); y += 3;
  T1('FUERTE EN', 6, y, CORAL); y += 9; s.good.forEach(q => put(q, 10, 198, CREAM)); y += 2; T1('DÉBIL EN', 6, y, MINT); y += 9; s.bad.forEach(q => put(q, 10, 198, CREAM)); y += 3; s.notes.forEach(([col, q]) => put(q, 6, 202, col));
}
const spyButtons = () => [{ x: 6, y: H - 24, w: 100, h: 20, label: 'OFICINA', col: DIM, size: 2, act: () => dtGo('dthub') }, { x: 110, y: H - 24, w: 100, h: 20, label: 'JUGAR', col: GOLD, size: 2, act: () => { startDtMatch(); if (dt.note && S.mode === 'dtspy') { const n = dt.note; dtGo('dthub'); dt.note = n; } } }];
