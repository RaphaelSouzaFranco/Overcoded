import { DEV_STYLES } from '../config/constants.js';
import { LEVELS } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { createSmarthisTrophySVG } from '../assets/trophySvg.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { resizeCanvas } from '../rendering/canvasContext.js';
import { bindInputEvents } from '../input/inputHandler.js';
import {
  closePeer,
  createOnlineRoom,
  joinOnlineRoom,
  broadcastLobbyState,
  sendGuestSwitchTeam
} from '../network/peerManager.js';
import { startSprintMatch, finishSprint, togglePause } from '../game/matchManager.js';
import { cycleBotSlot, togglePlayerTeam } from '../game/roster.js';
import { showToast, copyTextSafe } from './notifications.js';
import {
  refreshLobbyRoster,
  updateLevelButtons,
  updateGameModeButtons,
  updateBotLevelButtons,
  populateRecipesModal
} from './lobby.js';
import { returnToLobby } from './screens.js';

export function bindUIEvents() {
  // Preview do Troféu no Lobby
  document.getElementById('lobbyTrophyPreview').innerHTML = createSmarthisTrophySVG(true);
  populateRecipesModal();

  // Nome e Estilo do Jogador
  document.getElementById('inputPlayerName').addEventListener('input', e => {
    App.p1Name = e.target.value.trim() || 'Dev 1';
    refreshLobbyRoster();
    broadcastLobbyState();
  });

  const updateStyleLabel = () => {
    const st = DEV_STYLES[App.p1Style];
    const el = document.getElementById('avatarPreviewLabel');
    el.textContent = st.label;
    el.style.color = st.shirt;
    refreshLobbyRoster();
    broadcastLobbyState();
  };

  document.getElementById('btnPrevStyle').addEventListener('click', () => {
    App.p1Style = (App.p1Style + DEV_STYLES.length - 1) % DEV_STYLES.length;
    updateStyleLabel();
  });
  document.getElementById('btnNextStyle').addEventListener('click', () => {
    App.p1Style = (App.p1Style + 1) % DEV_STYLES.length;
    updateStyleLabel();
  });

  // Tabs de Modo (Local / Criar Sala / Entrar)
  const setTab = tab => {
    ['tabLocal', 'tabHost', 'tabJoin'].forEach(id => {
      const b = document.getElementById(id);
      b.classList.toggle('btn-emerald', id === tab);
      b.classList.toggle('btn-slate', id !== tab);
    });
    document.getElementById('paneLocal').classList.toggle('hidden', tab !== 'tabLocal');
    document.getElementById('paneHost').classList.toggle('hidden', tab !== 'tabHost');
    document.getElementById('paneJoin').classList.toggle('hidden', tab !== 'tabJoin');

    if (tab === 'tabLocal') {
      if (App.mode !== 'local') closePeer();
      App.mode = 'local';
      App.myPlayerId = 'p1';
      document.getElementById('btnStartGame').disabled = false;
      document.getElementById('btnStartGame').textContent = '▶ INICIAR SPRINT!';
      refreshLobbyRoster();
    } else if (tab === 'tabHost') {
      App.mode = 'host';
      App.myPlayerId = 'p1';
      document.getElementById('btnStartGame').disabled = false;
      document.getElementById('btnStartGame').textContent = '▶ INICIAR SPRINT ONLINE!';
      refreshLobbyRoster();
    } else if (tab === 'tabJoin') {
      App.mode = 'guest';
      document.getElementById('btnStartGame').disabled = true;
      document.getElementById('btnStartGame').textContent = '⏳ AGUARDANDO HOST INICIAR...';
    }
  };

  document.getElementById('tabLocal').addEventListener('click', () => setTab('tabLocal'));
  document.getElementById('tabHost').addEventListener('click', () => setTab('tabHost'));
  document.getElementById('tabJoin').addEventListener('click', () => setTab('tabJoin'));

  // P2 Local e Bots
  document.getElementById('btnToggleP2').addEventListener('click', e => {
    App.localP2 = !App.localP2;
    e.target.textContent = App.localP2 ? 'ON' : 'OFF';
    e.target.classList.toggle('btn-emerald', App.localP2);
    e.target.classList.toggle('btn-slate', !App.localP2);
    refreshLobbyRoster();
  });

  const updateBotCount = (delta, isHost) => {
    if (isHost) {
      App.hostBotCount = Math.max(0, Math.min(9, App.hostBotCount + delta));
      document.getElementById('hostBotCountDisplay').textContent = App.hostBotCount;
      refreshLobbyRoster();
      broadcastLobbyState();
    } else {
      App.botCount = Math.max(0, Math.min(9, App.botCount + delta));
      document.getElementById('botCountDisplay').textContent = App.botCount;
      refreshLobbyRoster();
    }
  };
  document.getElementById('btnBotMinus').addEventListener('click', () => updateBotCount(-1, false));
  document.getElementById('btnBotPlus').addEventListener('click', () => updateBotCount(1, false));
  document.getElementById('btnHostBotMinus').addEventListener('click', () => updateBotCount(-1, true));
  document.getElementById('btnHostBotPlus').addEventListener('click', () => updateBotCount(1, true));

  // Multiplayer Buttons
  document.getElementById('btnCreateRoom').addEventListener('click', createOnlineRoom);
  document.getElementById('btnCopyRoomCode').addEventListener('click', () => copyTextSafe(App.roomCode));
  document.getElementById('btnCloseRoom').addEventListener('click', () => {
    closePeer();
    document.getElementById('hostConnectedBox').classList.add('hidden');
    document.getElementById('hostDisconnectedBox').classList.remove('hidden');
    refreshLobbyRoster();
  });
  document.getElementById('btnJoinRoom').addEventListener('click', joinOnlineRoom);

  // Trocar o bot de cada slot (◀ / ▶) ou trocar de Time (Azul ⇄ Vermelho) na caixinha do Squad
  document.getElementById('rosterGrid').addEventListener('click', e => {
    const teamBtn = e.target.closest ? e.target.closest('.team-toggle-btn') : null;
    if (teamBtn && App.gameMode === 'versus') {
      const playerId = teamBtn.dataset.teamPlayer;
      if (App.mode === 'guest') {
        if (playerId === App.myPlayerId) sendGuestSwitchTeam();
      } else {
        togglePlayerTeam(playerId);
        refreshLobbyRoster();
        broadcastLobbyState();
      }
      return;
    }

    const btn = e.target.closest ? e.target.closest('.bot-cycle-btn') : null;
    if (!btn || App.mode === 'guest') return;
    const slot = Number(btn.dataset.botSlot);
    const dir = Number(btn.dataset.botDir);
    if (!Number.isInteger(slot) || (dir !== -1 && dir !== 1)) return;
    cycleBotSlot(slot, dir);
    refreshLobbyRoster();
    broadcastLobbyState();
  });

  // Modo de Partida (Cooperativo vs Versus)
  const setGameMode = mode => {
    if (App.mode === 'guest') return;
    App.gameMode = mode;
    updateGameModeButtons();
    refreshLobbyRoster();
    broadcastLobbyState();
  };
  document.getElementById('btnModeCoop').addEventListener('click', () => setGameMode('coop'));
  document.getElementById('btnModeVersus').addEventListener('click', () => setGameMode('versus'));

  // Seleção de Nível dos Bots (Estagiário / Pleno / Sênior)
  document.querySelectorAll('.bot-level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (App.mode === 'guest') return;
      App.botLevel = btn.dataset.botLevel || 'mid';
      updateBotLevelButtons();
      refreshLobbyRoster();
      broadcastLobbyState();
    });
  });

  // Seleção de Nível (Sprint)
  document.querySelectorAll('.level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (App.mode === 'guest') return;
      App.selectedLevel = Number(btn.dataset.level);
      updateLevelButtons();
      broadcastLobbyState();
    });
  });

  // Iniciar Jogo
  document.getElementById('btnStartGame').addEventListener('click', startSprintMatch);

  // Botões de Áudio / Receitas / CRT / Touch / Sair
  const toggleSfx = () => {
    const next = !AudioEngine.getSfx();
    AudioEngine.setSfx(next);
    document.getElementById('btnSoundLobby').textContent = `🔊 Som: ${next ? 'ON' : 'OFF'}`;
    document.getElementById('btnToggleSoundGame').textContent = next ? '🔊 SFX' : '🔇 SFX';
  };
  document.getElementById('btnSoundLobby').addEventListener('click', toggleSfx);
  document.getElementById('btnToggleSoundGame').addEventListener('click', toggleSfx);

  document.getElementById('btnToggleMusicGame').addEventListener('click', e => {
    const next = !AudioEngine.getBgm();
    AudioEngine.setBgm(next);
    if (next && App.phase === 'playing') AudioEngine.startBGM();
    e.target.textContent = `🎵 BGM: ${next ? 'ON' : 'OFF'}`;
  });

  document.getElementById('btnToggleCRT').addEventListener('click', () => {
    App.crtOn = !App.crtOn;
    document.getElementById('crtLayer').classList.toggle('hidden', !App.crtOn);
  });

  document.getElementById('btnToggleTouch').addEventListener('click', () => {
    App.touchOn = !App.touchOn;
    document.getElementById('touchControls').classList.toggle('hidden', !App.touchOn);
  });

  document.getElementById('btnPauseGame').addEventListener('click', togglePause);
  document.getElementById('btnResumeGame').addEventListener('click', togglePause);

  document.getElementById('btnEndShiftEarly').addEventListener('click', () => {
    if (App.mode === 'guest') {
      showToast('Apenas o Host pode encerrar a sprint.', 'warn');
      return;
    }
    finishSprint();
  });

  document.getElementById('btnBackToLobby').addEventListener('click', () => returnToLobby(false));
  document.getElementById('btnResultsLobby').addEventListener('click', () => returnToLobby(false));
  document.getElementById('btnReplaySprint').addEventListener('click', startSprintMatch);
  document.getElementById('btnNextSprint').addEventListener('click', () => {
    App.selectedLevel = Math.min(LEVELS.length - 1, App.selectedLevel + 1);
    updateLevelButtons();
    startSprintMatch();
  });

  // Modal de Receitas
  const openRecipes = () => document.getElementById('recipesModal').classList.remove('hidden');
  const closeRecipes = () => document.getElementById('recipesModal').classList.add('hidden');
  document.getElementById('btnToggleRecipesLobby').addEventListener('click', openRecipes);
  document.getElementById('btnRecipeModalGame').addEventListener('click', openRecipes);
  document.getElementById('btnCloseRecipes').addEventListener('click', closeRecipes);

  // Modal de Tutorial
  const openTutorial = () => document.getElementById('tutorialModal').classList.remove('hidden');
  const closeTutorial = () => document.getElementById('tutorialModal').classList.add('hidden');
  document.getElementById('btnToggleTutorialLobby').addEventListener('click', openTutorial);
  document.getElementById('btnOpenTutorialInline').addEventListener('click', openTutorial);
  document.getElementById('btnTutorialModalGame').addEventListener('click', openTutorial);
  document.getElementById('btnCloseTutorial').addEventListener('click', closeTutorial);

  // Fechar modais ao clicar no fundo escuro
  document.getElementById('recipesModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeRecipes();
  });
  document.getElementById('tutorialModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeTutorial();
  });

  // Atalhos globais de Pausa (ESC / P) e fechamento de modais (ESC)
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const tutorialModal = document.getElementById('tutorialModal');
    if (e.code === 'Escape' && tutorialModal && !tutorialModal.classList.contains('hidden')) {
      closeTutorial();
      return;
    }

    const modal = document.getElementById('recipesModal');
    if (e.code === 'Escape' && modal && !modal.classList.contains('hidden')) {
      closeRecipes();
      return;
    }

    if ((e.code === 'Escape' || e.code === 'KeyP') && (App.phase === 'playing' || App.phase === 'paused')) {
      e.preventDefault();
      togglePause();
    }
  });

  // Teclado e Touch
  bindInputEvents();

  window.addEventListener('resize', resizeCanvas);
  updateStyleLabel();
  updateGameModeButtons();
  updateLevelButtons();
  updateBotLevelButtons();
  refreshLobbyRoster();
}
