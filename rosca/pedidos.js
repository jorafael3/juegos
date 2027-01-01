'use strict';
/* Modo DIRECTOR TÉCNICO, parte 12: lo que decide el DT y lo que decide la directiva, y la pantalla para poner tu nombre.
   El DT pide fichajes y opina sobre ventas y aumentos; la directiva responde según la caja y lo que confía en ti (g.coach.trust).
   Entradas, patrocinador y obras las maneja ella sola: las pantallas de club.js quedan para el futuro modo CLUB. */

const ASK = {
  max: 3,                 // pedidos por ventana
  share: 0.45, per: 180,  // parte de la caja que te presta: share + confianza / per
  yes: 0.3, trust: 130,   // probabilidad de que paguen lo que piden: yes + confianza / trust
  loss: 0.25,             // pérdida por fecha que aceptan, en planillas
  near: 9,                // cuánta nota puede perder el jugador que te proponen a cambio
  spare: 2.5,             // planillas que deben quedar en caja para empezar una obra
};

// ---------- Fichajes: tú pides, ellos pagan ----------
const asksLeft = g => Math.max(0, ASK.max - (g.mk.req || 0));
const boardLimit = g => Math.max(0, Math.floor(g.mk.cash[g.me] * Math.min(1, ASK.share + g.coach.trust / ASK.per)));
const tooDear = (g, p) => forecast(g, wageOf(p)) < -ASK.loss * g.mk.ref[g.me]; // su sueldo hunde las cuentas
function whyNoAsk(g, p) { return whyNot(g, p.id, 0) || (g.mk.alt === p.id ? '' : asksLeft(g) ? '' : 'YA HICISTE TUS ' + ASK.max + ' PEDIDOS DE ESTE MERCADO'); }
function askBoard(g, id) { // pides un jugador; devuelve la respuesta y, si proponen a otro, su id en alt
  const mk = g.mk, p = findPlayer(g, id), why = p ? whyNoAsk(g, p) : 'YA NO ESTÁ DISPONIBLE'; if (why) return { ok: false, text: why };
  const ask = askOf(g, ownerOf(g, id), p), low = roundK(ask * MK.low), lim = boardLimit(g), done = r => r.ok ? { ok: true, text: 'LLEGA ' + p.name + ': LA DIRECTIVA LO FICHÓ' } : r;
  if (mk.alt === id) { mk.alt = 0; return done(bid(g, id, false)); } // era idea de ellos: no discuten
  mk.req = (mk.req || 0) + 1; mk.alt = 0;
  if (tooDear(g, p)) return offerOther(g, p, lim, 'COBRA MUCHO');
  if (low > lim) return offerOther(g, p, lim, 'MUY CARO');
  if (ask <= lim && Math.random() < ASK.yes + g.coach.trust / ASK.trust) return done(bid(g, id, false));
  const r = bid(g, id, true); if (r.ok) return done(r); const cut = (mk.cut || {})[id];
  if (cut && !mk.no.includes(id)) { mk.req--; return { ok: false, text: 'SU CLUB LO DEJA EN ' + cashOf(cut) + ': VUELVE A PEDIRLO' }; } // ese pedido no se gasta
  return { ok: false, text: 'OFRECIERON ' + cashOf(low) + ' Y SU CLUB DIJO QUE NO' };
}
function offerOther(g, p, lim, why) { // te proponen a uno del mismo puesto que sí pueden pagar
  const all = findBuys(g, { pos: POSITIONS.indexOf(p.pos) + 1, ord: 0, can: true, lg: -2, club: 0 }), q = all.find(o => o.p.id !== p.id && !o.p.leg && o.ask <= lim && o.p.q >= p.q - ASK.near && !whyNot(g, o.p.id, o.ask) && !tooDear(g, o.p));
  if (!q) return { ok: false, text: why + ': LA DIRECTIVA DICE QUE NO' }; g.mk.alt = q.p.id; return { ok: false, alt: q.p, text: why + '. PROPONEN A ' + q.p.name + ' POR ' + cashOf(q.ask) };
}

