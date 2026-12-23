import { GRID_W, GRID_H, TILE, BOT_DIFFICULTIES } from '../config/constants.js';
import { LEVELS } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { getRecipeById, isItemOwnedByOtherTeam } from '../core/items.js';
import { tileAt, isWalkable, tileKey, getFacingTile } from '../core/mapUtils.js';
import { queueSfx, spawnParticles, addFloatingText, triggerBossSpeech } from '../core/effects.js';
import { computeBotInput } from '../ai/botController.js';
import { getLocalPlayerInput } from '../input/inputHandler.js';
import { spawnOrder, syncClientsFromOrders } from './orders.js';
import { handlePlayerInteract } from './interactions.js';
import { finishSprint } from './matchManager.js';
import { syncHostNetwork } from '../network/peerManager.js';
import { updateCountdownOverlay, updateHudDOM } from '../ui/hud.js';

const PLAYER_RADIUS = 7;

let guestInputAccum = 0;
let hudTimerAccum = 0;
let lastGuestSentDx = 0;
let lastGuestSentDy = 0;

function canStand(nx, ny) {
  const r = PLAYER_RADIUS;
  return (
    isWalkable(Math.floor((nx - r) / TILE), Math.floor((ny - r) / TILE)) &&
    isWalkable(Math.floor((nx + r) / TILE), Math.floor((ny - r) / TILE)) &&
    isWalkable(Math.floor((nx - r) / TILE), Math.floor((ny + r) / TILE)) &&
    isWalkable(Math.floor((nx + r) / TILE), Math.floor((ny + r) / TILE))
  );
}

// Move com sub-passos em velocidades altas (Dash + Café) para encostar suave sem atravessar ou travar
function movePlayerSafe(p, mx, my) {
  const maxStep = Math.max(Math.abs(mx), Math.abs(my));
  const steps = maxStep > 4 ? Math.ceil(maxStep / 4) : 1;
  const sx = mx / steps;
  const sy = my / steps;
  for (let s = 0; s < steps; s++) {
    if (sx !== 0 && canStand(p.x + sx, p.y)) p.x += sx;
    if (sy !== 0 && canStand(p.x, p.y + sy)) p.y += sy;
  }
}

// Garante matematicamente que nenhum player jamais fique preso dentro da margem de um tile sólido
function resolveWallOverlap(p) {
  if (canStand(p.x, p.y)) return;

  const r = PLAYER_RADIUS + 0.25;
  let gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(p.x / TILE)));
  let gy = Math.max(0, Math.min(GRID_H - 1, Math.floor(p.y / TILE)));

  // Se o centro caiu em tile não-caminhável, resgata para o tile caminhável mais próximo
  if (!isWalkable(gx, gy)) {
    let bestDist = Infinity;
    let bestGx = gx;
    let bestGy = gy;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (!isWalkable(nx, ny)) continue;
        const cx = (nx + 0.5) * TILE;
        const cy = (ny + 0.5) * TILE;
        const d = Math.hypot(cx - p.x, cy - p.y);
        if (d < bestDist) {
          bestDist = d;
          bestGx = nx;
          bestGy = ny;
        }
      }
    }
    p.x = (bestGx + 0.5) * TILE;
    p.y = (bestGy + 0.5) * TILE;
    return;
  }

  // Empurra apenas para fora das bordas sólidas adjacentes ao tile atual
  const minX = isWalkable(gx - 1, gy) ? -Infinity : gx * TILE + r;
  const maxX = isWalkable(gx + 1, gy) ? Infinity : (gx + 1) * TILE - r;
  const minY = isWalkable(gx, gy - 1) ? -Infinity : gy * TILE + r;
  const maxY = isWalkable(gx, gy + 1) ? Infinity : (gy + 1) * TILE - r;

  p.x = Math.max(minX, Math.min(maxX, p.x));
  p.y = Math.max(minY, Math.min(maxY, p.y));

  // Caso ainda toque uma quina diagonal sólida, puxa levemente para o centro do tile atual
  if (!canStand(p.x, p.y)) {
    const cx = (gx + 0.5) * TILE;
    const cy = (gy + 0.5) * TILE;
    for (let step = 1; step <= 6; step++) {
      const t = step / 6;
      const tx = p.x + (cx - p.x) * t;
      const ty = p.y + (cy - p.y) * t;
      if (canStand(tx, ty)) {
        p.x = tx;
        p.y = ty;
        return;
      }
    }
    p.x = cx;
    p.y = cy;
  }
}

