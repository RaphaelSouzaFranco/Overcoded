# Smarthis Overcoded — Automação 32-Bit

Jogo cooperativo estilo Overcooked ambientado em um escritório 32-bit de automações (local até 2 jogadores no teclado, bots com IA e multiplayer P2P até 10 devs via PeerJS).

## Estrutura de Pastas

```text
.
├── index.html                  # Estrutura HTML das telas (Lobby, Gameplay, Resultados e Modal)
├── styles/                     # Folhas de estilo CSS separadas por papel
│   ├── main.css                # Ponto de entrada dos estilos
│   ├── base.css                # Variáveis, tipografia, canvas, scrollbar e overlay CRT
│   ├── components.css          # Botões 32-bit, painéis, tickets de pedido e controles touch
│   └── animations.css          # Keyframes (tickets, troféus e flutuação)
└── src/                        # Código-fonte JavaScript (ES Modules)
    ├── main.js                 # Bootstrap, ligação de callbacks e game loop (requestAnimationFrame)
    ├── config/                 # Dados estáticos e constantes do jogo
    │   ├── constants.js        # Dimensões, paletas dos devs, nomes de bots e falas do chefe
    │   ├── recipes.js          # Ingredientes, receitas de automação e níveis (Sprints)
    │   └── map.js              # Layout do mapa 18x11, pontos de spawn e metadados de estações
    ├── state/                  # Estado compartilhado em memória
    │   ├── appState.js         # Estado de navegação, lobby, modo e conexões P2P
    │   ├── gameState.js        # Estado autoritativo da partida (pedidos, jogadores, itens, chefe)
    │   └── inputState.js       # Teclas pressionadas, borda anterior e estado touch
    ├── core/                   # Regras de domínio puras e utilitários
    │   ├── items.js            # Fábricas de itens e validação/progresso de receitas nos PCs
    │   ├── mapUtils.js         # Consultas ao grid, colisão caminhável e detecção de tile à frente
    │   └── effects.js          # Fila de SFX, partículas, textos flutuantes e balão do chefe
    ├── assets/                 # Recursos gráficos vetoriais
    │   └── trophySvg.js        # Gerador do SVG do Troféu Smarthis "Melhores do Ano 2026"
    ├── audio/                  # Síntese de áudio 32-bit via Web Audio API
    │   └── audioEngine.js      # Efeitos sonoros (SFX) e música de fundo (BGM)
    ├── input/                  # Captura e normalização de comandos locais
    │   └── inputHandler.js     # Leitura de teclado (P1/P2), touch D-Pad e ações
    ├── ai/                     # Inteligência artificial dos colegas bots
    │   ├── pathfinding.js      # Busca de caminho BFS no grid e seleção de alvos livres
    │   └── botController.js    # Máquina de decisão dos bots (coleta, compilação, entrega e café)
    ├── game/                   # Mecânicas e simulação da partida
    │   ├── roster.js           # Montagem do squad (jogadores locais, online e bots até 10 slots)
    │   ├── orders.js           # Geração de pedidos e sincronização de avatares de clientes
    │   ├── interactions.js     # Interações com café, lixeira, suprimentos, balcão, PCs e mesas
    │   ├── matchManager.js     # Início e encerramento da Sprint
    │   └── simulation.js       # Passo da simulação (movimento, colisão, compilação e timers)
    ├── network/                # Multiplayer P2P via PeerJS
    │   ├── peerManager.js      # Criação/entrada de salas, host/guest e broadcast de pacotes
    │   └── stateSync.js        # Serialização de snapshots e interpolação de estado no guest
    ├── rendering/              # Motor de renderização pixel art 32-bit em Canvas 2D
    │   ├── canvasContext.js    # Inicialização do canvas, redimensionamento e helper de pixel
    │   ├── itemSprites.js      # Sprites de ingredientes, jobs de PC e Pastas Cheias
    │   ├── officeRenderer.js   # Mapa do escritório, letreiro neon, clientes, alvos e itens nos tiles
    │   ├── characterRenderer.js# Renderização dos devs, chefe executivo e balão de quadrinhos
    │   └── renderer.js         # Orquestração das camadas de renderização do frame
    └── ui/                     # Interface DOM, telas e eventos
        ├── notifications.js    # Toasts e cópia segura para a área de transferência
        ├── hud.js              # Placar, combo, timer, contagem regressiva e fila de pedidos
        ├── lobby.js            # Grid do squad, seletor de sprint e catálogo de receitas
        ├── screens.js          # Transição entre Lobby, Gameplay e Tela de Resultados/Troféus
        └── uiBindings.js       # Ligação de todos os botões e controles da interface
```

## Como executar localmente

Como o projeto utiliza ES Modules nativos (`<script type="module">`), abra-o através de um servidor HTTP local (em vez de `file://`):

```bash
# Opção 1: com Node.js
npx serve .

# Opção 2: com Python
python -m http.server 8000
```

Ou utilize a extensão **Live Server** no VS Code abrindo o arquivo `index.html`.
