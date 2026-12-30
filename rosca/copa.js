'use strict';
/* Modo DIRECTOR TÉCNICO, parte 6: la copa. Eliminación directa a un partido, entre fechas de la liga, con los mismos clubes.
   Los mejores planteles entran en cuartos y el resto juega una previa. Empate: penales. La final es en cancha neutral.
   Todo vive en g.cup (null si la temporada iba muy avanzada al estrenarse) y se guarda con la carrera. */

const CUP = {
  names: ['PREVIA', 'CUARTOS', 'SEMIFINAL', 'FINAL'], at: [0.15, 0.4, 0.65, 0.9], // cuándo se juega, como parte de la liga
  prize: [0.5, 1, 1.5, 3], second: 1, gate: 0.9,   // premio por ganar cada ronda, al subcampeón y taquilla de la final, en planillas promedio
  pull: [1.1, 1.25, 1.4], rest: 0.45, kick: 0.9,   // público extra por ronda, descanso tras jugar entre semana y segundos por penal
};

// ---------- Sorteo ----------
function newCup(g) {
  const n = g.clubs.length, left = g.fix.length - g.round; if (left < 5) { g.cup = null; return; }
  const rank = g.clubs.map((_, i) => i).sort((a, b) => clubMedia(g.clubs[b]) - clubMedia(g.clubs[a])); // los primeros no juegan la previa
  g.cup = { stage: 0, when: CUP.at.map(k => g.round + Math.floor(left * k)), byes: rank.slice(0, 16 - n), ties: [drawTies(rank.slice(16 - n))], champ: -1, out: -1, last: null }; cupSkip(g);
}
function drawTies(list) { const a = shuffle(list), out = []; for (let i = 0; i < a.length; i += 2) out.push({ h: a[i], a: a[i + 1], s: null, p: null, w: -1 }); return out; }
function cupOk(g) {
  const c = g.cup, club = i => Number.isInteger(i) && !!g.clubs[i]; if (c === null) return true;
  return !!c && Number.isInteger(c.stage) && c.stage >= 0 && c.stage <= 4 && Array.isArray(c.when) && c.when.length === 4 && c.when.every(Number.isFinite) && Array.isArray(c.byes) && c.byes.every(club) && Array.isArray(c.ties) && c.ties.length === Math.min(4, c.stage + 1) && c.ties.every((t, k) => t.length === [g.clubs.length - 8, 4, 2, 1][k] && t.every(q => club(q.h) && club(q.a) && (k >= c.stage || club(q.w) && Array.isArray(q.s)))) && (c.stage < 4 || club(c.champ)) && (!c.last || Array.isArray(c.last.score) && Array.isArray(c.last.ev));
}

// ---------- Calendario ----------
const cupDue = g => !!g.cup && g.cup.stage < 4 && g.round >= g.cup.when[g.cup.stage];
const cupTie = g => cupDue(g) ? g.cup.ties[g.cup.stage].find(t => t.h === g.me || t.a === g.me) || null : null; // tu partido de copa pendiente
function cupSkip(g) { const news = []; while (cupDue(g) && !cupTie(g)) news.push(...playStage(g)); return news; } // rondas que no juegas
function cupStatus(g) { // cómo vas, en una línea
  const c = g.cup; if (!c) return 'LA COPA EMPIEZA LA PRÓXIMA TEMPORADA'; if (c.champ === g.me) return '¡ERES EL CAMPEÓN!'; if (c.out >= 0) return c.out === 3 ? 'SUBCAMPEÓN' : 'ELIMINADO EN ' + CUP.names[c.out];
  const n = c.when[c.stage] - g.round; return (c.byes.includes(g.me) && c.stage === 0 ? 'ENTRAS EN CUARTOS' : 'SIGUES EN CARRERA') + (n > 0 ? ': ' + CUP.names[c.stage] + ' EN ' + n + (n === 1 ? ' FECHA' : ' FECHAS') : '');
}

// ---------- Público ----------
function cupCrowd(g, tie, ticket) {
  const st = g.cup.stage, u = g.mk.cl; if (st === 3) return { n: 40000, cap: 40000, fill: 1, wet: false, neutral: true, money: Math.round(u.unit * CUP.gate) }; // los dos finalistas cobran lo mismo
  const wet = rainAt(g, 'copa' + st, tie.h), want = interest(g, tie.h, tie.a) * CUP.pull[st]; return tie.h === g.me ? crowdAt(g, want, ticket === undefined ? u.ticket : ticket, wet) : { n: 0, cap: 0, fill: clamp(want * (wet ? 0.85 : 1), 0.2, 1), wet, money: 0 };
}
const crowdNext = (g, ticket) => { const t = cupTie(g); return t ? cupCrowd(g, t, ticket) : crowdNow(g, ticket); };

