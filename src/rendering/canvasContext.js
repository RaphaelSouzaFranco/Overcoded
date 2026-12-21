import { CANVAS_W, CANVAS_H } from '../config/constants.js';

let canvas = null;
let ctx = null;

function ensureCanvas() {
  if (!canvas) {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas ? canvas.getContext('2d') : null;
  }
  return { canvas, ctx };
}

export function getCtx() {
  return ensureCanvas().ctx;
}

export function resizeCanvas() {
  const { canvas: c, ctx: context } = ensureCanvas();
  if (!c || !context) return;
  c.width = CANVAS_W;
  c.height = CANVAS_H;
  context.imageSmoothingEnabled = false;
}

export function px(x, y, w, h, color) {
  const context = getCtx();
  if (!context) return;
  context.fillStyle = color;
  context.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
