import { DEV_STYLES, BOSS_VERDICTS } from '../config/constants.js';
import { LEVELS, getScaledGoals } from '../config/recipes.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { createSmarthisTrophySVG } from '../assets/trophySvg.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { resizeCanvas } from '../rendering/canvasContext.js';
import { broadcastGamePacket } from '../network/peerManager.js';
import { refreshLobbyRoster } from './lobby.js';
import { updatePauseOverlay } from './hud.js';

export function enterGameScreen() {
  document.getElementById('lobbyScreen').classList.add('hidden');
  document.getElementById('resultsScreen').classList.add('hidden');
  document.getElementById('gameScreen').classList.remove('hidden');
  document.getElementById('touchControls').classList.toggle('hidden', !App.touchOn);
  updatePauseOverlay();
  resizeCanvas();
}

export function returnToLobby(fromNetwork = false) {
  if (App.mode === 'host' && !fromNetwork) {
    broadcastGamePacket({ type: 'lobbyReturn' });
  }
  App.phase = 'lobby';
  AudioEngine.stopBGM();
  updatePauseOverlay();
  document.getElementById('gameScreen').classList.add('hidden');
  document.getElementById('resultsScreen').classList.add('hidden');
  document.getElementById('lobbyScreen').classList.remove('hidden');
  refreshLobbyRoster();
}

