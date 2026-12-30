'use strict';
/* Modo DIRECTOR TÉCNICO, parte 4: el mercado de tu carrera (dinero, sueldos, ofertas y fichajes) y su pantalla.
   Todo el dinero se cuenta en miles. Los datos viven en g.mk y se guardan con la carrera; los partidos en red no lo usan. */

const MK = {
  open: 3,                          // fechas que dura cada ventana: al empezar y a mitad de liga
  max: 22, min: 16, need: { POR: 1, DEF: 4, MED: 4, DEL: 2 }, // tamaño del plantel y mínimo por puesto
  wage: 1 / 45,                     // sueldo por fecha, como parte del precio que tendría en su mejor edad
  tv: 0.58, gate: 1.12,             // ingresos por fecha y por partido de local, en planillas de sueldos
  start: 7, prize: 5, champ: 3, bonus: 2, // caja inicial y premios de fin de temporada, en planillas
  quick: 0.55, low: 0.8, sign: 0.6, // venta rápida, oferta baja y prima de un jugador libre
  debt: 4,                          // fechas seguidas en rojo antes de que la directiva venda a alguien
};
const cashOf = k => { const a = Math.abs(k), s = a >= 1000 ? (a / 1000).toFixed(a >= 9950 ? 0 : 1) + 'M' : Math.round(a) + 'K'; return (k < 0 ? '-' : '') + s; };
const roundK = k => k >= 1000 ? Math.round(k / 50) * 50 : Math.max(10, Math.round(k / 10) * 10);
const primeOf = q => 300 * Math.exp((q - 70) * 0.135); // 70: 300K, 80: 1.2M, 90: 4.5M
const ageFactor = a => a <= 20 ? 1.5 : a <= 23 ? 1.3 : a <= 28 ? 1 : a <= 30 ? 0.8 : a <= 32 ? 0.55 : a <= 34 ? 0.35 : 0.2;
const priceOf = p => roundK(primeOf(p.q) * (p.leg ? DESK.legPrice : ageFactor(p.age))), wageOf = p => Math.max(1, Math.round(primeOf(p.q) * MK.wage * (p.leg ? DESK.legWage : p.w || 1))), payroll = c => c.sq.reduce((a, p) => a + wageOf(p), 0);

// ---------- Ventanas ----------
const halfOf = g => Math.floor(g.fix.length / 2);
function windowLeft(g) { const r = g.round, h = halfOf(g); return r < MK.open ? MK.open - r : r >= h && r < h + MK.open ? h + MK.open - r : 0; } // fechas que faltan para el cierre; 0: cerrado
const windowId = g => g.season * 2 + (g.round >= halfOf(g) ? 1 : 0);
function windowText(g) { const n = windowLeft(g), w = halfOf(g) - g.round, f = k => k === 1 ? '1 FECHA' : k + ' FECHAS'; return n ? 'ABIERTO: CIERRA EN ' + f(n) : w > 0 ? 'CERRADO: ABRE EN ' + f(w) : 'CERRADO HASTA LA PRÓXIMA TEMPORADA'; }

// ---------- Inicio ----------
function marketInit(g) { // carrera nueva, o una guardada de antes de que hubiera mercado
  const ref = g.clubs.map(payroll); g.mk = { cash: ref.map(r => roundK(r * MK.start)), ref, lim: [Math.min(...ref), Math.max(...ref) * 1.3], free: [], offers: [], sale: [], no: [], red: 0, last: null, sum: newBook() }; openWindow(g); clubInit(g);
}
const newBook = () => ({ tv: 0, gate: 0, spon: 0, shirt: 0, win: 0, wages: 0, buy: 0, sell: 0, works: 0, cup: 0 });
function openWindow(g) { // se renuevan los jugadores sin club y se olvidan las negociaciones rotas
  const mk = g.mk, euro = inEurope(g.lg), lv = g.clubs.map(c => teamByName(c.name).level), lo = Math.min(...lv), hi = Math.max(...lv);
  for (const p of mk.free) delete g.names[p.name]; Object.assign(mk, { free: [], offers: [], sale: [], no: [], cut: {} }); callLegends(g, hi);
  ['POR', 'DEF', 'DEF', 'DEF', 'MED', 'MED', 'MED', 'DEL', 'DEL', 'DEL'].forEach((pos, i) => { const kid = i % 3 === 2; mk.free.push(dtPlayer(g, freshName(g, euro, mk.free), 2 + i, pos, kid ? lo + rand(-9, -2) : rand(lo - 5, (lo + hi) / 2 + 1), kid ? between(17, 20) : between(26, 34))); });
}
function marketOk(g) { // datos completos y con sentido
  const m = g.mk, n = g.clubs.length, num = Number.isFinite; return !!m && [m.cash, m.ref].every(a => Array.isArray(a) && a.length === n && a.every(num)) && [m.free, m.offers, m.sale, m.no].every(Array.isArray) && m.free.every(p => POSITIONS.includes(p.pos) && num(p.q) && num(p.age)) && m.offers.every(o => num(o.sum) && (o.from === -1 || !!g.clubs[o.from]) && o.from !== g.me) && m.lim.every(num) && num(m.red) && !!m.sum && Object.values(m.sum).every(num);
}

