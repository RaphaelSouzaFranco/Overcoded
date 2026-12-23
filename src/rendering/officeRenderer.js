import { GRID_W, GRID_H, TILE, DEV_STYLES, TEAMS } from '../config/constants.js';
import { CRATE_META } from '../config/map.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { makeIngredient, getRecipeById } from '../core/items.js';
import { tileAt, tileKey, getFacingTile } from '../core/mapUtils.js';
import { getCtx, px } from './canvasContext.js';
import { drawItemSprite } from './itemSprites.js';

export function drawOfficeMap(globalTime) {
  const ctx = getCtx();

  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      const t = tileAt(gx, gy);
      const x = gx * TILE;
      const y = gy * TILE;

      // Chão base de escritório tech (ladrilhos limpos 32-bit)
      const checker = (gx + gy) % 2 === 0;
      px(x, y, TILE, TILE, checker ? '#d6e2e0' : '#c9d8d5');
      px(x, y, TILE, 1, 'rgba(255,255,255,0.35)');
      px(x, y, 1, TILE, 'rgba(255,255,255,0.2)');

      if (t === 'W') {
        // Parede 2.5D estilo 32-bit
        px(x, y, TILE, TILE, '#0f2622');
        px(x, y, TILE, 10, '#1e423b');
        px(x, y + 10, TILE, 2, '#10e59b');
        px(x, y + 28, TILE, 4, '#071311');
      } else if (t === 'D') {
        // Balcão de Entrega (Recepção de Clientes)
        px(x, y, TILE, TILE, '#064e3b');
        px(x + 1, y + 2, TILE - 2, TILE - 6, '#10b981');
        px(x + 2, y + 4, TILE - 4, TILE - 12, '#047857');
        // Setinha animada de entrega
        const arrowBounce = Math.sin(globalTime * 6 + gx) * 2;
        px(x + 13, y + 11 + arrowBounce, 6, 4, '#a7f3d0');
        px(x + 11, y + 9 + arrowBounce, 10, 3, '#ffffff');
      } else if (t === 'T') {
        // Bancada de Montagem
        px(x, y, TILE, TILE, '#1e293b');
        px(x + 1, y + 2, TILE - 2, TILE - 6, '#94a3b8');
        px(x + 2, y + 3, TILE - 4, TILE - 10, '#e2e8f0');
        px(x + 2, y + 22, TILE - 4, 6, '#64748b');
      } else if (t === 'P') {
        // PC de Desenvolvimento (Estação de Código Automática ou Tela Azul BSOD!)
        const key = tileKey(gx, gy);
        const bsod = Game.bsodPCs[key];
        px(x, y, TILE, TILE, '#1e293b');
        px(x + 1, y + 2, TILE - 2, TILE - 6, bsod ? '#1e3a8a' : '#475569');
        px(x + 2, y + 3, TILE - 4, TILE - 10, bsod ? '#1d4ed8' : '#64748b');
        // Monitor 32-bit
        const it = Game.tileItems[key];
        const active = !bsod && it && it.kind === 'pcJob' && it.recipeId && !it.ready;
        const ready = !bsod && it && it.kind === 'pcJob' && it.ready;
        px(x + 5, y + 2, 22, 15, '#090d16');
        if (bsod) {
          // Tela Azul clássica piscando com carinha :( e linhas de erro!
          const blink = Math.floor(globalTime * 6) % 2 === 0;
          px(x + 7, y + 4, 18, 11, blink ? '#2563eb' : '#1d4ed8');
          // Carinha triste ":(" em pixel art branca
          px(x + 9, y + 6, 1.5, 1.5, '#ffffff');
          px(x + 9, y + 9, 1.5, 1.5, '#ffffff');
          px(x + 12, y + 6, 1.5, 4.5, '#ffffff');
          px(x + 13, y + 5, 1.5, 1.5, '#ffffff');
          px(x + 13, y + 10, 1.5, 1.5, '#ffffff');
          // Linhas de stack trace
          px(x + 17, y + 6, 6, 1.5, '#bfdbfe');
          px(x + 17, y + 9, 5, 1.5, '#93c5fd');
          px(x + 17, y + 12, 7, 1.5, '#ffffff');
          // Borda de alerta azul/vermelha pulsante
          ctx.strokeStyle = blink ? '#38bdf8' : '#fb7185';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
        } else {
          px(x + 7, y + 4, 18, 11, ready ? '#065f46' : active ? '#022c22' : '#0f172a');
          // Linhas de código rolando na tela
          const scroll = Math.floor(globalTime * (active ? 16 : 3) + gx * 3);
          for (let l = 0; l < 3; l++) {
            const lw = 6 + ((scroll + l * 5) % 9);
            px(x + 9, y + 6 + l * 3, lw, 1.5, ready ? '#a7f3d0' : active ? '#10e59b' : '#38bdf8');
          }
        }
        // Tecladinho da estação
        px(x + 8, y + 19, 16, 4, '#0f172a');
        px(x + 9, y + 20, 14, 2, bsod ? '#93c5fd' : '#cbd5e1');
        // Faixa da cor do time quando o PC está ocupado no Modo Versus
        if (it && it.team && TEAMS[it.team] && !bsod) {
          ctx.strokeStyle = TEAMS[it.team].color;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
        }
      } else if (t === 'C') {
        // Máquina de Café (Turbo!)
        px(x, y, TILE, TILE, '#1e293b');
        px(x + 4, y + 3, 24, 24, '#0f172a');
        px(x + 6, y + 5, 20, 10, '#b91c1c');
        px(x + 10, y + 16, 12, 9, '#451a03');
        px(x + 12, y + 18, 8, 5, '#fbbf24');
        // Vaporzinho
        const st = Math.sin(globalTime * 7) * 2;
        px(x + 14 + st, y + 1, 2, 3, 'rgba(255,255,255,0.65)');
      } else if (t === 'X') {
        // Lixeira (rm -rf)
        px(x, y, TILE, TILE, '#1e293b');
        px(x + 5, y + 5, 22, 22, '#0f172a');
        px(x + 7, y + 7, 18, 18, '#be123c');
        px(x + 9, y + 10, 14, 12, '#4c0519');
        px(x + 12, y + 12, 2, 8, '#fb7185');
        px(x + 18, y + 12, 2, 8, '#fb7185');
      } else if (CRATE_META[t]) {
        // Estações de Suprimentos com ícone grande + etiqueta clara!
        const [darkC, lightC, ingType, label] = CRATE_META[t];
        px(x, y, TILE, TILE, '#0f172a');
        px(x + 2, y + 2, TILE - 4, TILE - 4, darkC);
        px(x + 4, y + 3, TILE - 8, TILE - 12, lightC);
        drawItemSprite(makeIngredient(ingType), x + 16, y + 12, 0.8, globalTime);
        // Etiqueta legível na base da caixa
        px(x + 3, y + 22, TILE - 6, 8, 'rgba(4, 19, 15, 0.88)');
        ctx.font = 'bold 6px "Silkscreen", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(label, x + 16, y + 28);
      }
    }
  }
}

