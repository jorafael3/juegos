'use strict';
/* Modo DIRECTOR TÉCNICO, parte 1: plantillas, liga y simulador de partidos. No dibuja nada (las pantallas están en dtui.js).
   La carrera (dt.g) es solo datos, así que se guarda tal cual en localStorage.
   Simulador: el partido son 270 jugadas cortas (3 por minuto). En cada una, quien tiene el balón avanza de zona, lo mantiene o lo pierde
   según su línea contra la línea rival; desde la zona final sale el remate. Lo que se ve en la cancha es exactamente eso. */

// ---------- Ajustes ----------
const FORMS = { '4-4-2': [4, 4, 2], '4-3-3': [4, 3, 3], '3-5-2': [3, 5, 2], '5-3-2': [5, 3, 2], '4-5-1': [4, 5, 1] }, FORM_NAMES = Object.keys(FORMS);
const TACTICS = [['MENTALIDAD', ['DEFENSIVA', 'NORMAL', 'OFENSIVA']], ['PRESIÓN', ['BAJA', 'NORMAL', 'ALTA']], ['ESTILO', ['TOQUE', 'DIRECTO', 'CONTRA']]];
const SIM = {
  ticks: 270, home: 1.3, k: 0.0068,          // jugadas, ventaja de local (en puntos de media) y peso de la diferencia entre líneas
  adv: [0.52, 0.36, 0.2], lose: [0.1, 0.19, 0.33], // avanzar o perder el balón en defensa, medio y ataque
  drain: 0.085, rest: 0.6, bench: 0.95,      // cansancio por jugada; parte de lo perdido que se recupera por fecha, según jugó o descansó
  yellow: 0.011, red: 0.0003, injury: 0.0006, subs: 5,
};
const POSITIONS = ['POR', 'DEF', 'MED', 'DEL'];

