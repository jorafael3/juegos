'use strict';
/* Gestión del equipo: suplentes, arqueros, estadísticas y pantalla "Mi equipo".
   Las notas (0 a 99) son estimaciones para el juego, no datos oficiales. Salen de:
     1. el nivel de la selección, 2. el puesto en la lista (los primeros son las figuras) y 3. una variación fija por nombre.
   Para poner una nota a mano, añade el nombre a STARS: [precisión, fuerza, curva], o [reflejos, alcance, lectura] si es arquero. */

// Suplentes | arqueros (el primero es el titular)
const EXTRA = {
  'ARGENTINA': 'P. DIBALO 21, L. MARTÍNUZ 22 | E. MARTÍNUZ 23, G. RULLO 12',
  'BRASIL': 'L. PAQUETO 8, G. JESÚZ 18 | ALISSUN 1, EDERSUN 23',
  'FRANCIA': 'K. COMANO 20, T. HERNÁNDUZ 22 | M. MAIÑANO 16, H. LLORIZ 1',
  'ESPAÑA': 'FERMÍNO 16, M. OYARZABOL 21 | U. SIMUN 23, D. RAYO 1',
  'INGLATERRA': 'C. PALMIR 20, T. ALEXANDOR 8 | J. PICKFURD 1, A. RAMSDEIL 13',
  'ALEMANIA': 'L. GORETZKO 8, N. FULKRUGO 9 | M. NEUIR 1, M. TER STEGUN 22',
  'PORTUGAL': 'VITIÑO 23, J. CANCELU 20 | D. COSTO 22, J. SAU 12',
  'HOLANDA': 'W. WEGHURST 9, T. REIJNDIR 14 | B. VERBRUGGUN 1, M. FLEKKUN 13',
  'ITALIA': 'L. PELEGRINO 10, G. RASPADURI 11 | G. DONARUMO 1, G. VICARIU 12',
  'URUGUAY': 'F. PELISTRO 11, N. DE LA CRUS 7 | S. ROCHIT 1, F. MUSLERO 23',
  'COLOMBIA': 'R. RIOZ 6, J. LERMO 16 | D. OSPINO 1, C. VARGOS 12',
  'MÉXICO': 'A. VEGO 10, L. ROMU 7 | G. OCHOO 13, L. MALAGUN 1',
  'CROACIA': 'M. PASALICO 15, B. PETKOVICK 17 | D. LIVAKOVICK 1, D. KOTARSKO 12',
  'COSTA RICA': 'C. BORGOS 5, J. VENEGOZ 11 | K. NAVOS 1, P. SEQUEIRO 18',
  'EE.UU.': 'R. PEPO 9, A. ROBINSUN 5 | M. TURNIR 1, M. FRIZE 24',
  'JAPÓN': 'A. UEDO 9, W. ENDU 6 | Z. SUZUKO 1, K. OSAKU 12',
  'ECUADOR': 'J. SARMIENTU 16, A. FRANCU 21 | H. GALÍNDOZ 1, A. DOMÍNGUOZ 22',
  'PERÚ': 'R. TAPIO 13, L. ADVINCULO 17 | P. GALLESU 1, C. CÁCEDO 12',
  'CHILE': 'D. VALDUZ 7, G. MEDOL 17 | C. BRAVU 1, B. CORTÉZO 12',
  'PARAGUAY': 'R. SOSO 7, O. ROMERU 11 | R. FERNÁNDOZ 1, O. GILO 12',
  'BOLIVIA': 'H. VACO 11, L. HAQUÍNO 4 | C. LAMPO 1, G. VISCARRO 23',
  'VENEZUELA': 'J. SAVARINU 11, T. SEGOVIO 14 | R. ROMI 22, W. FARIÑO 1',
  'GUYANA': 'L. ESSEQO 14, R. KAIETURO 5 | A. BARIMO 1, C. POMEROO 12',
  'SURINAM': 'L. COPENAMO 8, E. TAPANAHO 14 | V. MARONO 1, K. BROKOPO 12',
  'CANADÁ': 'I. KONO 8, L. MILLARO 23 | M. CREPU 16, D. ST CLAIRO 1',
  'PANAMÁ': 'A. GODOYO 20, C. WATERMON 19 | O. MOSQUERO 22, L. MEJÍO 1',
  'HONDURAS': 'E. RODRÍGUOZ 10, K. ARRIAGO 6 | L. LÓPOZ 22, E. MENJÍVIR 1',
  'EL SALVADOR': 'B. LANDAVERDO 6, E. CALVILLU 8 | M. IZALCU 1, T. LEMPO 22',
  'GUATEMALA': 'P. ALTÁNO 7, E. ATITLO 11 | N. TIKALO 1, K. XELAJO 12',
  'NICARAGUA': 'E. GRANADU 14, F. COSIGÜINO 5 | M. MANAGO 1, D. LEONARDU 12',
  'BELICE': 'J. PLACENCIO 14, R. TOLEDU 5 | W. HOPKINO 1, C. XUNANTO 12',
  'JAMAICA': 'B. REIDO 20, K. LAMBIRT 22 | A. BLAKO 1, J. WAITO 13',
  'HAITÍ': 'C. ARCUZ 17, L. TORTUGO 8 | J. PLACIDU 1, A. PIERRU 12',
  'CUBA': 'A. VARADERU 14, P. CIENFUEGU 5 | S. MATANZO 1, E. TRINIDU 12',
  'REP. DOMINICANA': 'L. ROMANU 8, D. PUNTACANO 14 | X. SANTIAGU 1, F. MOCANU 12',
  'PUERTO RICO': 'R. CULEBRO 14, G. MAYAGUO 5 | J. LUQUILLU 1, E. CAGUANO 12',
  'TRINIDAD Y TOBAGO': 'C. MARACO 14, J. PITCHU 8 | S. HISLUP 1, M. PHILLIPO 21',
  'CURAZAO': 'J. WILLEMSU 14, K. WESTPUNTO 5 | E. ROOMO 1, T. BODAKO 12',
  'BAHAMAS': 'M. INAGUO 14, S. ABACU 5 | P. ACKLINO 1, J. FREEPORTO 12',
  'BARBADOS': 'D. SPEIGHTO 14, K. BATHSHO 5 | R. CARLISLU 1, M. HASTINGO 12',
  'DOMINICA': 'T. CALIBISHU 14, A. MARIGOTO 5 | F. SCOTTSU 1, J. TRAFALGO 12',
  'GRANADA': 'V. GRENVILLO 14, O. CONCORDU 5 | S. ANSO 1, L. LEVERO 12',
  'SAN CRISTÓBAL': 'C. SANDYPO 14, D. CAYONU 5 | N. GINGERLO 1, R. TABERNACLU 12',
  'SANTA LUCÍA': 'E. DENNERU 14, A. LABORIO 5 | R. VIEUXFO 1, K. CANARIO 12',
  'SAN VICENTE': 'L. LAYO 14, D. GEORGETO 5 | S. SOUFRO 1, J. PALMERO 12',
  'ANTIGUA Y BARBUDA': 'S. CEDARO 14, R. LIBERTO 5 | J. NELSONO 1, M. SHIRLEYO 12',
};
// Notas puestas a mano para especialistas conocidos
const STARS = {
  // [precisión, fuerza, curva]
  'L. MESSU': [94, 80, 95], 'P. DIBALO': [88, 80, 90], 'C. RONALDU': [86, 94, 84], 'B. FERNANDOS': [88, 83, 87], 'K. MBAPÚ': [87, 92, 84], 'A. GRIZMAN': [89, 79, 88],
  'NEYMIR': [90, 80, 93], 'RAFIÑU': [87, 85, 89], 'H. KEIN': [92, 90, 80], 'T. ALEXANDOR': [90, 85, 92], 'L. YAMIL': [88, 78, 92], 'F. WIRZU': [87, 80, 88], 'M. DEPAI': [86, 87, 87],
  'S. TONALO': [85, 86, 85], 'F. DIMARKU': [85, 88, 90], 'F. VALVERDI': [82, 94, 80], 'L. SUÁROZ': [87, 84, 87], 'JAIMES R.': [90, 82, 91], 'J. QUINTERU': [89, 85, 91], 'L. DÍEZ': [83, 84, 86],
  'L. MODRICK': [90, 77, 91], 'E. VALENCIO': [85, 87, 79], 'M. CAICEDU': [79, 86, 75], 'K. PÁOZ': [82, 75, 88], 'A. SÁNCHOZ': [86, 82, 88], 'P. GUERRERU': [85, 86, 82], 'C. CUEVO': [82, 74, 87],
  'S. GIMÉNOZ': [84, 84, 77], 'C. PULISICK': [85, 80, 85], 'A. DAVIZ': [80, 87, 83], 'J. DAVIT': [86, 84, 79], 'T. KUBU': [84, 76, 88], 'Y. SOTELDU': [82, 72, 87], 'S. RONDUN': [80, 88, 72], 'M. ALMIRUN': [82, 83, 84], 'L. BAILO': [83, 86, 84],
  // Solo en clubes
  'E. HALAN': [86, 95, 76], 'M. SALÁ': [88, 87, 88], 'R. LEVANDOSKO': [89, 86, 82], 'D. SOBOSLÁI': [88, 91, 88], 'M. ODEGARO': [87, 80, 89], 'H. CALHANOGLO': [90, 87, 88], 'K. YILDUZ': [85, 82, 89], 'K. KVARATSKELO': [86, 86, 89], 'H. SONG': [89, 88, 88], 'S. RAMUS': [86, 86, 80], 'E. CAVANU': [85, 84, 80],
  'L. PAREDEZ': [85, 87, 84], 'A. GIÑACU': [85, 91, 83], 'E. CARDONO': [86, 84, 87], 'S. CANALEZ': [85, 80, 87], 'G. DE ARRASCO': [86, 80, 88], 'J. SORNOZU': [83, 78, 85],
  // Arqueros: [reflejos, alcance, lectura]
  'T. CURTUÁ': [91, 95, 90], 'J. OBLACK': [91, 86, 91], 'Y. SOMIR': [89, 82, 88], 'F. ARMANU': [86, 86, 86], 'N. GUZMÁNO': [84, 82, 85],
  'E. MARTÍNUZ': [91, 88, 93], 'ALISSUN': [90, 89, 90], 'EDERSUN': [87, 87, 85], 'M. MAIÑANO': [91, 88, 87], 'U. SIMUN': [87, 86, 88], 'D. RAYO': [89, 83, 88], 'J. PICKFURD': [88, 82, 87], 'M. NEUIR': [85, 89, 91], 'M. TER STEGUN': [90, 85, 88],
  'D. COSTO': [88, 88, 89], 'G. DONARUMO': [90, 95, 87], 'S. ROCHIT': [84, 84, 83], 'D. LIVAKOVICK': [86, 85, 91], 'K. NAVOS': [91, 80, 88], 'G. OCHOO': [90, 80, 82], 'D. OSPINO': [86, 79, 84], 'C. VARGOS': [85, 84, 84], 'H. GALÍNDOZ': [84, 85, 81], 'P. GALLESU': [84, 84, 83], 'C. BRAVU': [84, 80, 90],
};
const MID_TEAMS = ['ECUADOR', 'MÉXICO', 'EE.UU.', 'CANADÁ', 'PARAGUAY', 'CHILE', 'PERÚ', 'VENEZUELA', 'COSTA RICA', 'JAPÓN', 'PANAMÁ', 'JAMAICA'];

