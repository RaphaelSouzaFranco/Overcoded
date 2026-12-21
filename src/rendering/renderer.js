import { CANVAS_W, CANVAS_H } from '../config/constants.js';
import { Game } from '../state/gameState.js';
import { getCtx, px } from './canvasContext.js';
import {
  drawOfficeMap,
  drawNeonSign,
  drawClients,
  drawLocalTargets,
  drawTileItemsAndProgress
} from './officeRenderer.js';
import { drawBossAndDesk, drawBossComicBubble, drawDev } from './characterRenderer.js';

// Desenha todo o escritório 32-bit em camadas!
export function renderGame(globalTime) {
  const ctx = getCtx();
  if (!ctx) return;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // 1) Chão e Paredes do Escritório
  drawOfficeMap(globalTime);

  // 2) Letreiro Neon "smarthis >>"
  drawNeonSign();

  // 3) Clientes esperando no balcão de entrega
  drawClients(globalTime);

  // 4) Mesa do Chefe + Chefe de Cabelo Preto
  drawBossAndDesk(globalTime);

  // 5) Destaque do Tile Alvo para os Jogadores Locais
  drawLocalTargets();

  // 6) Itens sobre Mesas e PCs + Barra de Progresso Automática
  drawTileItemsAndProgress(globalTime);

  // 7) Jogadores ordenados por Y (profundidade 2.5D)
  const sortedPlayers = [...Game.players].sort((a, b) => (a.renderY ?? a.y) - (b.renderY ?? b.y));
  sortedPlayers.forEach(p => drawDev(p, globalTime));

  // 8) Partículas 32-bit
  Game.particles.forEach(pt => {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    px(pt.x, pt.y, pt.size, pt.size, pt.color);
  });
  ctx.globalAlpha = 1;

  // 9) Textos flutuantes
  ctx.font = 'bold 8px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  Game.floatingTexts.forEach(ft => {
    ctx.globalAlpha = Math.min(1, ft.life * 1.4);
    ctx.fillStyle = '#04130f';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  });
  ctx.globalAlpha = 1;

  // 10) Balão de Diálogo Estilo Quadrinhos do Chefe (sempre no topo!)
  drawBossComicBubble();
}
