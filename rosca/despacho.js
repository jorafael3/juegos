'use strict';
/* Modo DIRECTOR TÉCNICO, parte 7: lo que llega a tu despacho. Leyendas que vuelven del retiro, jugadores que piden aumento,
   clubes que pujan por los tuyos y clubes que te quieren a ti. Tu carrera de DT vive en g.coach; las ofertas de trabajo, en g.jobs. */

const DESK = {
  legends: 2, legPrice: 0.9, legWage: 1.6, legTired: 1.5, // leyendas por ventana, precio, sueldo y cansancio
  ask: 0.14, wait: 3, sulk: 8, sour: 3,       // probabilidad de pedir aumento por fecha, fechas para responder, fechas de enojo y puntos que baja
  step: 1.15, leave: 0.4, rival: 0.2,         // puja: cuánto pides de más, si se cansan y si se mete otro club
};
const LEGENDS = 'PELEU DEL,D. MARADONU MED,J. CRUYFU DEL,Z. ZIDANU MED,R. NAZARIU DEL,RONALDIÑU MED,T. HENRU DEL,P. MALDINU DEF,F. BEKENBAUR DEF,R. CARLUS DEF,CAFÚO DEF,A. PIRLU MED,L. YASHINO POR,G. BUFONU POR,R. HIGUITU POR,C. VALDERRAMO MED,A. SPENSIR DEL,A. AGUINAGO MED,I. ZAMORANU DEL,M. KEMPIS DEL,H. SÁNCHIZ DEL,E. FRANCESCOLU MED,J. RIQUELMU MED,F. BARESU DEF'.split(',').map(s => { const k = s.lastIndexOf(' '); return { name: s.slice(0, k), pos: s.slice(k + 1) }; });

// ---------- Leyendas ----------
function callLegends(g, hi) { // sin club, por una sola temporada
  const busy = new Set([...g.clubs.flatMap(c => c.sq), ...g.mk.free].map(p => p.name));
  shuffle(LEGENDS.filter(l => !busy.has(l.name))).slice(0, DESK.legends).forEach((l, i) => { g.names[l.name] = 1; g.mk.free.push({ ...dtPlayer(g, l.name, 20 + i, l.pos, clamp(hi + rand(2, 6), 80, 94), between(36, 41)), leg: 1 }); });
}

// ---------- Pedidos de aumento ----------
function askRaise(g) { // tras cada fecha; a lo sumo un pedido a la vez. Devuelve las noticias
  const mk = g.mk, c = myClubOf(g), news = []; for (const p of c.sq) if (p.mad) p.mad--;
  if (mk.ask) { const p = byId(c, mk.ask.id); if (!p) mk.ask = null; else if (--mk.ask.left <= 0) { news.push(p.name + ' SE CANSÓ DE ESPERAR Y ESTÁ MOLESTO'); p.mad = DESK.sulk; mk.ask = null; } return news; }
  if (g.round < 3 || seasonOver(g) || Math.random() > DESK.ask) return news; const top = [...c.sq].sort((a, b) => b.q - a.q)[2].q;
  const list = c.sq.filter(p => c.xi.includes(p.id) && !p.leg && !p.mad && p.raised !== g.season && p.got !== windowId(g)).map(p => ({ p, why: p.goals >= 5 ? 'LLEVA ' + p.goals + ' GOLES' : p.grew ? 'MEJORÓ MUCHO ESTE AÑO' : p.q >= top ? 'ES FIGURA DEL EQUIPO' : '' })).filter(q => q.why); if (!list.length) return news;
  const { p, why } = pick(list); p.raised = g.season; mk.ask = { id: p.id, up: 1 + between(4, 8) * 0.05, left: DESK.wait, why }; news.push(p.name + ' PIDE AUMENTO: RESPONDE EN MENSAJES'); return news;
}
const wageWith = (p, k) => Math.max(1, Math.round(primeOf(p.q) * MK.wage * (p.w || 1) * k));
function answerRaise(g, how) { // 2: todo, 1: la mitad, 0: nada
  const a = g.mk.ask, p = a && byId(myClubOf(g), a.id); g.mk.ask = null; if (!p) return { ok: false, text: 'YA NO ESTÁ EN EL EQUIPO' };
  if (how === 2 || (how === 1 && Math.random() < 0.55)) { p.w = +((p.w || 1) * (how === 2 ? a.up : 1 + (a.up - 1) / 2)).toFixed(3); return { ok: true, text: p.name + ' FIRMÓ: ' + cashOf(wageOf(p)) + ' POR FECHA' }; }
  p.mad = DESK.sulk; return { ok: false, text: p.name + ' QUEDÓ MOLESTO: RENDIRÁ MENOS UN TIEMPO' };
}