// ---------- Jugadores ----------
// Puesto y edad de los más conocidos; el resto sale de su número y su nombre
const DT_POS = {
  DEL: 'K. MBAPÚ,L. YAMIL,L. MESSU,O. DEMBELU,V. GIOKERU,D. BOANGU,J. ALVAROZ,A. GIÑACU,CUÑO,B. MBEUMU,B. SESKU,AMADU,K. HAVERZ,L. TROSARDO,JOAO PEDRU,M. TURAMO,L. MARTÍNUZ,C. GAKPU,G. SIMEONU,B. BARCOLU,D. DUÉ,M. OLISU,L. DÍEZ,J. DAVIT,K. YILDUZ,S. DRIUSU,M. MERENTIO,A. VELASCU,P. GUERRERU,B. ENRIQUI,G. PLATO,E. CAVANU,M. DEPAI,H. MARTINU,J. LÓPUZ,PAULIÑIO,J. MORRISU,C. ROTONDU,J. RUVALCABU,J. ALCÍVOR,S. LINU,M. HINESTROZU',
  DEF: 'T. ALEXANDOR,S. RAMUS,R. YAMES,F. DIMARKU,G. ROJOS,W. TESILLU,G. GÓMOZ,G. MONTIELO,R. SCHUNKU,D. DÍOZ,S. PALENCIO,J. AQUINU,C. BORJU,M. TRAUCU,T. SALADU,G. HORNADU,B. GONZÁLUZ,N. DEOSSU,Y. GÓMIZ AN.,N. TOLU,S. SOSU,D. PIÑASU,N. MONTECRISTU,E. PAVEZU,C. ISLO,BREÑO',
  MED: 'J. MUSIALO,F. WIRZU,A. MAKALISTIR,T. AYENDU,A. ALMENDRO,A. PULIDU,R. DE POLL,M. MUNT,D. OLMU,RODRO,M. CAICEDU,VITIÑO,J. NEVESO,N. BARELO,H. CALHANOGLO,H. MIKITARIO,B. SILBA,CASEMIRU,F. DE YONG,A. GULIR,W. MAKENY,JORGIÑU,A. VIDOL,J. CAMPUZANU,K. ZENONO,P. FODIN,M. RUÍZO,F. GORRIARU,A. ROLDANU,C. ROLDÁNU,T. REIJNDIR',
};
const DT_AGES = 'L. MESSU 38,L. SUÁROZ 39,R. LEVANDOSKO 37,E. CAVANU 39,S. RAMUS 40,P. GUERRERU 42,A. VIDOL 38,A. GIÑACU 40,M. NEUIR 39,F. ARMANU 39,H. MIKITARIO 37,Y. SOMIR 37,CASEMIRU 34,D. OSPINO 37,A. GRIZMAN 35,H. LLORIZ 39,O. USTARU 39,W. SZCZESNO 36,WEVERTUN 38,K. NAVOSU 39,V. VAN DAIK 34,M. SALÁ 33,H. KEIN 32,H. SONG 33,K. MBAPÚ 27,E. HALAN 25,L. YAMIL 18,F. TORROS 26,J. BELINGAM 22,D. DUÉ 20,J. NEVESO 21,T. CURTUÁ 33,T. ALEXANDOR 27,RODRIGU 24,F. VALVERDI 27,ALISSUN 33,G. DONARUMO 26,J. OBLACK 32,D. RAYO 30,RAFIÑU 28,PEDRU 23,D. OLMU 27,F. DE YONG 28,J. ALVAROZ 25,KOKU 33,A. SORLOZ 30,RODRO 29,P. FODIN 25,B. SILBA 31,J. DOKO 23,B. FERNANDOS 31,CUÑO 26,B. MBEUMU 26,A. ISAKO 26,D. SOBOSLÁI 25,C. GAKPU 26,A. MAKALISTIR 27,D. RAIZ 26,M. ODEGARO 27,V. GIOKERU 27,E. EZU 27,E. FERNANDIZ 24,M. CAICEDU 24,JOAO PEDRU 24,J. KIMICK 30,M. OLISU 24,L. DÍEZ 28,S. GNABRU 30,L. GORETZKO 30,O. DEMBELU 28,K. KVARATSKELO 24,VITIÑO 25,A. JAKIMU 27,B. BARCOLU 23,L. MARTÍNUZ 28,H. CALHANOGLO 31,N. BARELO 28,M. TURAMO 28,F. DIMARKU 28,D. VLAHOVICK 25,W. MAKENY 27,J. DAVIT 25,L. MODRICK 40,K. DE BRUINU 34,S. MCTOMINU 29,P. DIBALO 32,C. PULISICK 27,R. LEOU 26,M. MAIGNANU 30,A. LOOKMANU 28,N. WILIAMZ 23,I. WILIAMZ 31,U. SIMÓNU 28,G. MORENUZ 33,ISCU 33,ANTONU 25,T. KUBU 24,A. SÁNCHOZ 37,I. ASPAZ 38,X. SIMUNS 22,RICHARLISUN 28,S. TONALO 25,B. GUIMARÁU 28,A. GORDUN 24,O. WATKINZ 30,E. MARTÍNEZUZ 33,J. GRILICH 30,J. PICKFORDU 31,J. BOWIN 29,K. MITOMU 28,D. WELBEKU 35,S. GUIRASU 29,M. GÖTZU 33,P. SCHIKU 29,O. GIRUD 39,P. AUBAMEYANU 36,F. THAUVINU 32,ENDRIKU 19,N. OTAMENDU 37,V. PAVLIDUZ 27,L. SUÁREZU 28,J. MOUTINU 39,NEYMIR 33,HULKU 39,G. BARBOSU 29,GANSU 36,G. CANU 37,THIAGU S. 41,FÁBIU 45,CÁSSIU 38,A. DI MARIO 37,I. MARCONU 37,M. MUSLERU 39,M. LANZINU 32,R. FALCAU 39,C. BACCU 39,T. GUTIÉRREZU 40,H. RODALLEGU 40,L. RAMUZ 39,C. ARANGUIZO 36,E. FLORIS 31,Y. YOTÚNU 35,A. HOHBERGU 34,C. STUANU 39,R. ORSOLINU 28,M. KEANU 25,G. DE ARRASCO 31,PEDROU 28,J. QUINTERU 32,S. ASCACIBIR 28,K. YILDUZ 20,J. MUSIALO 23,F. WIRZU 23,C. PALMIR 24,B. SAKO 24,VINI JUNIO 25,A. GULIR 21,P. BARRIOZ 22';
const ageMap = Object.fromEntries(DT_AGES.split(',').map(t => { const m = t.match(/^(.*) (\d+)$/); return [m[1], +m[2]]; }));
const posMap = Object.fromEntries(Object.entries(DT_POS).flatMap(([p, list]) => list.split(',').map(n => [n, p])));
const SURNAMES = {
  latin: 'ZAMBRANU,MOREIRU,CAICEDINO,QUIÑÓNUZ,VALENCIU,ESPINOZU,MINDU,ANGULIO,CEVALLU,MACÍAZ,VERU,INTRIAGU,PRECIADU,ARROYU,HURTADU,BENÍTUZ,GODOI,ACOSTU,FERREIRO,PINEDU,SALCEDU,ROLÓNU,VILLALBU,OJEDU,CABALLERU,MANCILLU,BUSTU,LEDEZMU,OCHOU,PADILLU,TENORIU,NAZARENU,BOLAÑU,CANGÁ,MERCADIO,SOLÍZ,AGUIRRU,PACHECU,MONTAÑU,CARABALÍO,ESTUPIÑÁNO,CORTIZU,PLAZU,RENTERÍU,ESCOBARU,LASTRU,SEGURIO,TORRALBU,VILLACÍZ,YÉPUZ,ZÚÑIGU,GAIBORU,LARREU,MENDIETU,NARANJU,ORDÓÑUZ,PALACIU,QUISHPU,ROMÁNU,SUÁSTEGU',
  euro: 'KOVACHU,MÜLLIR,SCHNEIDU,DUBOIZ,LAURENTU,MOREAUX,ROSSU,BIANCU,FERRARU,CONTIO,JANSSIN,DE VRISO,BAKKIR,ANDERSUN,NIELSUN,LARSSUN,WILSUN,TAYLIR,BROWNU,EVANZU,WALKIR,NOVAKU,HORVATU,PETROVICK,JOVANICK,KOWALSKU,NOWAKU,SILVEIRU,SANTUZ,COSTINHO,ALMEIDU,MOLINERU,NAVARRU,IGLESIO,SERRANU,CRESPU,GARRIDU,DIALLU,TRAORÉU,KEITU,CISSÉU,TOURÉU,MENSAHU,BOATENGU,OSEIU,WEBIR,FISCHIR,KELLIR,BAUIR,WOLFU,LEROIX,GIRARDU,FONTANU,GRECU,MARINU,LOMBARDU,HANSUN,BERGU,LINDGRIN,SVENSSUN',
};
const DT_LETTERS = 'ABCDEFGHIJKLMNOPRSTVWY';
const between = (a, b) => Math.floor(rand(a, b + 1)); // entero, con los dos extremos
const hashOf = s => { let n = 11; for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 99991; return n; };

