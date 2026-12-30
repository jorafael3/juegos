'use strict';
/* Historia del torneo: sorteo, cuadro de ocho equipos y periódico.
   Los textos están en NEWS (titulares y crónicas) y VOICES (opiniones de la gente): edítalos con libertad.
   En ellos, m es el resumen del partido: me, riv, a, b (goles), star y villain (jugadores), weather, next... */

const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = list => list[Math.floor(Math.random() * list.length)];
// Favoritas: ganan más a menudo los cruces que no juegas, así que suelen esperar en las rondas finales
const FAVORITES = ['ARGENTINA', 'BRASIL', 'FRANCIA', 'ESPAÑA', 'INGLATERRA', 'ALEMANIA', 'PORTUGAL', 'HOLANDA', 'ITALIA', 'URUGUAY', 'COLOMBIA', 'CROACIA'];
const power = t => (t.club ? t.level >= 81 : FAVORITES.includes(t.name)) ? 3 : 1;

// ---------- Cuadro ----------
function startStory(team) {
  const others = shuffle(leagueOf(team).filter(t => t !== team)), big = others.filter(t => power(t) > 1).slice(0, 3); // siempre hay al menos tres favoritas
  const slots = shuffle([team, ...big, ...others.filter(t => !big.includes(t)).slice(0, 4)]);
  S.game = 'cup'; S.wkey = null; S.turn = 'me';
  S.cup = { team, round: 0, slots, alive: slots, fields: shuffle(RIVALS), path: [null, null, null], results: [], me: [], riv: [], shots: [], rivTypes: [], lineup: loadLineup(team), state: 'next',
    mood: power(team) > 1 ? 65 : 45, tally: {}, others: [], paper: null };
  setRival(); nextKick();
  const mine = slots.indexOf(team), foe = mine ^ 1; // la bolilla de tu rival sale al final
  S.cup.order = [mine, ...shuffle(slots.map((_, i) => i).filter(i => i !== mine && i !== foe)), foe]; S.cup.seen = 0;
  setMode('draw');
}
function setRival() {
  const c = S.cup, t = c.alive[c.alive.indexOf(c.team) ^ 1];
  c.path[c.round] = makeRival(t, c.fields[c.round], c.team);
}
const makeRival = (t, field, mine) => ({ ...field, name: t.name, flag: t.flag, squad: t.squad, kit: rivalKit(t.kit, mine.kit), power: power(t) });
// Juega los demás cruces de la ronda y deja en alive a los que siguen
function playOthers(won) {
  const c = S.cup, next = []; c.others = [];
  for (let i = 0; i < c.alive.length; i += 2) {
    const a = c.alive[i], b = c.alive[i + 1];
    if (a === c.team || b === c.team) { next.push(won ? c.team : a === c.team ? b : a); continue; }
    const winA = Math.random() < power(a) / (power(a) + power(b)), hi = Math.floor(rand(3, 6)), lo = Math.floor(rand(1, hi));
    c.others.push([a, b, winA ? hi : lo, winA ? lo : hi]); next.push(winA ? a : b);
  }
  c.alive = next;
}
function logShot(r, sh) { // guarda cada tiro propio para la crónica
  S.cup.shots.push({ name: S.kicker.name, type: r.type, kmh: Math.round(S.sc.D / sh.T * 3.6 * 1.15), drift: Math.abs(windDrift(S.sc, r.t)), curve: Math.abs(sh.C) });
}

