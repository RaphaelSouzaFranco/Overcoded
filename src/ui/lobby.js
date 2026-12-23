import { MAX_PLAYERS, DEV_STYLES } from '../config/constants.js';
import { INGREDIENTS, RECIPES, getScaledGoals } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { buildRoster } from '../game/roster.js';

export function renderRosterGrid() {
  const grid = document.getElementById('rosterGrid');
  document.getElementById('rosterCount').textContent = App.roster.length;

  let html = '';
  const canEditBots = App.mode !== 'guest';
  for (let i = 0; i < MAX_PLAYERS; i++) {
    const p = App.roster[i];
    if (p) {
      const st = DEV_STYLES[p.style % DEV_STYLES.length];
      const showArrows = canEditBots && p.isBot && Number.isInteger(p.botSlot);
      const nameRow = showArrows
        ? `
          <div class="flex items-center justify-between gap-1 w-full">
            <button type="button" data-bot-slot="${p.botSlot}" data-bot-dir="-1" title="Bot anterior"
              class="bot-cycle-btn w-4 h-5 shrink-0 rounded bg-slate-800 hover:bg-emerald-400 hover:text-slate-950 text-emerald-300 border border-emerald-500/40 text-[9px] flex items-center justify-center cursor-pointer transition-colors">◀</button>
            <div class="font-arcade text-[10px] text-white truncate flex-1 min-w-0 text-center" title="${p.name}">${p.name}</div>
            <button type="button" data-bot-slot="${p.botSlot}" data-bot-dir="1" title="Próximo bot"
              class="bot-cycle-btn w-4 h-5 shrink-0 rounded bg-slate-800 hover:bg-emerald-400 hover:text-slate-950 text-emerald-300 border border-emerald-500/40 text-[9px] flex items-center justify-center cursor-pointer transition-colors">▶</button>
          </div>`
        : `<div class="font-arcade text-[10px] text-white truncate max-w-full" title="${p.name}">${p.name}</div>`;

      html += `
        <div class="bg-slate-900/95 border-2 rounded-xl p-2 flex flex-col items-center gap-1" style="border-color:${st.shirt}">
          <div class="w-8 h-8 rounded-lg flex items-center justify-center font-arcade text-xs text-slate-950 font-bold shadow" style="background:${st.shirt}">
            ${p.isBot ? '🤖' : '👨‍💻'}
          </div>
          ${nameRow}
          <span class="text-[8px] font-arcade px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300">${p.tag || (p.isBot ? 'BOT' : 'DEV')}</span>
        </div>`;
    } else {
      html += `
        <div class="bg-slate-950/40 border-2 border-dashed border-slate-700/70 rounded-xl p-2 flex flex-col items-center justify-center min-h-[82px] text-slate-600">
          <span class="text-xs font-arcade">SLOT ${i + 1}</span>
          <span class="text-[9px]">Livre</span>
        </div>`;
    }
  }
  grid.innerHTML = html;
  updateLevelButtons();
}

export function refreshLobbyRoster() {
  if (App.mode !== 'guest') {
    App.roster = buildRoster();
  }
  renderRosterGrid();
}

export function updateLevelButtons() {
  document.querySelectorAll('.level-btn').forEach(btn => {
    const idx = Number(btn.dataset.level);
    btn.classList.toggle('btn-emerald', idx === App.selectedLevel);
    btn.classList.toggle('btn-slate', idx !== App.selectedLevel);
  });
  const g = getScaledGoals(App.selectedLevel, App.roster.length || 1);
  document.getElementById('selectedSprintMeta').textContent = `Metas: ${g[0]} / ${g[1]} / ${g[2]} pts`;
}

export function updateBotLevelButtons() {
  document.querySelectorAll('.bot-level-btn').forEach(btn => {
    const active = btn.dataset.botLevel === App.botLevel;
    btn.classList.toggle('btn-emerald', active);
    btn.classList.toggle('btn-slate', !active);
  });
}

export function populateRecipesModal() {
  const grid = document.getElementById('recipesCatalogGrid');
  grid.innerHTML = RECIPES.map(r => {
    const itemsHtml = r.reqs
      .map(type => {
        const info = INGREDIENTS[type];
        return `
          <div class="flex items-center gap-1 px-2 py-1 rounded-lg text-xs bg-slate-800 border border-slate-600 text-white font-semibold">
            <span class="text-sm">${info.emoji}</span>
            <span>${info.name}</span>
          </div>`;
      })
      .join('<span class="text-slate-500 font-bold">+</span>');

    return `
      <div class="bg-slate-900/90 border-2 border-slate-700 rounded-xl p-3 flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <span class="font-arcade text-sm" style="color:${r.color}">📂 ${r.name}</span>
          <span class="font-pixel text-[10px] text-emerald-300">+${r.points} pts</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${itemsHtml}
          <span class="text-emerald-400 font-bold">→ 💻 PC</span>
        </div>
      </div>`;
  }).join('');
}
