import { App } from '../state/appState.js';
import { Keys, PrevKeys, TouchInput } from '../state/inputState.js';

export function getLocalPlayerInput(isP2) {
  const input = { dx: 0, dy: 0, interact: false, interactJust: false, dashJust: false };
  if (!isP2) {
    if (Keys['KeyW'] || (!App.localP2 && Keys['ArrowUp'])) input.dy -= 1;
    if (Keys['KeyS'] || (!App.localP2 && Keys['ArrowDown'])) input.dy += 1;
    if (Keys['KeyA'] || (!App.localP2 && Keys['ArrowLeft'])) input.dx -= 1;
    if (Keys['KeyD'] || (!App.localP2 && Keys['ArrowRight'])) input.dx += 1;

    // Touch
    if (TouchInput.dx !== 0 || TouchInput.dy !== 0) {
      input.dx = TouchInput.dx;
      input.dy = TouchInput.dy;
    }

    const actNow = Boolean(Keys['Space'] || Keys['KeyE'] || Keys['KeyF'] || TouchInput.action);
    const actPrev = Boolean(PrevKeys['Space'] || PrevKeys['KeyE'] || PrevKeys['KeyF']);
    input.interact = actNow;
    input.interactJust = (actNow && !actPrev) || TouchInput.actionJustPressed;

    const dashNow = Boolean(Keys['ShiftLeft'] || Keys['ShiftRight']);
    const dashPrev = Boolean(PrevKeys['ShiftLeft'] || PrevKeys['ShiftRight']);
    input.dashJust = (dashNow && !dashPrev) || TouchInput.dashJustPressed;

    TouchInput.actionJustPressed = false;
    TouchInput.dashJustPressed = false;
  } else {
    if (Keys['ArrowUp']) input.dy -= 1;
    if (Keys['ArrowDown']) input.dy += 1;
    if (Keys['ArrowLeft']) input.dx -= 1;
    if (Keys['ArrowRight']) input.dx += 1;

    const actNow = Boolean(Keys['Enter'] || Keys['Slash'] || Keys['KeyL']);
    const actPrev = Boolean(PrevKeys['Enter'] || PrevKeys['Slash'] || PrevKeys['KeyL']);
    input.interact = actNow;
    input.interactJust = actNow && !actPrev;

    const dashNow = Boolean(Keys['KeyM'] || Keys['Period']);
    const dashPrev = Boolean(PrevKeys['KeyM'] || PrevKeys['Period']);
    input.dashJust = dashNow && !dashPrev;
  }

  const len = Math.hypot(input.dx, input.dy);
  if (len > 1) {
    input.dx /= len;
    input.dy /= len;
  }
  return input;
}

export function snapshotPrevKeys() {
  Object.keys(Keys).forEach(k => {
    PrevKeys[k] = Keys[k];
  });
}

export function bindInputEvents() {
  // Teclado
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && App.phase !== 'lobby') {
      e.preventDefault();
    }
    Keys[e.code] = true;
  });

  window.addEventListener('keyup', e => {
    Keys[e.code] = false;
  });

  // Limpa teclas presas caso o jogador alterne de aba/janela enquanto segura movimento
  window.addEventListener('blur', () => {
    Object.keys(Keys).forEach(k => {
      Keys[k] = false;
    });
  });

  // Controles Touch (D-Pad e Botões)
  const dirState = { up: false, down: false, left: false, right: false };
  const syncTouchDir = () => {
    TouchInput.dx = (dirState.right ? 1 : 0) - (dirState.left ? 1 : 0);
    TouchInput.dy = (dirState.down ? 1 : 0) - (dirState.up ? 1 : 0);
  };

  document.querySelectorAll('[data-dir]').forEach(btn => {
    const dir = btn.dataset.dir;
    const onStart = ev => {
      ev.preventDefault();
      dirState[dir] = true;
      btn.classList.add('pressed');
      syncTouchDir();
    };
    const onEnd = ev => {
      ev.preventDefault();
      dirState[dir] = false;
      btn.classList.remove('pressed');
      syncTouchDir();
    };
    btn.addEventListener('touchstart', onStart, { passive: false });
    btn.addEventListener('touchend', onEnd, { passive: false });
    btn.addEventListener('touchcancel', onEnd, { passive: false });
    btn.addEventListener('mousedown', onStart);
    btn.addEventListener('mouseup', onEnd);
    btn.addEventListener('mouseleave', onEnd);
  });

  const actBtn = document.getElementById('touchAction');
  const actStart = ev => {
    ev.preventDefault();
    TouchInput.action = true;
    TouchInput.actionJustPressed = true;
    actBtn.classList.add('pressed');
  };
  const actEnd = ev => {
    ev.preventDefault();
    TouchInput.action = false;
    actBtn.classList.remove('pressed');
  };
  actBtn.addEventListener('touchstart', actStart, { passive: false });
  actBtn.addEventListener('touchend', actEnd, { passive: false });
  actBtn.addEventListener('mousedown', actStart);
  actBtn.addEventListener('mouseup', actEnd);
  actBtn.addEventListener('mouseleave', actEnd);

  const dashBtn = document.getElementById('touchDash');
  const dashStart = ev => {
    ev.preventDefault();
    TouchInput.dashJustPressed = true;
    dashBtn.classList.add('pressed');
  };
  const dashEnd = ev => {
    ev.preventDefault();
    dashBtn.classList.remove('pressed');
  };
  dashBtn.addEventListener('touchstart', dashStart, { passive: false });
  dashBtn.addEventListener('touchend', dashEnd, { passive: false });
  dashBtn.addEventListener('mousedown', dashStart);
  dashBtn.addEventListener('mouseup', dashEnd);
  dashBtn.addEventListener('mouseleave', dashEnd);
}