// ---------- Ventas y aumentos: tú opinas, ellos deciden ----------
function keepOdds(g, o) { // probabilidad de que te hagan caso si pides que se quede
  const p = byId(myClubOf(g), o.id); return clamp(0.15 + g.coach.trust / 100 - Math.max(0, o.sum / priceOf(p) - 1) * 0.5 - (g.mk.cash[g.me] < 0 ? 0.3 : 0), 0.05, 0.95);
}
function opine(g, o, stay) {
  const p = byId(myClubOf(g), o.id); if (!p) return { ok: false, text: 'YA NO ESTÁ EN EL EQUIPO' };
  if (stay && Math.random() < keepOdds(g, o)) { g.mk.offers = g.mk.offers.filter(q => q !== o); return { ok: true, text: 'TE HICIERON CASO: ' + p.name + ' SE QUEDA' }; }
  const r = takeOffer(g, o.id); return !r.ok ? r : stay ? { ok: false, text: 'LO VENDIERON IGUAL: ' + p.name + ' SE VA POR ' + cashOf(o.sum) } : { ok: true, text: p.name + ' SE VA POR ' + cashOf(o.sum) };
}
const opinionButtons = (g, o, say) => [['QUE SE VAYA', TEAL, () => say(opine(g, o, false))], ['QUE SE QUEDE', GOLD, () => say(opine(g, o, true))]];
function boardSells(g) { // ofertas que no contestaste: deciden solos si el mercado sigue abierto. Devuelve las noticias
  const news = []; for (const o of [...g.mk.offers]) { const p = byId(myClubOf(g), o.id); if (!p || whyKeep(g, p) || Math.random() > (g.mk.cash[g.me] < 0 ? 0.7 : o.sum > priceOf(p) * 1.2 ? 0.45 : 0.15)) continue; if (takeOffer(g, o.id).ok) news.push('SIN TU OPINIÓN, VENDIERON A ' + p.name + ' POR ' + cashOf(o.sum)); } return news;
}
function backRaise(g, yes) { // apoyas el aumento, o dices que espere
  if (!yes) return answerRaise(g, 0); return answerRaise(g, g.mk.cash[g.me] >= 0 && Math.random() < ASK.yes + g.coach.trust / ASK.trust ? 2 : 1);
}

// ---------- Lo que la directiva maneja sola ----------
function boardAffairs(g) { // después de cada fecha; devuelve las noticias
  const c = g.mk.cl, h = nextHome(g); if (!c.spon) signDeal(g, 0);
  if (h) c.ticket = [1, 0, 2].map(k => ({ k, v: crowdGuess(g, k).money * (k === 2 ? 0.93 : 1) })).sort((a, b) => b.v - a.v)[0].k; // cara solo si conviene de verdad: aleja hinchas
  if (c.full < 3 || windowLeft(g) || whyNoWork(g) || g.mk.cash[g.me] - workCost(g) < ASK.spare * g.mk.ref[g.me]) return []; buildStand(g); return ['LA DIRECTIVA EMPIEZA A AMPLIAR EL ESTADIO'];
}

// ---------- Tu nombre ----------
const NAME_MAX = 16, NAME_KEYS = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'], coachName = g => g.coach && g.coach.name || 'EL DT';
const nameOk = s => typeof s === 'string' && s.length <= NAME_MAX && /^[A-ZÑÁÉÍÓÚÜ]+( [A-ZÑÁÉÍÓÚÜ]+)*$/.test(s);
function askName(then) { const last = localStorage.getItem('rosca.dt.nombre'); Object.assign(dt, { name: nameOk(last) ? last : '', then }); dtGo('dtname'); }
function typeName(ch) { const s = dt.name; dt.note = ''; if (ch === '<') dt.name = s.slice(0, -1); else if (s.length < NAME_MAX && (ch !== ' ' || (s && !s.endsWith(' ')))) dt.name += ch; }
function nameDone() {
  const s = dt.name.trim(); if (s.length < 2) { dt.note = 'ESCRIBE AL MENOS 2 LETRAS'; return; } dt.name = s;
  try { localStorage.setItem('rosca.dt.nombre', s); } catch (_) { /* sin espacio: solo no se recordará para la próxima */ } dt.then(s);
}
const nameY = () => Math.round((H - 300) / 2) + 20;
function drawName() {
  const y = nameY(), s = dt.name; T2('DIRECTOR TÉCNICO', 6, 8, GOLD); T2('¿CÓMO TE LLAMAS?', 108, y + 18, CREAM, 'c'); T1('ASÍ TE CONOCERÁN EN EL CLUB Y EN EL DIARIO', 108, y + 36, SOFT, 'c');
  card(6, y + 52, 204, 30); const w = textWidth(s, 2); T2(s, 108, y + 62, GOLD, 'c'); if (s.length < NAME_MAX && S.time % 1 < 0.6) px(CREAM, 108 + (s ? w / 2 + 3 : 0), y + 61, 2, 12);
  T1(dt.note || s.length + ' DE ' + NAME_MAX, 108, y + 88, dt.note ? CORAL : DIM, 'c');
}
function nameButtons() {
  const y = nameY() + 102, key = (x, r, w, label, ch, col = LILAC) => ({ x, y: y + r * 27, w, h: 24, label, col, size: 2, act: () => typeName(ch) });
  return [...NAME_KEYS.flatMap((row, r) => [...row].map((ch, i) => key((r === 2 ? 15 : 4) + i * 21, r, 19, ch, ch))), key(162, 2, 50, 'BORRAR', '<', CORAL), key(4, 3, 82, 'ESPACIO', ' ', DIM), { x: 90, y: y + 81, w: 122, h: 24, label: 'LISTO', col: GOLD, size: 2, act: nameDone }].map(b => b.label === 'BORRAR' ? { ...b, size: 1 } : b);
}
addEventListener('keydown', e => { // en la PC también se puede escribir
  if (S.mode !== 'dtname' || e.ctrlKey || e.metaKey || e.altKey) return; const ch = e.key === 'Backspace' ? '<' : e.key.toUpperCase();
  if (e.key === 'Enter') nameDone(); else if (ch === '<' || /^[A-ZÑÁÉÍÓÚÜ ]$/.test(ch)) { e.preventDefault(); typeName(ch); }
});