function posByNumber(name, num) {
  if (posMap[name]) return posMap[name];
  if (num <= 4) return 'DEF'; if ([5, 6, 8, 10].includes(num)) return 'MED'; if ([7, 9, 11].includes(num)) return 'DEL';
  return ['DEF', 'MED', 'DEF', 'DEL', 'MED'][hashOf(name) % 5];
}
function dtPlayer(w, name, num, pos, q, age) { return { id: w.nid++, name, num, pos, q: Math.round(clamp(q, 48, 95)), age, en: 100, inj: 0, sus: 0, goals: 0, apps: 0 }; }
function freshName(w, euro, sq) { // nombre inventado que nadie más use en la liga, sin repetir apellido en el equipo
  const pool = SURNAMES[euro ? 'euro' : 'latin'].split(',').filter(s => !sq.some(p => p.name.endsWith(' ' + s)));
  for (let i = 0; i < 400; i++) { const n = pick([...DT_LETTERS]) + '. ' + pick(pool); if (!w.names[n]) { w.names[n] = 1; return n; } }
  return pick([...DT_LETTERS]) + '. ' + pick(pool);
}
function freshNumber(sq) { for (let i = 2; i < 99; i++) if (!sq.some(p => p.num === i)) return i; return 99; }
function dtSquad(w, team, euro) { // las figuras de siempre, más compañeros inventados hasta tener 19 o 20
  const r = roster(team.name), sq = [], add = (p, pos) => { w.names[p.name] = 1; sq.push(dtPlayer(w, p.name, p.num, pos, average(p), ageMap[p.name] || 20 + hashOf(p.name + 'e') % 13)); };
  r.keepers.forEach(p => add(p, 'POR')); r.players.forEach(p => add(p, posByNumber(p.name, p.num)));
  const has = pos => sq.filter(p => p.pos === pos).length;
  for (const [pos, n] of [['DEF', 6], ['MED', 6], ['DEL', 4]]) while (has(pos) < n) {
    const starter = has(pos) < { DEF: 4, MED: 4, DEL: 2 }[pos];
    sq.push(dtPlayer(w, freshName(w, euro, sq), freshNumber(sq), pos, team.level + (starter ? rand(-3, 2) : rand(-9, -3)), between(18, 32)));
  }
  sq.push(dtPlayer(w, freshName(w, euro, sq), freshNumber(sq), pick(['DEF', 'MED', 'DEL']), team.level - rand(7, 11), between(17, 19))); // un juvenil
  return sq;
}