export function drawNeonSign() {
  const ctx = getCtx();
  // Letreiro Neon "smarthis >>" na parede central (Row 0, Cols 6..11)
  px(6 * TILE + 8, 5, 5 * TILE - 16, 22, '#04130f');
  ctx.strokeStyle = '#10e59b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(6 * TILE + 8, 5, 5 * TILE - 16, 22);
  ctx.font = 'bold 11px "Inter", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('smarthis', 8 * TILE + 10, 20);
  // Setinhas verdes do logo
  px(9 * TILE + 12, 9, 8, 2.5, '#10e59b');
  px(9 * TILE + 17.5, 9, 2.5, 8, '#10e59b');
  px(9 * TILE + 8, 13, 8, 2.5, '#10e59b');
  px(9 * TILE + 13.5, 13, 2.5, 8, '#10e59b');
}

export function drawClients(globalTime) {
  // Clientes esperando no balcão de entrega (Row 0/1, Cols 1..5)
  Game.clients.forEach(c => {
    const cx = (1 + c.slot) * TILE + 16;
    const bob = Math.sin(globalTime * 5 + c.slot * 1.7) * 1.5;
    const cy = 22 + bob;
    // Corpo
    px(cx - 6, cy, 12, 8, '#0f172a');
    px(cx - 5, cy + 1, 10, 6, c.color);
    // Cabeça
    px(cx - 5, cy - 9, 10, 9, '#0f172a');
    px(cx - 4, cy - 8, 8, 7, '#f5c7a9');
    // Cabelo
    px(cx - 5, cy - 11, 10, 3, c.hair);
    // Olhos
    px(cx - 2, cy - 5, 1.5, 1.5, '#0f172a');
    px(cx + 1, cy - 5, 1.5, 1.5, '#0f172a');
    // Indicador de urgência se o tempo estiver acabando
    if (c.ratio < 0.3) {
      px(cx + 5, cy - 12, 3, 5, '#ef4444');
      px(cx + 5, cy - 6, 3, 2, '#ef4444');
    }
  });
}

