// Gobble Run — the screenshot scenes behind ?shot=start|play|kitchen|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (jump the obstacle ahead,
// slide under a thrown knife), so the frame is what a real run looks like
// and the same seed always gives the same frame. The play scenes use a
// careful pilot that survives; the end scene runs all the way to the
// forest gate, so it shows the escaped screen.
'use strict';

// How long each scene simulates, in seconds. The kitchen scene runs long
// enough to be well inside the kitchen zone (past 800 m).
const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 82;
const END_LIMIT_SECONDS = 200;
const SAMPLE = STEP;

// How long a jump stays in the air (seconds): rise and fall at the
// configured velocity and gravity.
const AIR_TIME = 2 * (-JUMP_VELOCITY) / GRAVITY;
const TURKEY_BOX_RIGHT = TURKEY_X + TURKEY_WIDTH - 12;
const TURKEY_BOX_LEFT = TURKEY_X + 8;
const TURKEY_BOX_WIDTH = TURKEY_BOX_RIGHT - TURKEY_BOX_LEFT;

/**
 * The jump window for one obstacle (or a tight cluster of them): the range
 * of front distances (pixels from the turkey's box right edge to the
 * front) in which taking off now clears it. Solved from the jump's own
 * motion: the turkey is above the top between the two roots of
 * y(t) + 64 = top, and the whole span must pass under the turkey inside
 * that time. A null return means the jump can never clear it (too tall
 * and wide at this speed).
 */
function jumpWindowFor(state, front, width, top) {
  const a = 0.5 * GRAVITY;
  const b = JUMP_VELOCITY;
  const c = (GROUND_Y - TURKEY_HEIGHT + 64) - top;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return null;
  const root = Math.sqrt(discriminant);
  const clearStart = (-b - root) / (2 * a);
  const clearEnd = (-b + root) / (2 * a);
  return {
    lower: state.speed * clearStart,
    upper: state.speed * clearEnd - width - TURKEY_BOX_WIDTH,
  };
}

/** The autopilot's move for this step: jump, slide, or nothing. */
function gobbleAutopilot(state) {
  const turkey = state.turkey;
  // A thrown knife comes from behind at head height: slide under it.
  for (let i = 0; i < state.obstacles.length; i += 1) {
    const obstacle = state.obstacles[i];
    if (obstacle.kind !== KIND_KNIFE_THROWN) continue;
    const closing = TURKEY_X - (obstacle.x + obstacle.width);
    if (closing > -20 && closing < 190 && turkey.onGround && turkey.sliding <= 0) return ACTION_SLIDE;
  }
  // Jumpable obstacles ahead, nearest first. Mud is run through on
  // purpose (it only slows the turkey), and a falling knife is jumped
  // once it has landed.
  if (!turkey.onGround || turkey.sliding > 0) return null;
  const ahead = [];
  for (let i = 0; i < state.obstacles.length; i += 1) {
    const obstacle = state.obstacles[i];
    if (obstacle.kind === KIND_KNIFE_THROWN || obstacle.kind === KIND_KNIFE_FALL || obstacle.kind === KIND_MUD) continue;
    if (obstacle.x + obstacle.width < TURKEY_X) continue;
    ahead.push(obstacle);
  }
  ahead.sort((a, b) => a.x - b.x);
  if (ahead.length === 0) return null;
  // Obstacles standing close together are one jump: the takeoff must
  // clear the tallest top and the furthest rear edge of the whole group.
  const cluster = [ahead[0]];
  for (let i = 1; i < ahead.length; i += 1) {
    const previous = cluster[cluster.length - 1];
    if (ahead[i].x - (previous.x + previous.width) < 140) cluster.push(ahead[i]);
    else break;
  }
  const front = cluster[0].x - TURKEY_BOX_RIGHT;
  const rear = Math.max.apply(null, cluster.map((o) => o.x + o.width));
  const top = Math.min.apply(null, cluster.map((o) => o.y));
  const width = rear - cluster[0].x;
  let window = jumpWindowFor(state, front, width, top);
  if (!window || window.upper < window.lower) {
    // The group cannot be cleared in one jump: jump the first one alone.
    window = jumpWindowFor(state, front, cluster[0].width, cluster[0].y);
  }
  if (!window) return null;
  if (front > window.upper) return null;
  if (front > window.lower) return ACTION_JUMP;
  return null;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other
 * name is start) and return the screen to draw and the best score to show.
 */
function stageGobbleShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) world.step(SAMPLE, null);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startRun();
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'kitchen' ? KITCHEN_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / SAMPLE; i += 1) {
    const action = gobbleAutopilot(world.state);
    const events = world.step(SAMPLE, action);
    if (events & EVENT_OVER || events & EVENT_ESCAPED) break;
  }
  const state = world.state;
  if (state.screen === SCREEN_ESCAPED || state.screen === SCREEN_CAUGHT) {
    return { screen: state.screen, best: state.best };
  }
  return { screen: SCREEN_PLAYING, best: state.score };
}
