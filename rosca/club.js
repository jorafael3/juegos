'use strict';
/* Modo DIRECTOR TÉCNICO, parte 5: los ingresos de tu club (público, entradas, patrocinador, camisetas, bonos) y las obras del estadio.
   Los datos viven en g.mk.cl y son solo de tu club; los rivales usan la cuenta simple de mercado.js. "Planilla" = sueldos de una fecha (mk.ref). */

const CL = {
  tv: 0.42, gate: 1,                                    // TV por fecha y taquilla de un partido normal de local, en planillas
  price: [0.75, 1, 1.35], names: ['BARATA', 'NORMAL', 'CARA'], bend: 0.7, // precio de la entrada y cuánto le importa a la gente
  win: 0.12, draw: 0.04, spon: 0.13, shirt: 0.0095,     // bonos de la liga, patrocinador fijo y camisetas
  seats: 0.15, cost: 3, more: 1.2, pull: 1.08, days: 5, max: 4,     // obras: asientos que suman, costo, encarecimiento, gente que atraen, fechas que tardan y tope
};
const BRANDS = ['CAFÉ BRUMA', 'TACOS LUPE', 'LLANTAS PACO', 'PAN DOÑA NIEVE', 'RADIO TROPEL', 'GAFAS LINCE'];
const people = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const average2 = a => a.reduce((x, y) => x + y, 0) / a.length;

function clubInit(g) {
  const cap = Math.round(clamp(10000 + (teamByName(myClubOf(g).name).level - 70) * 2000, 10000, 60000) / 500) * 500, ref = g.mk.ref[g.me];
  g.mk.cl = { cap, base: cap, fans: cap, per: ref * CL.gate / (cap * 0.8), unit: average2(g.mk.ref), ticket: 1, spon: null, deals: [], work: 0, lvl: 0, full: 0 }; g.mk.sum = { ...newBook(), ...g.mk.sum }; newDeals(g);
}
function clubOk(g) { const c = g.mk.cl, num = Number.isFinite, deal = d => !!d && num(d.fix) && num(d.win) && num(d.goal) && num(d.top) && typeof d.name === 'string'; return !!c && [c.cap, c.base, c.fans, c.per, c.unit, c.work, c.lvl, c.full].every(num) && [0, 1, 2].includes(c.ticket) && Array.isArray(c.deals) && c.deals.every(deal) && (c.spon ? deal(c.spon) : c.deals.length === 3) && Object.keys(newBook()).every(k => num(g.mk.sum[k])); }

// ---------- Patrocinador ----------
function newDeals(g) { // tres contratos por un año: fijo, por victoria y por meta; valen parecido si rindes lo esperado
  const n = g.clubs.length, R = g.mk.ref[g.me], left = g.fix.length - g.round, big = g.goal === 1, low = g.goal === n - 2, names = shuffle(BRANDS), hope = big ? 0.6 : low ? 0.27 : 0.4, d = (i, fix, win, goal, top) => ({ name: names[i], fix: roundK(R * fix), win: win && roundK(R * win), goal: goal && roundK(R * goal), top });
  g.mk.cl.spon = null; g.mk.cl.deals = [d(0, CL.spon, 0, 0, 0), d(1, 0.05, 0.095 / hope, 0, 0), d(2, 0.04, 0, 0.21 * left, big ? 1 : low ? Math.ceil(n * 0.6) : 3)];
}
function dealText(d) { return d.goal ? cashOf(d.fix) + ' Y ' + cashOf(d.goal) + (d.top === 1 ? ' SI SALES CAMPEÓN' : ' SI QUEDAS ' + d.top + ' O MEJOR') : d.win ? cashOf(d.fix) + ' Y ' + cashOf(d.win) + ' POR VICTORIA' : cashOf(d.fix) + ' FIJOS POR FECHA'; }
function signDeal(g, i) { const c = g.mk.cl; if (c.spon || !c.deals[i]) return; c.spon = c.deals[i]; c.deals = []; }