// ---------- Sorteo ----------
const DRAW_START = 0.6, DRAW_STEP = 0.42, DRAW_LAST = 1.5;
const drawTime = k => DRAW_START + k * DRAW_STEP + (k === 7 ? DRAW_LAST - DRAW_STEP : 0); // momento en que se fija la bolilla k
function updateDraw() {
  const c = S.cup; while (c.seen < 8 && S.pt >= drawTime(c.seen)) { c.seen++; if (c.seen < 8) tone(520 + c.seen * 40, 700 + c.seen * 40, 0.09, 'square', 0.05); else { sfx.star(); S.cheer = 1.5; } }
}
function drawTap() {
  if (S.pt < drawTime(7)) { S.pt = drawTime(7); return; }
  if (S.pt > drawTime(7) + 0.4) { S.cup.paper = makePaper('draw'); setMode('paper'); }
}
function drawDraw() {
  const c = S.cup, done = c.seen === 8, y0 = Math.round((H - 340) * 0.4) + 56; shade('#1a1326e8');
  text('SORTEO', W / 2, y0 - 27, 4, GOLD, 'c');
  for (let i = 0; i < 4; i++) {
    const y = y0 + 4 + i * 50, mine = c.slots[i * 2] === c.team || c.slots[i * 2 + 1] === c.team, hot = mine && done;
    px(hot ? GOLD : INK, 14, y - 1, 188, 46); px(mine ? '#5a4468' : '#33264a', 15, y, 186, 44); px('#1a1326', 15, y + 22, 186, 1);
    for (const s of [0, 1]) {
      const k = c.order.indexOf(i * 2 + s), yy = y + 7 + s * 22;
      if (k < c.seen) { const t = c.slots[i * 2 + s]; drawFlag(t.flag, 21, yy, 16, 11); text(t.name, 45, yy + 1, 2, t === c.team ? GOLD : CREAM, 'l', null); }
      else if (k === c.seen) { // bolilla girando
        const pool = leagueOf(c.team), t = pool[Math.floor(S.time * 16) % pool.length]; drawFlag(t.flag, 21, yy, 16, 11); text(t.name, 45, yy + 1, 2, '#8a7f9c', 'l', null);
      } else { disc('#4c395b', 29, yy + 5, 5); disc('#6b5488', 28, yy + 4, 2); }
    }
  }
  const y = y0 + 210;
  if (done) { text('TE TOCA ' + c.path[0].name, W / 2, y, textWidth('TE TOCA ' + c.path[0].name, 2) > 200 ? 1 : 2, CREAM, 'c'); if (S.time % 1 < 0.65) text('LEER EL PERIÓDICO', W / 2, y + 22, 2, GOLD, 'c'); }
  else text('TOCA PARA SALTAR', W / 2, y + 22, 1, '#c9bfe0', 'c');
}