// ---------- Puja por tus jugadores ----------
const nextPrice = o => roundK(o.sum * DESK.step);
function pushOffer(g, id) { // pides más: pueden subir, plantarse, irse, o aparecer otro interesado
  const mk = g.mk, o = mk.offers.find(q => q.id === id); if (!o) return { ok: false, text: 'LA OFERTA YA NO ESTÁ' }; if (o.final) return { ok: false, text: 'ES SU ÚLTIMA OFERTA' }; const sum = nextPrice(o), can = i => i < 0 || (mk.cash[i] >= sum && g.clubs[i].sq.length < MK.max);
  const others = g.clubs.map((_, i) => i).filter(i => i !== g.me && i !== o.from && can(i)); if (others.length && Math.random() < DESK.rival) { Object.assign(o, { from: pick(others), sum, max: Math.max(o.max || 0, sum * rand(1, 1.25)) }); return { ok: true, text: 'SE METE ' + g.clubs[o.from].name + ' Y OFRECE ' + cashOf(sum) }; }
  if (sum <= (o.max || o.sum) && can(o.from)) { o.sum = sum; return { ok: true, text: 'ACEPTAN SUBIR: AHORA OFRECEN ' + cashOf(sum) }; }
  if (Math.random() < DESK.leave) { mk.offers = mk.offers.filter(q => q !== o); return { ok: false, text: 'SE CANSARON Y RETIRARON LA OFERTA' }; } o.final = true; return { ok: false, text: 'NO SUBEN MÁS: ES SU ÚLTIMA OFERTA' };
}

