import { CLIENT_COLORS, CLIENT_HAIRS } from '../config/constants.js';
import { RECIPES, LEVELS } from '../config/recipes.js';
import { Game } from '../state/gameState.js';

export function syncClientsFromOrders(withBob = false) {
  Game.clients = Game.orders.map(o => ({
    id: o.id,
    slot: o.slot,
    color: o.clientColor,
    hair: o.clientHair,
    ratio: Math.max(0, o.timeLeft / o.maxTime),
    ...(withBob ? { bob: Math.random() * 6 } : {})
  }));
}

export function spawnOrder() {
  const lvl = LEVELS[Game.levelIdx];
  if (Game.orders.length >= lvl.maxOrders) return;

  const eligible = RECIPES.filter(r => r.tier <= lvl.maxTier);
  // Peso maior para pedidos fáceis no início da sprint
  const progress = 1 - Game.timeLeft / lvl.duration;
  let pool = eligible;
  if (progress < 0.25) {
    const easy = eligible.filter(r => r.tier === 1);
    if (easy.length) pool = easy;
  }
  const recipe = pool[Math.floor(Math.random() * pool.length)];

  // Acha um slot visual livre no balcão (0..4)
  const usedSlots = new Set(Game.orders.map(o => o.slot));
  let slot = 0;
  for (let s = 0; s < 5; s++) {
    if (!usedSlots.has(s)) {
      slot = s;
      break;
    }
  }

  const order = {
    id: Game.nextOrderId++,
    recipeId: recipe.id,
    timeLeft: recipe.patience,
    maxTime: recipe.patience,
    slot,
    clientColor: CLIENT_COLORS[Math.floor(Math.random() * CLIENT_COLORS.length)],
    clientHair: CLIENT_HAIRS[Math.floor(Math.random() * CLIENT_HAIRS.length)]
  };
  Game.orders.push(order);
  syncClientsFromOrders(true);
}