function triggerRandomBSOD(lvl) {
  const candidates = [];
  for (let gy = 0; gy < GRID_H; gy++) {
    for (let gx = 0; gx < GRID_W; gx++) {
      if (tileAt(gx, gy) !== 'P') continue;
      const key = tileKey(gx, gy);
      if (Game.bsodPCs[key]) continue;
      candidates.push({ gx, gy, key });
    }
  }
  if (candidates.length === 0) return;

  // Prefere dar Tela Azul em PCs que não estão com Pasta Cheia já pronta
  const nonReady = candidates.filter(c => {
    const it = Game.tileItems[c.key];
    return !(it && it.kind === 'pcJob' && it.ready);
  });
  const pool = nonReady.length ? nonReady : candidates;
  const pick = pool[Math.floor(Math.random() * pool.length)];

  Game.bsodPCs[pick.key] = {
    progress: 0,
    fixTime: lvl.bsodFixTime || 1.6
  };
  queueSfx('bsod');
  spawnParticles(pick.gx * TILE + 16, pick.gy * TILE + 10, '#38bdf8', 14, 55);
  addFloatingText(pick.gx * TILE + 16, pick.gy * TILE - 4, '💙 TELA AZUL!', '#38bdf8');

  if (Game.boss.speechTimer <= 0.5) {
    Game.boss.speech = 'TELA AZUL NO PC! Dá um reboot aí! 💻';
    Game.boss.speechTimer = 4.2;
    Game.boss.speechQuality = 'expired';
    Game.boss.mood = 'chill';
    Game.boss.moodTimer = 3.0;
  }
}