// ---------- Público ----------
const rainAt = (g, r, home) => hashOf(g.clubs[home].name + g.season + 'agua' + r) % 5 === 0;
function interest(g, i, rv) { // ganas de ir a la cancha: racha, puesto, rival y figuras (0.8 es lo normal)
  const n = g.clubs.length, t = table(g), k = t.findIndex(q => q.i === i), run = t[k].form.slice(-5), mood = run.length ? average2(run.map(w => ({ g: 1, e: 0.4, p: 0 }[w]))) : 0.5, place = g.round ? 1 - k / (n - 1) : 0.5, top = c => Math.max(...c.sq.map(p => p.q));
  const pull = rv === undefined ? 0.5 : 1 - [...g.clubs].sort((a, b) => clubMedia(b) - clubMedia(a)).indexOf(g.clubs[rv]) / (n - 1), star = clamp((top(g.clubs[i]) - average2(g.clubs.map(top))) * 0.012, 0, 0.08); return (0.58 + 0.26 * mood + 0.16 * place) * (0.92 + 0.2 * pull) * (1 + star);
}
function crowdAt(g, want, ticket, wet, luck = 1) { // cuántos van y cuánto dejan
  const c = g.mk.cl, p = CL.price[ticket], eff = Math.max(0.2, 1 - (p - 1) * CL.bend / want), n = Math.round(Math.min(c.cap, Math.max(300, c.fans * want * eff * (wet ? 0.85 : 1) * luck))); return { n, cap: c.cap, fill: n / c.cap, wet, money: Math.round(n * c.per * p) };
}
function crowdNow(g, ticket) { // público del próximo partido; de visita solo importa qué tan lleno se ve
  const f = myFixture(g); if (!f) return null; const home = f[0] === g.me, wet = rainAt(g, g.round, f[0]), want = interest(g, f[0], f[1]), luck = 0.96 + hashOf(g.clubs[f[1]].name + g.season + g.round) % 9 / 100;
  return home ? crowdAt(g, want, ticket === undefined ? g.mk.cl.ticket : ticket, wet, luck) : { n: 0, cap: 0, fill: clamp(want * luck * (wet ? 0.85 : 1), 0.2, 1), wet, money: 0 };
}
const homeEdge = m => m.crowd ? m.crowd.neutral ? 0 : 0.1 + 1.2 * m.crowd.fill : 1; // estadio lleno: más ventaja de local

// ---------- Camisetas ----------
function shirtList(g) { const lg = average2(g.clubs.map(clubMedia)); return myClubOf(g).sq.map(p => ({ p, v: Math.pow(2, (p.q - lg) / 4) * (p.leg ? 2 : 1) + p.goals * 0.12 })).sort((a, b) => b.v - a.v).slice(0, 5).map(q => ({ p: q.p, sum: Math.round(q.v * g.mk.cl.unit * CL.shirt) })); }
const shirtSum = g => shirtList(g).reduce((a, q) => a + q.sum, 0);

// ---------- Cuentas de la fecha ----------
function clubRound(g, wages) { // g.round ya apunta a la siguiente; devuelve los movimientos y las noticias
  const mk = g.mk, c = mk.cl, l = g.last, me = l.h === g.me ? 0 : 1, d = l.score[me] - l.score[1 - me], R = mk.ref[g.me], cr = l.crowd, news = []; if (!c.spon) signDeal(g, 0);
  const b = { tv: Math.round(R * CL.tv), gate: me === 0 && cr ? cr.money : 0, spon: c.spon.fix + (d > 0 ? c.spon.win : 0), shirt: shirtSum(g), win: Math.round(R * (d > 0 ? CL.win : d === 0 ? CL.draw : 0)), wages };
  if (me === 0 && cr) { c.fans *= 1 + (d > 0 ? 0.006 : d < 0 ? -0.006 : 0) + [0.005, 0, -0.005][c.ticket]; if (cr.fill > 0.995) { c.full++; } } // la entrada barata hace hinchada; la cara la aleja
  c.fans = clamp(c.fans, c.base * 0.5, c.base * 2.2); if (c.work && --c.work === 0) { c.cap += seatsOf(g); c.fans *= CL.pull; c.lvl++; news.push('OBRAS LISTAS: AHORA ENTRAN ' + people(c.cap) + ' PERSONAS'); } return { b, news };
}
function clubYear(g, place, grow) { // cierre del año: premio del patrocinador y crecimiento de la hinchada
  const c = g.mk.cl, s = c.spon, pay = s && s.goal && place <= s.top ? s.goal : 0; c.fans = clamp(c.fans * grow, c.base * 0.5, c.base * 2.2); c.full = 0; return pay;
}
function expected(g) { // ingreso medio por fecha, con la racha actual
  const c = g.mk.cl, s = c.spon || c.deals[0], R = g.mk.ref[g.me]; return R * CL.tv + crowdAt(g, interest(g, g.me), c.ticket, false).money / 2 + s.fix + s.win * 0.4 + shirtSum(g) + R * (CL.win * 0.4 + CL.draw * 0.25);
}