// ---------- Penales ----------
function shootout(m) { // cinco por lado y muerte súbita; patean primero los mejores
  const list = m.t.map(t => t.xi.filter(Boolean).sort((a, b) => b.q - (b.pos === 'POR' ? 40 : 0) - a.q + (a.pos === 'POR' ? 40 : 0))), first = Math.random() < 0.5 ? 0 : 1, n = [0, 0], shot = [0, 0], kicks = [];
  const settled = () => { const [a, b] = shot; return a >= 5 && b >= 5 ? a === b && n[0] !== n[1] : n[0] > n[1] + Math.max(0, 5 - b) || n[1] > n[0] + Math.max(0, 5 - a); };
  while (!settled()) { const s = kicks.length % 2 ? 1 - first : first, p = list[s][shot[s] % list[s].length], gk = m.t[1 - s].xi[0], ok = Math.random() < clamp(0.76 + (p.q - (gk ? gk.q : 50)) * 0.006, 0.5, 0.92); shot[s]++; if (ok) n[s]++; kicks.push({ s, ok, name: p.name }); }
  m.pens = { kicks, n, t: 0 };
}
const cupWinner = m => { const [a, b] = m.pens ? m.pens.n : m.t.map(t => t.goals); return a > b ? 0 : 1; };

// ---------- Se juega una ronda ----------
function playStage(g, mine) { // mine: tu partido ya terminado; devuelve las noticias
  const c = g.cup, st = c.stage, ties = c.ties[st], unit = g.mk.cl.unit, news = [];
  for (const tie of ties) {
    const own = tie.h === g.me || tie.a === g.me; if (own && !mine) repairXI(myClubOf(g));
    const m = own && mine ? mine : runMatch(Object.assign(newMatch(g, [tie.h, tie.a]), { cup: st + 1, crowd: own ? cupCrowd(g, tie) : st === 3 ? { neutral: true } : undefined })), w = cupWinner(m); filed(g, m);
    tie.s = m.t.map(t => t.goals); tie.p = m.pens ? m.pens.n : null; tie.w = w ? tie.a : tie.h; const lost = w ? tie.h : tie.a, pay = [[tie.w, CUP.prize[st]], ...(st === 3 ? [[lost, CUP.second]] : [])]; let won = 0;
    for (const [i, k] of pay) { const sum = roundK(unit * k); g.mk.cash[i] += sum; if (i === g.me) won = sum; }
    m.t.forEach(t => { [...t.xi, ...t.off].forEach(p => { if (!p) return; if (p.inj) p.inj--; if (p.sus) p.sus--; p.en = Math.round(p.en + (100 - p.en) * CUP.rest); }); });
    if (own) { const cr = m.crowd, gate = cr ? cr.money : 0; g.mk.cash[g.me] += gate; g.mk.sum.cup += gate + won; if (lost === g.me) c.out = st; c.last = { stage: st, h: tie.h, a: tie.a, score: tie.s, pens: tie.p, win: tie.w === g.me, won, crowd: cr, ev: m.ev.filter(e => ['goal', 'red', 'injury'].includes(e.k)) }; }
    for (const i of [tie.h, tie.a]) { const k = g.clubs[i]; if (i === g.me) news.push(...repairXI(k)); else k.xi = bestXI(k, k.form); }
  }
  if (ties.some(t => t.h === g.me || t.a === g.me)) { coachGame(g, c.last); boardCup(g, c.last); }
  const wins = ties.map(t => t.w); c.stage++; if (st === 3) { c.champ = wins[0]; news.push(c.champ === g.me ? '¡GANASTE LA COPA!' : g.clubs[c.champ].name + ' GANÓ LA COPA'); return news; }
  c.ties.push(drawTies(st === 0 ? [...c.byes, ...wins] : wins)); const next = c.ties[st + 1].find(t => t.h === g.me || t.a === g.me); if (next) news.push('COPA: EN ' + CUP.names[st + 1] + ' TE TOCA ' + g.clubs[next.h === g.me ? next.a : next.h].name); return news;
}
function cupYear(g) { // al cerrar la temporada; si quedó algo sin jugar, se juega ahora
  const c = g.cup; if (!c) return null; while (c.stage < 4) playStage(g); return { champ: g.clubs[c.champ].name, won: c.champ === g.me, text: cupStatus(g) };
}

