import { MAX_PLAYERS, DEV_STYLES, BOT_NAMES, BOT_DIFFICULTIES } from '../config/constants.js';
import { App } from '../state/appState.js';

function getDesiredBotCount() {
  return App.mode === 'host' ? App.hostBotCount : App.mode === 'local' ? App.botCount : 0;
}

// Embaralha todos os índices de BOT_NAMES (Fisher-Yates) para sortear a ordem dos bots
export function shuffleBotRoster() {
  const indices = BOT_NAMES.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  App.botRosterIndices = indices;
}

function ensureBotRosterOrder() {
  if (!Array.isArray(App.botRosterIndices) || App.botRosterIndices.length !== BOT_NAMES.length) {
    shuffleBotRoster();
  }
}

// Troca o bot de um slot específico (delta = -1 para ◀, +1 para ▶) sem duplicar bots ativos
export function cycleBotSlot(botSlot, delta) {
  ensureBotRosterOrder();
  const total = BOT_NAMES.length;
  if (total === 0 || botSlot < 0 || botSlot >= total) return;

  const activeBots = Math.min(getDesiredBotCount(), total);
  const currentIdx = App.botRosterIndices[botSlot];
  const usedByOthers = new Set();
  for (let i = 0; i < activeBots; i++) {
    if (i !== botSlot) usedByOthers.add(App.botRosterIndices[i]);
  }

  let candidate = (currentIdx + delta + total) % total;

  // Se existem nomes livres fora do squad atual, pula nomes já em uso por outros slots ativos
  if (activeBots < total) {
    for (let step = 0; step < total; step++) {
      if (!usedByOthers.has(candidate)) break;
      candidate = (candidate + delta + total) % total;
    }
  }

  // Troca de posição na permutação para manter todos os índices únicos
  const otherPos = App.botRosterIndices.indexOf(candidate);
  if (otherPos !== -1) {
    App.botRosterIndices[otherPos] = currentIdx;
  }
  App.botRosterIndices[botSlot] = candidate;
}

export function togglePlayerTeam(playerId) {
  if (!playerId) return;
  const currentRoster = App.roster || [];
  const existing = currentRoster.find(p => p.id === playerId);
  const currentTeam = App.teamOverrides[playerId] || (existing && existing.team) || 'blue';
  App.teamOverrides[playerId] = currentTeam === 'blue' ? 'red' : 'blue';
}

export function buildRoster() {
  ensureBotRosterOrder();

  const list = [];
  list.push({
    id: 'p1',
    name: App.p1Name || 'Dev 1',
    style: App.p1Style,
    isBot: false,
    tag: App.mode === 'host' ? 'HOST' : 'P1'
  });

  if (App.mode === 'local' && App.localP2) {
    list.push({
      id: 'p2',
      name: 'Dev 2',
      style: (App.p1Style + 1) % DEV_STYLES.length,
      isBot: false,
      tag: 'P2'
    });
  }

  if (App.mode === 'host') {
    App.guestConns.forEach(g => {
      list.push({
        id: g.playerId,
        name: g.name,
        style: g.style,
        isBot: false,
        tag: 'ONLINE'
      });
    });
  }

  const desiredBots = getDesiredBotCount();
  const botTag = (BOT_DIFFICULTIES[App.botLevel] || BOT_DIFFICULTIES.mid).tag;
  let bIdx = 0;
  while (list.length < MAX_PLAYERS && bIdx < desiredBots) {
    const nameIdx = App.botRosterIndices[bIdx % App.botRosterIndices.length];
    list.push({
      id: 'bot_' + (bIdx + 1),
      botSlot: bIdx,
      name: BOT_NAMES[nameIdx],
      style: (list.length + 1) % DEV_STYLES.length,
      isBot: true,
      tag: botTag
    });
    bIdx++;
  }

  // No modo Versus, atribui times respeitando escolhas manuais e auto-balanceando o restante
  if (App.gameMode === 'versus') {
    let blueCount = 0;
    let redCount = 0;
    list.forEach(entry => {
      const ov = App.teamOverrides[entry.id];
      if (ov === 'blue' || ov === 'red') {
        entry.team = ov;
        if (ov === 'blue') blueCount++;
        else redCount++;
      }
    });
    list.forEach(entry => {
      if (!entry.team) {
        if (blueCount <= redCount) {
          entry.team = 'blue';
          blueCount++;
        } else {
          entry.team = 'red';
          redCount++;
        }
      }
    });
  } else {
    list.forEach(entry => {
      entry.team = null;
    });
  }

  return list;
}
