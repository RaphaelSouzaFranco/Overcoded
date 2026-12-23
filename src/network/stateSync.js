import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { updateHudDOM, updatePauseOverlay } from '../ui/hud.js';

let snapshotSeq = 0;
let lastAppliedSeq = 0;

export function resetNetworkSequence() {
  snapshotSeq = 0;
  lastAppliedSeq = 0;
}

export function buildNetworkSnapshot() {
  snapshotSeq++;
  return {
    seq: snapshotSeq,
    phase: App.phase,
    gameMode: Game.gameMode,
    overtime: Game.overtime,
    winnerTeam: Game.winnerTeam,
    teamStats: Game.teamStats,
    levelIdx: Game.levelIdx,
    timeLeft: Math.round(Game.timeLeft * 10) / 10,
    countdown: Math.ceil(Game.countdown),
    score: Game.score,
    tipsScore: Game.tipsScore,
    combo: Game.combo,
    maxCombo: Game.maxCombo,
    deliveredCount: Game.deliveredCount,
    missedCount: Game.missedCount,
    penaltyScore: Game.penaltyScore,
    rushTriggered: Game.rushTriggered,
    orders: Game.orders,
    tileItems: Game.tileItems,
    bsodPCs: Game.bsodPCs,
    boss: Game.boss,
    clients: Game.clients,
    players: Game.players.map(p => ({
      id: p.id,
      name: p.name,
      style: p.style,
      isBot: p.isBot,
      team: p.team || null,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      dirX: p.dirX,
      dirY: p.dirY,
      holding: p.holding,
      coffeeTimer: p.coffeeTimer > 0 ? 1 : 0,
      dashTimer: p.dashTimer > 0 ? 1 : 0,
      anim: Math.round(p.anim * 10) / 10,
      codingAt: p.codingAt,
      deliveries: p.deliveries,
      codedCount: p.codedCount
    })),
    sfx: Game.sfxQueue.splice(0, Game.sfxQueue.length)
  };
}

export function applyNetworkState(s) {
  // Descarta pacotes antigos fora de ordem (evita teleporte/travamento em conexões unreliable)
  if (typeof s.seq === 'number') {
    if (s.seq < lastAppliedSeq) return;
    lastAppliedSeq = s.seq;
  }

  const prevPhase = App.phase;
  App.phase = s.phase;
  if (prevPhase !== App.phase) {
    if (App.phase === 'paused') AudioEngine.stopBGM();
    else if (App.phase === 'playing' && prevPhase === 'paused' && AudioEngine.getBgm()) AudioEngine.startBGM();
    updatePauseOverlay();
  }
  Game.gameMode = s.gameMode || 'coop';
  Game.overtime = Boolean(s.overtime);
  Game.winnerTeam = s.winnerTeam || null;
  if (s.teamStats) Game.teamStats = s.teamStats;
  Game.levelIdx = s.levelIdx;
  Game.timeLeft = s.timeLeft;
  Game.countdown = s.countdown;
  Game.score = s.score;
  Game.tipsScore = s.tipsScore;
  Game.combo = s.combo;
  Game.maxCombo = s.maxCombo;
  Game.deliveredCount = s.deliveredCount;
  Game.missedCount = s.missedCount;
  Game.penaltyScore = s.penaltyScore || 0;
  Game.rushTriggered = Boolean(s.rushTriggered);
  Game.orders = s.orders;
  Game.tileItems = s.tileItems;
  Game.bsodPCs = s.bsodPCs || {};
  Game.boss = s.boss;
  Game.clients = s.clients;

  // Suavização de posições (interpolação) para o guest
  const prevMap = new Map(Game.players.map(p => [p.id, p]));
  Game.players = s.players.map(np => {
    const old = prevMap.get(np.id);
    if (old) {
      np.renderX = old.renderX ?? old.x;
      np.renderY = old.renderY ?? old.y;
    } else {
      np.renderX = np.x;
      np.renderY = np.y;
    }
    return np;
  });

  if (s.sfx && s.sfx.length) {
    s.sfx.forEach(ev => {
      if (AudioEngine[ev]) AudioEngine[ev]();
    });
  }
  updateHudDOM();
}
