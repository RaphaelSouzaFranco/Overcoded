import { TILE, BOT_DIFFICULTIES, MAX_PCS_PER_TEAM } from '../config/constants.js';
import { INGREDIENTS } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { getRecipeById, canAddIngredientToPC, isItemOwnedByOtherTeam } from '../core/items.js';
import { tileAt, tileKey, getFacingTile, countTeamPCs } from '../core/mapUtils.js';
import { findReachableTarget } from './pathfinding.js';

function isSameTeam(a, b) {
  return (a.team || null) === (b.team || null);
}

// Conta quantos pedidos ativos existem por receita e quantos já estão cobertos PELO PRÓPRIO TIME
function buildRecipeDemandSnapshot(self, visibleOrders) {
  const demand = {};
  visibleOrders.forEach(o => {
    demand[o.recipeId] = (demand[o.recipeId] || 0) + 1;
  });

  const covered = {};
  const addCovered = rId => {
    if (!rId) return;
    covered[rId] = (covered[rId] || 0) + 1;
  };

  // Pastas prontas nas mãos de aliados + bots aliados iniciando receita
  Game.players.forEach(pl => {
    if (!isSameTeam(pl, self)) return;
    if (pl.holding && pl.holding.kind === 'deliveredFolder') {
      addCovered(pl.holding.recipeId);
    }
    if (pl !== self && pl.botIntent && pl.botIntent.kind === 'startOrder') {
      addCovered(pl.botIntent.recipeId);
    }
  });

  // Pastas prontas e PCs compilando/incompletos do próprio time no mapa
  const partialPCs = [];
  Object.entries(Game.tileItems).forEach(([key, item]) => {
    if (!item || isItemOwnedByOtherTeam(item, self.team)) return;
    if (item.kind === 'deliveredFolder') {
      addCovered(item.recipeId);
    } else if (item.kind === 'pcJob') {
      if (item.recipeId) {
        addCovered(item.recipeId);
      } else {
        partialPCs.push({ key, item });
      }
    }
  });

  // Associa cada PC parcial à receita ativa mais urgente que ele consegue completar (sem duplicar cobertura)
  const urgentOrders = [...visibleOrders].sort((a, b) => a.timeLeft / a.maxTime - b.timeLeft / b.maxTime);
  const partialAssignments = new Map();

  partialPCs.forEach(({ key, item }) => {
    let bestOrder = urgentOrders.find(o => {
      const r = getRecipeById(o.recipeId);
      return (covered[o.recipeId] || 0) < (demand[o.recipeId] || 0) && item.items.every(it => r.reqs.includes(it));
    });
    if (!bestOrder) {
      bestOrder = urgentOrders.find(o => {
        const r = getRecipeById(o.recipeId);
        return item.items.every(it => r.reqs.includes(it));
      });
    }
    if (bestOrder) {
      partialAssignments.set(key, bestOrder.recipeId);
      addCovered(bestOrder.recipeId);
    }
  });

  return { demand, covered, urgentOrders, partialAssignments };
}

// Verifica se outro bot ALIADO já reservou uma tarefa idêntica (evita efeito manada!)
function isReservedByOther(self, predicate) {
  return Game.players.some(
    other => other !== self && other.isBot && isSameTeam(other, self) && other.botIntent && predicate(other.botIntent, other)
  );
}

// Conta quantos colegas já estão trazendo/buscando um ingrediente específico para um PC
function isIngredientInFlightForPC(self, pcKey, ingType) {
  return isReservedByOther(
    self,
    intent =>
      (intent.kind === 'deliverToPC' || intent.kind === 'fetchForPC') &&
      intent.pcKey === pcKey &&
      intent.ingType === ingType
  );
}

// Tenta reaproveitar o ingrediente solto DO PRÓPRIO TIME em uma bancada (T) antes de ir à caixa de suprimentos
function findIngredientSource(self, ingType) {
  const fromBench = findReachableTarget(self, 'T', (gx, gy) => {
    const key = tileKey(gx, gy);
    const it = Game.tileItems[key];
    if (!it || it.kind !== 'ing' || it.type !== ingType) return false;
    if (isItemOwnedByOtherTeam(it, self.team)) return false;
    return !isReservedByOther(self, intent => intent.sourceKey === key);
  });
  if (fromBench) {
    return { target: fromBench, sourceKey: tileKey(fromBench.gx, fromBench.gy) };
  }
  const fromCrate = findReachableTarget(self, INGREDIENTS[ingType].tileChar);
  return fromCrate ? { target: fromCrate, sourceKey: null } : null;
}