// ---------- Alineaciones ----------
const FORM_POS = Object.fromEntries(FORM_NAMES.map(f => [f, ['POR', ...FORMS[f].flatMap((n, i) => Array(n).fill(POSITIONS[i + 1]))]])), formPos = form => FORM_POS[form]; // puesto de cada uno de los 11
const spotCache = {}, formSpots = form => spotCache[form] || (spotCache[form] = makeSpots(form));
function makeSpots(form) { // lugar en la cancha: x de -1 a 1, y de 0 (arco propio) a 1
  const out = [{ x: 0, y: 0.04 }];
  FORMS[form].forEach((n, line) => { for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : lerp(-1, 1, i / (n - 1)) * (n === 2 ? 0.36 : n === 3 ? 0.62 : 0.8); out.push({ x, y: [0.2, 0.45, 0.7][line] + (line === 0 ? 0.04 : line === 1 ? -0.03 : -0.05) * Math.abs(x) }); } });
  return out;
}
function misfit(pos, at) { if (pos === at) return 0; if (pos === 'POR' || at === 'POR') return 32; return Math.abs(POSITIONS.indexOf(pos) - POSITIONS.indexOf(at)) === 1 ? 5 : 11; }
const value = (p, at) => (p.q - misfit(p.pos, at) - (p.mad ? DESK.sour : 0)) * (0.86 + 0.14 * p.en / 100); // lo que rinde hoy en ese puesto
const canPlay = p => !p.inj && !p.sus;
const byId = (c, id) => c.sq.find(p => p.id === id);
function bestXI(c, form) {
  const free = c.sq.filter(canPlay), need = formPos(form), xi = Array(11).fill(null);
  for (const at of ['POR', 'DEF', 'DEL', 'MED']) need.forEach((pos, i) => {
    if (pos !== at || !free.length) return; let b = 0; const worth = p => value(p, at) - misfit(p.pos, at) * 1.6; free.forEach((p, k) => { if (worth(p) > worth(free[b])) b = k; }); /* mejor cada uno en su puesto */ xi[i] = free.splice(b, 1)[0].id;
  });
  return xi;
}
function bestForm(c) { let best = null; for (const f of FORM_NAMES) { const xi = bestXI(c, f), pos = formPos(f), v = xi.reduce((a, id, i) => a + (id === null ? 0 : value(byId(c, id), pos[i])), 0) + hashOf(c.name + f) % 9; if (!best || v > best.v) best = { v, f, xi }; } return best; }
function repairXI(c) { // cambia a los que no pueden jugar; devuelve los avisos
  const pos = formPos(c.form), notes = [];
  c.xi.forEach((id, i) => {
    const p = id === null ? null : byId(c, id); if (p && canPlay(p)) return;
    const free = c.sq.filter(q => canPlay(q) && !c.xi.includes(q.id)).sort((a, b) => value(b, pos[i]) - value(a, pos[i])), q = free[0];
    c.xi[i] = q ? q.id : null; if (p && q) notes.push((p.inj ? 'LESIÓN' : 'SUSPENDIDO') + ': ' + p.name + '. ENTRA ' + q.name);
  });
  return notes;
}
const clubMedia = c => { const pos = formPos(c.form); return Math.round(c.xi.reduce((a, id, i) => a + (id === null ? 40 : byId(c, id).q - misfit(byId(c, id).pos, pos[i])), 0) / 11); };

// ---------- Carrera, calendario y tabla ----------
const dt = { g: null, m: null, col: 0, pick: false, sel: -1, note: '', ask: '' };
function newCareer(team, at = -1) { // at: liga elegida, porque un club puede estar en la de su país y en la superliga
  const lg = CLUB_REGIONS[at] && CLUB_REGIONS[at].teams.includes(team) ? at : CLUB_REGIONS.findIndex(r => r.teams.includes(team)), g = { v: 1, season: 1, round: 0, lg, me: 0, nid: 1, names: {}, clubs: [], fix: [], res: [], hist: [], news: [], last: null };
  g.clubs = CLUB_REGIONS[lg].teams.map(t => ({ name: t.name, sq: dtSquad(g, t, inEurope(lg)), form: '4-4-2', tac: [1, 1, hashOf(t.name) % 3], xi: [] }));
  g.me = CLUB_REGIONS[lg].teams.indexOf(team); g.clubs[g.me].tac = [1, 1, 0];
  for (const c of g.clubs) { const b = bestForm(c); c.form = b.f; c.xi = b.xi; }
  startSeason(g); marketInit(g); newCup(g); newCoach(g); g.train = newTrain(); return g;
}
function startSeason(g) {
  const n = g.clubs.length, order = shuffle([...Array(n).keys()]), first = [], turn = Array(n).fill(0); // turn: positivo si viene de jugar de local
  for (let r = 0; r < n - 1; r++) { // todos contra todos: uno fijo y los demás giran
    const day = []; for (let i = 0; i < n / 2; i++) { const a = order[i], b = order[n - 1 - i]; const home = turn[a] <= turn[b] ? a : b, away = home === a ? b : a; turn[home] = Math.max(1, turn[home] + 1); turn[away] = Math.min(-1, turn[away] - 1); day.push([home, away]); }
    first.push(day); order.splice(1, 0, order.pop());
  }
  g.fix = [...first, ...first.map(d => d.map(([a, b]) => [b, a]))]; g.res = []; g.round = 0; g.last = null; for (const c of g.clubs) c.tally = newTally();
  setGoal(g);
}
function setGoal(g) {
  const n = g.clubs.length, rank = [...g.clubs].sort((a, b) => clubMedia(b) - clubMedia(a)).indexOf(g.clubs[g.me]) + 1;
  g.goal = goalOf(rank, n);
}
const goalOf = (rank, n) => rank <= 2 ? 1 : rank <= Math.ceil(n * 0.6) ? Math.ceil(n / 2) : n - 2; // puesto que pide la directiva
const goalText = g => g.goal === 1 ? 'SALIR CAMPEÓN' : g.goal === g.clubs.length - 2 ? 'NO QUEDAR ENTRE LOS 2 ÚLTIMOS' : 'TERMINAR ENTRE LOS ' + g.goal + ' PRIMEROS';
function table(g) {
  const t = g.clubs.map((c, i) => ({ i, c, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0, form: [] }));
  g.res.forEach((day, r) => day.forEach(([x, y], k) => {
    const [a, b] = g.fix[r][k]; for (const [q, f, z] of [[t[a], x, y], [t[b], y, x]]) { q.pj++; q.gf += f; q.gc += z; const w = f > z ? 'g' : f < z ? 'p' : 'e'; q[w]++; q.pts += { g: 3, e: 1, p: 0 }[w]; q.form.push(w); }
  }));
  return t.sort((a, b) => b.pts - a.pts || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf || a.c.name.localeCompare(b.c.name));
}
const placeOf = (g, i) => table(g).findIndex(q => q.i === i) + 1;
const myFixture = g => g.fix[g.round] && g.fix[g.round].find(f => f.includes(g.me));