// ---------- Pantallas ----------
const penText = p => p ? ' (' + p.join('-') + ')' : '', cupPrize = (g, k) => cashOf(roundK(g.mk.cl.unit * k));
function drawCup() { // cuadro completo, ronda por ronda
  const g = dt.g, c = g.cup; T2('COPA', 6, 8, GOLD); T1(cupStatus(g), 6, 29, c && c.champ === g.me ? GOLD : c && c.out >= 0 ? CORAL : MINT); if (!c) return; let y = 41;
  CUP.names.forEach((name, st) => {
    const ties = c.ties[st] || Array(4 >> (st - 1)).fill(null), n = c.when[st] - g.round; T1(name, 6, y, GOLD); T1(st < c.stage ? 'JUGADA' : n > 0 ? 'EN ' + n + (n === 1 ? ' FECHA' : ' FECHAS') : '¡AHORA!', 210, y, st < c.stage ? DIM : n > 0 ? SOFT : MINT, 'r'); y += 9;
    for (const t of ties) {
      const own = t && (t.h === g.me || t.a === g.me); px(own ? '#7a5f94' : CARD, 4, y, 208, 12); if (!t) T1('POR DEFINIR', 108, y + 4, DIM, 'c');
      else { const col = i => t.w < 0 ? i === g.me ? GOLD : CREAM : t.w === i ? i === g.me ? GOLD : CREAM : DIM; shieldAt(t.h, 6, y + 1, 9); shieldAt(t.a, 201, y + 1, 9); T1(g.clubs[t.h].name, 19, y + 4, col(t.h)); T1(g.clubs[t.a].name, 197, y + 4, col(t.a), 'r'); T1(t.s ? t.s.join('-') + penText(t.p) : 'VS', 108, y + 4, t.s ? CREAM : SOFT, 'c'); } y += 13;
    } y += 4;
  });
  if (c.stage === 0 && c.byes.length) wrapText('YA ESTÁN EN CUARTOS: ' + c.byes.map(i => g.clubs[i].name).join(', '), 1, 202).forEach(l => { if (y < H - 32) T1(l, 6, y, SOFT); y += 8; });
}
function drawCupInfo() {
  const g = dt.g, u = g.mk.cl.unit, won = g.hist.filter(h => h.cup); T2('PREMIOS', 6, 8, GOLD); let y = 32; const row = (a, b, col = CREAM) => { px((y - 32) / 13 % 2 ? '#2b2040' : CARD, 4, y, 208, 12); T1(a, 9, y + 4, col); T1(b, 207, y + 4, MINT, 'r'); y += 13; };
  row('GANAR LA PREVIA', cupPrize(g, CUP.prize[0])); row('GANAR EN CUARTOS', cupPrize(g, CUP.prize[1])); row('GANAR LA SEMIFINAL', cupPrize(g, CUP.prize[2])); row('SER SUBCAMPEÓN', cupPrize(g, CUP.second)); row('GANAR LA COPA', cupPrize(g, CUP.prize[3]), GOLD); row('ENTRADAS DE LA FINAL', cashOf(Math.round(u * CUP.gate))); y += 8;
  ['SE JUEGA A UN SOLO PARTIDO. EMPATE: PENALES', 'DE LOCAL VA MÁS GENTE QUE EN LA LIGA', 'LA FINAL ES EN CANCHA NEUTRAL', 'CANSA: PIENSA A QUIÉN GUARDAS PARA LA LIGA'].forEach(t => { T1(t, 6, y, TEAL); y += 10; }); y += 6;
  T1('ESTE AÑO LA COPA TE DEJÓ ' + cashOf(g.mk.sum.cup), 6, y, SOFT); y += 16; T1('TUS COPAS', 6, y, GOLD); y += 12; if (!won.length) T1('TODAVÍA NINGUNA', 6, y, DIM); else { drawTrophy(28, y); T2('X' + won.length, 54, y + 14, GOLD); T1('TEMPORADAS: ' + won.slice(-8).map(h => h.season).join(', '), 80, y + 18, SOFT); }
}
function drawCupResult() {
  const g = dt.g, l = g.cup.last, last = l.stage === 3; T2('COPA', 6, 8, GOLD); T1(CUP.names[l.stage], 54, 11, SOFT); card(6, 28, 204, 44); shieldAt(l.h, 14, 34, 22); shieldAt(l.a, 180, 34, 22); text(l.score.join('-'), 108, 35, 5, CREAM, 'c', null); T1(g.clubs[l.h].name, 14, 63, SOFT); T1(g.clubs[l.a].name, 202, 63, SOFT, 'r'); let y = 78;
  if (l.pens) { T2('PENALES ' + l.pens.join('-'), 108, y, l.win ? GOLD : CORAL, 'c'); y += 15; }
  const rows = [0, 1].map(s => l.ev.filter(e => e.s === s).slice(0, 7)); rows.forEach((r, s) => r.forEach((e, i) => T1((s ? '' : e.min + "' ") + e.name + (e.k === 'red' ? ' ROJA' : e.k === 'injury' ? ' LESIÓN' : '') + (s ? ' ' + e.min + "'" : ''), s ? 208 : 8, y + i * 8, e.k === 'goal' ? CREAM : CORAL, s ? 'r' : 'l'))); y += Math.max(1, ...rows.map(r => r.length)) * 8 + 6;
  card(6, y, 204, 26, l.win ? '#24513a' : '#5c2a33'); T2(l.win ? last ? '¡CAMPEÓN DE COPA!' : '¡PASASTE DE RONDA!' : last ? 'SUBCAMPEÓN' : 'ELIMINADO', 108, y + 8, l.win ? MINT : CORAL, 'c'); y += 34;
  if (l.won) { T1('PREMIO', 8, y, SOFT); T1(signed(l.won), 208, y, MINT, 'r'); y += 10; } if (l.crowd && l.crowd.money) { T1('ENTRADAS: ' + people(l.crowd.n) + ' PERSONAS', 8, y, SOFT); T1(signed(l.crowd.money), 208, y, MINT, 'r'); y += 10; } y += 4;
  if (l.win && last && y < H - 76) { drawTrophy(108, y); y += 50; } g.news.slice(0, 5).forEach(n => { if (y < H - 32) T1(n, 8, y, n.startsWith('OFERTA') ? MINT : /^(COPA|¡)/.test(n) ? GOLD : CORAL); y += 9; });
}
const cupBack = () => [{ x: 6, y: H - 24, w: 204, h: 20, label: 'OFICINA', col: GOLD, size: 2, act: () => dtGo('dthub') }];
function finishCupMatch() { const g = dt.g, offers = g.news.filter(n => n.startsWith('OFERTA')); g.news = playStage(g, dt.m); g.news.push(...cupSkip(g), ...offers); dt.m = null; dtSave(); dtGo('dtcupres'); if (g.cup.last.win) { sfx.star(); if (g.cup.last.stage === 3) sfx.goal(); } }

