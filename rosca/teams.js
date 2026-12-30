'use strict';
/* Selecciones del modo torneo. Para cambiar un nombre o un dorsal, edita "squad" (nombre, número).
   Los nombres son parodias y el aspecto de cada jugador es genérico: no imita a nadie real.
   kit: camiseta, manga, pantalón, medias, detalle, dorsal, diseño. flag: h = franjas horizontales, v = verticales, fn(u, v) = color de cada punto (0 a 1). */

const kitOf = (shirt, sleeve, shorts, socks, trim, num, pat) => ({ shirt, sleeve, shorts, socks, trim, num, pat });
const peak = v => 1 - Math.abs(2 * v - 1); // triángulo lateral de algunas banderas
const TEAMS = [
  { name: 'ARGENTINA', kit: kitOf('#f4f8fb', '#f4f8fb', '#26304a', '#f4f8fb', '#6cb4e4', '#1a1326', 'stripes'), flag: { h: ['#6cb4e4', '#ffffff', '#6cb4e4'], dot: '#ffc93c' },
    squad: [['L. MESSU', 10], ['J. ALVAROZ', 9], ['A. DI MARIO', 11], ['E. FERNANDIZ', 24], ['R. DE POLL', 7]] },
  { name: 'BRASIL', kit: kitOf('#ffd93b', '#ffd93b', '#2b5fc0', '#f4f8fb', '#1f8a4c', '#1f8a4c'), flag: { h: ['#1f9a4c'], diamond: '#ffd93b', dot: '#2b4fa8' },
    squad: [['NEYMIR', 10], ['VINI JUNIO', 7], ['RODRIGU', 11], ['RAFIÑU', 19], ['CASEMIRU', 5]] },
  { name: 'FRANCIA', kit: kitOf('#27408f', '#27408f', '#f4f8fb', '#d63a3f', '#d63a3f', '#ffffff'), flag: { v: ['#27408f', '#ffffff', '#d63a3f'] },
    squad: [['K. MBAPÚ', 10], ['A. GRIZMAN', 7], ['O. DEMBELU', 11], ['O. GIRUD', 9], ['M. OLISU', 14]] },
  { name: 'ESPAÑA', kit: kitOf('#cf2e3a', '#cf2e3a', '#27365f', '#cf2e3a', '#ffc93c', '#ffd93b'), flag: { h: ['#cf2e3a', '#ffc93c', '#ffc93c', '#cf2e3a'] },
    squad: [['L. YAMIL', 19], ['PEDRU', 20], ['N. WILIAMZ', 17], ['D. OLMU', 10], ['A. MORATO', 7]] },
  { name: 'INGLATERRA', kit: kitOf('#f6f6f2', '#f6f6f2', '#26304a', '#f6f6f2', '#26304a', '#26304a'), flag: { h: ['#ffffff'], cross: '#d63a3f' },
    squad: [['H. KEIN', 9], ['J. BELINGAM', 10], ['B. SAKO', 7], ['P. FODIN', 11], ['D. RAIZ', 4]] },
  { name: 'ALEMANIA', kit: kitOf('#f6f6f2', '#2a2a33', '#2a2a33', '#f6f6f2', '#2a2a33', '#2a2a33', 'yoke'), flag: { h: ['#2a2a33', '#d63a3f', '#ffc93c'] },
    squad: [['F. WIRZU', 17], ['J. MUSIALO', 10], ['K. HAVERZ', 7], ['J. KIMICK', 6], ['L. SANU', 19]] },
  { name: 'PORTUGAL', kit: kitOf('#b3202f', '#b3202f', '#1f7a4a', '#b3202f', '#1f7a4a', '#ffd93b'), flag: { v: ['#1f7a4a', '#1f7a4a', '#cf2e3a', '#cf2e3a', '#cf2e3a'], dot: '#ffc93c' },
    squad: [['C. RONALDU', 7], ['B. FERNANDOS', 8], ['B. SILBA', 10], ['R. LEOU', 17], ['J. FELIZ', 11]] },
  { name: 'HOLANDA', kit: kitOf('#f47b20', '#f47b20', '#f6f6f2', '#f47b20', '#26304a', '#1a1326'), flag: { h: ['#c8323c', '#ffffff', '#2b4fa8'] },
    squad: [['M. DEPAI', 10], ['C. GAKPU', 11], ['X. SIMUNS', 7], ['V. VAN DAIK', 4], ['F. DE YONG', 21]] },
  { name: 'ITALIA', kit: kitOf('#2f6fd0', '#2f6fd0', '#f6f6f2', '#2f6fd0', '#ffc93c', '#ffffff'), flag: { v: ['#1f9a4c', '#ffffff', '#cf2e3a'] },
    squad: [['F. CHIESO', 14], ['N. BARELO', 18], ['M. RETEGO', 9], ['S. TONALO', 8], ['F. DIMARKU', 3]] },
  { name: 'URUGUAY', kit: kitOf('#7cc3ea', '#7cc3ea', '#2a2a33', '#2a2a33', '#2a2a33', '#1a1326'), flag: { h: ['#ffffff', '#3a72c4', '#ffffff', '#3a72c4', '#ffffff'], canton: '#ffc93c' },
    squad: [['F. VALVERDI', 15], ['D. NÚÑOZ', 19], ['L. SUÁROZ', 9], ['G. DE ARRASCO', 10], ['R. BENTANCO', 6]] },
  { name: 'COLOMBIA', kit: kitOf('#ffd42e', '#ffd42e', '#26408f', '#cf2e3a', '#26408f', '#26408f', 'sash'), flag: { h: ['#ffd42e', '#ffd42e', '#26408f', '#cf2e3a'] },
    squad: [['L. DÍEZ', 7], ['JAIMES R.', 10], ['J. ARIOZ', 11], ['J. CÓRDOBO', 9], ['J. QUINTERU', 20]] },
  { name: 'MÉXICO', kit: kitOf('#1f7a4a', '#1f7a4a', '#f6f6f2', '#c8323c', '#c8323c', '#ffffff'), flag: { v: ['#1f7a4a', '#ffffff', '#c8323c'], dot: '#8a5a2b' },
    squad: [['S. GIMÉNOZ', 11], ['R. JIMÉNOZ', 9], ['H. LOZANU', 22], ['E. ÁLVAROZ', 4], ['O. PINEDO', 17]] },
  { name: 'CROACIA', kit: kitOf('#f6f6f2', '#d63a3f', '#f6f6f2', '#2b4fa8', '#d63a3f', '#26408f', 'hoops'), flag: { h: ['#d63a3f', '#ffffff', '#2b4fa8'], dot: '#d63a3f' },
    squad: [['L. MODRICK', 10], ['I. PERISICK', 4], ['A. KRAMARICK', 9], ['M. KOVACICK', 8], ['J. GUARDIOL', 24]] },
  { name: 'COSTA RICA', kit: kitOf('#d63a3f', '#26408f', '#26408f', '#f6f6f2', '#f6f6f2', '#ffffff'), flag: { h: ['#26408f', '#ffffff', '#d63a3f', '#d63a3f', '#ffffff', '#26408f'] },
    squad: [['J. CAMPBEL', 12], ['M. UGALDO', 9], ['B. AGUILERO', 20], ['A. MARTÍNOZ', 10], ['F. CALBU', 15]] },
  { name: 'EE.UU.', kit: kitOf('#f6f6f2', '#26408f', '#26408f', '#f6f6f2', '#c8323c', '#26408f', 'sash'), flag: { h: ['#c8323c', '#ffffff', '#c8323c', '#ffffff', '#c8323c'], canton: '#26408f' },
    squad: [['C. PULISICK', 10], ['W. MAKENY', 8], ['T. WEO', 21], ['F. BALOGO', 20], ['G. REINO', 7]] },
  { name: 'JAPÓN', kit: kitOf('#23388c', '#23388c', '#f6f6f2', '#23388c', '#ffffff', '#ffffff', 'yoke'), flag: { h: ['#ffffff'], dot: '#cf2e3a' },
    squad: [['T. KUBU', 20], ['K. MITOMU', 7], ['T. MINAMINU', 8], ['R. DOANU', 10], ['J. ITU', 14]] },
  // ----- Resto de Sudamérica -----
  { name: 'ECUADOR', kit: kitOf('#ffd42e', '#ffd42e', '#26408f', '#c8323c', '#26408f', '#26408f'), flag: { h: ['#ffd42e', '#ffd42e', '#26408f', '#c8323c'], dot: '#8a5a2b' },
    squad: [['E. VALENCIO', 13], ['M. CAICEDU', 23], ['K. PÁOZ', 10], ['G. PLATO', 19], ['P. HINCAPIO', 3]] },
  { name: 'PERÚ', kit: kitOf('#f6f6f2', '#f6f6f2', '#f6f6f2', '#f6f6f2', '#d63a3f', '#1a1326', 'sash'), flag: { v: ['#d63a3f', '#ffffff', '#d63a3f'] },
    squad: [['P. GUERRERU', 9], ['C. CUEVO', 10], ['G. LAPADULO', 14], ['E. FLORIS', 20], ['A. CARRILLU', 18]] },
  { name: 'CHILE', kit: kitOf('#cf2e3a', '#cf2e3a', '#26408f', '#f6f6f2', '#f6f6f2', '#ffffff'), flag: { h: ['#ffffff', '#d63a3f'], canton: '#26408f' },
    squad: [['A. SÁNCHOZ', 10], ['A. VIDOL', 8], ['E. VARGOS', 11], ['C. ARANGUIZO', 20], ['B. BRERETUN', 22]] },
  { name: 'PARAGUAY', kit: kitOf('#f6f6f2', '#d63a3f', '#26408f', '#26408f', '#d63a3f', '#26408f', 'stripes'), flag: { h: ['#d63a3f', '#ffffff', '#26408f'], dot: '#1f7a4a' },
    squad: [['M. ALMIRUN', 10], ['J. ENCISU', 19], ['A. SANABRIO', 9], ['D. GÓMOZ', 8], ['G. GÓMOZ', 15]] },
  { name: 'BOLIVIA', kit: kitOf('#2f9a55', '#2f9a55', '#f6f6f2', '#2f9a55', '#f6f6f2', '#ffffff'), flag: { h: ['#d63a3f', '#ffd42e', '#1f7a4a'] },
    squad: [['M. MARTINO', 9], ['M. TERCERU', 7], ['R. VACU', 10], ['C. ALGARAÑOZ', 18], ['L. JUSTINIANU', 6]] },
  { name: 'VENEZUELA', kit: kitOf('#7d1f35', '#7d1f35', '#7d1f35', '#7d1f35', '#ffd42e', '#ffffff'), flag: { h: ['#ffd42e', '#26408f', '#c8323c'], dot: '#ffffff' },
    squad: [['S. RONDUN', 23], ['Y. SOTELDU', 10], ['J. MACHÍZ', 7], ['T. RINCUN', 8], ['Y. HERRERO', 6]] },
  { name: 'GUYANA', kit: kitOf('#ffd42e', '#1f8a4c', '#1f8a4c', '#ffd42e', '#1f8a4c', '#1a1326'), flag: { fn: (u, v) => u < 0.45 * peak(v) ? '#d63a3f' : u < 0.95 * peak(v) ? '#ffd42e' : '#1f8a4c' },
    squad: [['K. DEMERARO', 10], ['T. BRAITH', 9], ['O. LINDEN', 7], ['S. ROSIGNOL', 11], ['N. PERSAUDO', 8]] },
  { name: 'SURINAM', kit: kitOf('#f6f6f2', '#1f8a4c', '#1f8a4c', '#f6f6f2', '#1f8a4c', '#1f7a4a', 'yoke'), flag: { h: ['#1f8a4c', '#ffffff', '#c8323c', '#c8323c', '#ffffff', '#1f8a4c'], dot: '#ffd42e' },
    squad: [['G. PARAMO', 10], ['R. NIKERO', 9], ['D. SARAMAC', 7], ['J. VAN COMO', 11], ['M. WANIKO', 6]] },
  // ----- Norte y Centroamérica -----
  { name: 'CANADÁ', kit: kitOf('#d8323a', '#d8323a', '#d8323a', '#d8323a', '#f6f6f2', '#ffffff'), flag: { v: ['#d8323a', '#ffffff', '#ffffff', '#d8323a'], dot: '#d8323a' },
    squad: [['A. DAVIZ', 19], ['J. DAVIT', 10], ['C. LARINO', 9], ['T. BUCHANON', 17], ['S. EUSTAQUIU', 7]] },
  { name: 'PANAMÁ', kit: kitOf('#d63a3f', '#d63a3f', '#26408f', '#d63a3f', '#26408f', '#ffffff'), flag: { fn: (u, v) => (u < 0.5) === (v < 0.5) ? '#ffffff' : u < 0.5 ? '#26408f' : '#d63a3f' },
    squad: [['I. DÍOZ', 10], ['A. CARRASQUILLU', 8], ['J. FAJARDU', 17], ['R. BLACKBORN', 9], ['E. BÁRCENO', 11]] },
  { name: 'HONDURAS', kit: kitOf('#f6f6f2', '#f6f6f2', '#f6f6f2', '#f6f6f2', '#3a8fd0', '#26408f', 'yoke'), flag: { h: ['#3a8fd0', '#ffffff', '#3a8fd0'], dot: '#3a8fd0' },
    squad: [['A. ELÍZ', 7], ['R. QUIOTU', 12], ['A. LOZANI', 9], ['L. PALMO', 14], ['D. FLOROS', 20]] },
  { name: 'EL SALVADOR', kit: kitOf('#2b55b8', '#2b55b8', '#2b55b8', '#2b55b8', '#f6f6f2', '#ffffff'), flag: { h: ['#2b55b8', '#ffffff', '#2b55b8'], dot: '#1f8a4c' },
    squad: [['M. GONZÁLOZ', 11], ['N. BONILLO', 9], ['D. CERÓN', 7], ['J. HENRÍQUOZ', 17], ['B. GILO', 10]] },
  { name: 'GUATEMALA', kit: kitOf('#f6f6f2', '#f6f6f2', '#4f9fdc', '#f6f6f2', '#4f9fdc', '#26408f', 'sash'), flag: { v: ['#4f9fdc', '#ffffff', '#4f9fdc'], dot: '#1f8a4c' },
    squad: [['C. RUIZO', 20], ['R. RUBINO', 9], ['O. SANTIZO', 17], ['A. GALINDU', 10], ['N. HAGON', 4]] },
  { name: 'NICARAGUA', kit: kitOf('#3f7fd6', '#f6f6f2', '#f6f6f2', '#3f7fd6', '#f6f6f2', '#ffffff'), flag: { h: ['#3f7fd6', '#ffffff', '#3f7fd6'], dot: '#ffd42e' },
    squad: [['J. BARRERO', 10], ['B. AYERDO', 9], ['M. MASAYO', 7], ['L. MOMBACHU', 8], ['R. OMETEPO', 11]] },
  { name: 'BELICE', kit: kitOf('#26509a', '#c8323c', '#26509a', '#26509a', '#c8323c', '#ffffff'), flag: { h: ['#c8323c', '#26509a', '#26509a', '#26509a', '#26509a', '#c8323c'], dot: '#ffffff' },
    squad: [['D. MAKOLEY', 9], ['E. CAYO', 10], ['T. ORANGU', 7], ['K. DANGRIGO', 8], ['S. COROZALO', 11]] },
  // ----- Caribe -----
  { name: 'JAMAICA', kit: kitOf('#ffd42e', '#1f8a4c', '#2a2a33', '#ffd42e', '#1f8a4c', '#1a1326'), flag: { fn: (u, v) => Math.abs(u - v) < 0.11 || Math.abs(u + v - 1) < 0.11 ? '#ffd42e' : Math.abs(u - 0.5) > Math.abs(v - 0.5) ? '#2a2a33' : '#1f8a4c' },
    squad: [['L. BAILO', 7], ['M. ANTONIU', 18], ['D. GRAYO', 10], ['S. NICHOLSUN', 11], ['E. PINOK', 4]] },
  { name: 'HAITÍ', kit: kitOf('#2b4fb0', '#2b4fb0', '#d63a3f', '#2b4fb0', '#d63a3f', '#ffffff'), flag: { h: ['#2b4fb0', '#d63a3f'], dot: '#ffffff' },
    squad: [['D. NAZUN', 9], ['F. PIERROZ', 20], ['D. ETIENO', 10], ['J. JACMELO', 7], ['P. GONAVO', 11]] },
  { name: 'CUBA', kit: kitOf('#c8323c', '#c8323c', '#f6f6f2', '#c8323c', '#26408f', '#ffffff'), flag: { fn: (u, v) => u < 0.5 * peak(v) ? '#c8323c' : Math.floor(v * 5) % 2 ? '#ffffff' : '#26509a' },
    squad: [['Y. HABANO', 10], ['L. BARACOU', 9], ['O. CAMAGUO', 7], ['R. HOLGUINO', 11], ['D. TURQUINU', 8]] },
  { name: 'REP. DOMINICANA', kit: kitOf('#26509a', '#c8323c', '#f6f6f2', '#26509a', '#f6f6f2', '#ffffff'), flag: { fn: (u, v) => Math.abs(u - 0.5) < 0.09 || Math.abs(v - 0.5) < 0.12 ? '#ffffff' : (u < 0.5) === (v < 0.5) ? '#26509a' : '#c8323c' },
    squad: [['J. CIBAU', 10], ['M. SAMANO', 9], ['E. DUARTO', 7], ['R. HIGUEYO', 11], ['P. BANILEJU', 6]] },
  { name: 'PUERTO RICO', kit: kitOf('#f6f6f2', '#d63a3f', '#26509a', '#f6f6f2', '#d63a3f', '#26408f', 'hoops'), flag: { fn: (u, v) => u < 0.5 * peak(v) ? '#26509a' : Math.floor(v * 5) % 2 ? '#ffffff' : '#d63a3f' },
    squad: [['C. PONCINO', 10], ['A. BORICUO', 9], ['L. YUNQUO', 7], ['J. ARECIBU', 11], ['W. VIEQUO', 8]] },
  { name: 'TRINIDAD Y TOBAGO', kit: kitOf('#d63a3f', '#d63a3f', '#2a2a33', '#d63a3f', '#2a2a33', '#ffffff'), flag: { fn: (u, v) => Math.abs(u - v) < 0.14 ? '#2a2a33' : Math.abs(u - v) < 0.24 ? '#ffffff' : '#d63a3f' },
    squad: [['D. YORKO', 19], ['K. JONIS', 9], ['K. MOLINU', 10], ['L. GARCÍO', 11], ['S. ARIMO', 7]] },
  { name: 'CURAZAO', kit: kitOf('#2b55b8', '#2b55b8', '#2b55b8', '#2b55b8', '#ffd42e', '#ffffff', 'sash'), flag: { h: ['#26408f', '#26408f', '#26408f', '#26408f', '#ffd42e', '#26408f'], canton: '#5f86d8' },
    squad: [['L. BACUNO', 10], ['J. BACUNO', 7], ['R. PUNDO', 9], ['T. OTROBANDU', 11], ['G. BANDABOU', 8]] },
  { name: 'BAHAMAS', kit: kitOf('#ffd42e', '#ffd42e', '#2a2a33', '#ffd42e', '#1f9fb0', '#1a1326'), flag: { fn: (u, v) => u < 0.5 * peak(v) ? '#2a2a33' : v < 0.33 || v > 0.67 ? '#1f9fb0' : '#ffd42e' },
    squad: [['T. NASAU', 10], ['L. EXUMO', 9], ['D. ANDROZ', 7], ['K. BIMINO', 11], ['R. ELEUTERO', 8]] },
  { name: 'BARBADOS', kit: kitOf('#ffd42e', '#26408f', '#26408f', '#ffd42e', '#26408f', '#26408f'), flag: { v: ['#26408f', '#ffd42e', '#26408f'], dot: '#2a2a33' },
    squad: [['S. BRIYTON', 10], ['O. HOLETOWN', 9], ['N. OISTINO', 7], ['J. BATSHEBO', 11], ['A. CRANO', 8]] },
  { name: 'DOMINICA', kit: kitOf('#1f7a4a', '#1f7a4a', '#2a2a33', '#1f7a4a', '#ffd42e', '#ffffff'), flag: { fn: (u, v) => Math.abs(u - 0.5) < 0.06 || Math.abs(v - 0.5) < 0.08 ? '#ffffff' : Math.abs(u - 0.5) < 0.14 || Math.abs(v - 0.5) < 0.18 ? '#ffd42e' : '#1f7a4a', dot: '#d63a3f' },
    squad: [['G. ROSO', 10], ['M. SISSERU', 9], ['C. PORTSMU', 7], ['E. BOERI', 11], ['L. MORNO', 8]] },
  { name: 'GRANADA', kit: kitOf('#d63a3f', '#1f7a4a', '#1f7a4a', '#ffd42e', '#ffd42e', '#ffffff'), flag: { fn: (u, v) => u < 0.12 || u > 0.88 || v < 0.16 || v > 0.84 ? '#d63a3f' : Math.abs(v - 0.5) > Math.abs(u - 0.5) ? '#ffd42e' : '#1f7a4a', dot: '#d63a3f' },
    squad: [['K. CARRIACU', 10], ['R. NUTMEGO', 9], ['D. GOUYAVO', 7], ['J. SAUTERO', 11], ['P. MORNERU', 8]] },
  { name: 'SAN CRISTÓBAL', kit: kitOf('#1f8a4c', '#d63a3f', '#d63a3f', '#1f8a4c', '#ffd42e', '#ffffff'), flag: { fn: (u, v) => Math.abs(u + v - 1) < 0.16 ? '#2a2a33' : Math.abs(u + v - 1) < 0.26 ? '#ffd42e' : u + v < 1 ? '#1f8a4c' : '#d63a3f' },
    squad: [['B. BASSETERO', 10], ['T. NEVISO', 9], ['O. CHARLESTO', 7], ['L. LIAMUIGO', 11], ['S. FRIGATO', 8]] },
  { name: 'SANTA LUCÍA', kit: kitOf('#5fb8e8', '#5fb8e8', '#f6f6f2', '#5fb8e8', '#ffd42e', '#1a1326'), flag: { fn: (u, v) => v > 0.12 && v < 0.9 && Math.abs(u - 0.5) < 0.36 * v ? v > 0.55 ? '#ffd42e' : '#2a2a33' : '#5fb8e8' },
    squad: [['C. CASTRIO', 10], ['D. PITONU', 9], ['V. SOUFRIERO', 7], ['M. GROSILET', 11], ['J. MICUDO', 8]] },
  { name: 'SAN VICENTE', kit: kitOf('#ffd42e', '#1f8a4c', '#26408f', '#ffd42e', '#1f8a4c', '#26408f', 'yoke'), flag: { v: ['#26408f', '#ffd42e', '#ffd42e', '#1f8a4c'], dot: '#1f8a4c' },
    squad: [['K. KINGSTO', 10], ['A. BEQUIO', 9], ['R. MUSTICO', 7], ['E. CANOUAN', 11], ['T. UNIONO', 8]] },
  { name: 'ANTIGUA Y BARBUDA', kit: kitOf('#d63a3f', '#2a2a33', '#2a2a33', '#d63a3f', '#ffd42e', '#ffffff'), flag: { fn: (u, v) => Math.abs(u - 0.5) < 0.5 * (1 - v) ? v < 0.4 ? '#2a2a33' : v < 0.65 ? '#2b6fc0' : '#ffffff' : '#d63a3f' },
    squad: [['P. JOLIU', 10], ['W. CODRINTO', 9], ['N. FALMUTO', 7], ['D. PARHAMO', 11], ['C. REDONDU', 8]] },
];
// Pestañas de la pantalla de selección, en el orden en que se muestran
const REGIONS = [
  ['SUDAMÉRICA', ['ARGENTINA', 'BOLIVIA', 'BRASIL', 'CHILE', 'COLOMBIA', 'ECUADOR', 'GUYANA', 'PARAGUAY', 'PERÚ', 'SURINAM', 'URUGUAY', 'VENEZUELA']],
  ['N. Y CENTRO', ['CANADÁ', 'EE.UU.', 'MÉXICO', 'BELICE', 'COSTA RICA', 'EL SALVADOR', 'GUATEMALA', 'HONDURAS', 'NICARAGUA', 'PANAMÁ']],
  ['CARIBE', ['ANTIGUA Y BARBUDA', 'BAHAMAS', 'BARBADOS', 'CUBA', 'CURAZAO', 'DOMINICA', 'GRANADA', 'HAITÍ', 'JAMAICA', 'PUERTO RICO', 'REP. DOMINICANA', 'SAN CRISTÓBAL', 'SAN VICENTE', 'SANTA LUCÍA', 'TRINIDAD Y TOBAGO']],
  ['MUNDO', ['ALEMANIA', 'CROACIA', 'ESPAÑA', 'FRANCIA', 'HOLANDA', 'INGLATERRA', 'ITALIA', 'JAPÓN', 'PORTUGAL']],
].map(([label, names]) => ({ label, teams: names.map(n => TEAMS.find(t => t.name === n)) }));
let region = 0, clubMode = false; // clubMode: se está eligiendo club en vez de país