export function showResultsScreen() {
  const lvl = LEVELS[Game.levelIdx];
  const isVersus = Game.gameMode === 'versus';
  document.getElementById('resultsScreen').classList.remove('hidden');
  document.getElementById('resultsSprintLabel').textContent = `${lvl.name} — FINALIZADA!`;

  const mainHeading = document.getElementById('resultsMainHeading');
  const coopSec = document.getElementById('resultsCoopSection');
  const versusSec = document.getElementById('resultsVersusSection');
  if (coopSec) coopSec.classList.toggle('hidden', isVersus);
  if (versusSec) versusSec.classList.toggle('hidden', !isVersus);

  if (isVersus) {
    if (mainHeading) mainHeading.textContent = 'PLACAR VERSUS';
    const b = Game.teamStats.blue;
    const r = Game.teamStats.red;
    const winner = Game.winnerTeam || (b.deliveries > r.deliveries ? 'blue' : r.deliveries > b.deliveries ? 'red' : 'draw');

    const banner = document.getElementById('versusWinnerBanner');
    const title = document.getElementById('versusWinnerTitle');
    const otBadge = document.getElementById('versusOvertimeBadge');
    if (otBadge) otBadge.classList.toggle('hidden', !Game.overtime || winner === 'draw');

    if (winner === 'blue') {
      if (title) title.textContent = 'TIME AZUL VENCEU!';
      if (banner) banner.className = 'w-full max-w-lg rounded-2xl border-4 border-sky-400 px-5 py-4 text-center shadow-xl bg-sky-950/80';
      AudioEngine.trophy(2);
    } else if (winner === 'red') {
      if (title) title.textContent = 'TIME VERMELHO VENCEU!';
      if (banner) banner.className = 'w-full max-w-lg rounded-2xl border-4 border-rose-400 px-5 py-4 text-center shadow-xl bg-rose-950/80';
      AudioEngine.trophy(2);
    } else {
      if (title) title.textContent = 'EMPATE!';
      if (banner) banner.className = 'w-full max-w-lg rounded-2xl border-4 border-amber-400 px-5 py-4 text-center shadow-xl bg-slate-900/90';
    }

    document.getElementById('resBlueDeliveries').textContent = b.deliveries;
    document.getElementById('resBlueDeliveriesText').textContent = b.deliveries;
    document.getElementById('resBlueScore').textContent = `${b.score} pts`;
    document.getElementById('resBlueCombo').textContent = `x${b.maxCombo || 1}`;

    document.getElementById('resRedDeliveries').textContent = r.deliveries;
    document.getElementById('resRedDeliveriesText').textContent = r.deliveries;
    document.getElementById('resRedScore').textContent = `${r.score} pts`;
    document.getElementById('resRedCombo').textContent = `x${r.maxCombo || 1}`;

    const renderTeamMembers = teamId =>
      Game.players
        .filter(p => p.team === teamId)
        .sort((a, bPl) => bPl.deliveries - a.deliveries)
        .map(
          p => `
          <div class="flex items-center justify-between text-slate-200">
            <span class="font-arcade truncate">${p.name}</span>
            <span class="text-slate-400 shrink-0">${p.deliveries} ent. / ${p.codedCount} PC</span>
          </div>`
        )
        .join('');

    document.getElementById('resBlueRoster').innerHTML = renderTeamMembers('blue');
    document.getElementById('resRedRoster').innerHTML = renderTeamMembers('red');
  } else {
    if (mainHeading) mainHeading.textContent = 'METAS DA SPRINT';
    document.getElementById('resDelivered').textContent = Game.deliveredCount;
    document.getElementById('resTips').textContent = `+${Game.tipsScore}`;
    document.getElementById('resMissed').textContent =
      Game.penaltyScore > 0 ? `${Game.missedCount} (-${Game.penaltyScore} pts)` : String(Game.missedCount);
    document.getElementById('resTotalScore').textContent = Game.score;

    // Metas escaladas pelo tamanho do squad e Troféus Smarthis
    const scaledGoals = getScaledGoals(Game.levelIdx, Game.players.length || 1);
    let earnedCount = 0;
    scaledGoals.forEach((g, idx) => {
      document.getElementById(`goalScore${idx}`).textContent = g;
      const slot = document.getElementById(`trophySlot${idx}`);
      slot.className = `${idx === 1 ? 'w-28 h-40 sm:w-36 sm:h-52' : 'w-24 h-36 sm:w-32 sm:h-48'} trophy-locked`;
      slot.innerHTML = createSmarthisTrophySVG(false);

      if (Game.score >= g) {
        earnedCount++;
        setTimeout(() => {
          slot.innerHTML = createSmarthisTrophySVG(true);
          slot.className = `${idx === 1 ? 'w-28 h-40 sm:w-36 sm:h-52' : 'w-24 h-36 sm:w-32 sm:h-48'} trophy-unlocked`;
          AudioEngine.trophy(idx);
        }, 420 + idx * 520);
      }
    });

    document.getElementById('resultsBossQuote').textContent = BOSS_VERDICTS[earnedCount];

    // Destaques dos Devs
    const topDevs = [...Game.players]
      .sort((a, b) => b.deliveries * 2 + b.codedCount - (a.deliveries * 2 + a.codedCount))
      .slice(0, 5);
    document.getElementById('resMvpList').innerHTML = topDevs
      .map((p, idx) => {
        const st = DEV_STYLES[p.style % DEV_STYLES.length];
        return `
          <div class="flex items-center gap-1.5 bg-slate-900/90 border border-emerald-500/30 rounded-lg px-2.5 py-1 text-xs">
            <span class="w-2.5 h-2.5 rounded-full" style="background:${st.shirt}"></span>
            <span class="font-arcade text-white">${idx === 0 ? '👑 ' : ''}${p.name}</span>
            <span class="text-emerald-300 text-[10px]">📂${p.deliveries} 💻${p.codedCount}</span>
          </div>`;
      })
      .join('');
  }

  // Botão Próxima Sprint visível apenas para Host/Local se houver próximo nível
  const nextBtn = document.getElementById('btnNextSprint');
  if (App.mode === 'guest' || Game.levelIdx >= LEVELS.length - 1) {
    nextBtn.classList.add('hidden');
  } else {
    nextBtn.classList.remove('hidden');
  }
  document.getElementById('btnReplaySprint').classList.toggle('hidden', App.mode === 'guest');
}