// ---------- Reglas ----------
const ownerOf = (g, id) => g.clubs.findIndex(c => c.sq.some(p => p.id === id)); // -1: jugador libre
const findPlayer = (g, id) => g.mk.free.find(p => p.id === id) || g.clubs.flatMap(c => c.sq).find(p => p.id === id) || abroadFind(g, id);
const canLose = (c, p) => c.sq.length > MK.min && c.sq.filter(q => q.pos === p.pos).length > MK.need[p.pos];
const bought = (g, p) => p.got === windowId(g); // recién llegado: no se revende en la misma ventana
function askOf(g, i, p) { // lo que pide su club: más si es titular, y mucho más si es la figura
  if (g.mk.cut && g.mk.cut[p.id]) return g.mk.cut[p.id]; if (p.ab) return abroadAsk(g, p); if (i < 0) return roundK(priceOf(p) * (p.leg ? 1 : MK.sign)); const c = g.clubs[i], star = c.sq.every(q => q.q <= p.q), k = star ? 1.6 : c.xi.includes(p.id) ? 1.35 : 1.05; return roundK(priceOf(p) * (k + hashOf(p.name + g.season) % 16 / 100));
}
function movePlayer(g, p, from, to) { // -1: sin club o del exterior
  if (from >= 0) { const c = g.clubs[from]; c.sq = c.sq.filter(q => q !== p); } else g.mk.free = g.mk.free.filter(q => q !== p);
  g.mk.offers = g.mk.offers.filter(o => o.id !== p.id); g.mk.sale = g.mk.sale.filter(id => id !== p.id);
  if (to >= 0) { const c = g.clubs[to]; if (c.sq.some(q => q.num === p.num)) p.num = freshNumber(c.sq); Object.assign(p, { got: windowId(g), w: 1, mad: 0 }); c.sq.push(p); } else delete g.names[p.name];
  for (const i of [from, to]) if (i >= 0) { const c = g.clubs[i]; if (i === g.me) { c.xi = c.xi.map(id => id !== null && byId(c, id) ? id : null); repairXI(c); } else c.xi = bestXI(c, c.form); }
}
function whyNot(g, id, sum) { // motivo por el que no puedes fichar, o '' si puedes
  const mk = g.mk, p = findPlayer(g, id), i = p ? ownerOf(g, id) : -1; if (!p || i === g.me) return 'YA NO ESTÁ DISPONIBLE'; if (!windowLeft(g)) return 'EL MERCADO ESTÁ CERRADO';
  if (mk.no.includes(id)) return 'SU CLUB YA NO QUIERE NEGOCIAR'; if (myClubOf(g).sq.length >= MK.max) return 'PLANTEL LLENO: ' + MK.max + ' JUGADORES'; if (p.ab && abroadCount(g) >= ABROAD.max) return 'CUPO LLENO: ' + ABROAD.max + ' DEL EXTERIOR'; if (i >= 0 && !canLose(g.clubs[i], p)) return 'SU CLUB NO TIENE REEMPLAZO'; return mk.cash[g.me] < sum ? 'NO TE ALCANZA' : '';
}
const myClubOf = g => g.clubs[g.me];
function bid(g, id, low) { // oferta por un jugador: el precio pedido, o más baja y con riesgo
  const p = findPlayer(g, id), i = p ? ownerOf(g, id) : -1, sum = p ? low ? roundK(askOf(g, i, p) * MK.low) : askOf(g, i, p) : 0, why = whyNot(g, id, sum); if (why) return { ok: false, text: why };
  if (low && Math.random() > (p.ab ? ABROAD.no : i >= 0 && g.clubs[i].xi.includes(id) ? 0.3 : 0.5)) { const cut = roundK(sum * 1.14); if (!(g.mk.cut || {})[id] && cut < askOf(g, i, p) && Math.random() < 0.5) { g.mk.cut = { ...g.mk.cut, [id]: cut }; return { ok: false, text: 'CONTRAOFERTA: TE LO DEJAN EN ' + cashOf(cut) }; } g.mk.no.push(id); return { ok: false, text: 'RECHAZADA: YA NO NEGOCIAN POR ÉL' }; }
  const mk = g.mk; mk.cash[g.me] -= sum; mk.sum.buy += sum; if (i >= 0) mk.cash[i] += sum; if (p.ab) abroadSign(g, p); else movePlayer(g, p, i, g.me); return { ok: true, text: p.name + ' ES TUYO POR ' + cashOf(sum) };
}
function whyKeep(g, p) { return !p ? 'YA NO ESTÁ' : p.leg ? 'ES UNA LEYENDA: SOLO JUEGA ESTE AÑO' : !windowLeft(g) ? 'EL MERCADO ESTÁ CERRADO' : bought(g, p) ? 'RECIÉN LLEGÓ: ESPERA AL PRÓXIMO MERCADO' : canLose(myClubOf(g), p) ? '' : myClubOf(g).sq.length <= MK.min ? 'NECESITAS AL MENOS ' + MK.min + ' JUGADORES' : 'TE QUEDARÍAS SIN ' + { POR: 'ARQUEROS', DEF: 'DEFENSAS', MED: 'MEDIOS', DEL: 'DELANTEROS' }[p.pos]; }
function sell(g, id, sum, to) { // to: club comprador o -1 (exterior)
  const p = byId(myClubOf(g), id), why = whyKeep(g, p); if (why) return { ok: false, text: why }; if (to >= 0 && (g.mk.cash[to] < sum || g.clubs[to].sq.length >= MK.max)) { g.mk.offers = g.mk.offers.filter(o => o.id !== id); return { ok: false, text: 'EL COMPRADOR SE RETIRÓ' }; }
  const mk = g.mk; mk.cash[g.me] += sum; mk.sum.sell += sum; if (to >= 0) mk.cash[to] -= sum; movePlayer(g, p, g.me, to); return { ok: true, text: 'VENDISTE A ' + p.name + ' POR ' + cashOf(sum) };
}
const quickPrice = p => roundK(priceOf(p) * MK.quick);
function takeOffer(g, id) { const o = g.mk.offers.find(q => q.id === id); return o ? sell(g, id, o.sum, o.from) : { ok: false, text: 'LA OFERTA YA NO ESTÁ' }; }
function makeOffer(g, p, lo, hi) { // un club con plata, o uno del exterior, pregunta por tu jugador
  const sum = roundK(priceOf(p) * rand(lo, hi)), rich = g.clubs.map((_, i) => i).filter(i => i !== g.me && g.mk.cash[i] >= sum && g.clubs[i].sq.length < MK.max); g.mk.offers = g.mk.offers.filter(o => o.id !== p.id);
  const o = { id: p.id, from: rich.length && Math.random() < 0.7 ? pick(rich) : -1, sum, max: sum * rand(1, 1.45) }; g.mk.offers.push(o); return o;
}
function toggleSale(g, id) { // ponerlo en venta trae a veces una oferta al momento (una vez por ventana)
  const mk = g.mk, p = byId(myClubOf(g), id); if (mk.sale.includes(id)) { mk.sale = mk.sale.filter(k => k !== id); return { ok: true, text: 'YA NO ESTÁ EN VENTA' }; } const why = whyKeep(g, p); if (why) return { ok: false, text: why };
  mk.sale.push(id); if (p.asked !== windowId(g)) { p.asked = windowId(g); if (!mk.offers.some(o => o.id === id) && Math.random() < 0.5) { makeOffer(g, p, 0.75, 1.05); return { ok: true, text: '¡LLEGÓ UNA OFERTA!' }; } } return { ok: true, text: 'EN VENTA: ESPERA OFERTAS AL JUGAR' };
}
const buyerName = (g, o) => o.from < 0 ? 'CLUB DEL EXTERIOR' : g.clubs[o.from].name;

