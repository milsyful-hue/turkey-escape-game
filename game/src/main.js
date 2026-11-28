// Gobble Run — boot and the one loop. Input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between five
// screens: title, playing, paused, caught and escaped.
//
// ?seed=N fixes the obstacle pattern. ?shot=start|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
'use strict';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const random = createGobbleRandom(seed);
const world = createGobbleWorld(random);
const renderer = createGobbleRenderer(canvas);
const audio = createGobbleAudio();
const input = createGobbleInput(canvas);

function readGobbleBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('gobble-run-best') || '0', 10) || 0;
  } catch (error) {
    return 0;
  }
}

function saveGobbleBest(value) {
  try {
    window.localStorage.setItem('gobble-run-best', String(value));
  } catch (error) {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

world.state.best = readGobbleBest();

function applyGobbleAction(action) {
  const state = world.state;
  if (action === ACTION_MUTE) {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    return;
  }
  if (state.screen === SCREEN_TITLE) {
    if (action === ACTION_JUMP) {
      audio.unlock();
      audio.click();
      audio.gobble();
      world.startRun();
    }
    return;
  }
  if (state.screen === SCREEN_PLAYING) {
    if (action === ACTION_PAUSE) {
      state.screen = SCREEN_PAUSED;
      audio.click();
    }
    return;
  }
  if (state.screen === SCREEN_PAUSED) {
    if (action === ACTION_PAUSE || action === ACTION_JUMP) {
      state.screen = SCREEN_PLAYING;
      audio.click();
    }
    if (action === ACTION_RESTART) world.startRun();
    return;
  }
  if (state.screen === SCREEN_CAUGHT || state.screen === SCREEN_ESCAPED) {
    if (action === ACTION_JUMP || action === ACTION_RESTART) {
      audio.unlock();
      audio.click();
      world.startRun();
    }
  }
}

function handleGobbleEvents(events) {
  if (events & EVENT_CORN) audio.corn();
  if (events & EVENT_FEATHER) audio.feather();
  if (events & EVENT_THROW) audio.throwKnife();
  if (events & EVENT_HIT) {
    audio.hit();
    audio.farmerYell();
  }
  if (events & EVENT_ESCAPED) {
    audio.win();
    saveGobbleBest(world.state.best);
  }
  if (events & EVENT_OVER) {
    audio.lose();
    saveGobbleBest(world.state.best);
  }
}

function handleGobbleButtons() {
  const buttons = renderer.buttons;
  if (buttons.start && input.pressedInside(buttons.start)) {
    applyGobbleAction(ACTION_JUMP);
    return;
  }
  if (buttons.again && input.pressedInside(buttons.again)) {
    applyGobbleAction(ACTION_RESTART);
    return;
  }
  if (buttons.pause && input.pressedInside(buttons.pause)) {
    applyGobbleAction(ACTION_PAUSE);
    return;
  }
  if (buttons.mute && input.pressedInside(buttons.mute)) {
    applyGobbleAction(ACTION_MUTE);
  }
}

let lastTime = 0;
let accumulator = 0;

function gobbleFrame(now) {
  window.requestAnimationFrame(gobbleFrame);
  if (!lastTime) lastTime = now;
  let frame = (now - lastTime) / 1000;
  lastTime = now;
  if (frame > MAX_FRAME) frame = MAX_FRAME;
  accumulator += frame;

  const actions = input.drainActions();
  for (let i = 0; i < actions.length; i += 1) applyGobbleAction(actions[i]);
  handleGobbleButtons();

  // The world only advances while playing (or idling on the title screen);
  // its own step takes the first movement action queued this frame.
  let moveAction = null;
  for (let i = 0; i < actions.length; i += 1) {
    if (actions[i] === ACTION_JUMP || actions[i] === ACTION_SLIDE) {
      moveAction = actions[i];
      break;
    }
  }
  while (accumulator >= STEP) {
    accumulator -= STEP;
    const events = world.step(STEP, moveAction);
    moveAction = null;
    handleGobbleEvents(events);
  }
  renderer.draw(world.state);
}

if (shotName) {
  // Screenshot mode: stage the scene, paint it twice, and say so.
  const staged = stageGobbleShot(shotName, world);
  world.state.best = Math.max(world.state.best, staged.best);
  renderer.draw(world.state);
  renderer.draw(world.state);
  window.__shotReady = true;
} else {
  window.requestAnimationFrame(gobbleFrame);
}