// ---------- Tu carrera de DT ----------
function jobPool(g) { // todos los clubes que te pueden llamar, sin el tuyo y sin repetir: primero los de tu liga, después los de ligas nacionales
  const own = myClubOf(g).name, out = {}; CLUB_REGIONS.forEach((r, lg) => r.teams.forEach(t => { if (t.name !== own && (!out[t.name] || out[t.name].lg !== g.lg)) out[t.name] = { name: t.name, lg, level: t.level }; })); return Object.values(out);
}
const teamOf = j => CLUB_REGIONS[j.lg].teams.find(t => t.name === j.name);
function newCoach(g) { const name = myClubOf(g).name; g.coach = { lv: teamByName(name).level, pj: 0, g: 0, e: 0, p: 0, jobs: [{ name, from: g.hist.length ? g.hist[0].season : g.season }] }; g.jobs = []; boardInit(g); }
function coachOk(g) { const c = g.coach; return !!c && ['lv', 'pj', 'g', 'e', 'p'].every(k => Number.isFinite(c[k])) && Array.isArray(c.jobs) && c.jobs.length > 0 && c.jobs.every(j => typeof j.name === 'string' && Number.isFinite(j.from)) && Array.isArray(g.jobs) && g.jobs.every(j => CLUB_REGIONS[j.lg] && teamOf(j)); }
function coachGame(g, l) { if (!l) return; const me = l.h === g.me ? 0 : 1, d = l.score[me] - l.score[1 - me]; g.coach.pj++; g.coach[d > 0 ? 'g' : d < 0 ? 'p' : 'e']++; }
function coachYear(g, place, ok, cup) { // tu nombre sube o baja y, según eso, te llaman otros clubes
  g.mk.ask = null; const n = g.clubs.length, c = g.coach, own = teamByName(myClubOf(g).name).level, champ = place === 1; c.lv = clamp(c.lv + (ok ? 1.2 : -1.5) + (champ ? 1.8 : 0) + (cup ? 1.2 : 0) + clamp((g.goal - place) * 0.25, -1, 1), own - 5, own + 6);
  const list = jobPool(g).filter(t => t.level <= c.lv + 1 && t.level >= c.lv - 4), calls = ok ? champ || cup ? 3 : 2 : 1;
  const near = list.map(t => ({ t, v: Math.abs(t.level - c.lv) + rand(0, 3) + (t.lg === g.lg ? -0.5 : 0) })).sort((a, b) => a.v - b.v).slice(0, calls); g.jobs = near.map(({ t }) => ({ name: t.name, lg: t.lg }));
}
function midJob(g) { // a mitad de liga, si vas mejor de lo pedido, te puede llamar un club más grande de tu liga que va mal
  if (g.fired || g.round !== halfOf(g)) return []; const t = table(g), at = i => t.findIndex(q => q.i === i) + 1, own = teamByName(myClubOf(g).name).level; if (at(g.me) > g.goal || Math.random() > 0.5) return [];
  const list = g.clubs.map((c, i) => ({ c, i })).filter(q => q.i !== g.me && teamByName(q.c.name).level > own && teamByName(q.c.name).level <= g.coach.lv + 4 && at(q.i) > at(g.me)); if (!list.length) return [];
  const { c } = pick(list); g.jobs = [{ name: c.name, lg: g.lg }]; return [c.name + ' TE QUIERE COMO DT: MIRA MENSAJES'];
}
function jobInfo(g, j) { // lo que te ofrecen, sin decidir nada
  const team = teamOf(j), same = j.lg === g.lg, list = CLUB_REGIONS[j.lg].teams, i = same ? g.clubs.findIndex(c => c.name === j.name) : -1, n = list.length, rank = same ? [...g.clubs].sort((a, b) => clubMedia(b) - clubMedia(a)).findIndex(c => c.name === j.name) + 1 : [...list].sort((a, b) => b.level - a.level).indexOf(team) + 1;
  return { team, same, media: same ? clubMedia(g.clubs[i]) : team.level, cash: same ? moveCash(g, i) : 0, goal: goalText({ goal: goalOf(rank, n), clubs: list }), league: CLUB_REGIONS[j.lg].full };
}
const moveCash = (g, i) => Math.max(g.mk.cash[i], roundK(g.mk.ref[i] * MK.start * 0.6)); // la directiva nueva te asegura algo de caja
function takeJob(g, j) { // devuelve la carrera que sigue: la misma si no cambias de liga, o una liga nueva con tu historia
  const i = j.lg === g.lg ? g.clubs.findIndex(c => c.name === j.name) : -1; let w = g;
  if (i >= 0) {
    const old = myClubOf(g), mk = g.mk; for (const p of old.sq) { p.mad = 0; } g.me = i; mk.cash[i] = moveCash(g, i); Object.assign(mk, { offers: [], sale: [], no: [], cut: {}, ask: null, red: 0, req: 0, alt: 0, last: null, sum: newBook() }); setGoal(g); clubInit(g); g.last = null; repairXI(myClubOf(g));
    if (g.cup) { g.cup.last = null; g.cup.out = g.cup.ties.findIndex((t, k) => k < g.cup.stage && t.some(q => (q.h === i || q.a === i) && q.w !== i)); g.news = cupSkip(g); } else g.news = [];
  } else { w = newCareer(teamOf(j), j.lg); Object.assign(w, { season: g.season + (g.round > 0 ? 1 : 0), hist: g.hist, coach: g.coach }); } // si la liga ya iba en marcha, la nueva es la del año siguiente
  delete w.sum; delete w.fired; w.train = newTrain(); w.jobs = []; boardInit(w); w.coach.jobs.push({ name: j.name, from: w.season }); w.news = ['BIENVENIDO A ' + j.name + ', ' + coachName(g), ...w.news]; return w;
}
const deskCount = g => (g.mk.ask ? 1 : 0) + g.mk.offers.length + g.jobs.length;