// ---------- Partido ----------
function makeSide(c) { return { c, form: c.form, tac: [...c.tac], xi: c.xi.map(id => id === null ? null : byId(c, id)), off: [], subs: 0, goals: 0, shots: 0, on: 0, poss: 0, yel: {}, use: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }; }
function newMatch(g, [h, a]) { const m = { h, a, t: [makeSide(g.clubs[h]), makeSide(g.clubs[a])], tick: 0, s: 0, z: 1, p: -1, prev: null, ev: [], vis: null, stolen: false, long: false }; if (g.coach && !g.net) { prepare(g, m); readyUp(g, m); } m.p = holder(m, 0, 1); m.vis = { s: 0, x: 0, y: 0.5, p: m.p }; return m; }
const minuteOf = m => Math.min(90, Math.floor(m.tick / 3) + 1);
const benchOf = side => side.c.sq.filter(p => canPlay(p) && !side.xi.includes(p) && !side.off.includes(p));
function linesOf(side) { // fuerza de cada línea ahora mismo
  const pos = formPos(side.form), f = FORMS[side.form], sum = [0, 0, 0, 0], n = [0, 0, 0, 0]; let gone = 0;
  side.xi.forEach((p, i) => { const k = POSITIONS.indexOf(pos[i]); if (!p) { gone++; return; } sum[k] += value(p, pos[i]); n[k]++; });
  const avg = k => n[k] ? sum[k] / n[k] : 45, lost = gone * 2.2, { gk = 0, d = 0, m = 0, a = 0 } = side.plus || {}; // plus: lo que entrenaste
  return { gk: avg(0) + gk, d: avg(1) + (f[0] - 4) * 2 - lost + d, m: avg(2) + (f[1] - 4) * 1.6 - lost + m, a: avg(3) + (f[2] - 2) * 2 - lost + a };
}
const HOLD = [{ POR: 0.5, DEF: 4, MED: 1, DEL: 0.1 }, { POR: 0, DEF: 1, MED: 4, DEL: 0.8 }, { POR: 0, DEF: 0.35, MED: 1.8, DEL: 4 }];
function choose(side, weight, not) { // índice de un jugador al azar, con pesos
  const pos = formPos(side.form), w = side.xi.map((p, i) => !p || i === not ? 0 : weight(p, pos[i])), sum = w.reduce((a, b) => a + b, 0); let r = Math.random() * sum;
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i; return side.xi.findIndex(Boolean);
}
const holder = (m, s, z, not = -1) => choose(m.t[s], (p, at) => HOLD[z][at] * (1 + clamp((p.q - 70) / 30, -0.5, 1)), not);
function log(m, k, s, p, extra = {}) { const e = { k, min: minuteOf(m), s, name: p ? p.name : '', ...extra }; m.ev.push(e); return e; }
function setBall(m, s, z, p, x) { Object.assign(m, { s, z, p }); m.vis = { s, p, x: x === undefined ? clamp(formSpots(m.t[s].form)[p].x + rand(-0.2, 0.2), -0.92, 0.92) : x, y: [0.16, 0.42, 0.72][z] + rand(-0.07, 0.07) }; }

