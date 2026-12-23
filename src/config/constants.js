export const GRID_W = 18;
export const GRID_H = 11;
export const TILE = 32; // Resolução lógica 32x32 por tile (576 x 352 px nativos 32-bit!)
export const CANVAS_W = GRID_W * TILE;
export const CANVAS_H = GRID_H * TILE;
export const MAX_PLAYERS = 10;
export const MAX_PCS_PER_TEAM = 3;

export const TEAMS = {
  blue: {
    id: 'blue',
    name: 'Time Azul',
    short: 'AZUL',
    color: '#38bdf8',
    dark: '#0369a1',
    bg: 'rgba(56, 189, 248, 0.22)'
  },
  red: {
    id: 'red',
    name: 'Time Vermelho',
    short: 'VERMELHO',
    color: '#f43f5e',
    dark: '#9f1239',
    bg: 'rgba(244, 63, 94, 0.22)'
  }
};

// 10 Paletas exclusivas para os 10 jogadores no escritório
export const DEV_STYLES = [
  { label: 'Verde Tech', shirt: '#10e59b', hair: '#1e293b', skin: '#f5c7a9' },
  { label: 'Azul Cloud', shirt: '#38bdf8', hair: '#78350f', skin: '#e6b18a' },
  { label: 'Laranja RPA', shirt: '#fb923c', hair: '#0f172a', skin: '#8d5524' },
  { label: 'Roxo DevOps', shirt: '#a855f7', hair: '#f59e0b', skin: '#f8d2b8' },
  { label: 'Amarelo QA', shirt: '#facc15', hair: '#3b1d0f', skin: '#c68642' },
  { label: 'Rosa UX', shirt: '#f472b6', hair: '#1e1b4b', skin: '#f3c6a5' },
  { label: 'Ciano Data', shirt: '#22d3ee', hair: '#b45309', skin: '#a5694f' },
  { label: 'Coral Agile', shirt: '#fb7185', hair: '#111827', skin: '#f1c27d' },
  { label: 'Lima Script', shirt: '#a3e635', hair: '#451a03', skin: '#e0ac69' },
  { label: 'Índigo Full', shirt: '#818cf8', hair: '#18181b', skin: '#8d5524' }
];

export const BOT_NAMES = [
  'Roberto F. IA',
  'Zebulun IA',
  'Thales M. IA',
  'Nycolas O. IA',
  'Renan B. IA',
  'Stephanie O. IA',
  'Gabriel A. IA',
  'Flavio IA',
  'Caio A. IA'
];

// Perfis de ritmo dos Bots (todos mantêm lógica cooperativa, variando agilidade e reação)
export const BOT_DIFFICULTIES = {
  intern: {
    id: 'intern',
    label: 'Estagiário',
    tag: 'ESTAG',
    speedMult: 0.48,
    pauseMin: 1.8,
    pauseMax: 2.7,
    thinkCd: 1.0,
    orderReactDelay: 8.0,
    usesCoffee: false,
    cleansDeadPC: false,
    fixesBsod: false
  },
  mid: {
    id: 'mid',
    label: 'Pleno',
    tag: 'PLENO',
    speedMult: 0.68,
    pauseMin: 0.85,
    pauseMax: 1.4,
    thinkCd: 0.65,
    orderReactDelay: 3.5,
    usesCoffee: false,
    cleansDeadPC: true,
    fixesBsod: true
  },
  senior: {
    id: 'senior',
    label: 'Sênior',
    tag: 'SÊNIOR',
    speedMult: 0.96,
    pauseMin: 0.12,
    pauseMax: 0.22,
    thinkCd: 0.4,
    orderReactDelay: 0,
    usesCoffee: true,
    cleansDeadPC: true,
    fixesBsod: true
  }
};

export const CLIENT_COLORS = ['#60a5fa', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb7185'];
export const CLIENT_HAIRS = ['#1e293b', '#78350f', '#b45309', '#312e81', '#0f172a'];

// Falas do Chefe no balão estilo quadrinhos
export const BOSS_LINES = {
  excellent: [
    'BOM SERVIÇO! Velocidade nível Smarthis!',
    'BOM SERVIÇO! Deploy limpo e relâmpago!',
    'BOM SERVIÇO! O cliente já mandou 5 estrelas!',
    'BOM SERVIÇO! Isso merece o troféu 2026!',
    'BOM SERVIÇO! Automação voando baixo!'
  ],
  good: [
    'Bom serviço, time! Entregue no prazo!',
    'Bom serviço! Código redondo e funcionando!',
    'Bom serviço! Mais um cliente automatizado!',
    'Bom serviço! Segue o ritmo da sprint!'
  ],
  close: [
    'Bom serviço... no apagar das luzes, hein! 😅',
    'Bom serviço! Salvou nos 45 do 2º tempo!',
    'Bom serviço! Quase deu timeout, mas foi!',
    'Bom serviço! Haja café nessa entrega!'
  ],
  expired: [
    'Opa, o café esfriou! Bora pra próxima!',
    'Calma time, até a IA precisa de reboot!',
    'O cliente foi pegar água, já já ele volta!',
    'Faltou um ponto-e-vírgula, acontece com os melhores!',
    'Respira fundo! A próxima sprint sai lisinha!',
    'Sem pânico! Isso vira aprendizado na daily!'
  ]
};

export const BOSS_VERDICTS = [
  '"Calma time! Na próxima sprint o troféu Smarthis vem! Continuem codando! ☕"',
  '"Bom serviço! Já garantimos nosso primeiro Troféu Smarthis 2026!"',
  '"BOM SERVIÇO! Dois troféus na estante — a operação tá voando!"',
  '"ESPETACULAR! 3 TROFÉUS MELHORES DO ANO 2026! Time Smarthis imparável! 🚀"'
];
