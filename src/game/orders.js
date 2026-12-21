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

function pickWeightedRecipe(pool, tierWeights) {
  if (!tierWeights) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const weights = pool.map(r => Math.max(0.05, tierWeights[r.tier] ?? 1));
  const total = weights.reduce((acc, w) => acc + w, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function spawnOrder() {
  const lvl = LEVELS[Game.levelIdx];
  if (Game.orders.length >= lvl.maxOrders) return;

  const eligible = RECIPES.filter(r => r.tier <= lvl.maxTier);
  // Aquecimento suave no início da Sprint 1 (primeiros 25% só Tier 1)
  const progress = 1 - Game.timeLeft / lvl.duration;
  let pool = eligible;
  if (Game.levelIdx === 0 && progress < 0.25) {
    const easy = eligible.filter(r => r.tier === 1);
    if (easy.length) pool = easy;
  }
  const recipe = pickWeightedRecipe(pool, lvl.tierWeights);

  // Distribui os clientes nos 5 slots visuais do balcão (evita empilhar todos no slot 0)
  const slotCounts = [0, 0, 0, 0, 0];
  Game.orders.forEach(o => {
    if (o.slot >= 0 && o.slot < 5) slotCounts[o.slot]++;
  });
  let slot = 0;
  for (let s = 1; s < 5; s++) {
    if (slotCounts[s] < slotCounts[slot]) slot = s;
  }

  const maxTime = Math.max(20, Math.round(recipe.patience * (lvl.patienceMultiplier || 1)));
  const order = {
    id: Game.nextOrderId++,
    recipeId: recipe.id,
    timeLeft: maxTime,
    maxTime,
    slot,
    clientColor: CLIENT_COLORS[Math.floor(Math.random() * CLIENT_COLORS.length)],
    clientHair: CLIENT_HAIRS[Math.floor(Math.random() * CLIENT_HAIRS.length)]
  };
  Game.orders.push(order);
  syncClientsFromOrders(true);
}