function chances(z, stolen, diff, [ma, pa, sa], [mb, pb]) { // avanzar, perderla y, con estilo directo desde atrás, que llegue el pase largo
  let adv = SIM.adv[z] + SIM.k * diff, lose = SIM.lose[z] - SIM.k * diff;
  if (z) { adv += (ma - 1) * 0.04; adv += (mb - 1) * 0.038; }                      // atacar más también deja espacios
  if (z < 2) { lose += (pb - 1) * [0.055, 0.012, 0.03][sa]; if (z === 1) adv += (pb - 1) * [0.024, 0.045, 0.03][sa]; }   // la presión alta roba más, pero si la superas hay campo libre
  if (sa === 0) { lose -= 0.014; adv -= z === 2 ? 0.006 : 0.016; }                  // toque
  if (sa === 2) { lose += 0.012; if (stolen && z < 2) adv += 0.13 + (mb - 1) * 0.2; } // contra: rápido tras robar
  return [adv, lose, sa === 1 && z === 0 ? 0.49 + SIM.k * diff + (pb - 1) * 0.13 : 0];
}
function step(m) { // una jugada; devuelve lo ocurrido si es importante
  if (m.done) return null;
  if (m.next) { const n = m.next; m.next = null; setBall(m, n.s, n.z, holder(m, n.s, n.z), n.x); }
  m.tick++; if (m.tick % 9 === 1 || m.dirty) { m.t.forEach(t => { t.l = linesOf(t); t.l0 = t.l0 || t.l; }); m.dirty = false; }
  if (m.tick === SIM.ticks / 2 + 1 && !m.half) { m.half = true; kickOff(m, 1); return log(m, 'half', 0); }
  if (m.tick > SIM.ticks) { m.done = true; if (m.cup && m.t[0].goals === m.t[1].goals) shootout(m); return log(m, 'end', 0); }
  const A = m.t[m.s], o = 1 - m.s, B = m.t[o], z = m.z, home = (m.s === 0 ? SIM.home : -SIM.home) * homeEdge(m); A.poss++;
  m.t.forEach(t => { const d = SIM.drain * [0.82, 1, 1.32][t.tac[1]] * (t.fit || 1); for (const p of t.xi) if (p) p.en = Math.max(20, p.en - (p.leg ? d * DESK.legTired : d)); t.tac.forEach((v, k) => { t.use[k][v]++; }); });
  const happened = incidents(m, o); if (happened) return happened;
  if (!A.xi[m.p]) m.p = holder(m, m.s, z);
  const diff = [A.l.d - B.l.a, A.l.m - B.l.m, A.l.a - B.l.d][z] + home;
  const [adv, lose, long] = chances(z, m.stolen, diff, A.tac, B.tac);
  if (long && Math.random() < 0.3) { if (Math.random() >= long) return advance(m, -1); m.long = true; return advance(m, 2); } // directo: salta el medio campo
  const r = Math.random(); if (r < adv) return z === 2 ? shot(m) : advance(m, z + 1); if (r < adv + lose) return advance(m, -1);
  m.prev = A.xi[m.p]; m.stolen = false; m.long = m.long && z === 2; setBall(m, m.s, z, holder(m, m.s, z, m.p)); return null; // pase al costado
}
function kickOff(m, s) { m.stolen = m.long = false; m.prev = null; setBall(m, s, 1, holder(m, s, 1), 0); m.vis.y = 0.5; return null; }
function advance(m, z) {
  if (z >= 0) { m.prev = m.t[m.s].xi[m.p]; setBall(m, m.s, z, holder(m, m.s, z, m.p)); return null; }
  const o = 1 - m.s, nz = 2 - m.z; m.prev = null; m.stolen = true; m.long = false; setBall(m, o, Math.min(nz, 1), holder(m, o, Math.min(nz, 1))); return null; // la perdió
}
function shot(m) {
  const s = m.s, A = m.t[s], B = m.t[1 - s], i = m.p, p = A.xi[i], pos = formPos(A.form), big = Math.random() < 0.17;
  const q = big ? rand(0.3, 0.5) : rand(0.04, 0.15), odds = clamp(q * (1 + (value(p, pos[i] === 'DEF' ? 'MED' : pos[i]) - B.l.gk) * 0.022), 0.01, 0.75), r = Math.random(); A.shots++;
  const mate = m.prev && m.prev !== p && Math.random() < 0.75 ? m.prev.name : '', gx = rand(-0.14, 0.14); let e;
  if (r < odds) { A.goals++; A.on++; if (!m.cup) p.goals++; /* los de copa no cuentan para el goleador de la liga */ e = log(m, 'goal', s, p, { mate, score: m.t.map(t => t.goals), big, how: m.long ? 1 : m.stolen ? 2 : 0 }); m.next = { s: 1 - s, z: 1, x: 0 }; m.vis = { s, x: gx, y: 1.01, p: -1 }; }
  else if (r < odds + 0.33) { A.on++; e = log(m, 'save', s, p, { gk: B.xi[0] ? B.xi[0].name : 'EL ARQUERO', big }); m.next = { s: 1 - s, z: 0 }; m.vis = { s, x: gx * 0.8, y: 0.96, p: -1 }; }
  else { const post = Math.random() < 0.07; e = log(m, post ? 'post' : 'out', s, p, { big }); m.next = { s: 1 - s, z: 0 }; m.vis = { s, x: post ? 0.16 : rand(0.2, 0.42) * (Math.random() < 0.5 ? -1 : 1), y: 1.02, p: -1 }; }
  m.stolen = m.long = false; m.prev = null; return e;
}
function incidents(m, o) { // tarjetas y lesiones
  const B = m.t[o], r = Math.random(), y = SIM.yellow * [0.8, 1, 1.25][B.tac[1]];
  if (r < y + SIM.red) {
    const i = choose(B, (p, at) => ({ POR: 0.1, DEF: 3, MED: 2.5, DEL: 1 })[at] * (B.yel[p.id] ? 0.45 : 1)), p = B.xi[i]; if (!p) return null; const second = B.yel[p.id];
    if (r < y && !second) { B.yel[p.id] = 1; return log(m, 'yellow', o, p); }
    if (B.xi.filter(Boolean).length <= 8) return null;
    p.sus = 2; B.xi[i] = null; B.off.push(p); m.dirty = true;
    if (i === 0) { const k = benchOf(B).find(q => q.pos === 'POR'), out = choose(B, (q, at) => at === 'DEL' ? 3 : 1); if (k && B.subs < SIM.subs) { B.off.push(B.xi[out]); B.xi[out] = null; B.xi[0] = k; B.subs++; } }
    return log(m, 'red', o, p, { second: !!second });
  }
  if (r > 1 - SIM.injury) {
    const s = Math.random() < 0.5 ? 0 : 1, T = m.t[s], i = choose(T, p => 1 + (100 - p.en) / 25), p = T.xi[i]; if (!p) return null; p.inj = between(1, 5) + 1; m.dirty = true;
    const at = formPos(T.form)[i], q = T.subs < SIM.subs ? benchOf(T).sort((a, b) => value(b, at) - value(a, at))[0] : null; T.xi[i] = q || null; T.off.push(p); if (q) T.subs++;
    return log(m, 'injury', s, p, { sub: q ? q.name : '' });
  }
  return null;
}
function makeSub(m, s, i, q) { const T = m.t[s], p = T.xi[i]; if (!p || T.subs >= SIM.subs || !benchOf(T).includes(q)) return false; T.xi[i] = q; T.off.push(p); T.subs++; m.dirty = true; log(m, 'sub', s, q, { out: p.name }); return true; }
function assistant(m, s) { // decisiones del rival (o de tu ayudante si saltas al final)
  const T = m.t[s], pos = formPos(T.form), min = minuteOf(m), lead = T.goals - m.t[1 - s].goals;
  if (min >= 58) for (let k = 0; k < 2 && T.subs < 4; k++) {
    let best = null; T.xi.forEach((p, i) => { if (!p || !i) return; for (const q of benchOf(T)) { const gain = value(q, pos[i]) - value(p, pos[i]) + (p.en < 72 ? 4 : 0); if (gain > 0.5 && (!best || gain > best.gain)) best = { gain, i, q }; } });
    if (best) makeSub(m, s, best.i, best.q);
  }
  if (T.ai) think(m, s); else if (min >= 70) { T.tac[0] = lead < 0 ? 2 : lead > 0 ? 0 : 1; }
}
function runMatch(m, both = true) { // hasta el final, sin mostrarlo
  while (!m.done) { step(m); if (FOE.think.includes(m.tick)) { assistant(m, 0); assistant(m, 1); } } return m;
}