export function stepSimulation(dt) {
  // Guest apenas envia inputs e interpola posições recebidas
  if (App.mode === 'guest') {
    const inp = getLocalPlayerInput(false);
    guestInputAccum += dt;
    const dirChanged = inp.dx !== lastGuestSentDx || inp.dy !== lastGuestSentDy;
    if (
      App.hostConn &&
      App.hostConn.open &&
      (guestInputAccum >= 0.05 || dirChanged || inp.interactJust || inp.dashJust)
    ) {
      guestInputAccum = 0;
      lastGuestSentDx = inp.dx;
      lastGuestSentDy = inp.dy;
      try {
        App.hostConn.send({
          type: 'input',
          dx: inp.dx,
          dy: inp.dy,
          interact: inp.interact,
          interactJust: inp.interactJust,
          dashJust: inp.dashJust
        });
      } catch (_) {}
    }
    Game.players.forEach(p => {
      p.renderX += (p.x - p.renderX) * Math.min(1, dt * 16);
      p.renderY += (p.y - p.renderY) * Math.min(1, dt * 16);
    });
    updateCountdownOverlay();
    return;
  }

  // Fase de Contagem Regressiva (3, 2, 1, CODAR!)
  if (App.phase === 'countdown') {
    const prevSec = Math.ceil(Game.countdown);
    Game.countdown -= dt;
    const curSec = Math.ceil(Game.countdown);
    if (curSec !== prevSec && curSec >= 1) queueSfx('countdown');
    if (Game.countdown <= 0) {
      App.phase = 'playing';
      AudioEngine.countdown(true);
    }
    updateCountdownOverlay();
    syncHostNetwork(dt);
    return;
  }

  if (App.phase !== 'playing') return;

  const lvl = LEVELS[Game.levelIdx];

  // 1) Relógio da Sprint (com Prorrogação / Morte Súbita em caso de empate no Versus!)
  if (!Game.overtime) {
    Game.timeLeft -= dt;
    if (Game.timeLeft <= 0) {
      Game.timeLeft = 0;
      if (Game.gameMode === 'versus') {
        const bDel = Game.teamStats.blue.deliveries;
        const rDel = Game.teamStats.red.deliveries;
        if (bDel === rDel) {
          Game.overtime = true;
          Game.boss.speech = 'EMPATE! MORTE SÚBITA — PRÓXIMA ENTREGA VENCE!';
          Game.boss.speechTimer = 5.5;
          Game.boss.speechQuality = 'expired';
          Game.boss.mood = 'chill';
          Game.boss.moodTimer = 4.0;
          queueSfx('countdown');
          addFloatingText(9 * TILE, 3 * TILE, 'MORTE SÚBITA!', '#fbbf24');
          if (Game.orders.length < 2) spawnOrder();
          updateHudDOM();
        } else {
          Game.winnerTeam = bDel > rDel ? 'blue' : 'red';
          finishSprint();
          return;
        }
      } else {
        finishSprint();
        return;
      }
    }
  } else if (Game.orders.length < 2) {
    // Na Morte Súbita garante sempre pedidos disponíveis para o desempate
    spawnOrder();
  }

  // 1b) Evento de Pico de Deploy no último minuto (Sprint 3)
  if (lvl.finalRushAt > 0 && !Game.rushTriggered && Game.timeLeft <= lvl.finalRushAt) {
    Game.rushTriggered = true;
    Game.boss.speech = 'SEXTA 17H! PICO DE DEPLOY! ⚡';
    Game.boss.speechTimer = 5.0;
    Game.boss.speechQuality = 'expired';
    Game.boss.mood = 'chill';
    Game.boss.moodTimer = 4.0;
    queueSfx('countdown');
    addFloatingText(9 * TILE, 3 * TILE, '🚨 PICO DE DEPLOY!', '#fb7185');
  }

  // 1c) Evento aleatório de Tela Azul (BSOD) em um PC do escritório
  if (lvl.bsodInterval > 0) {
    Game.bsodTimer -= dt;
    if (Game.bsodTimer <= 0) {
      const activeBsods = Object.keys(Game.bsodPCs).length;
      if (activeBsods < (lvl.maxBsod || 1)) {
        triggerRandomBSOD(lvl);
      }
      const rushFactor = Game.rushTriggered ? 0.8 : 1;
      Game.bsodTimer = lvl.bsodInterval * rushFactor * (0.85 + Math.random() * 0.3);
    }
  }

  // 2) Spawn de novos pedidos (escala suavemente com nº de devs e acelera no pico!)
  const playerScale = 1 / (1 + (Game.players.length - 1) * 0.14);
  const rushMult = Game.rushTriggered ? 0.75 : 1;
  Game.orderSpawnTimer -= dt;
  if (Game.orderSpawnTimer <= 0) {
    spawnOrder();
    Game.orderSpawnTimer = Math.max(3.0, lvl.baseSpawnInterval * playerScale * rushMult);
  }

  // 3) Paciência dos pedidos ativos e penalidade por timeout conforme a Sprint
  let ordersChanged = false;
  for (let i = Game.orders.length - 1; i >= 0; i--) {
    const o = Game.orders[i];
    o.timeLeft -= dt;
    if (o.timeLeft <= 0) {
      Game.orders.splice(i, 1);
      Game.missedCount++;
      Game.combo = 1;
      if (Game.gameMode === 'versus') {
        Game.teamStats.blue.combo = 1;
        Game.teamStats.red.combo = 1;
      }
      const penalty = Game.gameMode === 'versus' ? 0 : lvl.timeoutPenalty || 0;
      if (penalty > 0) {
        const deducted = Math.min(Game.score, penalty);
        Game.score -= deducted;
        Game.penaltyScore += deducted;
      }
      triggerBossSpeech('expired');
      queueSfx('expired');
      addFloatingText(
        3.5 * TILE,
        1.5 * TILE,
        penalty > 0 ? `-${penalty} pts! ⏰` : 'Timeout! 😅',
        penalty > 0 ? '#fb7185' : '#fbbf24'
      );
      ordersChanged = true;
      if (Game.orders.length === 0) Game.orderSpawnTimer = Math.min(Game.orderSpawnTimer, 1.2);
    }
  }

  syncClientsFromOrders(false);

  // 4) Timers do Chefe
  if (Game.boss.speechTimer > 0) Game.boss.speechTimer -= dt;
  if (Game.boss.moodTimer > 0) {
    Game.boss.moodTimer -= dt;
    if (Game.boss.moodTimer <= 0) Game.boss.mood = 'idle';
  }

  // Mapa O(1) de conexões online por playerId (evita alocar arrays a 60 FPS)
  const guestByPlayerId = new Map();
  App.guestConns.forEach(g => {
    guestByPlayerId.set(g.playerId, g);
  });

  // 5) Movimento e Ações dos Jogadores (até 10!)
  Game.players.forEach(p => {
    let inp;
    if (p.isBot) {
      inp = computeBotInput(p, dt);
    } else if (p.id === 'p1') {
      inp = getLocalPlayerInput(false);
    } else if (p.id === 'p2') {
      inp = getLocalPlayerInput(true);
    } else {
      // Jogador Online (Guest)
      const gEntry = guestByPlayerId.get(p.id);
      if (gEntry) {
        inp = { ...gEntry.input };
        gEntry.input.interactJust = false;
        gEntry.input.dashJust = false;
      } else {
        inp = { dx: 0, dy: 0, interact: false, interactJust: false, dashJust: false };
      }
    }

    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.dashTimer > 0) p.dashTimer -= dt;
    if (p.coffeeTimer > 0) p.coffeeTimer -= dt;

    if (inp.dashJust && p.dashCd <= 0) {
      p.dashTimer = 0.16;
      p.dashCd = 0.85;
      queueSfx('dash');
      spawnParticles(p.x, p.y + 8, '#e2e8f0', 6, 30);
    }

    const botProfile = p.isBot ? BOT_DIFFICULTIES[App.botLevel] || BOT_DIFFICULTIES.mid : null;
    const baseSpeed = 98 * (botProfile ? botProfile.speedMult : 1);
    const speed = baseSpeed * (p.coffeeTimer > 0 ? 1.38 : 1) * (p.dashTimer > 0 ? 2.35 : 1);
    const mx = inp.dx * speed * dt;
    const my = inp.dy * speed * dt;

    if (Math.hypot(inp.dx, inp.dy) > 0.1) {
      p.dirX = inp.dx;
      p.dirY = inp.dy;
      p.anim += dt * (p.coffeeTimer > 0 ? 14 : 10);
    }

    // Garante posição válida antes de tentar mover e desliza com segurança
    resolveWallOverlap(p);
    movePlayerSafe(p, mx, my);

    if (inp.interactJust) {
      handlePlayerInteract(p);
    } else if (inp.interact) {
      // Segurar ação de frente para um PC com Tela Azul faz o reboot contínuo (~1.4-1.8s)
      const { gx, gy } = getFacingTile(p);
      if (tileAt(gx, gy) === 'P') {
        const key = tileKey(gx, gy);
        const bsod = Game.bsodPCs[key];
        const onTile = Game.tileItems[key];
        if (bsod && !(onTile && isItemOwnedByOtherTeam(onTile, p.team))) {
          bsod.progress = Math.min(1, (bsod.progress || 0) + dt / (bsod.fixTime || 1.6));
          if (Math.random() < dt * 8) {
            queueSfx('type');
            spawnParticles(gx * TILE + 16, gy * TILE + 10, '#38bdf8', 2, 24);
          }
          if (bsod.progress >= 1) {
            delete Game.bsodPCs[key];
            queueSfx('compiled');
            spawnParticles(gx * TILE + 16, gy * TILE + 12, '#10e59b', 14, 48);
            addFloatingText(gx * TILE + 16, gy * TILE - 4, '✅ REBOOT OK!', '#10e59b');
          }
        }
      }
    }
    p.codingAt = null;
  });

  // Se alguém entregou durante a Morte Súbita, encerra imediatamente e declara o vencedor!
  if (Game.gameMode === 'versus' && Game.overtime && Game.suddenDeathWinner) {
    Game.winnerTeam = Game.suddenDeathWinner;
    finishSprint();
    return;
  }

  // Separação elástica suave entre Devs respeitando o raio completo da hitbox (nunca empurra para dentro da parede!)
  for (let i = 0; i < Game.players.length; i++) {
    for (let j = i + 1; j < Game.players.length; j++) {
      const a = Game.players[i];
      const b = Game.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = 12;
      if (dist > 0.01 && dist < minDist) {
        const push = Math.min(2.2, (minDist - dist) * 0.14);
        const nx = (dx / dist) * push;
        const ny = (dy / dist) * push;
        if (canStand(a.x - nx, a.y)) a.x -= nx;
        if (canStand(a.x, a.y - ny)) a.y -= ny;
        if (canStand(b.x + nx, b.y)) b.x += nx;
        if (canStand(b.x, b.y + ny)) b.y += ny;
      }
    }
  }

  // Rede de segurança final + sincronização da posição de renderização pós-separação
  Game.players.forEach(p => {
    resolveWallOverlap(p);
    p.renderX = p.x;
    p.renderY = p.y;
  });

  // 6) Compilação AUTOMÁTICA nos PCs (pausa se o PC estiver com Tela Azul!)
  Object.entries(Game.tileItems).forEach(([key, item]) => {
    if (Game.bsodPCs[key]) return;
    const [gx, gy] = key.split(',').map(Number);
    if (tileAt(gx, gy) === 'P' && item.kind === 'pcJob' && item.recipeId && !item.ready) {
      const rec = getRecipeById(item.recipeId);
      const compileDur = rec ? rec.compileTime : 2.5;
      item.progress = Math.min(1, (item.progress || 0) + dt / compileDur);
      if (Math.random() < dt * 4) {
        spawnParticles(gx * TILE + 16, gy * TILE + 8, '#10e59b', 1, 18);
      }
      if (item.progress >= 1) {
        item.progress = 1;
        item.ready = true;
        queueSfx('ready');
        spawnParticles(gx * TILE + 16, gy * TILE + 12, '#10e59b', 14, 50);
        addFloatingText(gx * TILE + 16, gy * TILE - 2, '📂 PRONTA!', '#10e59b');
      }
    }
  });

  // 7) Partículas e Textos Flutuantes
  for (let i = Game.particles.length - 1; i >= 0; i--) {
    const pt = Game.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 80 * dt;
    pt.life -= dt;
    if (pt.life <= 0) Game.particles.splice(i, 1);
  }
  for (let i = Game.floatingTexts.length - 1; i >= 0; i--) {
    const ft = Game.floatingTexts[i];
    ft.y -= 18 * dt;
    ft.life -= dt;
    if (ft.life <= 0) Game.floatingTexts.splice(i, 1);
  }

  // Atualiza HUD DOM periodicamente (5x/seg)
  hudTimerAccum += dt;
  if (hudTimerAccum >= 0.18 || ordersChanged) {
    hudTimerAccum = 0;
    updateHudDOM();
  }

  // Sincroniza estado com Guests online (~20Hz)
  syncHostNetwork(dt);
}