// ---------- Lo que pasa tras cada fecha ----------
function marketRound(g) { // se llama con la fecha ya cerrada (g.round apunta a la siguiente)
  const mk = g.mk, n = g.clubs.length, t = table(g), day = g.fix[g.round - 1], news = [];
  g.clubs.forEach((c, i) => {
    const place = t.findIndex(q => q.i === i), run = t[place].form.slice(-5), mood = run.reduce((a, w) => a + { g: 1, e: 0.4, p: 0 }[w], 0) / run.length, home = day.some(f => f[0] === i);
    const tv = Math.round(mk.ref[i] * MK.tv), gate = home ? Math.round(mk.ref[i] * MK.gate * (0.75 + 0.3 * mood + 0.2 * (1 - place / (n - 1)))) : 0, wages = payroll(c);
    if (i === g.me) { const r = clubRound(g, wages); mk.last = r.b; for (const k in r.b) { mk.sum[k] += r.b[k]; mk.cash[i] += k === 'wages' ? -r.b[k] : r.b[k]; } news.push(...r.news); } // tu club: club.js
    else mk.cash[i] = Math.max(0, mk.cash[i] + tv + gate - wages);
  });
  if (g.round === halfOf(g)) { openWindow(g); news.push('SE ABRE EL MERCADO DE MITAD DE TEMPORADA'); }
  const mine = myClubOf(g), debt = mk.cash[g.me] < 0; mk.red = debt ? mk.red + 1 : 0;
  if (debt && mk.red >= MK.debt) { const p = mine.sq.filter(q => !q.leg && canLose(mine, q)).sort((a, b) => priceOf(b) - priceOf(a))[0]; if (p) { const sum = roundK(priceOf(p) * 0.8); mk.cash[g.me] += sum; mk.sum.sell += sum; movePlayer(g, p, g.me, -1); mk.red = 0; news.unshift('LA DIRECTIVA VENDIÓ A ' + p.name + ' POR ' + cashOf(sum)); } }
  else if (debt) news.unshift('CAJA EN ROJO: EN ' + (MK.debt - mk.red) + (MK.debt - mk.red === 1 ? ' FECHA' : ' FECHAS') + ' VENDE LA DIRECTIVA');
  mk.offers = [];
  if (windowLeft(g)) {
    for (const id of mk.sale) { const p = byId(mine, id); if (p && !whyKeep(g, p) && Math.random() < 0.75) makeOffer(g, p, 0.75, 1.05); }
    const eye = [...mine.sq].sort((a, b) => b.q - a.q).slice(0, 8).filter(p => !mk.sale.includes(p.id) && !whyKeep(g, p)); if (eye.length && Math.random() < 0.35) makeOffer(g, pick(eye), 1.05, 1.5); // te tientan por una figura
    for (const o of mk.offers) news.unshift('OFERTA POR ' + byId(mine, o.id).name + ': ' + cashOf(o.sum) + ' DE ' + buyerName(g, o));
    for (let k = 0; k < 2; k++) { const d = Math.random() < 0.6 ? rivalDeal(g) : null; if (d) news.push(d); }
  } else mk.sale = [];
  g.news.push(...news);
}
function rivalDeal(g) { // un rival refuerza su puesto más flojo; devuelve la noticia
  const mk = g.mk, i = pick(g.clubs.map((_, k) => k).filter(k => k !== g.me)), c = g.clubs[i]; if (c.sq.length >= MK.max) return null;
  const pos = formPos(c.form), weak = c.xi.map((id, k) => ({ p: id === null ? null : byId(c, id), at: pos[k] })).filter(q => q.p).sort((a, b) => a.p.q - b.p.q)[0]; if (!weak) return null;
  const list = g.clubs.flatMap((o, k) => k === i || k === g.me ? [] : o.sq.filter(p => canLose(o, p)).map(p => ({ p, k }))).concat(mk.free.filter(p => !p.leg).map(p => ({ p, k: -1 }))).filter(q => q.p.pos === weak.at && q.p.q >= weak.p.q + 2 && !bought(g, q.p) && askOf(g, q.k, q.p) <= mk.cash[i] * 0.7);
  if (!list.length) return null; const { p, k } = pick(list), sum = askOf(g, k, p); mk.cash[i] -= sum; if (k >= 0) mk.cash[k] += sum; movePlayer(g, p, k, i); return c.name + ' FICHÓ A ' + p.name + ' POR ' + cashOf(sum);
}