// ---------- Fin de la fecha y de la temporada ----------
function closeRound(g, mine) { // mine: tu partido ya terminado; los demás se simulan aquí
  const day = g.fix[g.round], played = new Set(), res = [], crowd = mine && mine.crowd || crowdNow(g);
  for (const f of day) {
    const own = f.includes(g.me), m = own && mine ? mine : runMatch(Object.assign(newMatch(g, f), own ? { crowd } : {})); res.push(m.t.map(t => t.goals));
    filed(g, m); m.t.forEach(t => [...t.xi, ...t.off].forEach(p => { if (p) { p.apps++; played.add(p); } }));
    if (own) g.last = { crowd, round: g.round, h: m.h, a: m.a, score: m.t.map(t => t.goals), ev: m.ev.filter(e => ['goal', 'red', 'injury'].includes(e.k)), stats: m.t.map(t => [t.shots, t.on, Math.round(100 * t.poss / Math.max(1, m.t[0].poss + m.t[1].poss))]) };
  }
  g.res.push(res); g.round++; g.news = [];
  g.clubs.forEach((c, i) => {
    for (const p of c.sq) { p.en = Math.round(p.en + (100 - p.en) * (played.has(p) ? SIM.rest : SIM.bench)); if (p.inj) p.inj--; if (p.sus) p.sus--; }
    if (i === g.me) g.news = [...trainWeek(g), ...repairXI(c)]; else { if (g.round % 6 === 0) c.form = bestForm(c).f; c.xi = bestXI(c, c.form); }
  });
  if (g.last) g.last.head = headline(g);
  if (g.round > 1) g.jobs = []; coachGame(g, g.last); // las ofertas para ti vencen al empezar a jugar
  marketRound(g); // sueldos, taquilla y ofertas: mercado.js
  g.news.unshift(...boardRound(g), ...askRaise(g), ...midJob(g)); g.news.push(...cupSkip(g)); // rondas de copa en las que no juegas: copa.js
}
const seasonOver = g => g.round >= g.fix.length;
function scorers(g, n) { return g.clubs.flatMap((c, i) => c.sq.filter(p => p.goals).map(p => ({ p, i }))).sort((a, b) => b.p.goals - a.p.goals || a.p.apps - b.p.apps).slice(0, n); }
function headline(g) {
  const l = g.last, me = l.h === g.me ? 0 : 1, a = l.score[me], b = l.score[1 - me], rv = g.clubs[me ? l.h : l.a].name, star = l.ev.filter(e => e.k === 'goal' && e.s === me).map(e => e.name), hat = star.find(n => star.filter(q => q === n).length > 2);
  if (hat) return hat + ' METIÓ TRES Y SE LLEVÓ EL BALÓN'; if (a - b >= 3) return pick(['BAILE COMPLETO ANTE ' + rv, 'GOLEADA QUE HACE SOÑAR']); if (b - a >= 3) return pick(['NOCHE PARA OLVIDAR ANTE ' + rv, 'LA HINCHADA PIDE EXPLICACIONES']);
  if (a > b) return pick(['TRES PUNTOS QUE VALEN ORO', coachName(g) + ' ACERTÓ CON EL PLAN', rv + ' SE FUE CON LAS MANOS VACÍAS']); if (a < b) return pick(['FALTÓ PUNTERÍA Y SOBRÓ SUSTO', rv + ' FUE MÁS PRÁCTICO', coachName(g) + ', BAJO LA LUPA']);
  return a ? pick(['EMPATE CON SABOR A POCO', 'REPARTO DE PUNTOS ENTRETENIDO']) : 'CERO A CERO PARA DORMIR LA SIESTA';
}
function closeSeason(g) { // balance, y la plantilla cumple un año
  const cup = cupYear(g), t = table(g), place = t.findIndex(q => q.i === g.me) + 1, top = scorers(g, 1)[0], euro = inEurope(g.lg);
  const sum = { cup, season: g.season, place, champ: t[0].c.name, ok: place <= g.goal, goal: goalText(g), pts: t[place - 1].pts, money: marketSeason(g, t, place <= g.goal), top: top && { name: top.p.name, goals: top.p.goals, club: g.clubs[top.i].name }, moves: [] };
  g.hist.push({ season: g.season, place, champ: t[0].c.name, ok: sum.ok, cup: !!cup && cup.won, club: myClubOf(g).name }); coachYear(g, place, sum.ok, !!cup && cup.won); boardYear(g, place, sum.ok);
  g.clubs.forEach((c, i) => {
    const level = teamByName(c.name).level;
    c.sq = c.sq.map(p => {
      const old = p.q, played = Math.min(1, p.apps / g.fix.length); p.age++;
      const d = p.age <= 20 ? rand(0.5, 3) + played * 1.5 : p.age <= 23 ? rand(0, 2) + played : p.age <= 29 ? rand(-1, 1.2) : p.age <= 32 ? rand(-2, 0.4) : rand(-3.2, -0.6); // los arqueros aguantan más
      p.q = Math.round(clamp(p.q + (p.pos === 'POR' && p.age < 35 ? Math.max(d, -0.6) : d), 48, 95)); Object.assign(p, { goals: 0, apps: 0, en: 100, inj: 0, sus: 0 });
      p.mad = 0; p.grew = p.q - old >= 2 ? 1 : 0; if (p.leg || p.age > 34 && (Math.random() < (p.age - 33) * 0.16 || p.q < level - 9)) { // se retira y sube un juvenil del mismo puesto
        delete g.names[p.name]; const y = dtPlayer(g, freshName(g, euro, c.sq), p.num, p.pos, level + rand(-9, -1), between(17, 20)); if (i === g.me) sum.moves.push({ t: 'out', name: p.name, by: y.name, q: y.q }); return y;
      }
      if (i === g.me && p.q !== old) sum.moves.push({ t: 'mod', name: p.name, d: p.q - old, q: p.q }); return p;
    });
    if (i === g.me) { c.xi = c.xi.map(id => id !== null && byId(c, id) ? id : null); repairXI(c); } else { const b = bestForm(c); c.form = b.f; c.xi = b.xi; }
  });
  refillSquads(g, euro); g.sum = sum; g.season++; startSeason(g); openWindow(g); newDeals(g); newCup(g); return sum;
}

