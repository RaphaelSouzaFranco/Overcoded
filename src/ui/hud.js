import { INGREDIENTS } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { getRecipeById } from '../core/items.js';

export function updateCountdownOverlay() {
  const ov = document.getElementById('countdownOverlay');
  const txt = document.getElementById('countdownText');
  if (App.phase === 'countdown') {
    ov.classList.remove('hidden');
    const c = Math.ceil(Game.countdown);
    txt.textContent = c > 0 ? String(c) : 'CODAR!';
  } else {
    ov.classList.add('hidden');
  }
}

export function updatePauseOverlay() {
  const ov = document.getElementById('pauseOverlay');
  const btnPause = document.getElementById('btnPauseGame');
  const btnResume = document.getElementById('btnResumeGame');
  const subtext = document.getElementById('pauseSubtext');
  const paused = App.phase === 'paused';

  if (ov) ov.classList.toggle('hidden', !paused);
  if (btnPause) {
    btnPause.textContent = paused ? 'Retomar' : 'Pausar';
    btnPause.classList.toggle('btn-emerald', paused);
    btnPause.classList.toggle('btn-slate', !paused);
  }
  if (btnResume) {
    btnResume.classList.toggle('hidden', App.mode === 'guest');
  }
  if (subtext && paused) {
    subtext.innerHTML =
      App.mode === 'guest'
        ? 'Aguardando o Host retomar a Sprint...'
        : 'Pressione <kbd class="px-1.5 py-0.5 bg-slate-800 rounded font-arcade text-emerald-200">P</kbd> ou <kbd class="px-1.5 py-0.5 bg-slate-800 rounded font-arcade text-emerald-200">ESC</kbd> para continuar.';
  }
}

export function updateHudDOM() {
  const isVersus = Game.gameMode === 'versus';
  const coopBox = document.getElementById('hudCoopStats');
  const versusBox = document.getElementById('hudVersusStats');
  if (coopBox) coopBox.classList.toggle('hidden', isVersus);
  if (versusBox) versusBox.classList.toggle('hidden', !isVersus);

  const secs = Math.max(0, Math.ceil(Game.timeLeft));
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  const timeText = `${m}:${s}`;

  if (isVersus) {
    const blueDel = document.getElementById('hudBlueDeliveries');
    const redDel = document.getElementById('hudRedDeliveries');
    const vTimer = document.getElementById('hudVersusTimer');
    const vLabel = document.getElementById('hudVersusTimerLabel');
    if (blueDel) blueDel.textContent = Game.teamStats.blue.deliveries;
    if (redDel) redDel.textContent = Game.teamStats.red.deliveries;
    if (vLabel) {
      vLabel.textContent = Game.overtime ? 'MORTE SÚBITA' : 'TEMPO';
      vLabel.className = `text-[9px] font-arcade ${Game.overtime ? 'text-amber-300 animate-pulse' : 'text-emerald-300'}`;
    }
    if (vTimer) {
      vTimer.textContent = Game.overtime ? 'PRORR.' : timeText;
      vTimer.className = `font-pixel text-sm sm:text-base ${
        Game.overtime ? 'text-amber-300 animate-pulse' : secs <= 20 ? 'text-rose-400 animate-pulse' : 'text-white'
      }`;
    }
  } else {
    document.getElementById('hudScore').textContent = Game.score;
    document.getElementById('hudCombo').textContent = 'x' + Game.combo;

    const timerEl = document.getElementById('hudTimer');
    timerEl.textContent = timeText;
    timerEl.className = `font-pixel text-sm sm:text-base ${secs <= 20 ? 'text-rose-400 animate-pulse' : 'text-emerald-300'}`;
  }

  // Reconciliação inteligente dos Cards de Pedidos (ZERO FLICKER!)
  const bar = document.getElementById('ordersBar');
  const emptyId = 'ordersEmptyPlaceholder';

  if (Game.orders.length === 0) {
    if (!document.getElementById(emptyId)) {
      bar.innerHTML = `<div id="${emptyId}" class="text-xs font-arcade text-emerald-200/70 px-3 py-2 bg-slate-900/60 rounded-lg border border-emerald-500/20">⏳ Aguardando próximo cliente...</div>`;
    }
    return;
  }

  const emptyEl = document.getElementById(emptyId);
  if (emptyEl) emptyEl.remove();

  const activeIds = new Set(Game.orders.map(o => String(o.id)));

  // Remove apenas cards de pedidos que já foram entregues ou expiraram
  Array.from(bar.children).forEach(child => {
    if (!activeIds.has(child.dataset.orderId)) {
      child.remove();
    }
  });

  // Atualiza barra de tempo dos existentes e cria DOM apenas para pedidos NOVOS
  Game.orders.forEach(o => {
    const oid = String(o.id);
    const pct = Math.max(0, Math.min(100, Math.round((o.timeLeft / o.maxTime) * 100)));
    const barColor = pct > 55 ? '#10b981' : pct > 26 ? '#f59e0b' : '#ef4444';

    let card = bar.querySelector(`[data-order-id="${oid}"]`);
    if (!card) {
      const rec = getRecipeById(o.recipeId);
      const reqBadges = rec.reqs
        .map(type => {
          const info = INGREDIENTS[type];
          return `
            <div class="flex flex-col items-center px-1.5 py-0.5 rounded bg-white border border-slate-300 shadow-sm min-w-[34px]" title="${info.name}">
              <span class="text-sm leading-none">${info.emoji}</span>
              <span class="text-[8px] font-bold text-slate-700 leading-tight mt-0.5">${info.short}</span>
            </div>`;
        })
        .join('');

      card = document.createElement('div');
      card.dataset.orderId = oid;
      card.className = 'order-ticket px-2.5 py-1.5 min-w-[148px] sm:min-w-[168px] shrink-0 flex flex-col gap-1';
      card.innerHTML = `
        <div class="flex items-center justify-between gap-1">
          <span class="font-arcade text-[10px] font-bold truncate" style="color:#0f172a">📂 ${rec.short}</span>
          <span class="text-[9px] font-bold px-1 rounded bg-slate-900 text-emerald-300">+${rec.points}</span>
        </div>
        <div class="w-full h-2 bg-slate-300 rounded-full overflow-hidden border border-slate-900">
          <div class="order-bar-fill" style="width:${pct}%; background:${barColor}; height:100%; transition:width 0.18s linear;"></div>
        </div>
        <div class="flex items-center gap-1 justify-center">
          ${reqBadges}
        </div>`;
      bar.appendChild(card);
    } else {
      const fill = card.querySelector('.order-bar-fill');
      if (fill) {
        fill.style.width = `${pct}%`;
        fill.style.background = barColor;
      }
    }
  });
}