// ---------- Pantalla: mensajes a la izquierda, tu perfil a la derecha ----------
function deskItems(g) { // cada mensaje: títulos y hasta tres respuestas
  const mk = g.mk, out = [], say = r => { dt.say = r; dt.ask = ''; if (r.ok) sfx.star(); dtSave(); };
  if (mk.ask) { const a = mk.ask, p = byId(myClubOf(g), a.id); if (p) out.push({ t: p.name + ' PIDE AUMENTO', a: a.why + '. NOTA ' + p.q + ', ' + p.age + ' AÑOS', b: 'DE ' + cashOf(wageOf(p)) + ' A ' + cashOf(wageWith(p, a.up)) + ' POR FECHA. ESPERA ' + a.left + (a.left === 1 ? ' FECHA' : ' FECHAS'), col: GOLD, flag: null, btn: [['QUE SE LO DEN', GOLD, () => say(backRaise(g, true))], ['QUE ESPERE', CORAL, () => say(backRaise(g, false))]] }); }
  for (const j of g.jobs) { const q = jobInfo(g, j), key = 'dt' + j.name; out.push({ t: j.name + ' TE QUIERE DE DT', a: q.league + '. MEDIA ' + q.media + (q.same ? '. CAJA ' + cashOf(q.cash) : ''), b: 'PIDEN: ' + q.goal, col: LILAC, flag: q.team.flag, btn: [[dt.ask === key ? '¿SEGURO? DEJAS TU CLUB' : 'ACEPTAR', dt.ask === key ? CORAL : GOLD, () => { if (dt.ask !== key) { dt.ask = key; return; } dt.g = takeJob(g, j); dtSave(); sfx.whistle(); dtGo('dthub'); }, 2], ['NO, GRACIAS', DIM, () => { g.jobs = g.jobs.filter(x => x !== j); say({ ok: false, text: 'SIGUES EN TU CLUB' }); }]] }); }
  for (const o of mk.offers) { const p = byId(myClubOf(g), o.id); if (!p) continue; out.push({ t: buyerName(g, o) + ' QUIERE A ' + p.name, a: 'OFRECE ' + cashOf(o.sum) + '. SI NO OPINAS, DECIDE LA DIRECTIVA', b: 'VALE ' + cashOf(priceOf(p)) + '. ' + p.pos + ' ' + p.q + ', ' + p.age + ' AÑOS' + (myClubOf(g).xi.includes(p.id) ? ', TITULAR' : ''), col: MINT, flag: o.from < 0 ? null : clubTeam(o.from).flag, btn: opinionButtons(g, o, say) }); }
  return out;
}
// Negociar en persona: lo hace el dueño, para el futuro modo CLUB
const offerButtons = (g, o, say) => [['ACEPTAR', GOLD, () => say(takeOffer(g, o.id))], ...(o.final ? [] : [['PEDIR ' + cashOf(nextPrice(o)), TEAL, () => say(pushOffer(g, o.id))]]), ['RECHAZAR', CORAL, () => { g.mk.offers = g.mk.offers.filter(q => q !== o); say({ ok: false, text: 'OFERTA RECHAZADA' }); }]];
const deskFit = () => Math.floor((H - 70) / 53), deskY = i => 40 + i * 53;
function drawDesk() {
  const g = dt.g, all = deskItems(g), n = deskFit(), s = dt.say; T2('MENSAJES', 6, 8, GOLD); T1(s ? s.text : all.length > n ? 'Y ' + (all.length - n) + ' MÁS ABAJO: RESPONDE ESTOS PRIMERO' : all.length ? '¿QUÉ LE DICES A LA DIRECTIVA?' : '', 108, 30, s ? s.ok ? MINT : CORAL : SOFT, 'c');
  if (!all.length) { T1('NO HAY MENSAJES POR AHORA', 108, 70, SOFT, 'c'); ['AQUÍ LLEGAN OFERTAS POR TUS JUGADORES,', 'PEDIDOS DE AUMENTO Y CLUBES QUE TE QUIEREN DE DT'].forEach((t, i) => T1(t, 108, 86 + i * 10, DIM, 'c')); }
  all.slice(0, n).forEach((m, i) => { const y = deskY(i); card(6, y, 204, 48); px(m.col, 6, y, 2, 48); if (m.flag) drawFlag(m.flag, 194, y + 4, 12, 12); T1(m.t, 12, y + 5, m.col); T1(m.a, 12, y + 14); T1(m.b, 12, y + 23, SOFT); });
}
function deskButtons() {
  const g = dt.g, list = deskItems(g).slice(0, deskFit()).flatMap((m, i) => { const sum = m.btn.reduce((a, b) => a + (b[3] || 1), 0), w = Math.floor(196 / sum); let x = 10; return m.btn.map(([label, col, act, k = 1]) => { const b = { x, y: deskY(i) + 32, w: w * k - 3, h: 13, label, col, size: 1, act }; x += w * k; return b; }); });
  list.push({ x: 6, y: H - 24, w: 204, h: 20, label: g.sum ? 'VOLVER' : 'OFICINA', col: GOLD, size: 2, act: () => dtGo(g.sum ? 'dtend' : 'dthub') }); return list;
}
function drawCoach() {
  const g = dt.g, c = g.coach, fame = clamp((c.lv - 66) / 24, 0.03, 1), won = k => g.hist.filter(k).length; T1('DT', 6, 6, SOFT); T1(coachName(g), 6, 14, GOLD); card(6, 32, 204, 58); T1('PRESTIGIO', 12, 38, GOLD); T1(fame < 0.25 ? 'DT DE BARRIO' : fame < 0.5 ? 'DT CONOCIDO' : fame < 0.75 ? 'DT RESPETADO' : 'DT DE ÉLITE', 204, 38, CREAM, 'r'); px(INK, 12, 47, 192, 6); px(GOLD, 13, 48, 190 * fame, 4);
  T1('DIRIGISTE ' + c.pj + ' PARTIDOS', 12, 60); T1(c.g + ' G  ' + c.e + ' E  ' + c.p + ' P', 204, 60, SOFT, 'r'); T1('LIGAS ' + won(h => h.place === 1 && h.champ) + '   COPAS ' + won(h => h.cup), 12, 72, GOLD); T1(c.pj ? Math.round(c.g / c.pj * 100) + '% GANADOS' : '', 204, 72, MINT, 'r'); if (!g.fired) { T1('CONFIANZA EN ' + myClubOf(g).name, 12, 82, SOFT); trustBar(144, 82, 60); }
  let y = 98; T1('TUS CLUBES', 6, y, GOLD); y += 10; c.jobs.slice(-5).forEach((j, i, a) => { const t = CLUBS.find(q => q.name === j.name); if (t) drawFlag(t.flag, 8, y, 9, 9); T1(j.name, 22, y + 2, i === a.length - 1 ? GOLD : CREAM); T1('DESDE TEMP. ' + j.from, 208, y + 2, SOFT, 'r'); y += 12; }); y += 6;
  T1('TEMPORADAS', 6, y, GOLD); y += 10; if (!g.hist.length) T1('LA PRIMERA ESTÁ EN MARCHA', 6, y, DIM); g.hist.slice(-Math.max(1, Math.floor((H - 34 - y) / 9))).reverse().forEach(h => { T1(h.season + '. ' + (h.club || c.jobs[0].name), 6, y); T1((h.fired ? 'DESPEDIDO, ' : '') + (h.place === 1 && h.champ ? 'CAMPEÓN' : 'PUESTO ' + h.place) + (h.cup ? ' Y COPA' : ''), 208, y, h.fired ? CORAL : h.place === 1 || h.cup ? GOLD : SOFT, 'r'); y += 9; });
}
const coachButtons = () => [{ x: 6, y: H - 20, w: 204, h: 14, label: 'CAMBIAR DE CARRERA O EMPEZAR OTRA', col: LILAC, size: 1, act: () => { dtSave(); openDt(); } }];
