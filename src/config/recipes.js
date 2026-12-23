// 5 Ingredientes simples, diretos e fáceis de reconhecer
export const INGREDIENTS = {
  mouse:    { name: 'Mouse',   short: 'Mouse',  emoji: '🖱️', color: '#fb923c', tileChar: '3' },
  keyboard: { name: 'Teclado', short: 'Tecl.',  emoji: '⌨️', color: '#a78bfa', tileChar: '2' },
  file:     { name: 'Arquivo', short: 'Arq.',   emoji: '📄', color: '#38bdf8', tileChar: '1' },
  folder:   { name: 'Pasta',   short: 'Pasta',  emoji: '📁', color: '#f59e0b', tileChar: 'F' },
  ai:       { name: 'IA',      short: 'IA',     emoji: '🤖', color: '#10e59b', tileChar: '4' }
};

// 6 Entregáveis simplificados (alguns só 2 itens, outros 3 ou 4!)
export const RECIPES = [
  {
    id: 'users',
    name: 'Criar Usuários',
    short: 'Usuários',
    color: '#38bdf8',
    points: 110,
    patience: 56,
    compileTime: 2.2,
    tier: 1,
    reqs: ['mouse', 'keyboard']
  },
  {
    id: 'tickets',
    name: 'Bot de Tickets',
    short: 'Tickets',
    color: '#fb923c',
    points: 115,
    patience: 56,
    compileTime: 2.2,
    tier: 1,
    reqs: ['file', 'mouse']
  },
  {
    id: 'invoices',
    name: 'Faturas Auto',
    short: 'Faturas',
    color: '#facc15',
    points: 125,
    patience: 60,
    compileTime: 2.4,
    tier: 1,
    reqs: ['file', 'folder']
  },
  {
    id: 'rpa_erp',
    name: 'Portal RPA',
    short: 'Portal RPA',
    color: '#c084fc',
    points: 175,
    patience: 68,
    compileTime: 2.8,
    tier: 2,
    reqs: ['mouse', 'keyboard', 'file']
  },
  {
    id: 'ai_agent',
    name: 'Agente de IA',
    short: 'Agente IA',
    color: '#10e59b',
    points: 195,
    patience: 72,
    compileTime: 3.0,
    tier: 2,
    reqs: ['ai', 'folder', 'keyboard']
  },
  {
    id: 'hyper_ai',
    name: 'Hiperautomação IA',
    short: 'Hiper IA',
    color: '#f43f5e',
    points: 340,
    patience: 82,
    compileTime: 3.4,
    tier: 3,
    reqs: ['mouse', 'keyboard', 'folder', 'ai']
  }
];

// Sprints (Níveis) com metas base (para 1 dev) dos 3 Troféus Smarthis
export const LEVELS = [
  {
    name: 'Sprint 1 — Onboarding',
    duration: 180,
    goals: [300, 600, 950],
    maxTier: 2,
    baseSpawnInterval: 13.5,
    maxOrders: 5,
    patienceMultiplier: 1.0,
    timeoutPenalty: 0,
    tierWeights: { 1: 1.0, 2: 1.0, 3: 0 },
    finalRushAt: 0,
    bsodInterval: 38,
    maxBsod: 1,
    bsodFixTime: 1.4
  },
  {
    name: 'Sprint 2 — Contratação',
    duration: 210,
    goals: [480, 900, 1400],
    maxTier: 3,
    baseSpawnInterval: 11.0,
    maxOrders: 6,
    patienceMultiplier: 0.9,
    timeoutPenalty: 35,
    tierWeights: { 1: 1.0, 2: 1.2, 3: 1.1 },
    finalRushAt: 0,
    bsodInterval: 28,
    maxBsod: 1,
    bsodFixTime: 1.6
  },
  {
    name: 'Sprint 3 — Deploy Sexta-Feira',
    duration: 240,
    goals: [750, 1400, 2200],
    maxTier: 3,
    baseSpawnInterval: 8.5,
    maxOrders: 7,
    patienceMultiplier: 0.78,
    timeoutPenalty: 60,
    tierWeights: { 1: 0.65, 2: 1.35, 3: 1.65 },
    finalRushAt: 60,
    bsodInterval: 20,
    maxBsod: 2,
    bsodFixTime: 1.8
  }
];

// Escala as metas da Sprint proporcionalmente ao tamanho do squad (1..10 devs)
export function getScaledGoals(levelIdx, playerCount = 1) {
  const lvl = LEVELS[levelIdx] || LEVELS[0];
  const count = Math.max(1, playerCount || 1);
  const mult = 1 + (count - 1) * 0.28;
  return lvl.goals.map(g => Math.round((g * mult) / 10) * 10);
}
