import { TILE } from '../config/constants.js';
import { INGREDIENTS } from '../config/recipes.js';
import { Game } from '../state/gameState.js';
import { getRecipeById, canAddIngredientToPC } from '../core/items.js';
import { tileAt, tileKey, getFacingTile } from '../core/mapUtils.js';
import { findReachableTarget } from './pathfinding.js';

// Descobre qual pedido ativo precisa de ajuda para este bot
function pickOrderForBot(p) {
  if (Game.orders.length === 0) return null;
  const idx = Math.max(0, Game.players.indexOf(p));
  return Game.orders[idx % Game.orders.length] || Game.orders[0];
}

export function computeBotInput(p, dt) {
  const input = { dx: 0, dy: 0, interact: false, interactJust: false, dashJust: false };
  if (Game.orders.length === 0) return input;

  p.botThinkCd -= dt;

  // Detecta se travou por empurrão de outros devs e recalcula rota
  if (Math.hypot(p.x - p.botLastX, p.y - p.botLastY) < 1.2) {
    p.botStuckTimer += dt;
  } else {
    p.botStuckTimer = 0;
    p.botLastX = p.x;
    p.botLastY = p.y;
  }
  if (p.botStuckTimer > 0.75) {
    p.botTarget = null;
    p.botPath = [];
    p.botThinkCd = 0;
    p.botStuckTimer = 0;
  }

  const activeRecipeIds = new Set(Game.orders.map(o => o.recipeId));

  // Mantém a rota de entrega ativa sem oscilar entre balcões enquanto o pedido existir
  const keepDeliveryTarget =
    p.botTarget &&
    p.botTarget.tileChar === 'D' &&
    p.holding &&
    p.holding.kind === 'deliveredFolder' &&
    activeRecipeIds.has(p.holding.recipeId);

  if ((!p.botTarget || p.botThinkCd <= 0) && !keepDeliveryTarget) {
    p.botThinkCd = 0.55 + Math.random() * 0.25;
    let nextTarget = null;

    // 1) Segurando Pasta Cheia pronta -> Entregar direto no Balcão D!
    if (p.holding && p.holding.kind === 'deliveredFolder') {
      const wanted = activeRecipeIds.has(p.holding.recipeId);
      nextTarget = findReachableTarget(p, wanted ? 'D' : 'X');
    }
    // 2) Segurando Ingrediente -> Levar ao PC que precisa dele ou a um PC livre!
    else if (p.holding && p.holding.kind === 'ing') {
      const ingType = p.holding.type;

      // 2a) PC em andamento cuja receita-alvo ativa precisa desse ingrediente
      nextTarget = findReachableTarget(p, 'P', (gx, gy) => {
        const job = Game.tileItems[tileKey(gx, gy)];
        if (!job || job.kind !== 'pcJob' || job.ready) return false;
        if (!canAddIngredientToPC(job, ingType)) return false;
        // Confirma que a combinação resultante serve para algum pedido ativo
        const nextItems = [...job.items, ingType];
        return Game.orders.some(o => {
          const r = getRecipeById(o.recipeId);
          return nextItems.every(it => r.reqs.includes(it));
        });
      });

      // 2b) Se nenhum PC em andamento precisa, coloca em um PC vazio (se o item serve pra algum pedido ativo)
      if (!nextTarget) {
        const usefulForAny = Game.orders.some(o => getRecipeById(o.recipeId).reqs.includes(ingType));
        if (usefulForAny) {
          nextTarget = findReachableTarget(p, 'P', (gx, gy) => !Game.tileItems[tileKey(gx, gy)]);
        }
      }

      // 2c) Se todos PCs ocupados ou item não serve mais, joga na lixeira X
      if (!nextTarget) {
        nextTarget = findReachableTarget(p, 'X');
      }
    }
    // 3) Mãos vazias -> Pegar Pasta Cheia pronta ou buscar próximo ingrediente!
    else {
      // 3a) PRIORIDADE MÁXIMA: Alguma Pasta Cheia pronta em um PC ou Mesa?
      nextTarget =
        findReachableTarget(p, 'P', (gx, gy) => {
          const job = Game.tileItems[tileKey(gx, gy)];
          return job && job.kind === 'pcJob' && job.ready && activeRecipeIds.has(job.recipeId);
        }) ||
        findReachableTarget(p, 'T', (gx, gy) => {
          const it = Game.tileItems[tileKey(gx, gy)];
          return it && it.kind === 'deliveredFolder' && activeRecipeIds.has(it.recipeId);
        });

      // 3b) Existe um PC incompleto (esperando itens) para completar um pedido ativo?
      if (!nextTarget) {
        let neededType = null;
        for (const [, item] of Object.entries(Game.tileItems)) {
          if (!item || item.kind !== 'pcJob' || item.ready || item.recipeId) continue;
          const matchOrder = Game.orders.find(o => {
            const r = getRecipeById(o.recipeId);
            return item.items.every(it => r.reqs.includes(it));
          });
          if (matchOrder) {
            const r = getRecipeById(matchOrder.recipeId);
            const missing = r.reqs.find(req => !item.items.includes(req));
            if (missing) {
              neededType = missing;
              break;
            }
          }
        }
        if (neededType) {
          nextTarget = findReachableTarget(p, INGREDIENTS[neededType].tileChar);
        }
      }

      // 3c) Se há PC livre, iniciar um pedido ativo que ainda não está sendo compilado
      if (!nextTarget) {
        const hasFreePC =
          Object.keys(Game.tileItems).filter(k => {
            const [gx, gy] = k.split(',').map(Number);
            return tileAt(gx, gy) === 'P';
          }).length < 6;

        if (hasFreePC) {
          const order = pickOrderForBot(p);
          if (order) {
            const rec = getRecipeById(order.recipeId);
            const firstIng = rec.reqs[0];
            nextTarget = findReachableTarget(p, INGREDIENTS[firstIng].tileChar);
          }
        }
      }

      // 3d) Todos PCs ocupados compilando -> pega café para sair da frente dos PCs!
      if (!nextTarget && p.coffeeTimer <= 0) {
        nextTarget = findReachableTarget(p, 'C');
      }
    }

    if (nextTarget) {
      p.botTarget = nextTarget;
      p.botPath = nextTarget.path || [];
    }
  }

  // Segue o caminho BFS passo a passo até encostar no alvo
  if (p.botTarget) {
    while (p.botPath.length > 0) {
      const wp = p.botPath[0];
      const wx = (wp.x + 0.5) * TILE;
      const wy = (wp.y + 0.5) * TILE;
      if (Math.hypot(wx - p.x, wy - p.y) < 5) {
        p.botPath.shift();
      } else {
        break;
      }
    }

    const destX = p.botPath.length > 0 ? (p.botPath[0].x + 0.5) * TILE : p.botTarget.standX;
    const destY = p.botPath.length > 0 ? (p.botPath[0].y + 0.5) * TILE : p.botTarget.standY;
    const dx = destX - p.x;
    const dy = destY - p.y;
    const dist = Math.hypot(dx, dy);

    // Direção cardinal exata do tile adjacente para o balcão/PC alvo
    const cardX = Math.sign(p.botTarget.gx - p.botTarget.wx);
    const cardY = Math.sign(p.botTarget.gy - p.botTarget.wy);

    if (p.botPath.length === 0 && dist <= 5) {
      p.dirX = cardX;
      p.dirY = cardY;
      const facing = getFacingTile(p);
      if (facing.gx === p.botTarget.gx && facing.gy === p.botTarget.gy) {
        input.interactJust = true;
        p.botTarget = null;
        p.botPath = [];
        p.botThinkCd = 0.15;
        return input;
      }
    }

    if (dist > 0.5) {
      input.dx = dx / dist;
      input.dy = dy / dist;
    }
  }

  return input;
}
