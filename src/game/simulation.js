import { TILE } from '../config/constants.js';
import { LEVELS } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { getRecipeById } from '../core/items.js';
import { tileAt, isWalkable } from '../core/mapUtils.js';
import { queueSfx, spawnParticles, addFloatingText, triggerBossSpeech } from '../core/effects.js';
import { computeBotInput } from '../ai/botController.js';
import { getLocalPlayerInput } from '../input/inputHandler.js';
import { spawnOrder, syncClientsFromOrders } from './orders.js';
import { handlePlayerInteract } from './interactions.js';
import { finishSprint } from './matchManager.js';
import { syncHostNetwork } from '../network/peerManager.js';
import { updateCountdownOverlay, updateHudDOM } from '../ui/hud.js';

let guestInputAccum = 0;
let hudTimerAccum = 0;

export function stepSimulation(dt) {
  // Guest apenas envia inputs e interpola posições recebidas
  if (App.mode === 'guest') {
    const inp = getLocalPlayerInput(false);
    guestInputAccum += dt;
    if (App.hostConn && App.hostConn.open && (guestInputAccum >= 0.04 || inp.interactJust || inp.dashJust)) {
      guestInputAccum = 0;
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

  // 1) Relógio da Sprint
  Game.timeLeft -= dt;
  if (Game.timeLeft <= 0) {
    Game.timeLeft = 0;
    finishSprint();
    return;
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
      const penalty = lvl.timeoutPenalty || 0;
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
      const gEntry = Array.from(App.guestConns.values()).find(g => g.playerId === p.id);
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

    const baseSpeed = 98;
    const speed = baseSpeed * (p.coffeeTimer > 0 ? 1.38 : 1) * (p.dashTimer > 0 ? 2.35 : 1);
    const mx = inp.dx * speed * dt;
    const my = inp.dy * speed * dt;

    if (Math.hypot(inp.dx, inp.dy) > 0.1) {
      p.dirX = inp.dx;
      p.dirY = inp.dy;
      p.anim += dt * (p.coffeeTimer > 0 ? 14 : 10);
    }

    // Colisão suave com o grid (permite deslizar nas paredes!)
    const r = 7;
    const canStand = (nx, ny) => {
      return (
        isWalkable(Math.floor((nx - r) / TILE), Math.floor((ny - r) / TILE)) &&
        isWalkable(Math.floor((nx + r) / TILE), Math.floor((ny - r) / TILE)) &&
        isWalkable(Math.floor((nx - r) / TILE), Math.floor((ny + r) / TILE)) &&
        isWalkable(Math.floor((nx + r) / TILE), Math.floor((ny + r) / TILE))
      );
    };

    if (canStand(p.x + mx, p.y)) p.x += mx;
    if (canStand(p.x, p.y + my)) p.y += my;

    p.renderX = p.x;
    p.renderY = p.y;

    if (inp.interactJust) {
      handlePlayerInteract(p);
    }
    p.codingAt = null;
  });

  // Separação elástica suave entre Devs (para 10 devs nunca travarem em corredores!)
  for (let i = 0; i < Game.players.length; i++) {
    for (let j = i + 1; j < Game.players.length; j++) {
      const a = Game.players[i];
      const b = Game.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = 12;
      if (dist > 0.01 && dist < minDist) {
        const push = (minDist - dist) * 0.14;
        const nx = (dx / dist) * push;
        const ny = (dy / dist) * push;
        if (isWalkable(Math.floor((a.x - nx) / TILE), Math.floor((a.y - ny) / TILE))) {
          a.x -= nx;
          a.y -= ny;
        }
        if (isWalkable(Math.floor((b.x + nx) / TILE), Math.floor((b.y + ny) / TILE))) {
          b.x += nx;
          b.y += ny;
        }
      }
    }
  }

  // 6) Compilação AUTOMÁTICA nos PCs (colocou a receita, compila sozinho!)
  Object.entries(Game.tileItems).forEach(([key, item]) => {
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
