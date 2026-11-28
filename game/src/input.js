// Gobble Run — keyboard, mouse and touch input, read once a frame. The
// game is played with Space / Up / W to jump, Down / S to slide, P to
// pause, M to mute and R to restart. Clicking (or tapping) the canvas does
// the same as the jump key, and the drawn buttons are hit-tested here so a
// mouse-only player can start, pause and play again.
'use strict';

// Action names the world and the screens understand.
const ACTION_JUMP = 'jump';
const ACTION_SLIDE = 'slide';
const ACTION_CONFIRM = 'confirm';
const ACTION_PAUSE = 'pause';
const ACTION_MUTE = 'mute';
const ACTION_RESTART = 'restart';

function createGobbleInput(canvas) {
  const pressed = {};
  const queued = [];
  let pointerX = -1;
  let pointerY = -1;
  let pointerPressed = false;

  function queue(action) {
    queued.push(action);
  }

  function keyToAction(code) {
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') return ACTION_JUMP;
    if (code === 'ArrowDown' || code === 'KeyS') return ACTION_SLIDE;
    if (code === 'KeyP' || code === 'Escape') return ACTION_PAUSE;
    if (code === 'KeyM') return ACTION_MUTE;
    if (code === 'KeyR') return ACTION_RESTART;
    return null;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const action = keyToAction(event.code);
    if (!action) return;
    event.preventDefault();
    pressed[action] = true;
    queue(action);
  }

  function onKeyUp(event) {
    const action = keyToAction(event.code);
    if (action) pressed[action] = false;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW_WIDTH / rect.width),
      y: (event.clientY - rect.top) * (VIEW_HEIGHT / rect.height),
    };
  }

  function onPointerDown(event) {
    const point = canvasPoint(event);
    pointerX = point.x;
    pointerY = point.y;
    pointerPressed = true;
    queue(ACTION_JUMP);
    event.preventDefault();
  }

  function onPointerUp() {
    pointerPressed = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  // Take every action queued since the last frame, in order.
  function drainActions() {
    const actions = queued.slice();
    queued.length = 0;
    return actions;
  }

  function isHeld(action) {
    return !!pressed[action];
  }

  function pointer() {
    return { x: pointerX, y: pointerY, pressed: pointerPressed };
  }

  // True when the last pointer press landed inside the rectangle.
  function pressedInside(rect) {
    if (!pointerPressed) return false;
    const hit = pointerX >= rect.x && pointerX <= rect.x + rect.width &&
      pointerY >= rect.y && pointerY <= rect.y + rect.height;
    if (hit) pointerPressed = false;
    return hit;
  }

  return { drainActions, isHeld, pointer, pressedInside, queue };
}
