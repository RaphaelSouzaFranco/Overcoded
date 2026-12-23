import { TILE, MAX_PCS_PER_TEAM, TEAMS } from '../config/constants.js';
import { INGREDIENTS } from '../config/recipes.js';
import { SUPPLY_MAP } from '../config/map.js';
import { Game } from '../state/gameState.js';
import {
  makeIngredient,
  makeDeliveredFolder,
  makePCJob,
  getRecipeById,
  refreshPCJobRecipe,
  canAddIngredientToPC,
  addIngredientToPC,
  isItemOwnedByOtherTeam
} from '../core/items.js';
import { tileAt, tileKey, getFacingTile, countTeamPCs } from '../core/mapUtils.js';
import { queueSfx, spawnParticles, addFloatingText, triggerBossSpeech } from '../core/effects.js';
import { syncClientsFromOrders } from './orders.js';
import { updateHudDOM } from '../ui/hud.js';

export function handlePlayerInteract(p) {
  const { gx, gy } = getFacingTile(p);
  const t = tileAt(gx, gy);
  const key = tileKey(gx, gy);
  const onTile = Game.tileItems[key] || null;
  const tx = gx * TILE + TILE / 2;
  const ty = gy * TILE + TILE / 2;

  // 1) Máquina de Café (Turbo Velocidade!)
  if (t === 'C') {
    p.coffeeTimer = 6.5;
    queueSfx('coffee');
    spawnParticles(tx, ty, '#fbbf24', 10, 40);
    addFloatingText(p.x, p.y - 16, '☕ TURBO!', '#fbbf24');
    return;
  }

  // 2) Lixeira (rm -rf)
  if (t === 'X') {
    if (p.holding) {
      p.holding = null;
      addFloatingText(tx, ty - 8, 'rm -rf!', '#fb7185');
      queueSfx('drop');
      spawnParticles(tx, ty, '#94a3b8', 7, 35);
    }
    return;
  }

  // 3) Estações de Suprimentos (livres para todos; item assume a posse do time ao ser pego!)
  if (SUPPLY_MAP[t]) {
    const sType = SUPPLY_MAP[t];
    if (!p.holding) {
      p.holding = makeIngredient(sType, p.team || null);
      queueSfx('pickup');
      spawnParticles(tx, ty, INGREDIENTS[sType].color, 5, 25);
    } else if (p.holding.kind === 'ing' && p.holding.type !== sType) {
      // Troca rápida de ingrediente na caixa se clicar com outro na mão!
      p.holding = makeIngredient(sType, p.team || null);
      queueSfx('pickup');
      spawnParticles(tx, ty, INGREDIENTS[sType].color, 5, 25);
    }
    return;
  }

  // 4) Balcão de Entrega (Clientes)
  if (t === 'D') {
    if (p.holding && p.holding.kind === 'deliveredFolder') {
      if (isItemOwnedByOtherTeam(p.holding, p.team)) {
        queueSfx('error');
        addFloatingText(tx, ty - 10, 'Item do outro time!', '#fb7185');
        return;
      }
      const rId = p.holding.recipeId;
      let matchIdx = -1;
      let lowestTime = Infinity;
      Game.orders.forEach((o, idx) => {
        if (o.recipeId === rId && o.timeLeft < lowestTime) {
          lowestTime = o.timeLeft;
          matchIdx = idx;
        }
      });

      if (matchIdx !== -1) {
        const order = Game.orders.splice(matchIdx, 1)[0];
        const rec = getRecipeById(rId);
        const ratio = order.timeLeft / order.maxTime;
        const tierMult = 1 + (rec.tier - 1) * 0.35;
        const speedBonus = Math.round(ratio * 75 * tierMult);

        const isVersus = Game.gameMode === 'versus' && p.team && Game.teamStats[p.team];
        const activeCombo = isVersus ? Game.teamStats[p.team].combo : Game.combo;
        const comboBonus = Math.round((activeCombo - 1) * 20 * tierMult);
        const totalGain = rec.points + speedBonus + comboBonus;

        Game.score += totalGain;
        Game.tipsScore += speedBonus + comboBonus;
        Game.deliveredCount++;
        p.deliveries++;
        p.holding = null;

        if (isVersus) {
          const ts = Game.teamStats[p.team];
          ts.deliveries++;
          ts.score += totalGain;
          ts.combo = Math.min(5, ts.combo + 1);
          ts.maxCombo = Math.max(ts.maxCombo, ts.combo);
          if (Game.overtime) {
            Game.suddenDeathWinner = p.team;
          }
        } else {
          Game.combo = Math.min(5, Game.combo + 1);
          Game.maxCombo = Math.max(Game.maxCombo, Game.combo);
        }

        const quality = ratio >= 0.62 ? 'excellent' : ratio >= 0.28 ? 'good' : 'close';
        triggerBossSpeech(quality);
        queueSfx('deliver');
        const teamMeta = isVersus ? TEAMS[p.team] : null;
        spawnParticles(tx, ty, teamMeta ? teamMeta.color : '#10e59b', 18, 65);
        spawnParticles(tx, ty, '#facc15', 10, 50);
        addFloatingText(
          tx,
          ty - 12,
          teamMeta ? `+1 ${teamMeta.short}!` : `+${totalGain} pts!`,
          teamMeta ? teamMeta.color : '#10e59b'
        );

        syncClientsFromOrders(false);
        if (Game.orders.length === 0) Game.orderSpawnTimer = Math.min(Game.orderSpawnTimer, 1.0);
        updateHudDOM();
      } else {
        queueSfx('error');
        addFloatingText(tx, ty - 10, 'Sem pedido disso!', '#fbbf24');
      }
    } else if (p.holding) {
      queueSfx('error');
      addFloatingText(tx, ty - 10, 'Compile no PC antes!', '#fbbf24');
    }
    return;
  }

  // 5) PC de Desenvolvimento (Compila SOZINHO automaticamente — ou pede Reboot em Tela Azul!)
  if (t === 'P') {
    // Impede qualquer interação (inclusive reboot ou retirada) em PC ocupado pelo time adversário
    if (onTile && isItemOwnedByOtherTeam(onTile, p.team)) {
      queueSfx('error');
      addFloatingText(tx, ty - 12, 'PC do outro time!', '#fb7185');
      return;
    }

    // Se o PC está com Tela Azul (BSOD), clicar dá boost no reboot mesmo com item na mão!
    const bsod = Game.bsodPCs[key];
    if (bsod) {
      bsod.progress = Math.min(1, (bsod.progress || 0) + 0.34);
      queueSfx('type');
      spawnParticles(tx, ty - 4, '#38bdf8', 6, 30);
      if (bsod.progress >= 1) {
        delete Game.bsodPCs[key];
        queueSfx('compiled');
        spawnParticles(tx, ty, '#10e59b', 14, 48);
        addFloatingText(tx, ty - 14, '✅ REBOOT OK!', '#10e59b');
      } else {
        addFloatingText(tx, ty - 14, '🔧 Reboot...', '#38bdf8');
      }
      return;
    }

    // Caso A: Mãos vazias
    if (!p.holding) {
      if (!onTile) return;
      if (onTile.kind === 'pcJob') {
        if (onTile.ready && onTile.recipeId) {
          // Retira a Pasta Cheia pronta para entregar (mantendo a posse do time)!
          p.holding = makeDeliveredFolder(onTile.recipeId, onTile.team || p.team || null);
          delete Game.tileItems[key];
          p.codedCount++;
          queueSfx('pickup');
          spawnParticles(tx, ty, '#10e59b', 10, 40);
        } else if (onTile.recipeId && !onTile.ready) {
          // Pequeno boost opcional se clicar durante compilação automática
          onTile.progress = Math.min(0.99, onTile.progress + 0.16);
          queueSfx('type');
          spawnParticles(tx, ty - 4, '#10e59b', 4, 24);
          addFloatingText(tx, ty - 14, '⚡ +Rápido!', '#10e59b');
        } else if (onTile.items.length > 0) {
          // PC ainda sem receita fechada -> permite retirar último ingrediente colocado
          const popped = onTile.items.pop();
          p.holding = makeIngredient(popped, onTile.team || p.team || null);
          if (onTile.items.length === 0) {
            delete Game.tileItems[key];
          } else {
            refreshPCJobRecipe(onTile);
          }
          queueSfx('pickup');
        }
      } else {
        p.holding = onTile;
        delete Game.tileItems[key];
        queueSfx('pickup');
      }
      return;
    }

    // Caso B: Mãos com Ingrediente -> Colocar no PC!
    if (p.holding.kind === 'ing') {
      if (!onTile) {
        // No modo Versus, limita a até 3 PCs simultâneos por time (anti-bloqueio)
        if (Game.gameMode === 'versus' && p.team && countTeamPCs(Game.tileItems, p.team) >= MAX_PCS_PER_TEAM) {
          queueSfx('error');
          addFloatingText(tx, ty - 12, `Máx. ${MAX_PCS_PER_TEAM} PCs!`, '#fbbf24');
          return;
        }
        Game.tileItems[key] = makePCJob(p.holding.type, p.holding.team || p.team || null);
        p.holding = null;
        queueSfx('drop');
        spawnParticles(tx, ty, '#10e59b', 6, 28);
        return;
      }
      if (onTile.kind === 'pcJob') {
        if (canAddIngredientToPC(onTile, p.holding.type)) {
          addIngredientToPC(onTile, p.holding.type);
          p.holding = null;
          queueSfx(onTile.recipeId ? 'compiled' : 'drop');
          spawnParticles(tx, ty, '#10e59b', onTile.recipeId ? 10 : 6, 36);
          if (onTile.recipeId) {
            addFloatingText(tx, ty - 14, '💻 Compilando...', '#10e59b');
          }
        } else {
          queueSfx('error');
          addFloatingText(tx, ty - 12, 'Não combina!', '#fb7185');
        }
        return;
      }
    }

    // Caso C: Mãos com Pasta Cheia em PC vazio -> apoiar (respeitando limite de 3 PCs por time no Versus)
    if (p.holding.kind === 'deliveredFolder' && !onTile) {
      if (Game.gameMode === 'versus' && p.team && countTeamPCs(Game.tileItems, p.team) >= MAX_PCS_PER_TEAM) {
        queueSfx('error');
        addFloatingText(tx, ty - 12, `Máx. ${MAX_PCS_PER_TEAM} PCs!`, '#fbbf24');
        return;
      }
      Game.tileItems[key] = p.holding;
      p.holding = null;
      queueSfx('drop');
    }
    return;
  }

  // 6) Bancadas / Mesas livres (T) -> apoiar ou pegar (respeitando posse do time)
  if (t === 'T') {
    if (!p.holding && onTile) {
      if (isItemOwnedByOtherTeam(onTile, p.team)) {
        queueSfx('error');
        addFloatingText(tx, ty - 10, 'Item do outro time!', '#fb7185');
        return;
      }
      p.holding = onTile;
      delete Game.tileItems[key];
      queueSfx('pickup');
    } else if (p.holding && !onTile) {
      Game.tileItems[key] = p.holding;
      p.holding = null;
      queueSfx('drop');
    }
  }
}