export function drawLocalTargets() {
  const ctx = getCtx();
  // Destaque do Tile Alvo para os Jogadores Locais (facilita muito a precisão!)
  Game.players.forEach(p => {
    const isLocal = p.id === App.myPlayerId || (App.mode === 'local' && (p.id === 'p1' || p.id === 'p2'));
    if (!isLocal) return;
    const { gx, gy } = getFacingTile(p);
    if (tileAt(gx, gy) !== 'W' && tileAt(gx, gy) !== '.' && tileAt(gx, gy) !== 'B') {
      const teamMeta = Game.gameMode === 'versus' && p.team ? TEAMS[p.team] : null;
      ctx.strokeStyle = teamMeta ? teamMeta.color : DEV_STYLES[p.style % DEV_STYLES.length].shirt;
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * TILE + 1, gy * TILE + 1, TILE - 2, TILE - 2);
    }
  });
}

export function drawTileItemsAndProgress(globalTime) {
  const ctx = getCtx();
  // Itens sobre Mesas e PCs + Barra de Progresso Automática
  Object.entries(Game.tileItems).forEach(([key, item]) => {
    const [gx, gy] = key.split(',').map(Number);
    const cx = gx * TILE + 16;
    const cy = gy * TILE + 14;
    drawItemSprite(item, cx, cy, 0.95, globalTime);

    if (tileAt(gx, gy) === 'P' && item.kind === 'pcJob' && !Game.bsodPCs[key]) {
      if (item.ready && item.recipeId) {
        const rec = getRecipeById(item.recipeId);
        ctx.font = 'bold 6px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        const tag = rec ? rec.short.slice(0, 8) : 'PRONTO';
        px(gx * TILE + 1, gy * TILE - 7, 30, 8, '#04130f');
        ctx.fillStyle = '#10e59b';
        ctx.fillText(tag, gx * TILE + 16, gy * TILE - 1);
      } else if (item.recipeId) {
        const pct = Math.max(0, Math.min(1, item.progress || 0));
        px(gx * TILE + 3, gy * TILE - 5, 26, 6, '#04130f');
        px(gx * TILE + 4, gy * TILE - 4, Math.round(24 * pct), 4, '#10e59b');
      }
    }
  });

  // Indicadores de Tela Azul (BSOD!) e barra de progresso de Reboot sobre os PCs afetados
  Object.entries(Game.bsodPCs).forEach(([key, bsod]) => {
    const [gx, gy] = key.split(',').map(Number);
    const pct = Math.max(0, Math.min(1, bsod.progress || 0));
    if (pct > 0) {
      px(gx * TILE + 3, gy * TILE - 6, 26, 6, '#04130f');
      px(gx * TILE + 4, gy * TILE - 5, Math.round(24 * pct), 4, '#38bdf8');
    } else {
      const blink = Math.floor(globalTime * 5) % 2 === 0;
      px(gx * TILE + 2, gy * TILE - 8, 28, 8, blink ? '#1d4ed8' : '#0f172a');
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('BSOD!', gx * TILE + 16, gy * TILE - 2);
    }
  });
}