// ---------- Redacción ----------
const goals = n => n + (n === 1 ? ' GOL' : ' GOLES');
const NEWS = {
  draw: [
    [m => m.hard && !m.favorite, m => ['¡QUÉ SORTEO! TOCA ' + m.riv, 'NADIE QUERÍA ESE CRUCE'], m => m.me + ' DEBUTA CONTRA UNA DE LAS FAVORITAS.'],
    [m => m.hard, m => ['DUELO DE GIGANTES ANTE ' + m.riv], m => 'DOS CANDIDATAS A LA COPA SE CRUZAN DEMASIADO PRONTO.'],
    [m => m.favorite, m => [m.me + ' SALE COMO FAVORITA', 'OBLIGADOS A GANAR A ' + m.riv], m => 'EL SORTEO SONRÍE, PERO EN LOS TIROS LIBRES NO HAY RIVAL PEQUEÑO.'],
    [() => true, m => [m.me + ' YA TIENE RIVAL: ' + m.riv, 'A SOÑAR: PRIMERO, ' + m.riv], m => 'UN CRUCE PAREJO EN EL QUE CUALQUIERA PUEDE PASAR.'],
  ],
  win: [
    [m => m.champion, m => ['¡' + m.me + ' CAMPEÓN!', '¡LA COPA ES NUESTRA!'], m => 'HISTÓRICO: ' + m.me + ' VENCIÓ ' + m.score + ' A ' + m.riv + ' Y LEVANTÓ LA COPA. NADIE DUERME HOY.'],
    [m => m.sudden, m => ['¡INFARTO! PASAMOS EN MUERTE SÚBITA', 'SUFRIR TAMBIÉN ES GANAR'], m => 'TRAS EMPATAR EN CINCO TIROS, ' + m.me + ' DERROTÓ ' + m.score + ' A ' + m.riv + '.'],
    [m => m.margin >= 3, m => ['¡PALIZA A ' + m.riv + '!', '¡QUÉ BAILE! ' + m.score], m => m.me + ' NO TUVO PIEDAD Y RESOLVIÓ EL CRUCE POR ' + m.score + '.'],
    [m => m.hard, m => ['¡GOLPE EN LA MESA! CAE ' + m.riv], m => 'UNA DE LAS FAVORITAS SE VA A CASA: ' + m.score + ' Y FIESTA EN LAS CALLES.'],
    [m => m.margin === 1, m => ['¡POR LA MÍNIMA! ESTAMOS EN ' + m.nextRound, 'CON LO JUSTO, PERO ADENTRO'], m => m.me + ' SUFRIÓ HASTA EL FINAL PARA GANAR ' + m.score + ' A ' + m.riv + '.'],
    [() => true, m => ['¡A ' + m.nextRound + '!', m.me + ' SIGUE SOÑANDO'], m => 'TRIUNFO SERIO POR ' + m.score + ' ANTE ' + m.riv + '.'],
  ],
  loss: [
    [m => m.final, m => ['TAN CERCA... ' + m.riv + ' ES CAMPEÓN', 'LLANTO EN LA FINAL'], m => m.me + ' CAYÓ ' + m.score + ' Y SE QUEDÓ A UN PASO DE LA COPA.'],
    [m => m.sudden, m => ['CRUEL: ADIÓS EN MUERTE SÚBITA'], m => 'HUBO QUE IR MÁS ALLÁ DE LOS CINCO TIROS. AL FINAL, ' + m.score + ' PARA ' + m.riv + '.'],
    [m => m.margin >= 3, m => [m.club ? 'VERGÜENZA TOTAL' : 'VERGÜENZA NACIONAL', 'PARA OLVIDAR: ' + m.score], m => m.riv + ' FUE MUY SUPERIOR Y ' + m.me + ' NUNCA ENCONTRÓ EL RITMO.'],
    [m => m.favorite && !m.hard, m => ['¡BATACAZO! ' + m.riv + ' NOS ELIMINA'], m => 'LA FAVORITA SE VA ANTES DE TIEMPO: ' + m.score + '.'],
    [() => true, m => ['SE ACABÓ EL SUEÑO', 'ADIÓS CON LA CABEZA EN ALTO'], m => m.me + ' PELEÓ, PERO PERDIÓ ' + m.score + ' ANTE ' + m.riv + '.'],
  ],
};
// [condición, frases]. Las que hablan de algo concreto del partido salen antes que las genéricas
const VOICES = {
  draw: [
    [m => m.hard, ['CON ESE RIVAL, YO YA COMPRÉ PAÑUELOS.', '¿NO HABÍA OTRO? BUENO, A GANARLE AL GRANDE.', 'SI PASAMOS ESTA, SOMOS CAMPEONES.']],
    [m => m.favorite && !m.hard, ['SI NO GANAMOS ESTE, APAGO LA TELE UN MES.', 'CUIDADO CON LA CONFIANZA, SIEMPRE PASA.']],
    [m => m.windy, [m => 'DICEN QUE HABRÁ ' + m.weather + '. OJO CON EL VIENTO.', 'CON ESE CLIMA HAY QUE APUNTAR AL LADO.']],
    [() => true, ['YA PEDÍ EL DÍA LIBRE EN EL TRABAJO.', m => 'TODA MI FE EN ' + m.star + '.', 'MI ABUELA SOÑÓ QUE GANÁBAMOS LA COPA.', 'YO ME CONFORMO CON NO PERDER 5-0.', 'ESTE AÑO SÍ. LO DIGO CADA AÑO, PERO ESTE SÍ.']],
  ],
  win: [
    [m => m.champion, ['¡LLORÉ, GRITÉ Y ABRACÉ A UN DESCONOCIDO!', 'MAÑANA NO SE TRABAJA. LO DECRETO YO.', m => 'UNA ESTATUA PARA ' + m.star + ', ¡YA!', 'SE LO CONTARÉ A MIS NIETOS.']],
    [m => m.starGoals >= 2, [m => m.star + ' METIÓ ' + m.starGoals + '. ¡QUE LE BAJEN LA LUNA!', m => 'LE PONDRÉ ' + m.star + ' A MI PERRO.']],
    [m => m.keeperSaves >= 2, [m => m.keeper + ' ES UNA PARED. ¡QUÉ ARQUERO!', m => 'CON ' + m.keeper + ' EN EL ARCO DUERMO TRANQUILO.']],
    [m => m.sudden, ['MI CARDIÓLOGO ME PROHIBIÓ VER LA PRÓXIMA.', 'NO ME QUEDAN UÑAS.']],
    [m => m.margin >= 3, ['HASTA MI GATO CELEBRÓ LOS GOLES.', 'ASÍ DA GUSTO MADRUGAR.']],
    [m => m.windy, [m => 'CON ESA ' + m.weather + ' Y ASÍ LA CLAVARON. ¡CRACKS!', 'LEYERON EL VIENTO MEJOR QUE EL DEL CLIMA.']],
    [m => m.margin === 1, ['GANAMOS, PERO ENVEJECÍ DIEZ AÑOS.']],
    [m => m.curve >= 3, ['¡ESA ROSCA DOBLÓ LA ESQUINA Y SALUDÓ!']],
    [m => m.villain, [m => 'FELIZ, PERO ' + m.villain + ' TIENE QUE PRACTICAR.']],
    [() => true, ['YO SIEMPRE CREÍ. BUENO, CASI SIEMPRE.', m => '¡QUE VENGA ' + (m.next || 'QUIEN SEA') + '!', 'HOY INVITO YO LAS EMPANADAS.', 'SE ESCUCHÓ EL GRITO EN TODO EL BARRIO.']],
  ],
  loss: [
    [m => m.final, ['SUBCAMPEONES. DUELE, PERO QUÉ ORGULLO.', 'GUARDO LA CAMISETA HASTA EL PRÓXIMO AÑO.']],
    [m => m.windMiss, ['¡ERA PARA EL OTRO LADO! ¿NO VIERON EL VIENTO?', 'EL VIENTO JUGÓ PARA ELLOS.']],
    [m => m.walls >= 2, [m => 'LE DIERON ' + m.walls + ' VECES A LA BARRERA. ¡LEVÁNTENLA!']],
    [m => m.b >= 4, [m => '¿Y SI PRUEBAN CON OTRO ARQUERO QUE NO SEA ' + m.keeper + '?']],
    [m => m.keeperSaves >= 2, [m => m.keeper + ' HIZO LO SUYO. FALTARON GOLES.']],
    [m => m.saves >= 2, ['ESE PORTERO TENÍA IMÁN EN LOS GUANTES.']],
    [m => m.posts >= 1, ['EL PALO TAMBIÉN JUGÓ CONTRA NOSOTROS.']],
    [m => m.margin >= 3, ['APAGUÉ LA TELE Y ME PUSE A LAVAR PLATOS.', 'MI SOBRINA DE 6 AÑOS TIRA MEJOR.']],
    [m => m.sudden, ['PERDER ASÍ DEBERÍA ESTAR PROHIBIDO.']],
    [m => m.starGoals >= 2, [m => m.star + ' NO MERECÍA ESTO.']],
    [() => true, ['IGUAL LOS QUIERO. GRACIAS, MUCHACHOS.', 'YO LO DIJE EN EL SORTEO Y NADIE ME HIZO CASO.', 'OTRA VEZ SERÁ. SIEMPRE ES OTRA VEZ.', '¿ALGUIEN QUIERE COMPRAR UNA BANDERA?']],
  ],
};
const PEOPLE = ['DOÑA CARMEN', 'EL PROFE LUCHO', 'TAXISTA JORGE', 'LA TÍA ROSA', 'PIPE, 9 AÑOS', 'VECINO DEL 3B', 'DON CHUCHO', 'MARÍA, PANADERA', 'EL COMPADRE', 'SOFI DEL BARRIO', 'ABUELO TITO', 'LA CAMILA', 'EL DE LA TIENDA', 'KEVIN EL BARBERO'];

