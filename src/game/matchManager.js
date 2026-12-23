import { TILE } from '../config/constants.js';
import { LEVELS } from '../config/recipes.js';
import { SPAWN_SPOTS } from '../config/map.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { buildRoster } from './roster.js';
import { spawnOrder } from './orders.js';
import { broadcastGamePacket } from '../network/peerManager.js';
import { buildNetworkSnapshot, resetNetworkSequence } from '../network/stateSync.js';
import { showToast } from '../ui/notifications.js';
import { updateHudDOM, updatePauseOverlay } from '../ui/hud.js';
import { enterGameScreen, showResultsScreen } from '../ui/screens.js';

export function startSprintMatch() {
  if (App.mode === 'guest') {
    showToast('Apenas o Host pode iniciar a Sprint!', 'warn');
    return;
  }

  AudioEngine.unlock();
  App.roster = buildRoster();
  const lvl = LEVELS[App.selectedLevel];

  Game.levelIdx = App.selectedLevel;
  Game.timeLeft = lvl.duration;
  Game.countdown = 3.2;
  Game.score = 0;
  Game.tipsScore = 0;
  Game.combo = 1;
  Game.maxCombo = 1;
  Game.deliveredCount = 0;
  Game.missedCount = 0;
  Game.penaltyScore = 0;
  Game.rushTriggered = false;
  Game.nextOrderId = 1;
  Game.orderSpawnTimer = 0.8;
  Game.orders = [];
  Game.tileItems = {};
  Game.bsodPCs = {};
  Game.bsodTimer = lvl.bsodInterval ? Math.min(20, lvl.bsodInterval * 0.65) : 0;
  Game.particles = [];
  Game.floatingTexts = [];
  Game.clients = [];
  Game.sfxQueue = [];
  Game.boss = {
    mood: 'idle',
    moodTimer: 0,
    speech: 'Bora codar, equipe Smarthis!',
    speechTimer: 4.5,
    speechQuality: 'good'
  };

  // Limpa fila DOM de pedidos para começar do zero
  const ordersBar = document.getElementById('ordersBar');
  if (ordersBar) ordersBar.innerHTML = '';

  Game.players = App.roster.map((r, i) => {
    const sp = SPAWN_SPOTS[i % SPAWN_SPOTS.length];
    return {
      id: r.id,
      name: r.name,
      style: r.style,
      isBot: r.isBot,
      x: sp[0] * TILE + TILE / 2,
      y: sp[1] * TILE + TILE / 2,
      renderX: sp[0] * TILE + TILE / 2,
      renderY: sp[1] * TILE + TILE / 2,
      dirX: 0,
      dirY: 1,
      holding: null,
      dashCd: 0,
      dashTimer: 0,
      coffeeTimer: 0,
      anim: 0,
      codingAt: null,
      deliveries: 0,
      codedCount: 0,
      botThinkCd: 0.15 + Math.random() * 0.25,
      botPauseTimer: 0,
      botTarget: null,
      botIntent: null,
      botPath: [],
      botStuckTimer: 0,
      botLastX: sp[0] * TILE,
      botLastY: sp[1] * TILE
    };
  });

  App.phase = 'countdown';
  resetNetworkSequence();
  enterGameScreen();
  spawnOrder();
  if (Game.players.length >= 4) spawnOrder();

  if (App.mode === 'host') {
    broadcastGamePacket({ type: 'start', level: App.selectedLevel });
  }
  AudioEngine.startBGM();
  updatePauseOverlay();
  updateHudDOM();
}

export function togglePause() {
  if (App.phase !== 'playing' && App.phase !== 'paused') return;
  if (App.mode === 'guest') {
    showToast('Apenas o Host pode pausar a Sprint.', 'warn');
    return;
  }

  if (App.phase === 'playing') {
    App.phase = 'paused';
    AudioEngine.stopBGM();
  } else {
    App.phase = 'playing';
    if (AudioEngine.getBgm()) AudioEngine.startBGM();
  }

  updatePauseOverlay();
  if (App.mode === 'host') {
    broadcastGamePacket({ type: 'state', state: buildNetworkSnapshot() });
  }
}

export function finishSprint() {
  App.phase = 'results';
  AudioEngine.stopBGM();
  updatePauseOverlay();
  if (App.mode === 'host') {
    broadcastGamePacket({ type: 'results', state: buildNetworkSnapshot() });
  }
  showResultsScreen();
}
