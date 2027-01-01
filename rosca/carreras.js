'use strict';
/* Modo DIRECTOR TÉCNICO, parte 9: tres espacios de carrera. Cada uno se guarda solo; aquí se elige con cuál seguir. */

const readCareer = n => { const raw = localStorage.getItem(dtKey(n)), g = raw ? dtLoad(n) : null; return { n, g, broken: !!raw && !g }; };
function openDt() { // con alguna carrera guardada, primero se elige; si no hay ninguna, directo a elegir club
  Object.assign(dt, { g: null, m: null, col: 0, pick: false, sel: -1, note: '', ask: '', slots: Array.from({ length: DT_SLOTS }, (_, i) => readCareer(i + 1)) });
  if (dt.slots.some(s => s.g || s.broken)) dtGo('dtslots'); else startCareer(1);
}
function useSlot(n) { dt.slot = n; try { localStorage.setItem('rosca.dt.slot', n); } catch (_) { /* sin espacio: solo se pierde cuál fue la última */ } }
function startCareer(n) { askName(() => { useSlot(n); dt.pick = true; clubMode = true; region = 0; setMode('select'); }); } // primero tu nombre, después el club
function playCareer(s) { // vuelve a leer: pudo avanzar en otra pestaña
  const g = dtLoad(s.n); if (!g) return openDt(); if (!g.coach.name) return askName(name => { g.coach.name = name; useSlot(s.n); dt.g = g; dtSave(); playCareer(s); }); // carrera de antes de que se pidiera el nombre
  useSlot(s.n); dt.g = g; if (seasonOver(g)) { closeSeason(g); dtSave(); } dtGo(g.sum ? 'dtend' : 'dthub');
}
function eraseCareer(s) { const key = 'borrar' + s.n; if (dt.ask !== key) { dt.ask = key; return; } localStorage.removeItem(dtKey(s.n)); dt.slots[s.n - 1] = readCareer(s.n); dt.ask = ''; }

const careerY = i => 34 + i * 92;
function drawCareers() {
  T2('CARRERAS', 6, 8, GOLD);
  dt.slots.forEach((s, i) => {
    const y = careerY(i), g = s.g, last = s.n === dtSlot(); card(6, y, 204, 84); px(g ? GOLD : DIM, 6, y, 2, 84); if (!g) { T1('ESPACIO ' + s.n, 12, y + 6, SOFT); T1(s.broken ? 'NO SE PUEDE LEER ESTA CARRERA' : 'LIBRE', 108, y + 30, s.broken ? CORAL : DIM, 'c'); return; }
    const c = g.clubs[g.me], won = k => g.hist.filter(k).length; T1('ESPACIO ' + s.n, 12, y + 6, SOFT); T1(g.coach.name || CLUB_REGIONS[g.lg].full, 58, y + 6, GOLD); if (last) T1('LA ÚLTIMA', 205, y + 6, MINT, 'r'); drawFlag(teamByName(c.name).flag, 13, y + 17, 20, 20); fit(c.name, 40, y + 17, 164);
    T1(g.fired ? 'DESPEDIDO: TE TOCA ELEGIR CLUB' : g.sum ? 'TERMINÓ LA TEMPORADA ' + g.sum.season : 'TEMPORADA ' + g.season + ' - FECHA ' + Math.min(g.round + 1, g.fix.length) + ' DE ' + g.fix.length, 40, y + 31, g.fired ? CORAL : CREAM);
    T1((g.round ? 'VA ' + placeOf(g, g.me) + '. - ' : '') + 'MEDIA ' + clubMedia(c) + ' - CAJA ' + cashOf(g.mk.cash[g.me]), 12, y + 44, SOFT); T1('LIGAS ' + won(h => h.place === 1 && h.champ) + '   COPAS ' + won(h => h.cup) + '   PARTIDOS ' + g.coach.pj, 12, y + 54, GOLD);
  });
}
function careerButtons() {
  return dt.slots.flatMap((s, i) => {
    const y = careerY(i) + 64, key = 'borrar' + s.n, del = { x: 150, y, w: 56, h: 15, label: dt.ask === key ? '¿SEGURO?' : 'BORRAR', col: dt.ask === key ? CORAL : DIM, size: 1, act: () => eraseCareer(s) };
    return s.g ? [{ x: 11, y, w: 134, h: 15, label: 'SEGUIR', col: GOLD, size: 2, act: () => playCareer(s) }, del] : s.broken ? [del] : [{ x: 11, y, w: 195, h: 15, label: 'NUEVA CARRERA', col: TEAL, size: 2, act: () => startCareer(s.n) }];
  });
}