function matchReport(kind) {
  const c = S.cup, rv = c.path[c.round], a = count(c.me), b = count(c.riv), tally = {}, miss = {}, n = t => c.shots.filter(s => s.type === t).length;
  for (const s of c.shots) { const box = s.type === 'goal' ? tally : miss; box[s.name] = (box[s.name] || 0) + 1; }
  const top = o => Object.entries(o).sort((p, q) => q[1] - p[1])[0] || [null, 0], [star, starGoals] = top(tally), [villain, fails] = top(miss);
  return { kind, club: !!c.team.club, me: c.team.name, riv: rv.name, a, b, score: a + '-' + b, margin: Math.abs(a - b), round: c.round, final: c.round === 2, champion: kind === 'win' && c.round === 2,
    nextRound: ROUNDS[c.round + 1], sudden: c.me.length > CUP_SHOTS, hard: rv.power > 1, favorite: power(c.team) > 1, weather: S.weather.name, place: rv.place, windy: S.weather.wind[1] > 2,
    keeper: myKeeper().name, keeperSaves: c.rivTypes.filter(t => t === 'save').length, star: star || myShooters()[0].name, starGoals, villain: fails >= 2 ? villain : null, lastMiss: villain, walls: n('wall'), saves: n('save'), posts: n('post'),
    windMiss: c.shots.some(s => s.type === 'out' && s.drift > 0.5), curve: Math.max(0, ...c.shots.filter(s => s.type === 'goal').map(s => s.curve)), kmh: Math.max(0, ...c.shots.filter(s => s.type === 'goal').map(s => s.kmh)) };
}
// Parte un texto en líneas que caben en el ancho dado
function wrapText(str, s, width) {
  const lines = ['']; for (const w of str.split(' ')) { const i = lines.length - 1, t = lines[i] ? lines[i] + ' ' + w : w; if (textWidth(t, s) <= width) lines[i] = t; else lines.push(w); }
  return lines;
}
function makePaper(kind, next) {
  const c = S.cup, m = matchReport(kind); m.next = next && next.name;
  const say = t => typeof t === 'function' ? t(m) : t, [, titles, body] = NEWS[kind].find(([ok]) => ok(m));
  let story = body(m);
  if (kind === 'draw') story += ' SE JUEGA EN ' + m.place + ' Y SE ESPERA ' + m.weather + '.';
  else {
    if (m.starGoals) story += ' ' + m.star + ' MARCÓ ' + goals(m.starGoals) + (m.kmh ? ' Y EL TIRO MÁS FUERTE FUE A ' + m.kmh + ' KM/H.' : '.');
    if (kind === 'loss' && m.windMiss) story += ' EL VIENTO ARRUINÓ MÁS DE UN TIRO.';
    if (m.next) story += ' AHORA ESPERA ' + m.next + '.';
  }
  // Opiniones: hasta dos sobre lo que pasó y el resto generales, sin repetir
  const pools = VOICES[kind], hits = pools.slice(0, -1).filter(([ok]) => ok(m)), chosen = shuffle(hits).slice(0, 2).map(([, l]) => pick(l)), voices = [...chosen, ...shuffle(pools[pools.length - 1][1])].slice(0, 3);
  const before = c.mood, delta = kind === 'draw' ? (m.hard ? -5 : 5) : kind === 'win' ? 8 + m.margin * 3 + (m.hard ? 6 : 0) : -12 - m.margin * 5 + (m.final ? 15 : 0);
  c.mood = m.champion ? 100 : clamp(c.mood + delta, 5, 99);
  const who = shuffle(PEOPLE);
  return { kind, m, before, mood: c.mood, head: wrapText(say(pick(titles(m))), 2, 192), story: wrapText(story, 1, 192), place: c.path[c.round],
    voices: voices.map((v, i) => ({ who: who[i], look: lookFor(who[i]), lines: wrapText('"' + say(v) + '"', 1, 172) })),
    others: c.others.map(([a, b, x, y]) => a.name + ' ' + x + '-' + y + ' ' + b.name), hero: lookFor(kind === 'loss' && m.lastMiss ? m.lastMiss : m.star), scenery: S.weather };
}

