import { TILE, CANVAS_W, DEV_STYLES, TEAMS } from '../config/constants.js';
import { App } from '../state/appState.js';
import { Game } from '../state/gameState.js';
import { tileAt } from '../core/mapUtils.js';
import { getCtx, px } from './canvasContext.js';
import { drawItemSprite } from './itemSprites.js';

// Desenha o Chefe de Cabelo Preto na Mesa Executiva
export function drawBossAndDesk(globalTime) {
  const ctx = getCtx();

  // Tapete Executivo Esmeralda (Cols 12..16, Rows 1..4)
  for (let gy = 1; gy <= 4; gy++) {
    for (let gx = 12; gx <= 16; gx++) {
      if (tileAt(gx, gy) === 'B' || tileAt(gx, gy) === 'E') {
        px(gx * TILE, gy * TILE, TILE, TILE, '#064e3b');
        px(gx * TILE + 1, gy * TILE + 1, TILE - 2, TILE - 2, (gx + gy) % 2 === 0 ? '#065f46' : '#05543e');
      }
    }
  }
  // Borda dourada-esmeralda do tapete do chefe
  ctx.strokeStyle = '#10e59b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(12 * TILE + 2, 1 * TILE + 2, 5 * TILE - 4, 4 * TILE - 4);

  // Mesa Executiva do Chefe (E tiles: cols 12-15 row 1, cols 12-13 row 2)
  const dx = 12 * TILE + 4;
  const dy = 1 * TILE + 18;
  // Sombra
  px(dx + 2, dy + 22, 104, 8, 'rgba(0,0,0,0.4)');
  // Tampo de madeira nobre
  px(dx, dy, 104, 22, '#3e2212');
  px(dx + 2, dy + 2, 100, 16, '#7c4a26');
  px(dx + 2, dy + 2, 100, 4, '#9a6035');
  // Monitor ultrawide do chefe
  px(dx + 14, dy - 6, 28, 12, '#0f172a');
  px(dx + 16, dy - 4, 24, 8, '#022c22');
  px(dx + 18, dy - 2, 14, 2, '#10e59b');
  px(dx + 18, dy + 1, 18, 1.5, '#38bdf8');
  // Caneca de café Smarthis na mesa
  px(dx + 80, dy + 6, 7, 7, '#f8fafc');
  px(dx + 81, dy + 7, 5, 2, '#78350f');
  // Mini placa "CHEFE" na frente da mesa
  px(dx + 44, dy + 13, 28, 7, '#0f172a');
  px(dx + 45, dy + 14, 26, 5, '#fbbf24');

  // O CHEFE (Cabelo Preto!) sentado atrás da mesa executiva
  const bx = 14 * TILE + 8;
  const by = 1 * TILE + 14;
  const happyJump = Game.boss.mood === 'happy' ? Math.abs(Math.sin(globalTime * 14)) * 4 : 0;

  // Cadeira executiva
  px(bx - 10, by - 14, 20, 18, '#0f172a');
  px(bx - 8, by - 12, 16, 14, '#1e293b');

  // Corpo (Blazer escuro + camisa branca + crachá Smarthis)
  px(bx - 8, by - 2 - happyJump, 16, 11, '#0f172a');
  px(bx - 7, by - 1 - happyJump, 14, 9, '#1e293b');
  px(bx - 2, by - 1 - happyJump, 4, 7, '#f8fafc'); // camisa branca
  px(bx - 1, by + 1 - happyJump, 2, 4, '#10e59b'); // gravata/crachá Smarthis

  // Braços animados quando feliz!
  if (Game.boss.mood === 'happy') {
    px(bx - 11, by - 7 - happyJump, 4, 7, '#1e293b');
    px(bx + 7, by - 7 - happyJump, 4, 7, '#1e293b');
    px(bx - 11, by - 9 - happyJump, 4, 3, '#f3c6a5');
    px(bx + 7, by - 9 - happyJump, 4, 3, '#f3c6a5');
  }

  // Cabeça
  px(bx - 6, by - 13 - happyJump, 12, 11, '#0f172a');
  px(bx - 5, by - 12 - happyJump, 10, 9, '#f3c6a5');

  // CABELO PRETO estiloso bem marcante!
  px(bx - 6, by - 16 - happyJump, 12, 5, '#07090d');
  px(bx - 7, by - 14 - happyJump, 2, 6, '#07090d');
  px(bx + 5, by - 14 - happyJump, 2, 6, '#07090d');
  px(bx - 4, by - 17 - happyJump, 9, 2, '#111827'); // topete preto
  px(bx - 3, by - 15 - happyJump, 4, 1, '#334155'); // brilho sutil no cabelo preto

  // Expressão facial
  px(bx - 3, by - 8 - happyJump, 2, 2, '#0f172a');
  px(bx + 2, by - 8 - happyJump, 2, 2, '#0f172a');
  if (Game.boss.mood === 'happy') {
    px(bx - 2, by - 5 - happyJump, 5, 1.5, '#0f172a'); // sorrisão
  } else if (Game.boss.mood === 'chill') {
    px(bx - 1, by - 5, 3, 1, '#7c2d12');
    // Gotinha estilo anime/quadrinhos
    px(bx + 6, by - 11, 2, 3, '#38bdf8');
  } else {
    px(bx - 2, by - 5, 4, 1, '#7c2d12');
  }

  // Mini Troféu Smarthis na estante do Chefe (Col 16, Row 1)
  px(16 * TILE + 8, 1 * TILE + 6, 14, 18, '#0f172a');
  px(16 * TILE + 12, 1 * TILE + 11, 6, 10, '#1e293b');
  px(16 * TILE + 11, 1 * TILE + 9, 8, 6, '#10e59b');
}

