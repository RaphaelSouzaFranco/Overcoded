import { GRID_W, GRID_H, TILE } from '../config/constants.js';
import { MAP_LAYOUT } from '../config/map.js';

export function tileAt(gx, gy) {
  if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return 'W';
  return MAP_LAYOUT[gy][gx];
}

export function isWalkable(gx, gy) {
  const t = tileAt(gx, gy);
  return t === '.' || t === 'B';
}

export function tileKey(gx, gy) {
  return `${gx},${gy}`;
}

export function countTeamPCs(tileItems, team) {
  if (!team || !tileItems) return 0;
  let count = 0;
  for (const [key, item] of Object.entries(tileItems)) {
    if (!item || item.team !== team) continue;
    const [gx, gy] = key.split(',').map(Number);
    if (tileAt(gx, gy) === 'P') count++;
  }
  return count;
}

export function getFacingTile(p) {
  // Testa alcance padrão (22px) e estende para 26px se ainda cair em piso livre,
  // evitando falhas de interação na borda do balcão ou PCs.
  const reaches = [22, 26];
  let result = {
    gx: Math.max(0, Math.min(GRID_W - 1, Math.floor(p.x / TILE))),
    gy: Math.max(0, Math.min(GRID_H - 1, Math.floor(p.y / TILE)))
  };
  for (const reach of reaches) {
    const fx = p.x + p.dirX * reach;
    const fy = p.y + p.dirY * reach;
    const gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(fx / TILE)));
    const gy = Math.max(0, Math.min(GRID_H - 1, Math.floor(fy / TILE)));
    result = { gx, gy };
    if (!isWalkable(gx, gy)) return result;
  }
  return result;
}
