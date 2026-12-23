import { App } from './state/appState.js';
import { snapshotPrevKeys } from './input/inputHandler.js';
import { stepSimulation } from './game/simulation.js';
import { resizeCanvas } from './rendering/canvasContext.js';
import { renderGame } from './rendering/renderer.js';
import { registerNetworkHandlers } from './network/peerManager.js';
import { refreshLobbyRoster, updateLevelButtons, updateGameModeButtons, renderRosterGrid } from './ui/lobby.js';
import { enterGameScreen, showResultsScreen, returnToLobby } from './ui/screens.js';
import { bindUIEvents } from './ui/uiBindings.js';

let lastTimestamp = 0;
let globalTime = 0;

function gameLoop(ts) {
  if (!lastTimestamp) lastTimestamp = ts;
  const dt = Math.min(0.05, (ts - lastTimestamp) / 1000);
  lastTimestamp = ts;

  if (App.phase === 'countdown' || App.phase === 'playing') {
    globalTime += dt;
    stepSimulation(dt);
    renderGame(globalTime);
  } else if (App.phase === 'paused') {
    // Mantém o frame congelado enquanto pausado
    renderGame(globalTime);
  } else if (App.phase === 'results') {
    globalTime += dt;
    renderGame(globalTime);
  }

  // Salva estado das teclas para detecção de borda (justPressed)
  snapshotPrevKeys();

  requestAnimationFrame(gameLoop);
}

function init() {
  registerNetworkHandlers({
    onLobbyRefresh: refreshLobbyRoster,
    onLevelButtonsUpdate: updateLevelButtons,
    onGameModeUpdate: updateGameModeButtons,
    onRosterRender: renderRosterGrid,
    onEnterGame: enterGameScreen,
    onShowResults: showResultsScreen,
    onReturnToLobby: returnToLobby
  });

  resizeCanvas();
  bindUIEvents();
  requestAnimationFrame(gameLoop);
}

if (document.readyState === 'complete') {
  init();
} else {
  window.addEventListener('load', init);
}
