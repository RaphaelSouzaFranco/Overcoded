import { MAX_PLAYERS, DEV_STYLES } from '../config/constants.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { togglePlayerTeam } from '../game/roster.js';
import { showToast } from '../ui/notifications.js';
import { buildNetworkSnapshot, applyNetworkState, resetNetworkSequence } from './stateSync.js';

const CONNECT_TIMEOUT_MS = 12000;
const HELLO_RETRY_MS = 1800;
const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  }
};

let netSyncAccum = 0;
let joinTimeoutId = null;
let helloRetryId = null;
let hostTimeoutId = null;
let guestWelcomed = false;

function clearNetworkTimers() {
  if (joinTimeoutId) {
    clearTimeout(joinTimeoutId);
    joinTimeoutId = null;
  }
  if (helloRetryId) {
    clearTimeout(helloRetryId);
    helloRetryId = null;
  }
  if (hostTimeoutId) {
    clearTimeout(hostTimeoutId);
    hostTimeoutId = null;
  }
}

function setJoinButtonLoading(loading) {
  const btn = document.getElementById('btnJoinRoom');
  if (!btn) return;
  btn.disabled = loading;
  btn.textContent = loading ? 'CONECTANDO...' : 'ENTRAR';
}

// Callbacks de UI registrados no bootstrap para manter baixo acoplamento
const handlers = {
  onLobbyRefresh: () => {},
  onLevelButtonsUpdate: () => {},
  onGameModeUpdate: () => {},
  onRosterRender: () => {},
  onEnterGame: () => {},
  onShowResults: () => {},
  onReturnToLobby: () => {}
};

