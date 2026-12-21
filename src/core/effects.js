import { BOSS_LINES } from '../config/constants.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { AudioEngine } from '../audio/audioEngine.js';

export function queueSfx(name) {
  if (AudioEngine[name]) AudioEngine[name]();
  if (App.mode === 'host') Game.sfxQueue.push(name);
}

export function spawnParticles(x, y, color, count = 8, speed = 45) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.8);
    Game.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 12,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
      color,
      size: 2 + Math.floor(Math.random() * 2.5)
    });
  }
}

export function addFloatingText(x, y, text, color = '#10e59b') {
  Game.floatingTexts.push({ x, y, text, color, life: 1.25 });
}

export function triggerBossSpeech(quality) {
  const pool = BOSS_LINES[quality] || BOSS_LINES.good;
  const line = pool[Math.floor(Math.random() * pool.length)];
  Game.boss.speech = line;
  Game.boss.speechTimer = 4.6;
  Game.boss.speechQuality = quality;
  Game.boss.mood = quality === 'expired' ? 'chill' : 'happy';
  Game.boss.moodTimer = 3.2;
}
