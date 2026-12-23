// Sintetizador de Áudio 32-Bit (Web Audio API)
const bassLine = [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 196.0, 174.6];
const leadLine = [523.2, 0, 659.2, 587.3, 659.2, 784.0, 0, 659.2, 587.3, 0, 523.2, 440.0, 493.8, 587.3, 523.2, 0];

let ctx = null;
let sfxEnabled = true;
let bgmEnabled = true;
let bgmTimer = null;
let bgmStep = 0;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, dur, type = 'square', vol = 0.08, delay = 0, slideTo = null) {
  if (!sfxEnabled) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function stopBGM() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function startBGM() {
  stopBGM();
  if (!bgmEnabled) return;
  ensureCtx();
  bgmStep = 0;
  bgmTimer = setInterval(() => {
    if (!bgmEnabled || !ctx || ctx.state !== 'running') return;
    const bNote = bassLine[bgmStep % bassLine.length];
    const lNote = leadLine[bgmStep % leadLine.length];
    if (bNote) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bNote, now);
      g.gain.setValueAtTime(0.035, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }
    if (lNote) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(lNote, now);
      g.gain.setValueAtTime(0.018, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }
    bgmStep++;
  }, 190);
}

export const AudioEngine = {
  unlock: ensureCtx,
  setSfx(v) {
    sfxEnabled = v;
  },
  getSfx() {
    return sfxEnabled;
  },
  setBgm(v) {
    bgmEnabled = v;
    if (!v) stopBGM();
  },
  getBgm() {
    return bgmEnabled;
  },
  startBGM,
  stopBGM,
  pickup() {
    playTone(380, 0.07, 'square', 0.06, 0, 580);
  },
  drop() {
    playTone(260, 0.07, 'triangle', 0.07, 0, 170);
  },
  dash() {
    playTone(320, 0.12, 'sawtooth', 0.04, 0, 110);
  },
  type() {
    playTone(700 + Math.random() * 240, 0.035, 'square', 0.025);
  },
  coffee() {
    playTone(440, 0.08, 'triangle', 0.07, 0);
    playTone(660, 0.1, 'triangle', 0.07, 0.07);
    playTone(880, 0.14, 'square', 0.06, 0.14);
  },
  compiled() {
    playTone(523, 0.08, 'square', 0.06, 0);
    playTone(784, 0.14, 'square', 0.07, 0.08);
  },
  ready() {
    playTone(523, 0.08, 'square', 0.06, 0);
    playTone(659, 0.08, 'square', 0.06, 0.07);
    playTone(1046, 0.18, 'square', 0.07, 0.14);
  },
  deliver() {
    playTone(523, 0.08, 'square', 0.07, 0);
    playTone(659, 0.08, 'square', 0.07, 0.07);
    playTone(784, 0.08, 'square', 0.07, 0.14);
    playTone(1046, 0.22, 'square', 0.08, 0.21);
  },
  error() {
    playTone(190, 0.12, 'sawtooth', 0.06, 0, 130);
  },
  bsod() {
    playTone(240, 0.11, 'sawtooth', 0.08, 0, 110);
    playTone(135, 0.22, 'square', 0.08, 0.1, 75);
  },
  expired() {
    playTone(360, 0.14, 'triangle', 0.07, 0, 260);
    playTone(250, 0.22, 'triangle', 0.07, 0.14, 170);
  },
  countdown(go) {
    if (go) {
      playTone(880, 0.26, 'square', 0.08, 0);
    } else {
      playTone(440, 0.12, 'square', 0.06, 0);
    }
  },
  trophy(idx) {
    const base = 523 + idx * 130;
    playTone(base, 0.1, 'square', 0.08, 0);
    playTone(base * 1.25, 0.1, 'square', 0.08, 0.09);
    playTone(base * 1.5, 0.28, 'square', 0.09, 0.18);
  }
};