// ---------- Obras ----------
const seatsOf = g => Math.round(g.mk.cl.base * CL.seats / 500) * 500, workCost = g => roundK(g.mk.cl.per * g.mk.cl.base * 0.8 * CL.cost * Math.pow(CL.more, g.mk.cl.lvl));
function whyNoWork(g) { const c = g.mk.cl; return c.work ? 'OBRAS EN MARCHA: FALTAN ' + c.work + (c.work === 1 ? ' FECHA' : ' FECHAS') : c.lvl >= CL.max ? 'EL ESTADIO YA NO PUEDE CRECER MÁS' : g.mk.cash[g.me] < workCost(g) ? 'CUESTA ' + cashOf(workCost(g)) + ': NO TE ALCANZA' : ''; }
function buildStand(g) { if (whyNoWork(g)) return false; const k = workCost(g); g.mk.cash[g.me] -= k; g.mk.sum.works += k; g.mk.cl.work = CL.days; return true; }

// ---------- Pantalla: a la izquierda se decide, a la derecha están las cuentas ----------
function nextHome(g) { const tie = cupTie(g); if (tie && tie.h === g.me && g.cup.stage < 3) return { r: g.round, rv: tie.a, cup: tie }; for (let r = g.round; r < g.fix.length; r++) { const f = g.fix[r].find(q => q[0] === g.me); if (f) return { r, rv: f[1] }; } return null; }
function crowdGuess(g, ticket) { // público esperado en tu próximo partido en casa
  const h = nextHome(g); if (!h) return null; if (h.cup) return cupCrowd(g, h.cup, ticket); if (h.r === g.round) return crowdNow(g, ticket); return crowdAt(g, interest(g, g.me, h.rv), ticket, rainAt(g, h.r, g.me));
}
function drawClub() {
  const g = dt.g, c = g.mk.cl, h = nextHome(g), cr = h && crowdGuess(g, c.ticket); T2('CLUB', 6, 8, GOLD); T1('CAJA ' + cashOf(g.mk.cash[g.me]), 6, 29, g.mk.cash[g.me] < 0 ? CORAL : MINT); T1(people(c.fans) + ' HINCHAS', 210, 29, SOFT, 'r');
  card(6, 38, 204, 78); T1('ENTRADAS', 12, 43, GOLD); if (cr) { T1(h.cup ? 'POR LA COPA' : h.r === g.round ? 'PRÓXIMA FECHA' : 'FECHA ' + (h.r + 1), 204, 43, SOFT, 'r'); T1('CONTRA ' + g.clubs[h.rv].name + (cr.wet ? ': HABRÁ LLUVIA' : ''), 12, 53, cr.wet ? TEAL : CREAM); T1('SE ESPERAN ' + people(cr.n) + ' DE ' + people(cr.cap), 12, 63); px(INK, 12, 71, 192, 5); px(cr.fill > 0.9 ? MINT : cr.fill > 0.6 ? GOLD : CORAL, 13, 72, 190 * cr.fill, 3);
    [0, 1, 2].forEach(k => { const q = crowdGuess(g, k); T1(cashOf(q.money) + ' - ' + Math.round(q.fill * 100) + '%', 43 + k * 65, 103, k === c.ticket ? MINT : SOFT, 'c'); }); } else T1('YA NO QUEDAN PARTIDOS EN CASA ESTE AÑO', 12, 56, SOFT);
  card(6, 122, 204, 78); T1(c.spon ? 'PATROCINADOR DEL AÑO' : 'ELIGE PATROCINADOR PARA EL AÑO', 12, 127, GOLD);
  if (c.spon) { const s = c.spon, at = placeOf(g, g.me); fit(s.name, 12, 139, 190); T1(dealText(s), 12, 156); if (s.goal) T1(g.round ? 'VAS ' + at + (at <= s.top ? ': COBRARÍAS EL PREMIO' : ': TODAVÍA NO ALCANZA') : 'LA META SE REVISA AL FINAL', 12, 168, g.round && at <= s.top ? MINT : SOFT); T1('EN EL AÑO TE DIO ' + cashOf(g.mk.sum.spon), 12, 180, SOFT); } else T1('SI NO ELIGES, SE FIRMA EL FIJO AL JUGAR', 12, 190, TEAL);
  const why = whyNoWork(g); card(6, 206, 204, 56); T1('ESTADIO', 12, 211, GOLD); T1('NIVEL ' + (c.lvl + 1) + ' DE ' + (CL.max + 1), 204, 211, SOFT, 'r'); T1('ENTRAN ' + people(c.cap) + '. LLENO ' + c.full + (c.full === 1 ? ' VEZ' : ' VECES') + ' ESTE AÑO', 12, 221); T1(why || (c.full > 2 ? 'SE TE QUEDA CHICO: CONVIENE AMPLIAR' : 'AMPLIAR CONVIENE SI LO LLENAS SEGUIDO'), 12, 231, c.work ? GOLD : why ? CORAL : c.full > 2 ? MINT : SOFT);
}
function clubButtons() {
  const g = dt.g, c = g.mk.cl, list = [shopBack()], save = f => () => { f(); dt.ask = ''; dtSave(); };
  if (nextHome(g)) [0, 1, 2].forEach(k => list.push({ x: 12 + k * 65, y: 82, w: 62, h: 16, label: CL.names[k] + ' $' + Math.max(1, Math.round(c.per * CL.price[k] * 1000)), col: k === c.ticket ? GOLD : DIM, size: 1, act: save(() => { c.ticket = k; }) }));
  if (!c.spon) c.deals.forEach((d, i) => list.push({ x: 10, y: 136 + i * 17, w: 196, h: 14, label: d.name + ': ' + dealText(d), col: [TEAL, GOLD, LILAC][i], size: 1, act: save(() => { signDeal(g, i); sfx.star(); }) }));
  if (!whyNoWork(g)) list.push({ x: 10, y: 241, w: 196, h: 15, label: dt.ask === 'obra' ? '¿SEGURO? TOCA OTRA VEZ PARA PAGAR' : 'AMPLIAR ' + people(seatsOf(g)) + ' LUGARES: ' + cashOf(workCost(g)) + ', ' + CL.days + ' FECHAS', col: dt.ask === 'obra' ? CORAL : MINT, size: 1, act: () => { if (dt.ask !== 'obra') { dt.ask = 'obra'; return; } buildStand(g); dt.ask = ''; sfx.whistle(); dtSave(); } });
  return list;
}
function drawMoney() {
  const g = dt.g, m = g.mk, l = m.last || {}, s = m.sum; T2('CUENTAS', 6, 8, GOLD); T1('ÚLTIMA FECHA', 146, 29, SOFT, 'r'); T1('ESTE AÑO', 208, 29, SOFT, 'r'); let y = 38;
  const row = (name, a, b, col = CREAM, bg) => { px(bg || ((y - 38) / 12 % 2 ? '#2b2040' : CARD), 4, y, 208, 11); T1(name, 8, y + 3, col); T1(a === null ? '' : a ? signed(a) : '-', 146, y + 3, a < 0 ? CORAL : a ? MINT : DIM, 'r'); T1(b ? signed(b) : '-', 208, y + 3, b < 0 ? CORAL : b ? MINT : DIM, 'r'); y += 12; };
  for (const [k, name] of [['gate', 'ENTRADAS'], ['tv', 'TELEVISIÓN'], ['spon', 'PATROCINADOR'], ['shirt', 'CAMISETAS'], ['win', 'BONO POR PUNTOS']]) row(name, l[k] || 0, s[k]); row('SUELDOS', -(l.wages || 0), -s.wages); row('VENTAS', null, s.sell); row('COMPRAS', null, -s.buy); row('OBRAS', null, -s.works); row('COPA', null, s.cup);
  const inn = q => ['gate', 'tv', 'spon', 'shirt', 'win'].reduce((a, k) => a + (q[k] || 0), 0) - (q.wages || 0); row('TOTAL', inn(l), inn(s) + s.sell + s.cup - s.buy - s.works, GOLD, CARD2); y += 6;
  T1('CAMISETAS MÁS VENDIDAS', 6, y, GOLD); T1('POR FECHA', 208, y, SOFT, 'r'); y += 10; const lim = H - 26; shirtList(g).forEach(q => { if (y > lim) return; T1(q.p.num, 16, y, SOFT, 'r'); T1(q.p.name, 22, y); T1(cashOf(q.sum), 208, y, MINT, 'r'); y += 9; }); y += 4;
  ['GANAR DA BONO, LLENA EL ESTADIO Y VENDE MÁS', 'LA ENTRADA BARATA SUMA HINCHAS CON EL TIEMPO', 'ESTADIO LLENO: MÁS VENTAJA DE LOCAL'].forEach(t => { if (y < lim) T1(t, 6, y, TEAL); y += 9; });
}
function drawRain(x, y, w, h) { for (let i = 0; i < Math.round(w * h / 1500); i++) { const f = (S.time * (1.6 + grain(i, 4) * 0.8) + grain(i, 1)) % 1, a = x + 3 + grain(i, 2 + Math.floor(S.time * 2 + i) % 5) * (w - 8), b = y + f * (h - 7); px('#cfe4ff90', a, b, 1, 4); px('#cfe4ff50', a - 1, b + 4, 1, 2); } }
const crowdLine = l => l.crowd && l.crowd.n ? 'PÚBLICO ' + people(l.crowd.n) + ' DE ' + people(l.crowd.cap) + ': ' + signed(l.crowd.money) : '';
