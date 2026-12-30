'use strict';
/* Guardar y cargar partida del torneo: un espacio automático y tres manuales, en localStorage.
   Solo se guardan nombres y números; equipos, uniformes y estadísticas se reconstruyen al cargar. */

const SLOTS = ['auto', '1', '2', '3'], slotKey = id => 'rosca.partida.' + id;
const teamByName = name => { const t = ALL_TEAMS.find(q => q.name === name); if (!t) throw Error('Equipo desconocido: ' + name); return t; };

function packCup() {
  const c = S.cup;
  return { v: 1, when: Date.now(), team: c.team.name, round: c.round, slots: c.slots.map(t => t.name), alive: c.alive.map(t => t.name), fields: c.fields.map(f => RIVALS.indexOf(f)),
    path: c.path.map(r => r && r.name), results: c.results, me: c.me, riv: c.riv, shots: c.shots, rivTypes: c.rivTypes, mood: c.mood, lineup: c.lineup, weather: S.weather.id, windDir: S.windDir };
}
function unpackCup(d) { // lanza un error si el dato está dañado
  const team = teamByName(d.team), fields = d.fields.map(i => { if (!RIVALS[i]) throw Error('Cancha desconocida'); return RIVALS[i]; });
  const cup = { team, round: d.round, slots: d.slots.map(teamByName), alive: d.alive.map(teamByName), fields, path: d.path.map((n, i) => n && makeRival(teamByName(n), fields[i], team)),
    results: d.results, me: d.me, riv: d.riv, shots: d.shots, rivTypes: d.rivTypes, mood: d.mood, lineup: d.lineup, state: 'next', others: [], paper: null };
  const lists = [cup.results, cup.me, cup.riv, cup.shots, cup.rivTypes, cup.lineup.order], weather = WEATHERS.find(w => w.id === d.weather);
  if (!lists.every(Array.isArray) || !cup.path[cup.round] || !cup.alive.includes(team) || !weather || !Number.isFinite(cup.mood)) throw Error('Partida incompleta');
  return { cup, weather, windDir: d.windDir < 0 ? -1 : 1, when: d.when };
}
function readSlot(id) {
  try { const raw = localStorage.getItem(slotKey(id)); return raw ? unpackCup(JSON.parse(raw)) : null; } catch (_) { return { broken: true }; }
}
function writeSlot(id) { try { localStorage.setItem(slotKey(id), JSON.stringify(packCup())); return true; } catch (_) { return false; } }
// Se llama en cada cambio de pantalla: guarda antes de cada tiro y borra el automático al terminar el torneo
function autoSave(mode) {
  if (!S.cup || S.cup.net || !['aim', 'bracket', 'paper'].includes(mode)) return;
  if (S.cup.state === 'next') writeSlot('auto'); else localStorage.removeItem(slotKey('auto'));
}
const midMatch = () => S.cup.me.length > 0;
function loadGame(s) {
  Object.assign(S, { game: 'cup', score: 0, goals: 0, streak: 0, banner: 0, parts: [], free: null, cup: s.cup, weather: s.weather, windDir: s.windDir, wkey: 'c' + s.cup.round });
  S.turn = s.cup.me.length > s.cup.riv.length ? 'riv' : 'me'; // tú siempre pateas primero
  nextKick(); setMode('bracket'); sfx.whistle();
}