export function registerNetworkHandlers(customHandlers) {
  Object.assign(handlers, customHandlers);
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function closePeer() {
  clearNetworkTimers();
  guestWelcomed = false;
  setJoinButtonLoading(false);
  if (App.hostConn) {
    try {
      App.hostConn.close();
    } catch (_) {}
    App.hostConn = null;
  }
  App.guestConns.forEach(g => {
    try {
      g.conn.close();
    } catch (_) {}
  });
  App.guestConns.clear();
  if (App.peer) {
    try {
      App.peer.destroy();
    } catch (_) {}
    App.peer = null;
  }
  App.roomCode = '';
  resetNetworkSequence();
}

export function broadcastLobbyState() {
  if (App.mode !== 'host') return;
  const payload = {
    type: 'lobby',
    roster: App.roster,
    level: App.selectedLevel,
    gameMode: App.gameMode
  };
  App.guestConns.forEach(g => {
    try {
      if (g.conn.open) g.conn.send(payload);
    } catch (_) {}
  });
}

export function sendGuestSwitchTeam() {
  if (App.mode !== 'guest' || !App.hostConn || !App.hostConn.open) return;
  try {
    App.hostConn.send({ type: 'switchTeam' });
  } catch (_) {}
}

export function broadcastGamePacket(packet) {
  if (App.mode !== 'host') return;
  App.guestConns.forEach(g => {
    try {
      if (g.conn.open) g.conn.send(packet);
    } catch (_) {}
  });
}

export function syncHostNetwork(dt) {
  if (App.mode !== 'host') return;
  netSyncAccum += dt;
  if (netSyncAccum >= 0.05) {
    netSyncAccum = 0;
    broadcastGamePacket({ type: 'state', state: buildNetworkSnapshot() });
  }
}

function handleHostReceivedData(conn, data) {
  if (!data || !data.type) return;
  if (data.type === 'hello') {
    // Idempotente caso o Guest reenvie hello após perda de pacote
    if (App.guestConns.has(conn.peer)) {
      const existing = App.guestConns.get(conn.peer);
      conn.send({
        type: 'welcome',
        playerId: existing.playerId,
        level: App.selectedLevel,
        gameMode: App.gameMode
      });
      conn.send({
        type: 'lobby',
        roster: App.roster,
        level: App.selectedLevel,
        gameMode: App.gameMode
      });
      return;
    }
    const idx = 2 + App.guestConns.size;
    const playerId = 'net_' + conn.peer.slice(-5) + '_' + idx;
    App.guestConns.set(conn.peer, {
      conn,
      playerId,
      name: (data.name || `Dev ${idx}`).slice(0, 12),
      style: Number.isInteger(data.style) ? data.style % DEV_STYLES.length : (idx - 1) % DEV_STYLES.length,
      input: { dx: 0, dy: 0, interact: false, interactJust: false, dashJust: false }
    });
    conn.send({ type: 'welcome', playerId, level: App.selectedLevel, gameMode: App.gameMode });
    showToast(`${data.name || 'Novo Dev'} entrou na sala!`, 'success');
    handlers.onLobbyRefresh();
    broadcastLobbyState();
  } else if (data.type === 'switchTeam') {
    const g = App.guestConns.get(conn.peer);
    if (g && App.phase === 'lobby' && App.gameMode === 'versus') {
      togglePlayerTeam(g.playerId);
      handlers.onLobbyRefresh();
      broadcastLobbyState();
    }
  } else if (data.type === 'input') {
    const g = App.guestConns.get(conn.peer);
    if (g) {
      g.input.dx = Math.max(-1, Math.min(1, data.dx || 0));
      g.input.dy = Math.max(-1, Math.min(1, data.dy || 0));
      g.input.interact = Boolean(data.interact);
      if (data.interactJust) g.input.interactJust = true;
      if (data.dashJust) g.input.dashJust = true;
    }
  }
}

function handleGuestReceivedData(data) {
  if (!data || !data.type) return;
  if (data.type === 'full') {
    clearNetworkTimers();
    setJoinButtonLoading(false);
    document.getElementById('joinStatusText').textContent = '❌ Sala cheia (10/10 jogadores).';
    showToast('A sala já atingiu o limite de 10 jogadores.', 'warn');
  } else if (data.type === 'welcome') {
    clearNetworkTimers();
    setJoinButtonLoading(false);
    if (!guestWelcomed) {
      guestWelcomed = true;
      document.getElementById('joinStatusText').textContent =
        `🟢 Conectado à sala ${App.roomCode}! Aguardando o Host iniciar...`;
      showToast(`Conectado à sala ${App.roomCode}!`, 'success');
    }
    App.myPlayerId = data.playerId;
    App.selectedLevel = data.level || 0;
    App.gameMode = data.gameMode || 'coop';
    handlers.onGameModeUpdate();
    handlers.onLevelButtonsUpdate();
  } else if (data.type === 'lobby') {
    App.roster = data.roster || [];
    App.selectedLevel = data.level || 0;
    if (data.gameMode) App.gameMode = data.gameMode;
    handlers.onGameModeUpdate();
    handlers.onLevelButtonsUpdate();
    handlers.onRosterRender();
  } else if (data.type === 'start') {
    resetNetworkSequence();
    App.selectedLevel = data.level;
    if (data.gameMode) {
      App.gameMode = data.gameMode;
      Game.gameMode = data.gameMode;
    }
    handlers.onEnterGame();
    App.phase = 'countdown';
    AudioEngine.startBGM();
  } else if (data.type === 'state') {
    applyNetworkState(data.state);
  } else if (data.type === 'results') {
    applyNetworkState(data.state);
    handlers.onShowResults();
  } else if (data.type === 'lobbyReturn') {
    handlers.onReturnToLobby(true);
  }
}

export function createOnlineRoom() {
  const PeerCtor = globalThis.Peer;
  if (typeof PeerCtor === 'undefined') {
    showToast('Biblioteca PeerJS indisponível offline. Use o modo Local/Bots!', 'error');
    return;
  }
  closePeer();
  const code = generateRoomCode();
  App.roomCode = code;
  App.mode = 'host';
  App.myPlayerId = 'p1';

  document.getElementById('hostDisconnectedBox').classList.add('hidden');
  document.getElementById('hostConnectedBox').classList.remove('hidden');
  document.getElementById('hostRoomCode').textContent = code;
  document.getElementById('hostStatusText').textContent = '🟡 Conectando ao servidor de sala...';

  try {
    App.peer = new PeerCtor('smarthis-ovc-' + code, PEER_CONFIG);
    hostTimeoutId = setTimeout(() => {
      if (App.mode === 'host' && App.peer && !App.peer.open) {
        closePeer();
        document.getElementById('hostStatusText').textContent =
          '⏱️ Tempo esgotado ao conectar ao servidor de salas. Tente novamente ou jogue Local.';
        showToast('Timeout ao abrir a sala online.', 'error');
      }
    }, CONNECT_TIMEOUT_MS);

    App.peer.on('open', () => {
      if (hostTimeoutId) {
        clearTimeout(hostTimeoutId);
        hostTimeoutId = null;
      }
      document.getElementById('hostStatusText').textContent = '🟢 Sala aberta! Compartilhe o código (até 10 devs).';
      showToast(`Sala ${code} criada com sucesso!`, 'success');
      handlers.onLobbyRefresh();
    });
    App.peer.on('error', err => {
      if (hostTimeoutId) {
        clearTimeout(hostTimeoutId);
        hostTimeoutId = null;
      }
      document.getElementById('hostStatusText').textContent = '⚠️ Erro de conexão: ' + (err.type || 'rede');
      showToast('Não foi possível abrir sala online. Tente novamente ou jogue Local!', 'warn');
    });
    App.peer.on('connection', conn => {
      conn.on('open', () => {
        if (1 + App.guestConns.size >= MAX_PLAYERS) {
          conn.send({ type: 'full' });
          setTimeout(() => conn.close(), 200);
          return;
        }
      });
      conn.on('data', data => handleHostReceivedData(conn, data));
      conn.on('close', () => {
        if (App.guestConns.has(conn.peer)) {
          const left = App.guestConns.get(conn.peer);
          App.guestConns.delete(conn.peer);
          showToast(`${left.name} saiu da sala.`, 'warn');
          if (App.phase === 'lobby') {
            handlers.onLobbyRefresh();
            broadcastLobbyState();
          } else {
            // Remove ou converte jogador desconectado em Bot para não travar a partida
            const p = Game.players.find(pl => pl.id === left.playerId);
            if (p) {
              p.isBot = true;
              p.name = left.name + ' (IA)';
            }
          }
        }
      });
    });
  } catch (e) {
    showToast('Erro ao inicializar multiplayer P2P.', 'error');
  }
}

export function joinOnlineRoom() {
  const PeerCtor = globalThis.Peer;
  if (typeof PeerCtor === 'undefined') {
    showToast('Biblioteca PeerJS indisponível offline.', 'error');
    return;
  }
  const code = document.getElementById('inputRoomCode').value.trim().toUpperCase();
  if (code.length < 4) {
    showToast('Digite o código de 4 caracteres da sala!', 'warn');
    return;
  }
  closePeer();
  App.mode = 'guest';
  App.roomCode = code;
  guestWelcomed = false;
  const statusEl = document.getElementById('joinStatusText');
  statusEl.textContent = `🟡 Conectando à sala ${code}...`;
  setJoinButtonLoading(true);

  const failJoin = (msg, toastMsg) => {
    closePeer();
    statusEl.textContent = msg;
    if (toastMsg) showToast(toastMsg, 'error');
  };

  joinTimeoutId = setTimeout(() => {
    if (!guestWelcomed) {
      failJoin(
        `⏱️ Tempo esgotado ao conectar à sala ${code}. Verifique o código, se o Host ainda está aberto ou se sua rede/firewall bloqueia conexões P2P.`,
        `Timeout ao conectar à sala ${code}. Tente novamente!`
      );
    }
  }, CONNECT_TIMEOUT_MS);

  try {
    const myPeer = new PeerCtor(PEER_CONFIG);
    App.peer = myPeer;
    myPeer.on('open', () => {
      if (App.peer !== myPeer) return;
      const conn = myPeer.connect('smarthis-ovc-' + code, { reliable: false });
      App.hostConn = conn;
      conn.on('open', () => {
        if (App.hostConn !== conn) return;
        statusEl.textContent = `🟡 Validando entrada na sala ${code}...`;
        const sendHello = () => {
          try {
            if (conn.open) conn.send({ type: 'hello', name: App.p1Name, style: App.p1Style });
          } catch (_) {}
        };
        sendHello();
        // Reenvio único caso o pacote inicial 'hello' se perca em canal unreliable
        helloRetryId = setTimeout(() => {
          if (!guestWelcomed && App.hostConn === conn) sendHello();
        }, HELLO_RETRY_MS);
      });
      conn.on('data', handleGuestReceivedData);
      conn.on('error', () => {
        if (App.hostConn !== conn) return;
        failJoin(
          `❌ Erro na conexão P2P com a sala ${code}. Tente novamente ou troque de rede.`,
          'Falha na conexão P2P com o Host.'
        );
      });
      conn.on('close', () => {
        if (App.hostConn !== conn) return;
        clearNetworkTimers();
        setJoinButtonLoading(false);
        const wasWelcomed = guestWelcomed;
        guestWelcomed = false;
        statusEl.textContent = wasWelcomed
          ? '🔴 Conexão com a sala encerrada.'
          : `❌ Não foi possível concluir a entrada na sala ${code}.`;
        showToast(wasWelcomed ? 'Desconectado do Host.' : 'Conexão encerrada antes de entrar.', 'warn');
        if (App.phase !== 'lobby') handlers.onReturnToLobby(false);
      });
    });
    myPeer.on('error', err => {
      if (App.peer !== myPeer) return;
      const errType = err && err.type ? err.type : '';
      const msg =
        errType === 'peer-unavailable'
          ? `❌ Sala ${code} não encontrada. Verifique se o código está correto e se o Host está ativo.`
          : `❌ Falha ao conectar à sala ${code} (${errType || 'rede bloqueada'}).`;
      failJoin(msg, errType === 'peer-unavailable' ? `Sala ${code} não encontrada.` : 'Erro de conexão na rede.');
    });
  } catch (e) {
    failJoin('❌ Falha ao conectar.', 'Erro ao iniciar conexão P2P.');
  }
}