// Tanda de penales sobre la cancha: aparece un tiro tras otro
const pensShown = m => Math.min(m.pens.kicks.length, Math.floor(m.pens.t / CUP.kick)), pensDone = m => !m.pens || pensShown(m) >= m.pens.kicks.length;
function pensTick(m, d) { const a = pensShown(m); m.pens.t += d; const b = pensShown(m); if (b > a) { const k = m.pens.kicks[b - 1]; sfx.kick(); if (k.ok) sfx.net(); else sfx.thud(); if (b === m.pens.kicks.length) { if (cupWinner(m) === m.mine) sfx.goal(); else sfx.groan(); } } }
function drawPens(m, mid, x, w) {
  const seen = m.pens.kicks.slice(0, pensShown(m)), end = pensDone(m), k = seen[seen.length - 1]; px('#1a1326e8', x, mid - 34, w, 68); px(GOLD, x, mid - 34, w, 1); px(GOLD, x, mid + 33, w, 1);
  T2(end ? (cupWinner(m) === m.mine ? '¡GANASTE LA TANDA!' : 'PERDISTE LA TANDA') : 'PENALES', 108, mid - 28, end && cupWinner(m) !== m.mine ? CORAL : GOLD, 'c');
  [0, 1].forEach(s => { const all = seen.filter(q => q.s === s), y = mid - 11 + s * 15; shieldAt(s ? m.a : m.h, 18, y - 1, 11); all.slice(-10).forEach((q, i) => { px(INK, 38 + i * 13, y, 10, 10); px(q.ok ? MINT : CORAL, 39 + i * 13, y + 1, 8, 8); if (!q.ok) { pline(INK, 41 + i * 13, y + 3, 44 + i * 13, y + 6); pline(INK, 44 + i * 13, y + 3, 41 + i * 13, y + 6); } }); T2(all.filter(q => q.ok).length, 198, y, CREAM, 'r'); });
  T1(k ? k.name + (k.ok ? ' LO METE' : ' LO FALLA') : 'SE ACERCA EL PRIMERO...', 108, mid + 23, k ? k.ok ? MINT : CORAL : SOFT, 'c');
}
