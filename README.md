# Smarthis Overcoded — Automação 32-Bit

Jogo cooperativo de escritório em estilo **Overcooked** com visual **pixel art 32-bit**, onde até **10 devs** (jogadores locais, bots com IA ou multiplayer P2P no navegador) trabalham juntos para coletar componentes, compilar automações nos PCs e entregar **Pastas Cheias** aos clientes antes do timeout — tudo sob o olhar do Chefe e rumo aos **3 Troféus Smarthis "Melhores do Ano 2026"**.

---

## Sumário

1. [Mecânicas do Jogo](#mecânicas-do-jogo)
   - [Fluxo Principal de Automação](#fluxo-principal-de-automação)
   - [Estações do Escritório](#estações-do-escritório)
   - [Ingredientes e Receitas](#ingredientes-e-receitas)
   - [Sprints, Metas e Troféus](#sprints-metas-e-troféus)
   - [Pontuação, Combo e Feedback do Chefe](#pontuação-combo-e-feedback-do-chefe)
   - [Modos de Jogo e Controles](#modos-de-jogo-e-controles)
2. [Inteligência Artificial dos Bots](#inteligência-artificial-dos-bots)
3. [Multiplayer P2P (Até 10 Jogadores)](#multiplayer-p2p-até-10-jogadores)
4. [Estrutura de Pastas e Responsabilidades](#estrutura-de-pastas-e-responsabilidades)
5. [Arquitetura e Fluxo de Dependências](#arquitetura-e-fluxo-de-dependências)
6. [Decisões Técnicas](#decisões-técnicas)
7. [Como Executar Localmente](#como-executar-localmente)
8. [Guia Rápido de Customização](#guia-rápido-de-customização)

---

## Mecânicas do Jogo

### Fluxo Principal de Automação

Cada entrega segue um ciclo direto de 4 etapas:

1. **Coletar suprimentos:** pegue os ingredientes exigidos pelo pedido ativo (`🖱️ Mouse`, `⌨️ Teclado`, `📄 Arquivo`, `📁 Pasta` ou `🤖 IA`) nas estações correspondentes. Se você interagir com outra caixa já segurando um ingrediente, o item é trocado instantaneamente.
2. **Montar e compilar no PC (`💻`):** deposite os ingredientes em qualquer PC disponível. O PC valida combinações parciais (prefixos de receita) e **inicia a compilação automaticamente** assim que o conjunto corresponde exatamente a uma receita válida.
   - *Evolução de receita:* é possível continuar adicionando ingredientes a um PC que já formou uma receita menor para evoluí-la para uma receita maior (ex.: `Mouse + Teclado` → adicionar `Arquivo` vira `Portal RPA`).
   - *Boost manual opcional:* interagir com mãos vazias em um PC que está compilando acelera o progresso em `+16%`.
   - *Remoção segura:* se o PC ainda não fechou uma receita válida, interagir de mãos vazias retira o último ingrediente colocado.
3. **Retirar a Pasta Cheia (`📂`):** quando a barra verde atinge `100%`, a automação se transforma em uma **Pasta Cheia** pronta para retirada.
4. **Entregar no balcão dos Clientes (`D`):** entregue a Pasta Cheia no balcão verde. Se houver múltiplos pedidos iguais na fila, o jogo prioriza automaticamente o que tem **menor tempo restante**.

### Estações do Escritório

O escritório é representado por um grid lógico de **18 × 11 tiles** (`32 × 32 px` cada, resultando em `576 × 352 px` nativos):

| Símbolo no Mapa | Estação | Função |
| :---: | :--- | :--- |
| `1` | **Caixa de Arquivos** | Fornece `📄 Arquivo` |
| `2` | **Caixa de Teclados** | Fornece `⌨️ Teclado` |
| `3` | **Caixa de Mouses** | Fornece `🖱️ Mouse` |
| `4` | **Caixa de Módulos IA** | Fornece `🤖 IA` |
| `F` | **Estoque de Pastas** | Fornece `📁 Pasta` |
| `P` | **PC de Desenvolvimento** | Recebe ingredientes, compila automaticamente e gera a Pasta Cheia (6 estações no mapa) |
| `T` | **Bancada / Mesa** | Superfície de apoio para guardar ou passar itens entre devs |
| `D` | **Balcão de Entrega** | Recebe Pastas Cheias e conclui pedidos dos clientes |
| `C` | **Máquina de Café** | Concede **Turbo de Velocidade** (`+38%` de velocidade por `6,5s`) |
| `X` | **Lixeira (`rm -rf`)** | Descarta o item segurado |
| `E` / `B` | **Área Executiva do Chefe** | Tapete e mesa do Chefe, onde aparecem reações animadas e o balão de falas estilo HQ |

### Ingredientes e Receitas

| Receita | Tier | Ingredientes | Tempo de Compilação | Paciência do Cliente | Pontos Base |
| :--- | :---: | :--- | :---: | :---: | :---: |
| **Criar Usuários** | 1 | `🖱️ Mouse` + `⌨️ Teclado` | `2,2s` | `56s` | `110` |
| **Bot de Tickets** | 1 | `📄 Arquivo` + `🖱️ Mouse` | `2,2s` | `56s` | `115` |
| **Faturas Auto** | 1 | `📄 Arquivo` + `📁 Pasta` | `2,4s` | `60s` | `125` |
| **Portal RPA** | 2 | `🖱️ Mouse` + `⌨️ Teclado` + `📄 Arquivo` | `2,8s` | `68s` | `175` |
| **Agente de IA** | 2 | `🤖 IA` + `📁 Pasta` + `⌨️ Teclado` | `3,0s` | `72s` | `195` |
| **Hiperautomação IA** | 3 | `🖱️ Mouse` + `⌨️ Teclado` + `📁 Pasta` + `🤖 IA` | `3,4s` | `82s` | `340` |

> Na Sprint 1 (Onboarding), os primeiros `25%` da partida sorteiam apenas receitas **Tier 1** para aquecimento. Nas Sprints 2 e 3, o sorteio usa pesos por tier (`tierWeights`), priorizando receitas mais complexas na Sprint 3.

### Sprints, Metas e Troféus

Cada Sprint desbloqueia até **3 Troféus Smarthis "Melhores do Ano 2026"**. As metas abaixo são os valores **base (1 dev)** e escalam automaticamente pelo tamanho do squad (`1 + (devs - 1) * 0.28`, arredondado de 10 em 10):

| Sprint | Duração | Tier Máx. | Paciência | Penalidade Timeout | Evento Especial | Spawn Base | Máx. Pedidos | Metas Base (1 dev) |
| :--- | :---: | :---: | :---: | :---: | :--- | :---: | :---: | :---: |
| **Sprint 1 — Onboarding** | `3:00` (180s) | 2 | `100%` | `0 pts` | Aquecimento Tier 1 (25% iniciais) | `13,5s` | 5 | `300` / `600` / `950` |
| **Sprint 2 — Contratação** | `3:30` (210s) | 3 | `90%` | `-35 pts` | Libera Tier 3 + pesos balanceados | `11,0s` | 6 | `480` / `900` / `1400` |
| **Sprint 3 — Deploy Sexta-Feira** | `4:00` (240s) | 3 | `78%` | `-60 pts` | Maior peso Tier 2–3 + **Pico de Deploy** nos últimos `60s` (`-25%` intervalo) | `8,5s` | 7 | `750` / `1400` / `2200` |

- O intervalo entre novos pedidos escala dinamicamente com o número de jogadores na sala (`baseSpawnInterval / (1 + (players - 1) * 0.14)`, acelerado em `0,75x` durante o Pico de Deploy, com piso mínimo de `3,0s`).

### Pontuação, Combo e Feedback do Chefe

- **Fórmula da entrega:** `total = pontosBase + bônusVelocidade + bônusCombo`
  - **Multiplicador por Tier:** `tierMult = 1 + (tier - 1) * 0.35` (`1,0x` no Tier 1, `1,35x` no Tier 2, `1,70x` no Tier 3).
  - **Bônus de velocidade:** até `+75 * tierMult` pts proporcional ao tempo restante do pedido.
  - **Combo:** começa em `x1`, sobe `+1` por entrega consecutiva (até `x5`), adicionando `(combo - 1) * 20 * tierMult` pts extras. Um pedido expirado reseta o combo para `x1` e aplica a penalidade de pontos da Sprint (se houver).
- **Reações do Chefe:** avalia cada entrega no balão estilo HQ conforme o tempo restante (`>= 62%` excelente, `>= 28%` bom, `< 28%` no limite) e reage de forma leve caso um pedido expire.
- **Placar final & MVPs:** exibe entregas concluídas, bônus acumulados, pedidos expirados, animação sequencial dos troféus desbloqueados e o Top 5 devs ranqueados por `deliveries * 2 + codedCount`.

### Modos de Jogo e Controles

- **Local / Bots:** 1 jogador (ou 2 no mesmo teclado) + de 0 a 9 bots IA.
- **Criar Sala (Host Online):** gera um código de 4 caracteres via PeerJS, aceita até 9 convidados online e permite completar vagas restantes com bots IA.
- **Entrar em Sala (Guest Online):** conecta-se via código ao Host e envia comandos em tempo real.

| Jogador | Movimento | Pegar / Colocar / Interagir | Dash (`2,35x` velocidade por `0,16s`, cooldown `0,85s`) |
| :--- | :--- | :--- | :--- |
| **P1 (Teclado)** | `W A S D` *(ou Setas se P2 estiver OFF)* | `Espaço`, `E` ou `F` | `Shift Esquerdo` ou `Shift Direito` |
| **P2 (Teclado Local)** | `Setas (↑ ↓ ← →)` | `Enter`, `/` ou `L` | `M` ou `.` |
| **Touch (Mobile / Toggle)** | D-Pad na tela | Botão `✋ PEGAR / BOTAR` | Botão `⚡ DASH` |

Recursos extras na barra inferior da gameplay: catálogo de receitas em tempo real, mute independente de **SFX** e **BGM**, filtro **CRT** (scanlines retrô), alternância de controles Touch e encerramento antecipado da Sprint.

---

## Inteligência Artificial dos Bots

A IA dos bots está isolada em `src/ai/` e combina **busca em largura (BFS)** com **coordenação de squad** (reserva de intenções `botIntent`, contabilização real de demanda por receita e reaproveitamento em bancadas `T` antes de descartar na lixeira `X`):

1. **Pathfinding em grid (`pathfinding.js`):** calcula o menor caminho caminhável até um tile adjacente à estação alvo, aplicando uma **penalidade de ocupação (`+4`)** em tiles ocupados ou mirados por outros devs para espalhar o time pelos balcões e PCs.
2. **Coordenação cooperativa (`botController.js`):**
   - **Sem efeito manada:** bots reservam tarefas (`pickupReady`, `fetchForPC`, `deliverToPC`, `startOrder`) para evitar que vários colegas corram atrás do mesmo ingrediente ou da mesma Pasta Cheia.
   - **Reaproveitamento:** ingredientes úteis são apoiados em bancadas (`T`) quando os PCs estão ocupados e reaproveitados antes de buscar nas caixas; a lixeira (`X`) só é usada para itens sem demanda ativa.
3. **Níveis selecionáveis no Lobby (`BOT_DIFFICULTIES`):** todos mantêm a lógica inteligente (sem jogar itens úteis fora), variando ritmo e agilidade:
   - **🌱 Estagiário (`ESTAG`):** `48%` da velocidade humana, pausa de `1,8–2,7s` após cada ação, reage a pedidos após `8s` e não usa Café Turbo.
   - **⚙️ Pleno (`PLENO` — padrão):** `68%` da velocidade humana, pausa de `0,85–1,4s`, reage após `3,5s`, limpa PCs obsoletos e não usa Café Turbo.
   - **🚀 Sênior (`SÊNIOR`):** `96%` da velocidade humana, reação imediata (`0,12–0,22s`), usa Café Turbo e limpa PCs obsoletos.
4. **Recuperação anti-travamento (anti-stuck):** monitora o deslocamento real; se o bot ficar preso por mais de `0,75s`, descarta a rota atual e recalcula imediatamente.

---

## Multiplayer P2P (Até 10 Jogadores)

O multiplayer utiliza **PeerJS (WebRTC DataChannel)** diretamente no navegador, sem necessidade de backend próprio para a simulação:

- **Modelo Host-Autoritativo:** o Host executa toda a simulação física, IA dos bots, pedidos, pontuação e colisões em `stepSimulation(dt)`.
- **Fluxo de rede:**
  - **Guest → Host (`~25 Hz` + eventos imediatos):** envia apenas o vetor de movimento (`dx`, `dy`) e bordas de ação (`interactJust`, `dashJust`).
  - **Host → Guests (`~20 Hz`):** transmite snapshots compactos (`buildNetworkSnapshot`) contendo fase, placar, timer, pedidos, itens nos tiles, estado do chefe, clientes, fila de SFX e posições dos jogadores.
- **Interpolação no cliente:** cada Guest suaviza visualmente as posições recebidas (`renderX`/`renderY`) para eliminar engasgos de rede.
- **Resiliência a desconexões:** se um jogador online desconectar durante a Sprint, seu avatar é automaticamente convertido em **Bot IA** (`Nome (IA)`) para que a partida continue sem travamentos.

---

## Estrutura de Pastas e Responsabilidades

```text
.
├── index.html                   # Marcação das telas (Lobby, Gameplay, Resultados e Modal)
├── README.md                    # Documentação completa do projeto
├── styles/                      # Camada de apresentação CSS (separada por responsabilidade)
│   ├── main.css                 # Agregador via @import
│   ├── base.css                 # Variáveis CSS, reset, fontes, pixel rendering do canvas e CRT
│   ├── components.css           # Botões 32-bit, painéis, tickets de pedido e controles touch
│   └── animations.css           # Keyframes (ticketDrop, trophyPop, floatSlow)
└── src/                         # Código-fonte JavaScript em ES Modules nativos
    ├── main.js                  # Entrypoint: inicialização, callbacks de rede e game loop
    ├── config/                  # Dados estáticos, balanceamento e layout do escritório
    │   ├── constants.js         # Grid, paletas dos 10 devs, BOT_NAMES e falas do Chefe
    │   ├── recipes.js           # Ingredientes, receitas (RECIPES) e Sprints (LEVELS)
    │   └── map.js               # Mapa 18×11 (MAP_LAYOUT), spawns e metadados de estações
    ├── state/                   # Estado compartilhado em memória (sem lógica acoplada)
    │   ├── appState.js          # Estado global de UI, lobby, modo e conexões PeerJS
    │   ├── gameState.js         # Estado autoritativo da partida em execução
    │   └── inputState.js        # Teclas pressionadas, borda anterior e estado touch
    ├── core/                    # Regras puras de domínio e utilitários transversais
    │   ├── items.js             # Fábricas de itens e validação/evolução de receitas no PC
    │   ├── mapUtils.js          # Leitura de tiles, colisão caminhável e detecção de tile à frente
    │   └── effects.js           # Fila de SFX, partículas, textos flutuantes e falas do Chefe
    ├── assets/                  # Recursos gráficos vetoriais
    │   └── trophySvg.js         # Gerador SVG do Troféu Smarthis "Melhores do Ano 2026"
    ├── audio/                   # Motor de áudio procedural 32-bit
    │   └── audioEngine.js       # Sintetizador Web Audio API (SFX + sequenciador de BGM)
    ├── input/                   # Captura e normalização de entrada local
    │   └── inputHandler.js      # Teclado (P1/P2), detecção de borda e controles touch
    ├── ai/                      # Inteligência artificial dos bots
    │   ├── pathfinding.js       # BFS no grid e seleção de alvos com penalidade de ocupação
    │   └── botController.js     # Decisão cooperativa e recuperação anti-stuck
    ├── game/                    # Regras da simulação e ciclo de vida da partida
    │   ├── roster.js            # Composição do squad (P1, P2, online e bots até 10 slots)
    │   ├── orders.js            # Spawn ponderado de pedidos e sincronização de clientes
    │   ├── interactions.js      # Interações com café, lixeira, suprimentos, balcão, PCs e mesas
    │   ├── matchManager.js      # Início (startSprintMatch) e fim da Sprint (finishSprint)
    │   └── simulation.js        # Passo 60 FPS (física, separação elástica, auto-compile, timers)
    ├── network/                 # Multiplayer P2P via PeerJS
    │   ├── peerManager.js       # Gerenciamento de sala, conexões Host/Guest e broadcasts
    │   └── stateSync.js         # Serialização de snapshots e aplicação/interpolação no Guest
    ├── rendering/               # Renderização pixel art 32-bit em Canvas 2D
    │   ├── canvasContext.js     # Inicialização lazy do canvas, resize e helper de pixel (px)
    │   ├── itemSprites.js       # Desenho pixel art de ingredientes, jobs de PC e Pastas Cheias
    │   ├── officeRenderer.js    # Tiles do escritório, letreiro neon, clientes, alvos e progresso
    │   ├── characterRenderer.js # Devs, Chefe executivo e balão de diálogo estilo HQ
    │   └── renderer.js          # Orquestrador de camadas do frame (com Y-sorting 2.5D)
    └── ui/                      # Camada de interface DOM e eventos
        ├── notifications.js     # Toasts não-bloqueantes e cópia segura para clipboard
        ├── hud.js               # Placar, combo, timer, countdown e cards de pedidos sem flicker
        ├── lobby.js             # Grid dos 10 slots, seletor de Sprint e catálogo de receitas
        ├── screens.js           # Troca de telas (Lobby, Gameplay e Resultados/Troféus)
        └── uiBindings.js        # Ligação de todos os listeners dos botões e controles da UI
```

---

## Arquitetura e Fluxo de Dependências

A organização segue um **grafo acíclico direcionado (DAG)** — nenhuma pasta ou módulo possui dependência circular:

```mermaid
flowchart TD
    Main[src/main.js] --> UI[src/ui/]
    Main --> Game[src/game/]
    Main --> Render[src/rendering/]
    Main --> Net[src/network/]
    Main --> Input[src/input/]

    UI --> Game
    UI --> Net
    UI --> Assets[src/assets/]
    UI --> Audio[src/audio/]

    Game --> AI[src/ai/]
    Game --> Core[src/core/]
    Game --> Input
    Game --> Net

    Render --> Core
    AI --> Core
    Net --> Audio
    Core --> Audio

    UI & Game & Render & AI & Core & Net & Input --> State[src/state/]
    UI & Game & Render & AI & Core & Net --> Config[src/config/]
```

---

## Decisões Técnicas

1. **ES Modules nativos sem bundler (`zero build step`):**
   - Toda a separação em 32 módulos usa `import`/`export` padrão do navegador. Não há dependência de Webpack/Vite ou `node_modules`, permitindo deploy estático imediato (GitHub Pages, Vercel, Netlify ou servidor local simples) mantendo excelente legibilidade e manutenibilidade.
2. **Desacoplamento da camada de rede via inversão de controle:**
   - Em vez de `src/network/peerManager.js` importar diretamente telas e componentes de lobby (o que criaria ciclos com `src/ui/screens.js`), o módulo expõe `registerNetworkHandlers(...)`, preenchido uma única vez no bootstrap em `src/main.js`.
3. **Renderização 32-bit em resolução nativa (`576 × 352`) com escalonamento nítido:**
   - O canvas desenha em coordenadas inteiras (`imageSmoothingEnabled = false` + CSS `image-rendering: pixelated`), garantindo bordas perfeitas em qualquer resolução responsiva e mantendo o custo de renderização baixíssimo mesmo com 10 jogadores, partículas e animações simultâneas.
   - O renderizador ordena os devs pelo eixo `Y` (Y-sorting) para profundidade 2.5D e desenha o balão do Chefe na última camada para nunca ficar encoberto.
4. **Física amigável para até 10 jogadores:**
   - Colisão separada por eixo (`X` e `Y`) permite deslizar suavemente pelas quinas de mesas e paredes.
   - Separação elástica suave entre jogadores (`minDist = 12px`) impede bloqueios em corredores estreitos quando há muitos devs na tela.
   - Detecção de tile à frente (`getFacingTile`) testa alcances progressivos (`22px` e `26px`) para evitar falhas de clique nas bordas dos PCs e balcões.
5. **Reconciliação incremental do DOM no HUD (Zero Flicker):**
   - A barra de pedidos (`ordersBar`) não recria o `innerHTML` a cada frame: remove apenas tickets concluídos/expirados, cria DOM apenas para pedidos novos e atualiza apenas a largura/cor da barra de progresso dos existentes. Isso preserva a animação de entrada (`ticketDrop`) sem piscar a tela.
6. **Áudio 100% procedural via Web Audio API:**
   - Todos os efeitos sonoros (coleta, compilação, café, entrega, contagem regressiva, troféus) e a trilha BGM são sintetizados em tempo real por osciladores (`square`, `triangle`, `sawtooth`), eliminando arquivos `.mp3`/`.wav` externos e problemas de carregamento.
7. **Estabilidade do loop (`dt` limitado):**
   - O `gameLoop` limita o delta time a `0.05s` (`Math.min(0.05, ...)`) para evitar saltos de física ou teletransporte se o usuário trocar de aba e voltar para o jogo.

---

## Como Executar Localmente

Por utilizar ES Modules nativos (`<script type="module">`), os navegadores exigem que o projeto seja servido por **HTTP local** (abrir `index.html` diretamente via `file://` é bloqueado pela política CORS de módulos).

```bash
# Opção 1: Node.js
npx serve .

# Opção 2: Python 3
python -m http.server 8000
```

Em seguida, acesse `http://localhost:3000` (ou `http://localhost:8000`).  
No VS Code, você também pode clicar com o botão direito em `index.html` e escolher **Open with Live Server**.

---

## Guia Rápido de Customização

- **Alterar nomes dos bots:** edite `BOT_NAMES` em `src/config/constants.js`.
- **Alterar falas do Chefe ou paletas dos devs:** edite `BOSS_LINES`, `BOSS_VERDICTS` e `DEV_STYLES` em `src/config/constants.js`.
- **Criar ou balancear receitas e Sprints:** edite `INGREDIENTS`, `RECIPES` e `LEVELS` em `src/config/recipes.js` (e os subtítulos dos botões de Sprint em `index.html`).
- **Modificar o layout do escritório:** edite `MAP_LAYOUT` e `SPAWN_SPOTS` em `src/config/map.js` mantendo as dimensões `18 × 11`.