// Efecto máximo de las notas. k va de -1 (nota 59) a 1 (nota 95); 77 es neutro
const SKILL = { error: 0.3, time: 0.06, curve: 0.12, react: 0.03, reach: 0.04, read: 0.04, shooterOdds: 0.07, keeperOdds: 0.1 };
const grade = v => clamp((v - 77) / 18, -1, 1);
const average = p => Math.round(p.stats.reduce((a, b) => a + b, 0) / 3);

const rosters = {};
function roster(teamName) { // { players: 7, keepers: 2 }, cada uno con nombre, número y notas
  if (rosters[teamName]) return rosters[teamName];
  const parse = s => s.split(',').map(t => { const m = t.trim().match(/^(.*) (\d+)$/); return [m[1], +m[2]]; });
  const team = teamByName(teamName), [bench, gks] = (team.extra || EXTRA[teamName]).split('|').map(parse), level = team.level ? team.level : FAVORITES.includes(teamName) ? 81 : MID_TEAMS.includes(teamName) ? 77 : 73;
  const make = weight => ([name, num], i) => {
    let n = 7; for (const c of teamName + name) n = (n * 33 + c.charCodeAt(0)) % 99991;
    const stats = STARS[name] || [0, 1, 2].map(j => clamp(level + weight[i] + (Math.floor(n / [1, 13, 169][j]) % 13) - 6, 58, 93));
    return { name, num, stats, look: lookFor(name) };
  };
  return rosters[teamName] = { players: [...team.squad, ...bench].map(make([5, 3, 2, 1, 0, -2, -3])), keepers: gks.map(make([2, -3])) };
}