// ---------- Guardado ----------
const DT_SLOTS = 3, dtKey = n => n === 1 ? 'rosca.dt' : 'rosca.dt.' + n; // el espacio 1 es donde se guardaba la única carrera de antes
function dtSlot() { const n = dt.slot || +localStorage.getItem('rosca.dt.slot'); return Number.isInteger(n) && n >= 1 && n <= DT_SLOTS ? n : 1; } // el que se está jugando en esta pestaña, o el último usado
function dtSave() { try { localStorage.setItem(dtKey(dtSlot()), JSON.stringify(dt.g)); dt.lost = false; } catch (_) { dt.lost = true; } return !dt.lost; }
function dtLoad(n = dtSlot()) { // null si no hay carrera o está dañada
  try {
    const g = JSON.parse(localStorage.getItem(dtKey(n))); if (!g || g.v !== 1) return null;
    const names = CLUB_REGIONS[g.lg].teams.map(t => t.name), ok = g.clubs.length % 2 === 0 && g.clubs.every(c => names.includes(c.name) && FORMS[c.form] && c.xi.length === 11 && c.sq.length > 13 && c.xi.every(id => id === null || byId(c, id)) && c.tac.every(v => v >= 0 && v < 3))
      && g.clubs[g.me] && g.res.length === g.round && g.fix.every(d => d.every(f => f.every(i => g.clubs[i]))); table(g); if (g.mk && g.mk.sum) g.mk.sum = { ...newBook(), ...g.mk.sum }; if (ok && !marketOk(g)) { marketInit(g); g.news = ['YA PUEDES COMPRAR Y VENDER: ENTRA AL MERCADO', ...(g.news || [])]; } if (ok && !clubOk(g)) clubInit(g); if (ok && !cupOk(g)) newCup(g); if (ok && !coachOk(g)) newCoach(g); if (ok) { boardFix(g); rivalFix(g); trainFix(g); } return ok ? g : null;
  } catch (_) { return null; }
}