// ---------- Pantalla ----------
let slotView = null; // { save, back, list, ask, note }
function openSlots(save) { slotView = { save, back: S.mode, list: SLOTS.map(readSlot), ask: null, note: '' }; setMode('slots'); }
function tapSlot(i) {
  const v = slotView, s = v.list[i], ask = 'usar' + i;
  if (!v.save) { if (s && !s.broken) loadGame(s); else { v.ask = null; v.note = s ? 'ESTA PARTIDA ESTÁ DAÑADA' : 'ESTE ESPACIO ESTÁ VACÍO'; } return; }
  if (s && v.ask !== ask) { v.ask = ask; v.note = 'TOCA OTRA VEZ PARA REEMPLAZARLA'; return; }
  const ok = writeSlot(SLOTS[i]); v.list[i] = readSlot(SLOTS[i]); v.ask = null; v.note = ok ? '¡PARTIDA GUARDADA!' : 'EL NAVEGADOR NO DEJÓ GUARDAR'; if (ok) sfx.star();
}
function tapErase(i) {
  const v = slotView, ask = 'borrar' + i; if (v.ask !== ask) { v.ask = ask; v.note = 'TOCA LA X OTRA VEZ PARA BORRARLA'; return; }
  localStorage.removeItem(slotKey(SLOTS[i])); v.list[i] = null; v.ask = null; v.note = 'PARTIDA BORRADA';
}
const slotTop = () => Math.round((H - 340) / 2) + 72, SLOT_H = 46;
const slotRows = () => SLOTS.map((id, i) => i).filter(i => i || !slotView.save); // el automático no se elige al guardar
function slotButtons() {
  const y = slotTop(), v = slotView, list = [], rows = slotRows();
  rows.forEach((i, k) => {
    if (!v.save && v.list[i]) list.push({ x: 184, y: y + k * SLOT_H, w: 24, h: SLOT_H - 4, ghost: true, act: () => tapErase(i) });
    list.push({ x: 8, y: y + k * SLOT_H, w: 200, h: SLOT_H - 4, ghost: true, act: () => tapSlot(i) });
  });
  list.push({ x: 58, y: y + 4 * SLOT_H + 18, w: 100, h: 22, label: 'VOLVER', col: GOLD, size: 2, act: () => setMode(v.back) });
  return list;
}
function drawSlots() {
  const v = slotView, y0 = slotTop(), two = n => String(n).padStart(2, '0'); shade('#1a1326f2');
  text(v.save ? 'GUARDAR' : 'CARGAR', W / 2, y0 - 38, 4, GOLD, 'c'); text(v.save ? 'ELIGE DÓNDE GUARDAR' : 'ELIGE UNA PARTIDA', W / 2, y0 - 12, 1, CREAM, 'c', null);
  slotRows().forEach((i, k) => {
    const s = v.list[i], y = y0 + k * SLOT_H, hot = v.ask === 'usar' + i; px(hot ? GOLD : INK, 7, y - 1, 202, SLOT_H - 2); px(s ? '#5a4468' : '#2b2040', 8, y, 200, SLOT_H - 4);
    text(i ? 'PARTIDA ' + i : 'AUTOMÁTICA', 14, y + 5, 1, GOLD, 'l', null);
    if (!s || s.broken) { text(s ? 'DAÑADA' : 'VACÍO', 14, y + 20, 2, '#8a7f9c', 'l', null); }
    else {
      const c = s.cup, d = new Date(s.when); drawFlag(c.team.flag, 14, y + 16, 16, 11); text(c.team.name, 36, y + 17, 2, CREAM, 'l', null);
      text(two(d.getDate()) + '/' + two(d.getMonth() + 1) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()), v.save ? 202 : 178, y + 5, 1, '#c9bfe0', 'r', null);
      text(ROUNDS[c.round] + (c.me.length ? ' ' + count(c.me) + '-' + count(c.riv) : '') + ' VS ' + c.path[c.round].name, 14, y + 32, 1, '#c9bfe0', 'l', null);
    }
    if (s && !v.save) { const col = v.ask === 'borrar' + i ? CORAL : '#a99cc0', cy = y + 18; px('#1a1326', 183, y, 1, SLOT_H - 4); pline(col, 193, cy, 199, cy + 6); pline(col, 199, cy, 193, cy + 6); }
  });
  text(v.note, W / 2, y0 + 4 * SLOT_H + 5, 1, v.ask ? CORAL : '#7ef0a8', 'c', null);
}