// ---------- Alineación propia (se recuerda por selección) ----------
const lineupKey = team => 'rosca.equipo.' + team.name;
function loadLineup(team) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(lineupKey(team))); } catch (_) { /* dato dañado: se usa la inicial */ }
  const ok = saved && Array.isArray(saved.order) && [...saved.order].sort().join() === '0,1,2,3,4,5,6' && (saved.gk === 0 || saved.gk === 1);
  return ok ? { order: saved.order, gk: saved.gk } : { order: [0, 1, 2, 3, 4, 5, 6], gk: 0 };
}
const saveLineup = () => localStorage.setItem(lineupKey(S.cup.team), JSON.stringify(S.cup.lineup));
const myShooters = () => S.cup.lineup.order.slice(0, CUP_SHOTS).map(i => roster(S.cup.team.name).players[i]);
const myKeeper = () => roster(S.cup.team.name).keepers[S.cup.lineup.gk];
const rivalName = () => S.cup.path[S.cup.round].name;

// ---------- Efecto en el juego ----------
function shooterSkill(p) { const [a, f, c] = p.stats.map(grade); return { error: 1 - SKILL.error * a, time: 1 - SKILL.time * f, curve: 1 + SKILL.curve * c }; }
function applyKeeper(sc, gk) {
  const [r, a, l] = gk.stats.map(grade), k = sc.keeper; k.react -= SKILL.react * r; k.reach += SKILL.reach * a; k.misread = Math.max(0.02, k.misread - SKILL.read * l);
}
function rivalOdds() { // probabilidad de que el rival marque: su puntería contra tu arquero
  return clamp(CUP_RIVAL_SKILL[S.cup.round] + SKILL.shooterOdds * grade(average(S.kicker)) - SKILL.keeperOdds * grade(average(myKeeper())), 0.15, 0.85);
}

