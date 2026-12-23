import { MAX_PLAYERS, DEV_STYLES, TEAMS } from '../config/constants.js';
import { INGREDIENTS, RECIPES, getScaledGoals } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { buildRoster } from '../game/roster.js';

export function renderRosterGrid() {
  const grid = document.getElementById('rosterGrid');
  document.getElementById('rosterCount').textContent = App.roster.length;

  let html = '';
  const canEditBots = App.mode !== 'guest';
  const isVersus = App.gameMode === 'versus';
  for (let i = 0; i < MAX_PLAYERS; i++) {
    const p = App.roster[i];
    if (p) {
      const st = DEV_STYLES[p.style % DEV_STYLES.length];
      const teamMeta = isVersus && p.team ? TEAMS[p.team] : null;
      const cardColor = teamMeta ? teamMeta.color : st.shirt;
      const showArrows = canEditBots && p.isBot && Number.isInteger(p.botSlot);
      const avatarBox = `
        <div class="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center font-arcade text-xs text-slate-950 font-bold shadow" style="background:${cardColor}">
          ${p.isBot ? '🤖' : '👨‍💻'}
        </div>`;
      const headerRow = showArrows
        ? `
          <div class="flex items-center justify-center gap-1.5 w-full">
            <button type="button" data-bot-slot="${p.botSlot}" data-bot-dir="-1" title="Bot anterior"
              class="bot-cycle-btn w-5 h-6 shrink-0 rounded bg-slate-800 hover:bg-emerald-400 hover:text-slate-950 text-emerald-300 border border-emerald-500/40 text-[10px] flex items-center justify-center cursor-pointer transition-colors">◀</button>
            ${avatarBox}
            <button type="button" data-bot-slot="${p.botSlot}" data-bot-dir="1" title="Próximo bot"
              class="bot-cycle-btn w-5 h-6 shrink-0 rounded bg-slate-800 hover:bg-emerald-400 hover:text-slate-950 text-emerald-300 border border-emerald-500/40 text-[10px] flex items-center justify-center cursor-pointer transition-colors">▶</button>
          </div>`
        : avatarBox;

      const canSwitchTeam = isVersus && (App.mode !== 'guest' || p.id === App.myPlayerId);
      const teamButtonHtml = teamMeta
        ? canSwitchTeam
          ? `<button type="button" data-team-player="${p.id}" title="Clique para trocar de time"
              class="team-toggle-btn text-[8px] font-arcade px-2 py-0.5 rounded font-bold cursor-pointer border transition-transform hover:scale-105"
              style="background:${teamMeta.bg}; color:${teamMeta.color}; border-color:${teamMeta.color}">${teamMeta.short} ⇄</button>`
          : `<span class="text-[8px] font-arcade px-2 py-0.5 rounded font-bold border"
              style="background:${teamMeta.bg}; color:${teamMeta.color}; border-color:${teamMeta.color}">${teamMeta.short}</span>`
        : `<span class="text-[8px] font-arcade px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300">${p.tag || (p.isBot ? 'BOT' : 'DEV')}</span>`;

      html += `
        <div class="bg-slate-900/95 border-2 rounded-xl p-2 flex flex-col items-center justify-between gap-1.5 min-h-[96px]" style="border-color:${cardColor}">
          ${headerRow}
          <div class="font-arcade text-[10px] leading-tight text-white text-center w-full break-words">${p.name}</div>
          ${teamButtonHtml}
        </div>`;
    } else {
      html += `
        <div class="bg-slate-950/40 border-2 border-dashed border-slate-700/70 rounded-xl p-2 flex flex-col items-center justify-center min-h-[96px] text-slate-600">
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
  const metaEl = document.getElementById('selectedSprintMeta');
  if (App.gameMode === 'versus') {
    const blue = App.roster.filter(p => p.team === 'blue').length;
    const red = App.roster.filter(p => p.team === 'red').length;
    metaEl.textContent = `Azul: ${blue} vs Vermelho: ${red} (clique no time p/ trocar)`;
  } else {
    const g = getScaledGoals(App.selectedLevel, App.roster.length || 1);
    metaEl.textContent = `Metas: ${g[0]} / ${g[1]} / ${g[2]} pts`;
  }
}

export function updateGameModeButtons() {
  const btnCoop = document.getElementById('btnModeCoop');
  const btnVersus = document.getElementById('btnModeVersus');
  const isVersus = App.gameMode === 'versus';
  if (btnCoop) {
    btnCoop.classList.toggle('btn-emerald', !isVersus);
    btnCoop.classList.toggle('btn-slate', isVersus);
  }
  if (btnVersus) {
    btnVersus.classList.toggle('btn-emerald', isVersus);
    btnVersus.classList.toggle('btn-slate', !isVersus);
  }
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
