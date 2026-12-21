import { GRID_W, GRID_H, TILE } from '../config/constants.js';
import { Game } from '../state/gameState.js';
import { tileAt, isWalkable } from '../core/mapUtils.js';

export function bfsPathToTile(startGx, startGy, goalGx, goalGy) {
  if (startGx === goalGx && startGy === goalGy) return [];
  const visited = new Set([`${startGx},${startGy}`]);
  const queue = [{ x: startGx, y: startGy, path: [] }];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const k = `${nx},${ny}`;
      if (visited.has(k)) continue;
      if (!isWalkable(nx, ny)) continue;
      const nextPath = [...cur.path, { x: nx, y: ny }];
      if (nx === goalGx && ny === goalGy) return nextPath;
      visited.add(k);
      queue.push({ x: nx, y: ny, path: nextPath });
    }
  }
  return null;
}

// Encontra o alvo acessível mais curto via BFS (nunca trava em mesas!)
export function findReachableTarget(p, tileChar, filterFn = null) {
  const startGx = Math.max(0, Math.min(GRID_W - 1, Math.floor(p.x / TILE)));
  const startGy = Math.max(0, Math.min(GRID_H - 1, Math.floor(p.y / TILE)));
  let best = null;
  let bestLen = Infinity;

  const occupiedByOther = new Set();
  Game.players.forEach(other => {
    if (other === p) return;
    occupiedByOther.add(`${Math.floor(other.x / TILE)},${Math.floor(other.y / TILE)}`);
    if (other.botTarget) {
      occupiedByOther.add(`${other.botTarget.wx},${other.botTarget.wy}`);
    }
  });

  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      if (tileAt(gx, gy) !== tileChar) continue;
      if (filterFn && !filterFn(gx, gy)) continue;
      const adj = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      for (const [ax, ay] of adj) {
        const wx = gx + ax;
        const wy = gy + ay;
        if (!isWalkable(wx, wy)) continue;
        const path = bfsPathToTile(startGx, startGy, wx, wy);
        if (!path) continue;
        // Penaliza tiles já ocupados ou mirados por outro dev para espalhar no balcão
        const penalty = occupiedByOther.has(`${wx},${wy}`) ? 4 : 0;
        const score = path.length + penalty;
        if (score < bestLen) {
          bestLen = score;
          // Encosta 6px na direção do balcão/PC alvo para garantir alcance da interação
          best = {
            gx,
            gy,
            wx,
            wy,
            tileChar,
            standX: (wx + 0.5) * TILE + (gx - wx) * 6,
            standY: (wy + 0.5) * TILE + (gy - wy) * 6,
            path
          };
        }
      }
    }
  }
  return best;
}