// ---------- Fin de temporada ----------
function marketSeason(g, t, ok) { // premios según el puesto; devuelve tu balance del año
  const mk = g.mk, n = g.clubs.length; let mine = 0, extra = 0;
  t.forEach(({ i }, k) => { const prize = Math.round(mk.ref[i] * (MK.prize * (0.3 + 0.7 * (n - k) / n) + (k ? 0 : MK.champ))); mk.cash[i] += prize; if (i === g.me) mine = prize; const grow = 1 + 0.18 * (0.5 - k / (n - 1)) + (i === g.me && ok ? 0.05 : 0); mk.ref[i] = Math.round(clamp(mk.ref[i] * grow, mk.lim[0], mk.lim[1])); if (i === g.me) extra = clubYear(g, k + 1, grow); }); // al que le va bien le crece la hinchada
  const bonus = ok ? Math.round(mk.ref[g.me] * MK.bonus) : 0, s = mk.sum; mk.cash[g.me] += bonus + extra; mk.sum = newBook(); mk.red = 0; return { ...s, prize: mine, bonus: bonus + extra, brand: extra, cash: mk.cash[g.me] };
}
function refillSquads(g, euro) { // los clubes que se quedaron cortos suben juveniles
  g.clubs.forEach((c, i) => { if (i === g.me) return; const level = teamByName(c.name).level; while (c.sq.length < 19) { const short = ['DEF', 'MED', 'DEL', 'POR'].map(pos => ({ pos, n: c.sq.filter(p => p.pos === pos).length / { POR: 2, DEF: 6, MED: 6, DEL: 4 }[pos] })).sort((a, b) => a.n - b.n)[0].pos; c.sq.push(dtPlayer(g, freshName(g, euro, c.sq), freshNumber(c.sq), short, level + rand(-9, -2), between(17, 21))); } c.xi = bestXI(c, c.form); });
}
const forecast = (g, extra = 0) => Math.round(expected(g) - payroll(myClubOf(g)) - extra); // lo que queda por fecha, en promedio
const signed = k => (k > 0 ? '+' : '') + cashOf(k);