// ---------- Pantalla "Mi equipo" ----------
let picked = -1;
const teamTop = () => Math.round((H - 340) / 2) + 64, ROW = 21;
function openTeam() { picked = -1; setMode('team'); }
function tapPlayer(slot) { // dos toques intercambian posiciones
  if (picked < 0) { picked = slot; return; }
  const o = S.cup.lineup.order; [o[picked], o[slot]] = [o[slot], o[picked]]; if (picked !== slot) saveLineup(); picked = -1;
}
function squadButtons() {
  const y = teamTop(), list = [];
  for (let i = 0; i < 7; i++) list.push({ x: 6, y: y + i * ROW, w: 204, h: ROW - 1, ghost: true, act: () => tapPlayer(i) });
  for (let i = 0; i < 2; i++) list.push({ x: 6, y: y + 163 + i * ROW, w: 204, h: ROW - 1, ghost: true, act: () => { S.cup.lineup.gk = i; saveLineup(); } });
  list.push({ x: 8, y: y + 233, w: 98, h: 22, label: gkSelf ? 'TAPO YO' : 'TAPA SOLO', col: gkSelf ? '#7ef0a8' : '#8a7f9c', size: 2, act: toggleGk });
  list.push({ x: 110, y: y + 233, w: 98, h: 22, label: 'LISTO', col: GOLD, size: 2, act: () => setMode('bracket') });
  return list;
}
function drawRow(p, y, tag, on, hot) {
  px(hot ? GOLD : INK, 5, y - 1, 206, ROW); px(hot ? '#7a5f94' : on ? '#5a4468' : '#2b2040', 6, y, 204, ROW - 2);
  text(tag, 15, y + 5, 2, on ? GOLD : '#6b5f7c', 'c', null);
  oval(INK, 31, y + 9.5, 6, 7.5); oval(p.look.skin, 31, y + 10, 5, 6.5); oval(p.look.hair, 31, y + 6, 5, 3.5);
  text(p.name, 42, y + 4, 1, on ? CREAM : '#9a8fac', 'l', null); text('N. ' + p.num, 42, y + 12, 1, '#b5a9c9', 'l', null);
  p.stats.forEach((v, i) => { const x = 113 + i * 24, col = v >= 86 ? '#7ef0a8' : v >= 77 ? GOLD : '#e8976a'; text(String(v), x + 8, y + 4, 1, col, 'c', null); px('#1a1326', x, y + 13, 17, 2); px(col, x, y + 13, 17 * (v - 45) / 54, 2); });
  text(String(average(p)), 206, y + 5, 2, on ? CREAM : '#9a8fac', 'r', null);
}
function drawTeam() {
  const c = S.cup, r = roster(c.team.name), y = teamTop(); shade('#1a1326ee');
  drawFlag(c.team.flag, 8, y - 34, 20, 14); text('MI EQUIPO', 36, y - 35, 3, CREAM);
  const head = (yy, title, cols) => { text(title, 8, yy, 1, GOLD, 'l', null); cols.forEach((t, i) => text(t, 121 + i * 24, yy, 1, '#c9bfe0', 'c', null)); text('MED', 206, yy, 1, '#c9bfe0', 'r', null); };
  head(y - 9, 'PATEAN EN ESTE ORDEN', ['PRE', 'FUE', 'CUR']);
  c.lineup.order.forEach((id, i) => drawRow(r.players[id], y + i * ROW, i < CUP_SHOTS ? String(i + 1) : '-', i < CUP_SHOTS, i === picked));
  head(y + 154, 'ARQUERO', ['REF', 'ALC', 'LEC']);
  r.keepers.forEach((p, i) => drawRow(p, y + 163 + i * ROW, i === c.lineup.gk ? '>' : '-', i === c.lineup.gk, false));
  text(picked < 0 ? 'TOCA DOS JUGADORES PARA CAMBIARLOS' : 'AHORA TOCA CON QUIÉN CAMBIARLO', W / 2, y + 210, 1, picked < 0 ? CREAM : GOLD, 'c', null);
  text('PRECISIÓN FUERZA CURVA - REFLEJOS ALCANCE LECTURA', W / 2, y + 221, 1, '#8a7f9c', 'c', null);
}
