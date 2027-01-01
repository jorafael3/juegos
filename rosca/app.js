'use strict';
/* Lo propio de un teléfono: botón atrás, vibración y pantalla encendida.
   En la APK, MainActivity.java llama a appBack() y mantiene la pantalla encendida; la vibración usa el permiso VIBRATE. */

// ---------- Vibración (milisegundos: vibra, pausa, vibra...) ----------
const BUZZ = { kick: 12, goal: [35, 40, 35, 40, 110], save: 45, post: [20, 30, 50], wall: 25, against: 160 };
function buzz(name) { if (navigator.vibrate) navigator.vibrate(BUZZ[name]); }
function buzzShot() { // según cómo terminó el tiro, visto desde nuestro lado
  const t = S.res.type; if (t === 'goal') buzz(S.turn === 'riv' ? 'against' : 'goal'); else if (BUZZ[t]) buzz(t);
}

// ---------- Botón atrás ----------
const PLAYING = ['aim', 'run', 'fly', 'after', 'replay', 'netwait', 'draw']; // salir de aquí pide confirmar
let leaveAt = -9; // cuándo se pidió salir por primera vez
function appBack() { // devuelve false si ya no hay a dónde volver: la app pasa a segundo plano
  const m = S.mode, home = () => { S.stroke = null; pid = null; leaveAt = -9; goTitle(); };
  const sure = () => { if (S.time - leaveAt < 2.5) home(); else leaveAt = S.time; };
  if (m === 'title') { if (!S.menu) return false; S.menu = ''; }
  else if (isDt()) dtBack(home, sure);
  else if (PLAYING.includes(m)) sure();
  else if (m === 'slots') setMode(slotView.back);
  else if (m === 'team' || m === 'paper') setMode('bracket');
  else if (m === 'select' && net.pick) { net.pick = false; openLobby(); }
  else if (m === 'select' && dt.pick && dt.slots.some(s => s.g || s.broken)) openDt();
  else if (m === 'lobby' && net.id) { netLeave(); openLobby(); }
  else home();
  return true;
}
function dtBack(home, sure) {
  const m = S.mode;
  if (m === 'dtmatch') { if (dt.panel && !dtWide() && live()) togglePanel(); else sure(); }
  else if (m === 'dtteam' && dt.g.net && !live()) sure(); // en red, LISTO es una decisión: atrás no la toma por ti
  else if (m === 'dtteam') leavePlan();
  else if (m === 'dtname' && dt.slots.some(s => s.g || s.broken)) openDt();
  else if (m === 'dtres') resultButtons()[0].act(); // su único camino es CONTINUAR
  else if (m === 'dtmsg') dtGo(dt.g.sum ? 'dtend' : 'dthub');
  else if (['dtspy', 'dttrain', 'dtcup', 'dtcupres', 'dtclub', 'dtmkt'].includes(m)) dtGo('dthub');
  else home();
}
function drawLeave() {
  if (S.time - leaveAt > 2.5) return; const s = 'ATRÁS OTRA VEZ PARA SALIR', w = textWidth(s, 1) + 16, y = Math.round(H * 0.72);
  px(GOLD, (W - w) / 2 - 1, y - 1, w + 2, 17); px(INK, (W - w) / 2, y, w, 15); text(s, W / 2, y + 5, 1, CREAM, 'c', null);
}

// ---------- Pantalla encendida en el navegador (el permiso se pierde al cambiar de app y se vuelve a pedir) ----------
let awake = null;
async function stayAwake() {
  if (!navigator.wakeLock || document.visibilityState !== 'visible' || (awake && !awake.released)) return;
  try { awake = await navigator.wakeLock.request('screen'); } catch (_) { /* batería baja o sin permiso */ }
}
addEventListener('pointerdown', stayAwake);
document.addEventListener('visibilitychange', stayAwake);
