<?php
/* Salas para jugar de a dos en la misma red. Solo pasa mensajes de un navegador al otro; las reglas viven en red.js.
   Cada sala es un archivo temporal que se borra solo. Peticiones: POST con JSON {a: acción, ...}. */
declare(strict_types=1);
const MAX_ROOMS = 40, MAX_BODY = 20000, MAX_LOG = 150, ALIVE = 9, POLL = 3.0;
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function out(array $data, int $code = 200): never { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION); exit; }
function fail(string $why, int $code = 400): never { out(['error' => $why], $code); }

// Exigir JSON impide que otra página web mande peticiones a escondidas desde el navegador
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) fail('metodo', 405);
$raw = file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
if ($raw === false || strlen($raw) > MAX_BODY) fail('tamano', 413);
$in = json_decode($raw, true, 12);
if (!is_array($in)) fail('json');

$dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'rosca-salas';
if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) fail('carpeta', 500);

function roomFile(mixed $id): string { global $dir; if (!is_string($id) || !preg_match('/^[0-9a-f]{12}$/D', $id)) fail('sala'); return "$dir/$id.json"; }
function seen(string $file, int $p): float { clearstatcache(true, "$file.$p"); return (float) (@filemtime("$file.$p") ?: 0); }
function alive(string $file, int $p): bool { return time() - seen($file, $p) < ALIVE; }
function drop(string $file): void { // en Windows no se puede borrar mientras el otro lo lee: se reintenta
  foreach ([$file, "$file.0", "$file.1"] as $f) for ($i = 0; $i < 40 && is_file($f) && !@unlink($f); $i++) { usleep(5000); clearstatcache(true, $f); }
}
function readRoom(string $file): ?array {
  $h = @fopen($file, 'r'); if (!$h) return null;
  flock($h, LOCK_SH); $d = json_decode((string) stream_get_contents($h), true); flock($h, LOCK_UN); fclose($h); return is_array($d) ? $d : null;
}
function editRoom(string $file, callable $fn): array { // lee, cambia y guarda sin que nadie se cruce
  $h = @fopen($file, 'r+'); if (!$h) fail('cerrada', 404);
  flock($h, LOCK_EX); $d = json_decode((string) stream_get_contents($h), true);
  if (!is_array($d)) { flock($h, LOCK_UN); fclose($h); fail('cerrada', 404); }
  $why = $fn($d);
  if ($why === null) { rewind($h); ftruncate($h, 0); fwrite($h, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION)); fflush($h); }
  flock($h, LOCK_UN); fclose($h); if ($why !== null) fail($why, 409); return $d;
}
function player(array $room, mixed $token): int {
  foreach ($room['tokens'] as $p => $t) if (is_string($token) && hash_equals($t, $token)) return $p;
  fail('permiso', 403);
}
function team(mixed $t): string { if (!is_string($t) || $t === '' || mb_strlen($t) > 24) fail('equipo'); return $t; }
function lanIp(): ?string { // dirección de esta PC en la red (no envía nada: solo pregunta por qué tarjeta saldría)
  $s = @stream_socket_client('udp://192.0.2.1:9', $e, $m, 1); if (!$s) return null;
  $name = (string) stream_socket_get_name($s, false); fclose($s); return explode(':', $name)[0] ?: null;
}

switch ($in['a'] ?? '') {
  case 'list':
    $rooms = [];
    foreach (glob("$dir/*.json") ?: [] as $f) {
      if (!alive($f, 0) && !alive($f, 1) && time() - filemtime($f) > 20) { drop($f); continue; }
      $r = readRoom($f); if ($r && count($r['tokens']) === 1 && alive($f, 0)) $rooms[] = ['id' => basename($f, '.json'), 'team' => $r['team'], 'kind' => $r['kind'] ?? 'tiros'];
    }
    out(['rooms' => array_slice($rooms, 0, 20), 'ip' => lanIp()]);

  case 'create':
    if (count(glob("$dir/*.json") ?: []) >= MAX_ROOMS) fail('lleno', 503);
    $team = team($in['team'] ?? null); $kind = ($in['kind'] ?? '') === 'dt' ? 'dt' : 'tiros'; $id = bin2hex(random_bytes(6)); $token = bin2hex(random_bytes(12)); $f = roomFile($id);
    file_put_contents($f, json_encode(['team' => $team, 'kind' => $kind, 'tokens' => [$token], 'n' => 0, 'log' => []], JSON_UNESCAPED_UNICODE), LOCK_EX); touch("$f.0");
    out(['id' => $id, 'token' => $token, 'me' => 0, 'ip' => lanIp()]);

  case 'join':
    $f = roomFile($in['id'] ?? null); $token = bin2hex(random_bytes(12));
    if (!alive($f, 0)) fail('cerrada', 404);
    editRoom($f, function (array &$d) use ($token) { if (count($d['tokens']) !== 1) return 'ocupada'; $d['tokens'][] = $token; return null; });
    touch("$f.1"); out(['id' => $in['id'], 'token' => $token, 'me' => 1]);

  case 'send':
    $f = roomFile($in['id'] ?? null); $msgs = $in['msgs'] ?? null;
    if (!is_array($msgs) || !array_is_list($msgs) || count($msgs) > 30) fail('mensajes');
    editRoom($f, function (array &$d) use ($in, $msgs) {
      $p = player($d, $in['token'] ?? null);
      foreach ($msgs as $m) $d['log'][] = ['i' => ++$d['n'], 'p' => $p, 'm' => $m];
      if (count($d['log']) > MAX_LOG) $d['log'] = array_slice($d['log'], -MAX_LOG); return null;
    });
    out(['ok' => true]);

  case 'poll': // espera hasta que haya algo nuevo o pasen unos segundos
    $f = roomFile($in['id'] ?? null); $after = (int) ($in['after'] ?? 0); $end = microtime(true) + POLL; $me = null;
    while (true) {
      $r = readRoom($f); if (!$r) fail('cerrada', 404);
      if ($me === null) { $me = player($r, $in['token'] ?? null); touch("$f.$me"); }
      $new = array_values(array_filter($r['log'], fn($e) => $e['i'] > $after && $e['p'] !== $me));
      if ($new || microtime(true) > $end) break;
      usleep(12000);
    }
    out(['msgs' => array_column($new, 'm'), 'after' => $new ? end($new)['i'] : $after, 'full' => count($r['tokens']) === 2, 'alive' => count($r['tokens']) === 2 && alive($f, 1 - $me)]);

  case 'leave':
    $f = roomFile($in['id'] ?? null); $r = readRoom($f); if ($r) { player($r, $in['token'] ?? null); drop($f); } out(['ok' => true]);

  default: fail('accion');
}
