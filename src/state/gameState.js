// Estado da Simulação (autoritativo no Host/Local, recebido via snapshot no Guest)
export const Game = {
  gameMode: 'coop', // 'coop' | 'versus'
  overtime: false,  // Morte Súbita no modo Versus
  winnerTeam: null, // 'blue' | 'red' | 'draw' | null
  suddenDeathWinner: null,
  teamStats: {
    blue: { deliveries: 0, score: 0, combo: 1, maxCombo: 1 },
    red: { deliveries: 0, score: 0, combo: 1, maxCombo: 1 }
  },
  levelIdx: 0,
  timeLeft: 180,
  countdown: 0,
  score: 0,
  tipsScore: 0,
  combo: 1,
  maxCombo: 1,
  deliveredCount: 0,
  missedCount: 0,
  penaltyScore: 0,
  rushTriggered: false,
  nextOrderId: 1,
  orderSpawnTimer: 1.5,
  orders: [],          // { id, recipeId, timeLeft, maxTime, clientColor, clientHair, slot }
  players: [],         // { id, name, style, isBot, x, y, dirX, dirY, holding, dashCd, dashTimer, coffeeTimer, anim, codingAt, deliveries, codedCount, ... }
  tileItems: {},       // "x,y" -> Item
  bsodPCs: {},         // "x,y" -> { progress, fixTime } (PCs em Tela Azul precisando de reboot)
  bsodTimer: 18,
  boss: {
    mood: 'idle',      // 'idle' | 'happy' | 'chill'
    moodTimer: 0,
    speech: '',
    speechTimer: 0,
    speechQuality: 'good'
  },
  particles: [],
  floatingTexts: [],
  clients: [],         // avatares visuais no balcão
  sfxQueue: []         // eventos de áudio para clientes online
};
