import { MAX_PLAYERS, DEV_STYLES } from '../config/constants.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { showToast } from '../ui/notifications.js';
import { buildNetworkSnapshot, applyNetworkState, resetNetworkSequence } from './stateSync.js';

let netSyncAccum = 0;

// Callbacks de UI registrados no bootstrap para manter baixo acoplamento
const handlers = {
  onLobbyRefresh: () => {},
  onLevelButtonsUpdate: () => {},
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
  const payload = { type: 'lobby', roster: App.roster, level: App.selectedLevel };
  App.guestConns.forEach(g => {
    try {
      if (g.conn.open) g.conn.send(payload);
    } catch (_) {}
  });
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
    const idx = 2 + App.guestConns.size;
    const playerId = 'net_' + conn.peer.slice(-5) + '_' + idx;
    App.guestConns.set(conn.peer, {
      conn,
      playerId,
      name: (data.name || `Dev ${idx}`).slice(0, 12),
      style: Number.isInteger(data.style) ? data.style % DEV_STYLES.length : (idx - 1) % DEV_STYLES.length,
      input: { dx: 0, dy: 0, interact: false, interactJust: false, dashJust: false }
    });
    conn.send({ type: 'welcome', playerId, level: App.selectedLevel });
    showToast(`${data.name || 'Novo Dev'} entrou na sala!`, 'success');
    handlers.onLobbyRefresh();
    broadcastLobbyState();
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
    document.getElementById('joinStatusText').textContent = '❌ Sala cheia (10/10 jogadores).';
  } else if (data.type === 'welcome') {
    App.myPlayerId = data.playerId;
    App.selectedLevel = data.level || 0;
    handlers.onLevelButtonsUpdate();
  } else if (data.type === 'lobby') {
    App.roster = data.roster || [];
    App.selectedLevel = data.level || 0;
    handlers.onLevelButtonsUpdate();
    handlers.onRosterRender();
  } else if (data.type === 'start') {
    resetNetworkSequence();
    App.selectedLevel = data.level;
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
    App.peer = new PeerCtor('smarthis-ovc-' + code, { debug: 0 });
    App.peer.on('open', () => {
      document.getElementById('hostStatusText').textContent = '🟢 Sala aberta! Compartilhe o código (até 10 devs).';
      showToast(`Sala ${code} criada com sucesso!`, 'success');
      handlers.onLobbyRefresh();
    });
    App.peer.on('error', err => {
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
  const statusEl = document.getElementById('joinStatusText');
  statusEl.textContent = `🟡 Conectando à sala ${code}...`;

  try {
    App.peer = new PeerCtor({ debug: 0 });
    App.peer.on('open', () => {
      const conn = App.peer.connect('smarthis-ovc-' + code, { reliable: false });
      App.hostConn = conn;
      conn.on('open', () => {
        statusEl.textContent = `🟢 Conectado à sala ${code}! Aguardando o Host iniciar...`;
        conn.send({ type: 'hello', name: App.p1Name, style: App.p1Style });
        showToast(`Conectado à sala ${code}!`, 'success');
      });
      conn.on('data', handleGuestReceivedData);
      conn.on('close', () => {
        statusEl.textContent = '🔴 Conexão com a sala encerrada.';
        showToast('Desconectado do Host.', 'warn');
        if (App.phase !== 'lobby') handlers.onReturnToLobby(false);
      });
    });
    App.peer.on('error', () => {
      statusEl.textContent = '❌ Sala não encontrada ou bloqueada na rede.';
    });
  } catch (e) {
    statusEl.textContent = '❌ Falha ao conectar.';
  }
}
