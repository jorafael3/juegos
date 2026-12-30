'use strict';
/* Modo DIRECTOR TÉCNICO, parte 11: fichajes de otras ligas. Las demás ligas no se juegan: sus jugadores conocidos se calculan a partir del plantel
   de cada club y del año de tu carrera (crecen, envejecen y se retiran), así que no ocupan lugar en la partida guardada.
   Al comprar uno pasa a ser un jugador normal de tu club; su nombre queda en g.mk.gone para que no vuelva a salir en el suyo. */

const ABROAD = { max: 5, gap: 0.12, old: 0.6, fee: 1.25, star: 1.7, first: 1.4, rest: 1.1, wage: 0.06, no: 0.35 }; // cupo en tu plantel, recargo por punto de nivel que baja, rebaja máxima por edad; pase internacional, figura, titular, suplente, sueldo extra por punto de nivel que baja y chance de que acepten una oferta baja
const abroadLeagues = g => CLUB_REGIONS.map((_, i) => i).filter(i => i !== g.lg && CLUB_REGIONS[i].label !== 'SUPERLIGA'); // los de las superligas ya están en la liga de su país
function abroadNow(name, age, q, level, years, euro) { // cómo está hoy; si ya se retiró, quién ocupa su lugar
  let born = age, base = q, who = name, left = years, gen = 0;
  while (left > 0 && born + left > Math.max(36, born)) { left -= Math.max(0, 36 - born) + 1; const h = hashOf(name + ++gen), pool = SURNAMES[euro ? 'euro' : 'latin'].split(','); who = DT_LETTERS[h % DT_LETTERS.length] + '. ' + pool[(h * 7 + gen) % pool.length]; born = 18 + h % 3; base = level - 4 + h % 7; left = Math.max(0, left); }
  let v = base; for (let a = born; a < born + left; a++) v += a < 21 ? 1.6 : a < 24 ? 0.9 : a < 30 ? 0 : a < 33 ? -0.7 : -1.6; return { name: who, gen, age: born + left, q: Math.round(clamp(v, 48, 95)) };
}
let worldCache = { g: null, key: '', list: [] };
function abroadPlayers(g) { // todos los que puedes traer de afuera
  const gone = g.mk.gone || [], key = [g.season, g.me, g.nid, gone.length].join(); if (worldCache.g === g && worldCache.key === key) return worldCache.list;
  const here = new Set(g.clubs.map(c => c.name)), own = teamByName(myClubOf(g).name).level, list = [], seen = new Set();
  for (const lg of abroadLeagues(g)) for (const t of CLUB_REGIONS[lg].teams) {
    if (here.has(t.name)) continue; const r = roster(t.name), all = [...r.keepers.map(p => [p, 'POR']), ...r.players.map(p => [p, posByNumber(p.name, p.num)])];
    const men = all.map(([p, pos]) => ({ ...abroadNow(p.name, ageMap[p.name] || 20 + hashOf(p.name + 'e') % 13, average(p), t.level, g.season - 1, inEurope(lg)), num: p.num, pos })), top = [...men].sort((a, b) => b.q - a.q);
    for (const p of men) { for (let k = 1; p.gen && seen.has(p.name) && k < 23; k++) p.name = DT_LETTERS[(DT_LETTERS.indexOf(p.name[0]) + 1) % 23] + p.name.slice(1); if (seen.has(p.name)) continue; seen.add(p.name); if (g.names[p.name] || gone.includes(p.name)) continue; const k = top.indexOf(p); list.push({ ...p, id: 'x' + t.name + '/' + p.name, w: +(1 + clamp(t.level - own, 0, 14) * ABROAD.wage).toFixed(2), ab: { lg, team: t, gap: clamp(t.level - own, 0, 14), k: k ? k < 6 ? ABROAD.first : ABROAD.rest : ABROAD.star } }); }
  }
  worldCache = { g, key, list }; return list;
}
const abroadFind = (g, id) => typeof id === 'string' ? abroadPlayers(g).find(p => p.id === id) : undefined;
const abroadAsk = (g, p) => roundK(primeOf(p.q) * Math.max(ABROAD.old, ageFactor(p.age)) * (ABROAD.fee + p.ab.gap * ABROAD.gap) * (p.ab.k + hashOf(p.name + g.season) % 16 / 100));
const abroadCount = g => myClubOf(g).sq.filter(p => p.ext).length;
function abroadSign(g, p) { // lo convierte en jugador de tu liga y lo suma a tu plantel
  const q = dtPlayer(g, p.name, p.num, p.pos, p.q, p.age); g.names[p.name] = 1; g.mk.gone = [...(g.mk.gone || []), p.name]; movePlayer(g, q, -1, g.me); q.w = p.w; q.ext = 1; return q;
}

// ---------- Búsqueda: liga y club ----------
// s.lg: -1 tu liga, -2 todo el mundo, o el número de otra liga; s.club: 0 todos, o el lugar del club en la lista
const placesOf = g => [-1, -2, ...abroadLeagues(g)], placeName = i => i === -1 ? 'MI LIGA' : i === -2 ? 'TODO EL MUNDO' : CLUB_REGIONS[i].label;
const clubsIn = (g, i) => i === -2 ? [] : i === -1 ? g.clubs.filter((_, k) => k !== g.me).map(c => c.name) : CLUB_REGIONS[i].teams.map(t => t.name).filter(n => !g.clubs.some(c => c.name === n));
function findButtons() {
  const g = dt.g, s = shop(), all = placesOf(g), at = Math.max(0, all.indexOf(s.lg)), clubs = clubsIn(g, s.lg), n = clubs.length + 1, reset = () => { s.pg[0] = 0; s.id[0] = 0; s.msg[0] = ''; }, b = (x, w, label, col, act) => ({ x, y: 53, w, h: 13, label, col, size: 1, act: () => { act(); reset(); } });
  const lg = d => { s.lg = all[(at + d + all.length) % all.length]; s.club = 0; }, cl = d => { s.club = (s.club + d + n) % n; }, name = s.club ? clubs[s.club - 1] : 'TODOS LOS CLUBES';
  return [b(6, 13, '<', LILAC, () => lg(-1)), b(21, 68, placeName(s.lg), s.lg === -1 ? TEAL : GOLD, () => { s.lg = s.lg === -1 ? -2 : -1; s.club = 0; }), b(91, 13, '>', LILAC, () => lg(1)), ...(n > 1 ? [b(108, 13, '<', LILAC, () => cl(-1)), b(123, 72, name, s.club ? GOLD : TEAL, () => { s.club = 0; }), b(197, 13, '>', LILAC, () => cl(1))] : [])];
}