// Balão de Diálogo Estilo Quadrinhos sobre a Mesa do Chefe!
export function drawBossComicBubble() {
  if (Game.boss.speechTimer <= 0 || !Game.boss.speech) return;

  const ctx = getCtx();
  const text = Game.boss.speech;
  const pop = Math.min(1, (4.6 - Game.boss.speechTimer) * 7);
  const fade = Math.min(1, Game.boss.speechTimer * 2.5);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = 'bold 9px "Silkscreen", monospace';

  // Quebra texto em 2 linhas se necessário
  const maxChars = 24;
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  words.forEach(w => {
    if ((cur + ' ' + w).trim().length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  });
  if (cur) lines.push(cur);

  const lineH = 12;
  const padX = 10;
  const padY = 7;
  let maxW = 0;
  lines.forEach(l => {
    maxW = Math.max(maxW, ctx.measureText(l).width);
  });

  const bw = Math.max(106, maxW + padX * 2);
  const bh = lines.length * lineH + padY * 2;
  const anchorX = 14 * TILE + 8;
  const anchorY = 1 * TILE - 2;
  const bx = Math.min(CANVAS_W - bw - 6, Math.max(8, anchorX - bw * 0.68));
  const by = Math.max(4, anchorY - bh + 28); // Posicionado logo acima/frente do chefe sem sair da tela!

  // Escala de pop-in estilo quadrinhos
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  ctx.translate(cx, cy);
  ctx.scale(0.65 + 0.35 * pop, 0.65 + 0.35 * pop);
  ctx.translate(-cx, -cy);

  // Sombra dura estilo HQ
  px(bx + 3, by + 3, bw, bh, '#04130f');

  // Fundo do balão (cor sutil conforme qualidade)
  const borderCol =
    Game.boss.speechQuality === 'excellent'
      ? '#059669'
      : Game.boss.speechQuality === 'expired'
        ? '#d97706'
        : '#0f172a';
  px(bx, by, bw, bh, '#0f172a');
  px(bx + 2, by + 2, bw - 4, bh - 4, '#ffffff');

  // Faixa superior estilo HQ
  px(bx + 2, by + 2, bw - 4, 3, borderCol);

  // Rabicho do balão apontando para o Chefe
  const tailX = Math.max(bx + 14, Math.min(bx + bw - 18, anchorX - 2));
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(tailX - 6, by + bh);
  ctx.lineTo(tailX + 6, by + bh);
  ctx.lineTo(tailX + 2, by + bh + 9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tailX - 4, by + bh - 2);
  ctx.lineTo(tailX + 4, by + bh - 2);
  ctx.lineTo(tailX + 1, by + bh + 6);
  ctx.closePath();
  ctx.fill();

  // Texto do Balão
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, bx + bw / 2, by + padY + 2 + idx * lineH);
  });

  ctx.restore();
}

