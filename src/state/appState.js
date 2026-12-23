// Estado Global da Aplicação, Lobby e Multiplayer P2P
export const App = {
  mode: 'local', // 'local' | 'host' | 'guest'
  gameMode: 'coop', // 'coop' | 'versus'
  selectedLevel: 0,
  p1Name: 'Dev 1',
  p1Style: 0,
  localP2: false,
  botCount: 2,
  hostBotCount: 0,
  botLevel: 'mid', // 'intern' | 'mid' | 'senior'
  botRosterIndices: [], // ordem embaralhada/escolhida dos índices de BOT_NAMES
  teamOverrides: {}, // playerId -> 'blue' | 'red' (no modo Versus)
  // Multiplayer PeerJS
  peer: null,
  roomCode: '',
  hostConn: null,        // se guest: conexão para host
  guestConns: new Map(), // se host: peerId -> { conn, playerId, name, style, input }
  myPlayerId: 'p1',
  roster: [],            // lista de jogadores no lobby
  // Estado do jogo em andamento
  phase: 'lobby',        // 'lobby' | 'countdown' | 'playing' | 'results'
  crtOn: false,
  touchOn: ('ontouchstart' in window) || navigator.maxTouchPoints > 0
};