export function computeBotInput(p, dt) {
  const input = { dx: 0, dy: 0, interact: false, interactJust: false, dashJust: false };
  if (Game.orders.length === 0) return input;

  const profile = BOT_DIFFICULTIES[App.botLevel] || BOT_DIFFICULTIES.mid;

  // Pausa natural de leitura/decisão após interações (varia conforme Estagiário / Pleno / Sênior)
  if (p.botPauseTimer > 0) {
    p.botPauseTimer -= dt;
    return input;
  }

  p.botThinkCd -= dt;

  // Detecta se travou por empurrão de outros devs e recalcula rota
  if (Math.hypot(p.x - p.botLastX, p.y - p.botLastY) < 1.2) {
    p.botStuckTimer += dt;
  } else {
    p.botStuckTimer = 0;
    p.botLastX = p.x;
    p.botLastY = p.y;
  }
  if (p.botStuckTimer > 0.75) {
    p.botTarget = null;
    p.botIntent = null;
    p.botPath = [];
    p.botThinkCd = 0;
    p.botStuckTimer = 0;
  }

  const activeRecipeIds = new Set(Game.orders.map(o => o.recipeId));

  // Mantém a rota de entrega ativa ou o reboot de Tela Azul sem oscilar no meio da tarefa
  const keepDeliveryTarget =
    p.botTarget &&
    p.botTarget.tileChar === 'D' &&
    p.holding &&
    p.holding.kind === 'deliveredFolder' &&
    activeRecipeIds.has(p.holding.recipeId);

  const keepBsodTarget =
    p.botTarget &&
    p.botIntent &&
    p.botIntent.kind === 'fixBsod' &&
    Boolean(Game.bsodPCs[p.botIntent.pcKey]);

  if ((!p.botTarget || p.botThinkCd <= 0) && !keepDeliveryTarget && !keepBsodTarget) {
    p.botThinkCd = profile.thinkCd + Math.random() * 0.25;
    let nextTarget = null;
    let nextIntent = null;

    // Bots Estagiário/Pleno levam alguns segundos para perceber pedidos recém-chegados (dando protagonismo ao humano)
    const visibleOrders =
      profile.orderReactDelay > 0
        ? Game.orders.filter(o => o.maxTime - o.timeLeft >= profile.orderReactDelay)
        : Game.orders;

    const { demand, covered, urgentOrders, partialAssignments } = buildRecipeDemandSnapshot(p, visibleOrders);

    // 1) Segurando Pasta Cheia pronta -> Entregar direto no Balcão D (ou lixo só se pedido já expirou)
    if (p.holding && p.holding.kind === 'deliveredFolder') {
      const wanted = activeRecipeIds.has(p.holding.recipeId);
      nextTarget = findReachableTarget(p, wanted ? 'D' : 'X');
      nextIntent = wanted ? { kind: 'deliverOrder', recipeId: p.holding.recipeId } : { kind: 'trash' };
    }
    // 2) Segurando Ingrediente -> Completar PC, iniciar pedido descoberto ou guardar em bancada para reuso!
    else if (p.holding && p.holding.kind === 'ing') {
      const ingType = p.holding.type;

      // 2a) PC incompleto do próprio time cujo plano precisa desse ingrediente (e não está em Tela Azul!)
      nextTarget = findReachableTarget(p, 'P', (gx, gy) => {
        const key = tileKey(gx, gy);
        if (Game.bsodPCs[key]) return false;
        const job = Game.tileItems[key];
        if (!job || job.kind !== 'pcJob' || job.ready) return false;
        if (isItemOwnedByOtherTeam(job, p.team)) return false;
        if (!canAddIngredientToPC(job, ingType)) return false;
        if (isIngredientInFlightForPC(p, key, ingType)) return false;

        const assignedRecipeId = partialAssignments.get(key);
        if (assignedRecipeId) {
          return getRecipeById(assignedRecipeId).reqs.includes(ingType);
        }
        // Permite evoluir uma receita compilando se o resultado atender um pedido descoberto
        const nextItems = [...job.items, ingType];
        return urgentOrders.some(o => {
          const r = getRecipeById(o.recipeId);
          return (covered[o.recipeId] || 0) < (demand[o.recipeId] || 0) && nextItems.every(it => r.reqs.includes(it));
        });
      });

      if (nextTarget) {
        nextIntent = { kind: 'deliverToPC', pcKey: tileKey(nextTarget.gx, nextTarget.gy), ingType };
      }

      // 2b) Se nenhum PC em andamento precisa, coloca em um PC vazio APENAS para pedidos descobertos e respeitando limite de 3 PCs no Versus
      if (!nextTarget) {
        const canClaimNewPC =
          Game.gameMode !== 'versus' || !p.team || countTeamPCs(Game.tileItems, p.team) < MAX_PCS_PER_TEAM;
        const uncoveredOrder =
          canClaimNewPC &&
          urgentOrders.find(
            o => (covered[o.recipeId] || 0) < (demand[o.recipeId] || 0) && getRecipeById(o.recipeId).reqs.includes(ingType)
          );
        if (uncoveredOrder) {
          nextTarget = findReachableTarget(p, 'P', (gx, gy) => {
            const key = tileKey(gx, gy);
            return !Game.bsodPCs[key] && !Game.tileItems[key] && !isReservedByOther(p, intent => intent.pcKey === key);
          });
          if (nextTarget) {
            nextIntent = {
              kind: 'deliverToPC',
              pcKey: tileKey(nextTarget.gx, nextTarget.gy),
              ingType,
              recipeId: uncoveredOrder.recipeId
            };
          }
        }
      }

      // 2c) Item ainda serve para algum pedido ativo, mas PCs ocupados ou demanda já coberta ->
      //     Reaproveita deixando em uma bancada livre (T) em vez de jogar fora!
      if (!nextTarget) {
        const usefulForAny = Game.orders.some(o => getRecipeById(o.recipeId).reqs.includes(ingType));
        if (usefulForAny) {
          const sameOnBenches = Object.entries(Game.tileItems).filter(([k, it]) => {
            const [gx, gy] = k.split(',').map(Number);
            return (
              tileAt(gx, gy) === 'T' &&
              it &&
              it.kind === 'ing' &&
              it.type === ingType &&
              !isItemOwnedByOtherTeam(it, p.team)
            );
          }).length;

          if (sameOnBenches < 2) {
            nextTarget = findReachableTarget(p, 'T', (gx, gy) => {
              const key = tileKey(gx, gy);
              return !Game.tileItems[key] && !isReservedByOther(p, intent => intent.benchKey === key);
            });
            if (nextTarget) {
              nextIntent = { kind: 'stashBench', benchKey: tileKey(nextTarget.gx, nextTarget.gy), ingType };
            }
          }

          // Se já tem reserva suficiente nas bancadas, pega café (se perfil permitir) ou aguarda sem jogar fora
          if (!nextTarget && profile.usesCoffee && p.coffeeTimer <= 0) {
            nextTarget = findReachableTarget(p, 'C');
            if (nextTarget) nextIntent = { kind: 'coffee' };
          }
        } else {
          // Nenhum pedido ativo usa esse ingrediente -> aí sim descarta em X
          nextTarget = findReachableTarget(p, 'X');
          if (nextTarget) nextIntent = { kind: 'trash' };
        }
      }
    }
    // 3) Mãos vazias -> Coordenar retirada de prontos, completar PCs ou iniciar pedidos descobertos
    else {
      // 3a) PRIORIDADE MÁXIMA: Pasta Cheia pronta DO PRÓPRIO TIME em PC (sem BSOD) ou Mesa
      nextTarget =
        findReachableTarget(p, 'P', (gx, gy) => {
          const key = tileKey(gx, gy);
          if (Game.bsodPCs[key]) return false;
          const job = Game.tileItems[key];
          if (!job || job.kind !== 'pcJob' || !job.ready || !activeRecipeIds.has(job.recipeId)) return false;
          if (isItemOwnedByOtherTeam(job, p.team)) return false;
          return !isReservedByOther(p, intent => intent.kind === 'pickupReady' && intent.tileKey === key);
        }) ||
        findReachableTarget(p, 'T', (gx, gy) => {
          const key = tileKey(gx, gy);
          const it = Game.tileItems[key];
          if (!it || it.kind !== 'deliveredFolder' || !activeRecipeIds.has(it.recipeId)) return false;
          if (isItemOwnedByOtherTeam(it, p.team)) return false;
          return !isReservedByOther(p, intent => intent.kind === 'pickupReady' && intent.tileKey === key);
        });

      if (nextTarget) {
        nextIntent = { kind: 'pickupReady', tileKey: tileKey(nextTarget.gx, nextTarget.gy) };
      }

      // 3a-bis) PC com Tela Azul (BSOD) vazio ou do próprio time -> bots Pleno e Sênior ajudam a dar reboot!
      if (!nextTarget && profile.fixesBsod && Object.keys(Game.bsodPCs).length > 0) {
        nextTarget = findReachableTarget(p, 'P', (gx, gy) => {
          const key = tileKey(gx, gy);
          if (!Game.bsodPCs[key]) return false;
          const onTile = Game.tileItems[key];
          if (onTile && isItemOwnedByOtherTeam(onTile, p.team)) return false;
          return !isReservedByOther(p, intent => intent.kind === 'fixBsod' && intent.pcKey === key);
        });
        if (nextTarget) {
          nextIntent = { kind: 'fixBsod', pcKey: tileKey(nextTarget.gx, nextTarget.gy) };
        }
      }

      // 3b) Completar PCs incompletos escolhendo um ingrediente faltante que NINGUÉM ainda está buscando/trazendo!
      if (!nextTarget) {
        for (const [pcKey, recipeId] of partialAssignments.entries()) {
          if (Game.bsodPCs[pcKey]) continue;
          const job = Game.tileItems[pcKey];
          if (!job || job.kind !== 'pcJob' || job.ready || job.recipeId) continue;
          const rec = getRecipeById(recipeId);
          const missing = rec.reqs.find(
            req => !job.items.includes(req) && !isIngredientInFlightForPC(p, pcKey, req)
          );
          if (missing) {
            const src = findIngredientSource(p, missing);
            if (src) {
              nextTarget = src.target;
              nextIntent = { kind: 'fetchForPC', pcKey, ingType: missing, sourceKey: src.sourceKey };
              break;
            }
          }
        }
      }

      // 3c) Se há PC livre (sem BSOD e respeitando limite de 3 PCs no Versus) e pedido ainda NÃO coberto
      if (!nextTarget) {
        const unavailablePCs = new Set([
          ...Object.keys(Game.tileItems).filter(k => {
            const [gx, gy] = k.split(',').map(Number);
            return tileAt(gx, gy) === 'P';
          }),
          ...Object.keys(Game.bsodPCs)
        ]).size;
        const startingCount = Game.players.filter(
          other =>
            other !== p &&
            other.isBot &&
            isSameTeam(other, p) &&
            other.botIntent &&
            other.botIntent.kind === 'startOrder'
        ).length;
        const teamPCCount =
          Game.gameMode === 'versus' && p.team ? countTeamPCs(Game.tileItems, p.team) : 0;
        const withinTeamLimit =
          Game.gameMode !== 'versus' || !p.team || teamPCCount + startingCount < MAX_PCS_PER_TEAM;

        if (unavailablePCs + startingCount < 6 && withinTeamLimit) {
          const uncoveredOrder = urgentOrders.find(
            o => (covered[o.recipeId] || 0) < (demand[o.recipeId] || 0)
          );
          if (uncoveredOrder) {
            const rec = getRecipeById(uncoveredOrder.recipeId);
            // Prefere começar por um ingrediente já disponível em bancada do próprio time (reuso!)
            const reusableIng = rec.reqs.find(req =>
              Object.entries(Game.tileItems).some(([k, it]) => {
                const [gx, gy] = k.split(',').map(Number);
                return (
                  tileAt(gx, gy) === 'T' &&
                  it &&
                  it.kind === 'ing' &&
                  it.type === req &&
                  !isItemOwnedByOtherTeam(it, p.team) &&
                  !isReservedByOther(p, intent => intent.sourceKey === k)
                );
              })
            );
            const chosenIng = reusableIng || rec.reqs[0];
            const src = findIngredientSource(p, chosenIng);
            if (src) {
              nextTarget = src.target;
              nextIntent = {
                kind: 'startOrder',
                recipeId: uncoveredOrder.recipeId,
                ingType: chosenIng,
                sourceKey: src.sourceKey
              };
            }
          }
        }
      }

      // 3d) Limpeza inteligente: se algum PC DO PRÓPRIO TIME ficou travado com pedido expirado/obsoleto, libera!
      if (!nextTarget && profile.cleansDeadPC) {
        nextTarget = findReachableTarget(p, 'P', (gx, gy) => {
          const key = tileKey(gx, gy);
          if (Game.bsodPCs[key]) return false;
          const item = Game.tileItems[key];
          if (!item || isItemOwnedByOtherTeam(item, p.team)) return false;
          if (isReservedByOther(p, intent => intent.kind === 'cleanPC' && intent.tileKey === key)) return false;
          if (item.kind === 'deliveredFolder') return !activeRecipeIds.has(item.recipeId);
          if (item.kind === 'pcJob') {
            if (item.ready) return !activeRecipeIds.has(item.recipeId);
            if (!item.recipeId) return !partialAssignments.has(key);
          }
          return false;
        });
        if (nextTarget) {
          nextIntent = { kind: 'cleanPC', tileKey: tileKey(nextTarget.gx, nextTarget.gy) };
        }
      }

      // 3e) Sem tarefas pendentes -> Sênior pega café para ficar em modo turbo!
      if (!nextTarget && profile.usesCoffee && p.coffeeTimer <= 0) {
        nextTarget = findReachableTarget(p, 'C');
        if (nextTarget) nextIntent = { kind: 'coffee' };
      }
    }

    p.botTarget = nextTarget;
    p.botIntent = nextIntent;
    p.botPath = nextTarget ? nextTarget.path || [] : [];
  }

  // Segue o caminho BFS passo a passo até encostar no alvo
  if (p.botTarget) {
    while (p.botPath.length > 0) {
      const wp = p.botPath[0];
      const wx = (wp.x + 0.5) * TILE;
      const wy = (wp.y + 0.5) * TILE;
      if (Math.hypot(wx - p.x, wy - p.y) < 5) {
        p.botPath.shift();
      } else {
        break;
      }
    }

    const destX = p.botPath.length > 0 ? (p.botPath[0].x + 0.5) * TILE : p.botTarget.standX;
    const destY = p.botPath.length > 0 ? (p.botPath[0].y + 0.5) * TILE : p.botTarget.standY;
    const dx = destX - p.x;
    const dy = destY - p.y;
    const dist = Math.hypot(dx, dy);

    // Direção cardinal exata do tile adjacente para o balcão/PC alvo
    const cardX = Math.sign(p.botTarget.gx - p.botTarget.wx);
    const cardY = Math.sign(p.botTarget.gy - p.botTarget.wy);

    if (p.botPath.length === 0 && dist <= 5) {
      p.dirX = cardX;
      p.dirY = cardY;
      const facing = getFacingTile(p);
      if (facing.gx === p.botTarget.gx && facing.gy === p.botTarget.gy) {
        // Se o objetivo for dar reboot em um PC com Tela Azul, segura ação até o reboot concluir
        if (p.botIntent && p.botIntent.kind === 'fixBsod') {
          const key = tileKey(facing.gx, facing.gy);
          if (Game.bsodPCs[key]) {
            input.interact = true;
            return input;
          }
          p.botTarget = null;
          p.botIntent = null;
          p.botPath = [];
          p.botThinkCd = 0.12;
          p.botPauseTimer = profile.pauseMin + Math.random() * (profile.pauseMax - profile.pauseMin);
          return input;
        }
        input.interactJust = true;
        p.botTarget = null;
        p.botIntent = null;
        p.botPath = [];
        p.botThinkCd = 0.12;
        p.botPauseTimer = profile.pauseMin + Math.random() * (profile.pauseMax - profile.pauseMin);
        return input;
      }
    }

    if (dist > 0.5) {
      input.dx = dx / dist;
      input.dy = dy / dist;
    }
  }

  return input;
}