// ---------- Periódico ----------
function drawPhoto(p, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const look = p.scenery, c = S.cup; px(look.night ? '#23264a' : look.wet ? '#8794a2' : '#8fd3e8', x, y, w, h); px('#3b2c4a', x, y + 12, w, 24);
  for (let i = 0; i < 60; i++) px([c.team.kit.shirt, p.place.kit.shirt, CREAM, '#6b7a99'][(i * 7) % 4], x + (i % 15) * 6 + (i >> 4) * 2, y + 13 + (i % 4) * 6, 4, 4);
  px('#4f9d4a', x, y + 36, w, h); px('#ffffff', x, y + 44, w, 1);
  const pose = p.kind === 'win' ? { hands: [[-0.28, 1.08], [0.28, 1.08]], feet: [[-0.12, 0], [0.12, 0]] } : p.kind === 'loss' ? { hands: [[-0.1, 0.98], [0.1, 0.98]], feet: [[-0.1, 0], [0.1, 0]] } : { hands: [[-0.19, 0.5], [0.19, 0.5]], feet: [[-0.1, 0], [0.1, 0]] };
  const calm = { hands: [[-0.17, 0.48], [0.17, 0.48]], feet: [[-0.09, 0], [0.09, 0]] };
  if (p.m.champion) drawTrophy(x + 62, y + 15);
  else man(x + w * 0.74, y + h - 5, 42, p.place.kit, lookFor(p.place.squad[0][0]), p.kind === 'loss' ? { hands: [[-0.28, 1.05], [0.28, 1.05]], feet: [[-0.1, 0], [0.1, 0]] } : calm);
  man(x + w * 0.3, y + h - 2, 46, c.team.kit, p.hero, pose);
  if (look.wet) for (let i = 0; i < 16; i++) px('#dfe9f4', x + (i * 23) % w, y + (i * 17) % h, 1, 4);
  g.restore(); px(INK, x, y, w, 1); px(INK, x, y + h - 1, w, 1); px(INK, x, y, 1, h); px(INK, x + w - 1, y, 1, h);
}
function drawPaper() {
  const p = S.cup.paper, m = p.m, dark = '#2a2233', gray = '#6d6272', red = '#b3303a', X = 6, PW = 204; shade('#1a1326e8');
  let need = 39 + p.head.length * 15 + 63 + p.story.length * 8 + 16 + p.voices.reduce((a, v) => a + 11 + v.lines.length * 8, 0) + 19;
  const extra = p.others.length * 9 + 12, showOthers = p.others.length > 0 && need + extra <= H - 42; if (showOthers) need += extra;
  p.need = need;
  const top = Math.max(26, Math.round((H - 14 - need) / 2) + 6);
  g.save();
  const k = clamp(S.pt / 0.45, 0, 1); // entra girando, como en las películas
  if (k < 1) { g.translate(W / 2, H / 2); g.rotate((1 - k) * 6); g.scale(0.15 + k * 0.85, 0.15 + k * 0.85); g.translate(-W / 2, -H / 2); }
  px('#00000060', X + 3, top + 3, PW, need); px('#f1e8d2', X, top, PW, need); px('#fbf5e6', X, top, PW, 1);
  const T = (s, x, y, z, c = dark, a = 'l') => text(s, x, y, z, c, a, null), L = X + 6, R = X + PW - 6;
  let y = top + 6; T('DIARIO LA ROSCA', W / 2, y, 3, dark, 'c'); y += 19; px(dark, L, y, PW - 12, 2);
  T('EDICIÓN ' + m.me, L, y + 6, 1, gray); T(p.kind === 'draw' ? 'PREVIA' : ROUNDS[m.round], R, y + 6, 1, gray, 'r'); px(gray, L, y + 13, PW - 12, 1); y += 20;
  for (const l of p.head) { T(l, L, y, 2, p.kind === 'loss' ? dark : red); y += 15; }
  drawPhoto(p, L, y - 1, 88, 58); const cx = L + 88 + 52;
  drawFlag(S.cup.team.flag, cx - 34, y + 3, 20, 14); drawFlag(p.place.flag, cx + 14, y + 3, 20, 14);
  if (p.kind === 'draw') { T('VS', cx, y + 5, 2, dark, 'c'); T('CUARTOS DE FINAL', cx, y + 26, 1, gray, 'c'); T(m.place, cx, y + 36, 1, dark, 'c'); T(m.weather, cx, y + 46, 1, dark, 'c'); }
  else { T(m.score, cx, y + 23, 4, dark, 'c'); if (m.starGoals) { T('FIGURA: ' + goals(m.starGoals), cx, y + 47, 1, gray, 'c'); T(m.star, cx, y + 55 - 1, 1, red, 'c'); } }
  y += 63; for (const l of p.story) { T(l, L, y, 1); y += 8; }
  if (showOthers) { y += 2; T('OTROS RESULTADOS', L, y, 1, red); y += 10; for (const l of p.others) { T(l, L, y, 1, gray); y += 9; } }
  y += 2; px(dark, L, y, PW - 12, 9); T('LA GENTE OPINA', W / 2, y + 2, 1, '#f1e8d2', 'c'); y += 14;
  for (const v of p.voices) {
    oval(INK, L + 6, y + 6, 6, 7); oval(v.look.skin, L + 6, y + 6, 5, 6); oval(v.look.hair, L + 6, y + 2.5, 5, 3); px(INK, L + 4, y + 6, 1, 1); px(INK, L + 8, y + 6, 1, 1); px(p.kind === 'loss' ? INK : red, L + 5, y + 9, 3, 1);
    T(v.who, L + 18, y, 1, red); y += 8; for (const l of v.lines) { T(l, L + 18, y, 1); y += 8; } y += 3;
  }
  const mood = Math.round(lerp(p.before, p.mood, clamp((S.pt - 0.7) / 0.9, 0, 1))), col = mood > 60 ? '#2f9a55' : mood > 30 ? '#d9902a' : red;
  T('APOYO', L, y + 2, 1, gray); px(dark, L + 28, y, 136, 9); px('#cfc4aa', L + 29, y + 1, 134, 7); px(col, L + 29, y + 1, 134 * mood / 100, 7); T(mood + '%', R, y + 2, 1, dark, 'r');
  g.restore();
  if (S.pt > 0.8 && S.time % 1 < 0.65) text('TOCA PARA SEGUIR', W / 2, Math.min(H - 9, top + need + 7), 1, CREAM, 'c');
}