// Desenha um Dev (Jogador ou Bot) em 32-bit
export function drawDev(p, globalTime) {
  const ctx = getCtx();
  const style = DEV_STYLES[p.style % DEV_STYLES.length];
  const teamMeta = Game.gameMode === 'versus' && p.team ? TEAMS[p.team] : null;
  const shirtColor = teamMeta ? teamMeta.color : style.shirt;
  const x = Math.round(p.renderX ?? p.x);
  const y = Math.round(p.renderY ?? p.y);
  const bob = Math.sin(p.anim) * 1.8;

  // Sombra no chão (+ anel de equipe no Modo Versus para identificação instantânea)
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (teamMeta) {
    ctx.strokeStyle = teamMeta.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 9, 10, 4.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Aura de Café Turbo
  if (p.coffeeTimer > 0) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y + 4, 11 + Math.sin(globalTime * 15) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Perninhas animadas
  const legOff = Math.sin(p.anim) * 2.5;
  px(x - 4, y + 4 + (legOff > 0 ? -1 : 0), 3, 5, '#0f172a');
  px(x + 1, y + 4 + (legOff < 0 ? -1 : 0), 3, 5, '#0f172a');

  // Tronco (Moletom / Camiseta Dev — usa a cor do time no Modo Versus)
  px(x - 7, y - 5 + bob, 14, 10, '#0f172a');
  px(x - 6, y - 4 + bob, 12, 8, shirtColor);
  // Detalhe do crachá tech
  px(x - 2, y - 2 + bob, 4, 3, 'rgba(255,255,255,0.65)');

  // Cabeça
  px(x - 6, y - 15 + bob, 12, 11, '#0f172a');
  px(x - 5, y - 14 + bob, 10, 9, style.skin);

  // Cabelo
  px(x - 6, y - 17 + bob, 12, 4, style.hair);
  px(x - 6, y - 15 + bob, 2, 4, style.hair);
  px(x + 4, y - 15 + bob, 2, 4, style.hair);

  // Olhos olhando na direção do movimento
  const lookX = Math.round(p.dirX * 1.8);
  const lookY = Math.round(p.dirY * 1.2);
  px(x - 3 + lookX, y - 10 + bob + lookY, 2, 2, '#0f172a');
  px(x + 2 + lookX, y - 10 + bob + lookY, 2, 2, '#0f172a');

  // Item segurado acima da cabeça / na frente
  if (p.holding) {
    const hx = x + p.dirX * 8;
    const hy = y - 18 + bob;
    drawItemSprite(p.holding, hx, hy, 0.92, globalTime);
  }

  // Nametag compacta (identificação clara até com 10 jogadores!)
  ctx.font = 'bold 7px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  const label = p.name.slice(0, 9);
  const tw = ctx.measureText(label).width + 6;
  const isMe = p.id === App.myPlayerId || (App.mode === 'local' && (p.id === 'p1' || p.id === 'p2'));
  px(x - tw / 2, y + 11, tw, 9, isMe ? 'rgba(4, 19, 15, 0.88)' : 'rgba(15, 23, 42, 0.72)');
  if (isMe || teamMeta) {
    ctx.strokeStyle = shirtColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x - tw / 2), Math.round(y + 11), Math.round(tw), 9);
  }
  ctx.fillStyle = isMe ? '#ffffff' : '#cbd5e1';
  ctx.fillText(label, x, y + 18);
}
