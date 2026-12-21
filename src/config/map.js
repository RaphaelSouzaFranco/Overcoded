// Tipos de Tiles no Escritório 18 x 11
// W: Parede, .: Chão, B: Tapete/Área do Chefe, D: Balcão de Entrega (Clientes)
// T: Bancada/Mesa, P: PC de Desenvolvimento, C: Máquina de Café
// F: Estoque Pastas, 1: Arquivos, 2: Teclados, 3: Mouses, 4: Módulos IA, X: Lixeira (rm -rf)
// E: Mesa Executiva do Chefe (decorativa + interativa visual)
export const MAP_LAYOUT = [
  'WWWWWWWWWWWWWWWWWW',
  'WDDDDDWWCWWWEEEEBW',
  'W..........WEE..BW',
  'W..........B....BW',
  'WF..PTTP..PTTP..BW',
  'WF..TTTT..TTTT..FW',
  'W...............FW',
  'W..PT........TP..W',
  'WX..............XW',
  'WW11W22WW33W44WWWW',
  'WWWWWWWWWWWWWWWWWW'
];

export const SPAWN_SPOTS = [
  [3, 3], [6, 3], [9, 3], [12, 3], [14, 3],
  [3, 6], [6, 6], [9, 6], [12, 6], [14, 6]
];

export const SUPPLY_MAP = {
  F: 'folder',
  '1': 'file',
  '2': 'keyboard',
  '3': 'mouse',
  '4': 'ai'
};

export const CRATE_META = {
  F: ['#b45309', '#f59e0b', 'folder', 'PASTA'],
  '1': ['#0369a1', '#38bdf8', 'file', 'ARQ'],
  '2': ['#5b21b6', '#a78bfa', 'keyboard', 'TECL'],
  '3': ['#c2410c', '#fb923c', 'mouse', 'MOUSE'],
  '4': ['#047857', '#10e59b', 'ai', 'IA']
};