function drawFlag(f, x, y, w, h) {
  if (f.shield) return drawShield(f.shield, Math.round(x), Math.round(y), w, h); // clubes
  px(INK, x - 1, y - 1, w + 2, h + 2);
  if (f.fn) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(f.fn((i + 0.5) / w, (j + 0.5) / h), x + i, y + j, 1, 1);
  const bands = f.h || f.v || [], n = bands.length, at = (i, len) => Math.round(i * len / n);
  bands.forEach((c, i) => f.h ? px(c, x, y + at(i, h), w, at(i + 1, h) - at(i, h) || 1) : px(c, x + at(i, w), y, at(i + 1, w) - at(i, w) || 1, h));
  const cx = x + w / 2, cy = y + h / 2;
  if (f.cross) { px(f.cross, cx - 1, y, 2, h); px(f.cross, x, cy - 1, w, 2); }
  if (f.diamond) for (let j = 0; j < h - 2; j++) { const k = (1 - Math.abs(j - (h - 3) / 2) / (h / 2)) * (w - 4); px(f.diamond, cx - k / 2, y + 1 + j, k, 1); }
  if (f.canton) px(f.canton, x, y, w * 0.42, h * 0.55);
  if (f.dot) { const r = Math.max(2, Math.round(h * 0.4)); px(f.dot, cx - r / 2, cy - r / 2, r, r); }
}