// ---------- Pantalla: a la izquierda se compra, a la derecha se vende ----------
const SHOP_ORDER = ['NOTA', 'PRECIO', 'EDAD'], shopTop = col => col ? 62 : 77, shopRows = col => Math.floor((H - 96 - shopTop(col)) / 13); // comprar tiene una línea más de filtros
const shop = () => dt.shop || (dt.shop = { pos: 0, ord: 0, can: false, lg: -1, club: 0, pg: [0, 0], id: [0, 0], msg: ['', ''], good: [false, false], ask: 0 });
function openShop(col = 0) { dt.shop = null; dtGo('dtmkt', col); }
function shopSay(col, r) { const s = shop(); s.msg[col] = r.text; s.good[col] = r.ok; s.ask = 0; if (r.ok) sfx.star(); dtSave(); }
let buyCache = { key: '', g: null, list: [] };
function buyList() { // se guarda armada: con todo el mundo son más de mil jugadores
  const g = dt.g, s = shop(), key = [s.pos, s.ord, s.can, s.lg, s.club, g.mk.cash[g.me], g.season, g.round, g.me, g.nid, g.mk.free.length, myClubOf(g).sq.length, JSON.stringify(g.mk.cut || {})].join('|'); if (buyCache.g === g && buyCache.key === key) return buyCache.list;
  const list = findBuys(g, s); buyCache = { key, g, list }; return list;
}
function findBuys(g, s) {
  const club = s.club ? clubsIn(g, s.lg)[s.club - 1] : '', at = ['', ...POSITIONS, 'LEY'][s.pos], near = s.lg > -1 ? [] : (club ? [] : g.mk.free.map(p => ({ p, i: -1 }))).concat(g.clubs.flatMap((c, i) => i === g.me || (club && c.name !== club) ? [] : c.sq.map(p => ({ p, i })))), all = s.lg === -1 ? near : near.concat(abroadPlayers(g).filter(p => (s.lg === -2 || p.ab.lg === s.lg) && (!club || p.ab.team.name === club)).map(p => ({ p, i: -1 })));
  const list = all.filter(q => !at || (at === 'LEY' ? q.p.leg : q.p.pos === at)).map(q => ({ ...q, ask: askOf(g, q.i, q.p) })).filter(q => !s.can || q.ask <= g.mk.cash[g.me]); return list.sort([(a, b) => b.p.q - a.p.q || a.ask - b.ask, (a, b) => a.ask - b.ask || b.p.q - a.p.q, (a, b) => a.p.age - b.p.age || b.p.q - a.p.q][s.ord]);
}
function sellList() { const g = dt.g, c = myClubOf(g), rank = p => g.mk.offers.some(o => o.id === p.id) ? 0 : g.mk.sale.includes(p.id) ? 1 : 2; return c.sq.map(p => ({ p })).sort((a, b) => rank(a.p) - rank(b.p) || POSITIONS.indexOf(a.p.pos) - POSITIONS.indexOf(b.p.pos) || b.p.q - a.p.q); }
function shopPage(col, list) { const s = shop(), n = shopRows(col), pages = Math.max(1, Math.ceil(list.length / n)); s.pg[col] = clamp(s.pg[col], 0, pages - 1); return { rows: list.slice(s.pg[col] * n, s.pg[col] * n + n), pages }; }
function shopRowBack(i, hot, c, col) { const y = shopTop(col) + i * 13; px(hot ? '#7a5f94' : c, 4, y, 208, 12); if (hot) { px(GOLD, 4, y, 208, 1); px(GOLD, 4, y + 11, 208, 1); } return y + 3; }
function shortName(s, w) { if (textWidth(s, 1) <= w) return s; while (textWidth(s + '.', 1) > w) s = s.slice(0, -1); return s + '.'; }
function drawBuy() {
  const g = dt.g, s = shop(), mk = g.mk, cash = mk.cash[g.me], { rows, pages } = shopPage(0, buyList()), open = windowLeft(g); T2('FICHAR', 6, 8, GOLD); T1('CAJA ' + cashOf(cash), 6, 29, cash < 0 ? CORAL : MINT); T1(windowText(g), 210, 29, open ? MINT : CORAL, 'r');
  T1('JUGADOR', 18, 69, SOFT); T1('EDAD', 104, 69, SOFT, 'c'); T1('NOTA', 126, 69, SOFT, 'c'); T1('SUELDO', 168, 69, SOFT, 'r'); T1('PIDEN', 208, 69, SOFT, 'r');
  rows.forEach(({ p, i, ask }, k) => { const no = mk.no.includes(p.id), y = shopRowBack(k, p.id === s.id[0], k % 2 ? '#2b2040' : CARD, 0); if (p.ab) drawFlag(p.ab.team.flag, 6, y - 2, 9, 9); else if (i >= 0) shieldAt(i, 6, y - 2, 9); else T1('L', 11, y, p.leg ? GOLD : TEAL, 'c'); T1(shortName(p.name, 62), 18, y, no ? DIM : p.leg ? GOLD : CREAM); T1(p.pos, 82, y, SOFT); T1(p.age, 104, y, SOFT, 'c'); T1(p.q, 126, y, qCol(p.q), 'c'); T1(cashOf(wageOf(p)), 168, y, SOFT, 'r'); T1(no ? 'NO' : cashOf(ask), 208, y, no || ask > cash ? DIM : CREAM, 'r'); });
  if (!rows.length) T1('NADIE CON ESE FILTRO', 108, shopTop(0) + 20, DIM, 'c'); const q = buyPick(), y = H - 94; card(6, y, 204, 66);
  if (!q) { T1(s.msg[0] || 'TOCA UN JUGADOR PARA NEGOCIAR', 108, y + 16, s.msg[0] ? (s.good[0] ? MINT : CORAL) : SOFT, 'c'); T1(s.lg === -1 ? 'L: SIN CLUB. EN DORADO: LEYENDA' : 'DEL EXTERIOR TIENES ' + abroadCount(g) + ' DE ' + ABROAD.max, 108, y + 30, s.lg === -1 ? DIM : GOLD, 'c'); T1('PÁGINA ' + (s.pg[0] + 1) + ' DE ' + pages, 108, y + 44, DIM, 'c'); return; }
  const why = whyNot(g, q.p.id, roundK(q.ask * MK.low)), after = forecast(g, wageOf(q.p)), worst = myClubOf(g).sq.filter(p => p.pos === q.p.pos).sort((a, b) => b.q - a.q); fit(q.p.name, 11, y + 4, 120); T1(q.p.leg ? 'LEYENDA: SOLO UN AÑO' : q.p.ab ? q.p.ab.team.name : q.i < 0 ? 'SIN CLUB' : g.clubs[q.i].name, 205, y + 7, SOFT, 'r');
  T1(q.p.pos + ' ' + q.p.q + '. TUS ' + q.p.pos + ': ' + worst.slice(0, 5).map(p => p.q).join(' '), 11, y + 18, SOFT); T1('CON ÉL TE QUEDA ' + signed(after) + ' POR FECHA', 11, y + 27, after < 0 ? CORAL : MINT); T1(s.msg[0] || why || (q.p.ab ? q.p.w > 1 ? 'POR VENIR A TU LIGA PIDE ' + Math.round((q.p.w - 1) * 100) + '% MÁS DE SUELDO' : 'INCLUYE EL PASE INTERNACIONAL' : 'OFERTA BAJA: SI DICEN NO, YA NO NEGOCIAN'), 11, y + 36, s.msg[0] ? (s.good[0] ? MINT : CORAL) : why ? CORAL : TEAL);
}
const buyPick = () => { const s = shop(); return s.id[0] ? buyList().find(q => q.p.id === s.id[0]) : null; };
const pager = (col, pages) => [['<', -1, 180], ['>', 1, 196]].map(([label, d, x]) => ({ x, y: 38, w: 14, h: 13, label, col: LILAC, size: 1, act: () => { const s = shop(); s.pg[col] = (s.pg[col] + d + pages) % pages; } }));
const shopBack = () => ({ x: 6, y: H - 24, w: 204, h: 20, label: 'OFICINA', col: GOLD, size: 2, act: () => dtGo('dthub') });
function shopTap(col, id) { const s = shop(); s.id[col] = s.id[col] === id ? 0 : id; s.msg[col] = ''; s.ask = 0; }
function buyButtons() {
  const g = dt.g, s = shop(), { rows, pages } = shopPage(0, buyList()), q = buyPick(), f = (x, w, label, act, on) => ({ x, y: 38, w, h: 13, label, col: on ? GOLD : TEAL, size: 1, act: () => { act(); s.pg[0] = 0; s.id[0] = 0; s.msg[0] = ''; } });
  const list = [f(6, 48, ['TODOS', ...POSITIONS, 'LEYENDAS'][s.pos], () => { s.pos = (s.pos + 1) % 6; }, s.pos), f(56, 62, 'POR ' + SHOP_ORDER[s.ord], () => { s.ord = (s.ord + 1) % 3; }), f(120, 58, 'ME ALCANZA', () => { s.can = !s.can; }, s.can), ...findButtons(), ...pager(0, pages), ...rows.map((r, k) => ({ x: 4, y: shopTop(0) + k * 13, w: 208, h: 13, ghost: true, act: () => shopTap(0, r.p.id) })), shopBack()];
  if (q) { const go = low => { const r = bid(g, q.p.id, low); shopSay(0, r); if (r.ok) s.id[0] = 0; }, low = roundK(q.ask * MK.low); if (!whyNot(g, q.p.id, q.ask)) list.push({ x: 10, y: H - 48, w: 96, h: 16, label: 'PAGAR ' + cashOf(q.ask), col: GOLD, size: 1, act: () => go(false) }); if (!whyNot(g, q.p.id, low)) list.push({ x: 110, y: H - 48, w: 96, h: 16, label: 'OFRECER ' + cashOf(low), col: LILAC, size: 1, act: () => go(true) }); }
  return list;
}
const sellPick = () => { const s = shop(), p = s.id[1] ? byId(myClubOf(dt.g), s.id[1]) : null; return p || null; };
function drawSell() {
  const g = dt.g, s = shop(), mk = g.mk, c = myClubOf(g), { rows, pages } = shopPage(1, sellList()), per = forecast(g); T2('VENDER', 6, 8, GOLD); T1('PLANTEL ' + c.sq.length + '/' + MK.max, 6, 29, SOFT); T1('SUELDOS ' + cashOf(payroll(c)) + ' POR FECHA', 210, 29, SOFT, 'r'); T1('TE QUEDA ' + signed(per) + ' POR FECHA', 6, 42, per < 0 ? CORAL : MINT);
  T1('JUGADOR', 26, 54, SOFT); T1('EDAD', 104, 54, SOFT, 'c'); T1('NOTA', 126, 54, SOFT, 'c'); T1('SUELDO', 168, 54, SOFT, 'r'); T1('VALE', 208, 54, SOFT, 'r');
  rows.forEach(({ p }, k) => { const o = mk.offers.find(q => q.id === p.id), on = mk.sale.includes(p.id), y = shopRowBack(k, p.id === s.id[1], o ? '#245044' : on ? CARD2 : k % 2 ? '#2b2040' : CARD, 1); T1(p.pos, 7, y, c.xi.includes(p.id) ? GOLD : DIM); T1(p.name, 26, y, p.leg ? GOLD : p.mad ? '#e8976a' : bought(g, p) ? TEAL : CREAM); T1(p.age, 104, y, SOFT, 'c'); T1(p.q, 126, y, qCol(p.q), 'c'); T1(cashOf(wageOf(p)), 168, y, SOFT, 'r'); T1((o ? 'DAN ' : '') + cashOf(o ? o.sum : priceOf(p)), 208, y, o ? MINT : on ? GOLD : CREAM, 'r'); });
  const p = sellPick(), y = H - 94; card(6, y, 204, 66); if (!p) { T1(s.msg[1] || 'TOCA UN JUGADOR PARA VENDERLO', 108, y + 16, s.msg[1] ? (s.good[1] ? MINT : CORAL) : SOFT, 'c'); T1('PUESTO EN DORADO: ES TITULAR', 108, y + 30, DIM, 'c'); T1('PÁGINA ' + (s.pg[1] + 1) + ' DE ' + pages, 108, y + 44, DIM, 'c'); return; }
  const o = mk.offers.find(q => q.id === p.id), why = whyKeep(g, p); fit(p.name, 11, y + 4, 120); T1(mk.sale.includes(p.id) ? 'EN VENTA' : '', 205, y + 7, GOLD, 'r'); T1('VALE ' + cashOf(priceOf(p)) + ' - COBRA ' + cashOf(wageOf(p)) + ' POR FECHA', 11, y + 18, SOFT);
  T1(o ? buyerName(g, o) + ' OFRECE ' + cashOf(o.sum) : 'SIN OFERTAS POR AHORA', 11, y + 27, o ? MINT : DIM); T1(s.msg[1] || why || (o ? o.final ? 'ES SU ÚLTIMA OFERTA' : 'PIDE MÁS, PERO SE PUEDEN IR' : 'EN VENTA PAGAN MÁS, PERO HAY QUE ESPERAR'), 11, y + 36, s.msg[1] ? (s.good[1] ? MINT : CORAL) : why ? CORAL : TEAL);
}
function sellButtons() {
  const g = dt.g, s = shop(), { rows, pages } = shopPage(1, sellList()), p = sellPick(), o = p && g.mk.offers.find(q => q.id === p.id), list = [...pager(1, pages), ...rows.map((r, k) => ({ x: 4, y: shopTop(1) + k * 13, w: 208, h: 13, ghost: true, act: () => shopTap(1, r.p.id) })), shopBack()];
  if (!p || whyKeep(g, p)) return list; const b = (i, label, col, act) => list.push({ x: i ? 110 : 10, y: H - 48, w: 96, h: 16, label, col, size: 1, act }), done = r => { shopSay(1, r); if (r.ok) s.id[1] = 0; };
  if (o) { const all = offerButtons(g, o, r => { shopSay(1, r); if (!byId(myClubOf(g), p.id)) s.id[1] = 0; }), w = Math.floor(198 / all.length); all.forEach(([label, col, act], i) => list.push({ x: 10 + i * w, y: H - 48, w: w - 3, h: 16, label, col, size: 1, act })); return list; }
  b(0, g.mk.sale.includes(p.id) ? 'QUITAR DE VENTA' : 'PONER EN VENTA', TEAL, () => shopSay(1, toggleSale(g, p.id)));
  b(1, s.ask === p.id ? '¿SEGURO? TOCA OTRA VEZ' : 'VENDER YA: ' + cashOf(quickPrice(p)), s.ask === p.id ? CORAL : LILAC, () => { if (s.ask !== p.id) { s.ask = p.id; s.msg[1] = ''; return; } done(sell(g, p.id, quickPrice(p), -1)); }); return list;
}
