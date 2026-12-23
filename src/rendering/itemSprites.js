import { TEAMS } from '../config/constants.js';
import { makeIngredient, makeDeliveredFolder, getRecipeById } from '../core/items.js';
import { getCtx, px } from './canvasContext.js';

// Desenha um ingrediente, PC Job ou Pasta Cheia em pixel art 32-bit nítida
export function drawItemSprite(item, cx, cy, scale = 1, globalTime = 0) {
  const ctx = getCtx();
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.scale(scale, scale);

  // Marcação visual de posse de time (Modo Versus: halo/borda da cor da equipe)
  const teamMeta = item && item.team ? TEAMS[item.team] : null;
  if (teamMeta && item.kind !== 'pcJob') {
    ctx.strokeStyle = teamMeta.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(-11, -10, 22, 20);
  }

  if (item.kind === 'ing') {
    if (item.type === 'file') {
      // Arquivo (folha branca com texto azul)
      px(-6, -8, 12, 16, '#0f172a');
      px(-5, -7, 10, 14, '#f8fafc');
      px(2, -7, 3, 3, '#cbd5e1');
      px(-3, -3, 6, 2, '#0284c7');
      px(-3, 0, 5, 1.5, '#64748b');
      px(-3, 3, 6, 1.5, '#64748b');
    } else if (item.type === 'keyboard') {
      // Teclado
      px(-9, -5, 18, 10, '#0f172a');
      px(-8, -4, 16, 8, '#6d28d9');
      for (let kx = -6; kx <= 5; kx += 3) {
        px(kx, -2, 2, 2, '#f8fafc');
        px(kx, 1, 2, 2, '#ddd6fe');
      }
      px(-4, 3, 8, 1, '#f8fafc');
    } else if (item.type === 'mouse') {
      // Mouse
      px(-5, -7, 10, 14, '#0f172a');
      px(-4, -6, 8, 12, '#f8fafc');
      px(-1, -5, 2, 4, '#f97316');
      px(-4, -1, 8, 1, '#0f172a');
    } else if (item.type === 'folder') {
      // Pasta amarela clássica
      px(-8, -7, 7, 3, '#b45309');
      px(-9, -4, 18, 12, '#0f172a');
      px(-8, -3, 16, 10, '#f59e0b');
      px(-8, -3, 16, 2, '#fde68a');
    } else if (item.type === 'ai') {
      // Chip / Robô IA verde brilhante
      px(-7, -7, 14, 14, '#0f172a');
      px(-6, -6, 12, 12, '#065f46');
      for (let p = -4; p <= 4; p += 4) {
        px(p, -9, 2, 2, '#fbbf24');
        px(p, 7, 2, 2, '#fbbf24');
        px(-9, p, 2, 2, '#fbbf24');
        px(7, p, 2, 2, '#fbbf24');
      }
      px(-4, -3, 8, 6, '#10e59b');
      px(-3, -1, 2, 2, '#04130f');
      px(1, -1, 2, 2, '#04130f');
    }
  } else if (item.kind === 'deliveredFolder') {
    // PASTA CHEIA PRONTA (Automação Compilada!)
    const rec = getRecipeById(item.recipeId);
    const pulse = Math.sin(globalTime * 8) * 0.15 + 0.85;
    px(-12, -11, 24, 22, `rgba(16, 229, 155, ${0.4 * pulse})`);
    px(-9, -8, 8, 3, '#047857');
    px(-10, -5, 20, 14, '#04130f');
    px(-9, -4, 18, 12, '#10e59b');
    px(-7, -6, 14, 3, '#ffffff');
    px(-5, -5, 10, 2, rec ? rec.color : '#facc15');
    px(-9, 1, 18, 3, rec ? rec.color : '#facc15');
    // Check branco no centro
    px(-3, -1, 6, 6, '#04130f');
    px(-2, 0, 4, 4, '#ffffff');
  } else if (item.kind === 'pcJob') {
    if (item.ready && item.recipeId) {
      // Já compilou! Mostra a Pasta Cheia brilhante sobre o PC (preservando cor do time)
      ctx.restore();
      drawItemSprite(makeDeliveredFolder(item.recipeId, item.team || null), cx, cy - 2, scale, globalTime);
      return;
    }
    // Mostra os ingredientes já inseridos no PC em mini-badges lado a lado
    const total = item.items.length;
    const spacing = total > 2 ? 9 : 11;
    const startX = -((total - 1) * spacing) / 2;
    item.items.forEach((ingType, idx) => {
      drawItemSprite(makeIngredient(ingType), startX + idx * spacing, 0, 0.58, globalTime);
    });
  }

  ctx.restore();
}