// Segundo uniforme cuando los colores de los dos equipos se confunden
function rivalKit(kit, mine) {
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), a = rgb(kit.shirt), b = rgb(mine.shirt);
  if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 110) return kit;
  const light = b[0] + b[1] + b[2] > 480, base = light ? '#2c3350' : '#f6f6f2';
  const accent = Math.hypot(...rgb(kit.trim).map((v, i) => v - rgb(base)[i])) > 90 ? kit.trim : light ? '#f6f6f2' : '#2c3350';
  return kitOf(base, base, base, base, accent, light ? '#ffffff' : '#1a1326', 'yoke');
}
// Aspecto genérico y siempre igual para cada nombre
function lookFor(name) {
  let n = 0; for (const c of name) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return { skin: SKINS[n % 4], hair: HAIRS[(n >> 2) % 4], style: ['short', 'curly', 'fade', 'long', 'short'][(n >> 4) % 5], boot: ['#ffc93c', '#e8e4f0', '#e0533d', '#4fd1c5'][(n >> 3) % 4] };
}
const homeKit = () => S.cup ? S.cup.team.kit : HOME;

const chooseTeam = team => { if (dt.pick) return dtChosen(team); if (net.pick) return netPicked(team); startStory(team); sfx.whistle(); };
function drawSelect() {
  shade('#1a1326d8');
  text(clubMode ? 'ELIGE TU CLUB' : 'ELIGE TU PAÍS', W / 2, clubMode ? clubTop() : selectTop() - 38, 3, CREAM, 'c');
}
const selectTop = () => Math.round((H - 8 * 32) / 2) + 28, clubTop = () => Math.max(28, Math.round((H - 280) / 2)); // con clubes hay continente, liga y hasta 12 equipos
const ZONES = ['SUDAMÉRICA', 'NORTEAMÉRICA', 'EUROPA'];
function clubButtonsAll() {
  const y = clubTop(), zone = CLUB_REGIONS[region].zone, mine = CLUB_REGIONS.map((r, i) => ({ r, i })).filter(q => q.r.zone === zone);
  return [
    ...ZONES.map((z, i) => ({ x: 5 + i * 70, y: y + 21, w: 66, h: 14, label: z, col: z === zone ? '#b98af0' : '#8a7f9c', size: 1, act: () => { region = CLUB_REGIONS.findIndex(r => r.zone === z); } })),
    ...mine.map(({ r, i }, k) => ({ x: 5 + k % 4 * 52, y: y + 40 + (k >> 2) * 17, w: 50, h: 14, label: r.label, col: i === region ? GOLD : '#8a7f9c', size: 1, act: () => { region = i; } })),
    ...CLUB_REGIONS[region].teams.map((t, i) => ({ x: i % 2 ? 110 : 5, y: y + 78 + (i >> 1) * 32, w: 101, h: 27, team: t, act: () => chooseTeam(t) })),
  ];
}
const teamButtons = () => clubMode ? clubButtonsAll() : [
  ...REGIONS.map((r, i) => ({ x: 5 + i * 52, y: selectTop() - 19, w: 50, h: 14, label: r.label, col: i === region ? GOLD : '#8a7f9c', size: 1, act: () => { region = i; } })),
  ...REGIONS[region].teams.map((t, i) => ({ x: i % 2 ? 110 : 5, y: selectTop() + (i >> 1) * 32, w: 101, h: 27, team: t, act: () => chooseTeam(t) })),
];
