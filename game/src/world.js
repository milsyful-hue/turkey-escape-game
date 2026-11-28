// Gobble Run — the world: a turkey running from the farmyard to the forest
// gate, chased by the farmer. The world owns the state machine (title,
// playing, paused, caught, escaped), the turkey's physics, the obstacle
// spawner, the farmer's pursuit, collisions and the score. It draws
// nothing; render.js paints whatever this holds.
//
// The run is distance-based: the world scrolls at the current speed, the
// distance in metres grows, and the zone, the spawn table and the speed all
// follow it. The farmer is a second clock: every stumble closes the gap and
// costs a life, and running clean opens it again.
'use strict';

// Screen names the renderer paints.
const SCREEN_TITLE = 'title';
const SCREEN_PLAYING = 'playing';
const SCREEN_PAUSED = 'paused';
const SCREEN_CAUGHT = 'caught';
const SCREEN_ESCAPED = 'escaped';

// Obstacle kinds. Ground kinds are jumped over; the thrown knife is ducked
// under; mud only slows the turkey down.
const KIND_FENCE = 'fence';
const KIND_HAY = 'hay';
const KIND_PUMPKIN = 'pumpkin';
const KIND_OVEN = 'oven';
const KIND_KNIFE_GROUND = 'knife-ground';
const KIND_KNIFE_FALL = 'knife-fall';
const KIND_MUD = 'mud';
const KIND_ROLLING_PIN = 'rolling-pin';
const KIND_KNIFE_THROWN = 'knife-thrown';

// Collectible kinds.
const KIND_CORN = 'corn';
const KIND_FEATHER = 'feather';

// What step() reports, as a bitmask the loop can read.
const EVENT_NONE = 0;
const EVENT_HIT = 1;
const EVENT_CORN = 2;
const EVENT_FEATHER = 4;
const EVENT_THROW = 8;
const EVENT_OVER = 16;
const EVENT_ESCAPED = 32;

// How far ahead of the turkey obstacles may spawn (pixels past the edge).
const SPAWN_AHEAD = 420;

function createGobbleWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    distance: 0,
    score: 0,
    scoreBonus: 0,
    best: 0,
    lives: START_LIVES,
    speed: SPEED_START,
    scroll: 0,
    farmerGap: FARMER_GAP_START,
    farmerThrowTimer: 6,
    farmerThrowing: 0,
    spawnIn: 500,
    nextFeatherAt: 320,
    shake: 0,
    flash: 0,
    muted: false,
    best: 0,
    runTime: 0,
    turkey: {
      y: GROUND_Y - TURKEY_HEIGHT,
      vy: 0,
      onGround: true,
      sliding: 0,
      invulnerable: 0,
      runPhase: 0,
      dustTimer: 0,
    },
    obstacles: [],
    items: [],
    particles: [],
    leaves: [],
  };

  for (let i = 0; i < 26; i += 1) {
    state.leaves.push({
      x: random.range(0, VIEW_WIDTH),
      y: random.range(0, VIEW_HEIGHT),
      size: random.range(8, 18),
      speed: random.range(14, 42),
      sway: random.range(0, Math.PI * 2),
      color: random.pick(['#d97b29', '#e8a13c', '#b8452a', '#e8c33c']),
    });
  }

  function zoneAt(distance) {
    for (let i = 0; i < ZONES.length; i += 1) {
      if (distance < ZONES[i].to) return ZONES[i];
    }
    return ZONES[ZONES.length - 1];
  }

  function currentZone() {
    return zoneAt(state.distance);
  }

  function targetSpeed() {
    return Math.min(SPEED_MAX, SPEED_START + SPEED_PER_100M * (state.distance / 100));
  }

  function reset(seed) {
    state.screen = SCREEN_TITLE;
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.scoreBonus = 0;
    state.lives = START_LIVES;
    state.speed = SPEED_START;
    state.scroll = 0;
    state.farmerGap = FARMER_GAP_START;
    state.farmerThrowTimer = 6;
    state.farmerThrowing = 0;
    state.spawnIn = 500;
    state.nextFeatherAt = 320;
    state.shake = 0;
    state.flash = 0;
    state.runTime = 0;
    state.turkey.y = GROUND_Y - TURKEY_HEIGHT;
    state.turkey.vy = 0;
    state.turkey.onGround = true;
    state.turkey.sliding = 0;
    state.turkey.invulnerable = 0;
    state.turkey.runPhase = 0;
    state.turkey.dustTimer = 0;
    state.obstacles.length = 0;
    state.items.length = 0;
    state.particles.length = 0;
    if (seed !== undefined) random = createGobbleRandom(seed);
  }

  function startRun() {
    reset();
    state.screen = SCREEN_PLAYING;
  }

  function obstacleSize(kind) {
    if (kind === KIND_FENCE) return { width: 46, height: 78 };
    if (kind === KIND_HAY) return { width: 84, height: 64 };
    if (kind === KIND_PUMPKIN) return { width: 58, height: 52 };
    if (kind === KIND_OVEN) return { width: 88, height: 132 };
    if (kind === KIND_KNIFE_GROUND) return { width: 74, height: 26 };
    if (kind === KIND_KNIFE_FALL) return { width: 60, height: 22 };
    if (kind === KIND_MUD) return { width: 130, height: 16 };
    if (kind === KIND_ROLLING_PIN) return { width: 76, height: 30 };
    return { width: 50, height: 50 };
  }

  function spawnTable() {
    if (state.distance < 400) return [KIND_FENCE, KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_MUD];
    if (state.distance < 800) return [KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_KNIFE_GROUND, KIND_MUD, KIND_KNIFE_FALL];
    return [KIND_OVEN, KIND_KNIFE_GROUND, KIND_ROLLING_PIN, KIND_KNIFE_FALL, KIND_HAY, KIND_PUMPKIN];
  }

  function spawnObstacle() {
    const kind = random.pick(spawnTable());
    const size = obstacleSize(kind);
    const x = VIEW_WIDTH + SPAWN_AHEAD;
    if (kind === KIND_KNIFE_FALL) {
      state.obstacles.push({
        kind, x: x + random.range(0, 160), y: -30, width: size.width, height: size.height,
        vy: random.range(420, 560), rotation: random.range(0, Math.PI * 2), spin: random.range(-6, 6),
        groundY: GROUND_Y - size.height, landed: false, passed: false,
      });
      return;
    }
    state.obstacles.push({
      kind, x, y: GROUND_Y - size.height, width: size.width, height: size.height,
      passed: false, rollPhase: random.range(0, Math.PI * 2),
    });
    // A corn arc over the obstacle rewards the jump that clears it.
    if (random.chance(0.55) && kind !== KIND_MUD) {
      const top = GROUND_Y - size.height - 150;
      for (let i = 0; i < 4; i += 1) {
        state.items.push({
          kind: KIND_CORN,
          x: x - 30 + i * 36,
          y: top + Math.abs(i - 1.5) * 34,
          width: 30, height: 34, taken: false, bob: random.range(0, Math.PI * 2),
        });
      }
    }
  }

  function spawnFeather() {
    state.items.push({
      kind: KIND_FEATHER,
      x: VIEW_WIDTH + SPAWN_AHEAD,
      y: GROUND_Y - 260,
      width: 40, height: 44, taken: false, bob: 0,
    });
  }

  function turkeyBox() {
    const turkey = state.turkey;
    const sliding = turkey.sliding > 0;
    const height = sliding ? TURKEY_HEIGHT * 0.55 : TURKEY_HEIGHT;
    const y = sliding ? GROUND_Y - height : turkey.y;
    return {
      x: TURKEY_X + 8, y: y + 6,
      width: TURKEY_WIDTH - 20, height: height - 8,
    };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-160, 160), vy: random.range(-260, -40),
        life: random.range(0.3, 0.8), maxLife: 0.8, size: random.range(3, 8), color,
      });
    }
  }

  function stumble(obstacle) {
    if (state.turkey.invulnerable > 0) return EVENT_NONE;
    state.lives -= 1;
    state.turkey.invulnerable = INVULNERABLE_SECONDS;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER_GAP_HIT);
    state.shake = 0.35;
    state.flash = 0.25;
    state.speed = Math.max(SPEED_START, state.speed * 0.72);
    burst(TURKEY_X + 40, GROUND_Y - 30, '#e8b04b', 14);
    if (obstacle) obstacle.passed = true;
    if (state.lives <= 0 || state.farmerGap <= FARMER_GRAB_GAP) {
      state.screen = SCREEN_CAUGHT;
      state.best = Math.max(state.best, state.score);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function stepPlaying(dt, action) {
    let events = EVENT_NONE;
    const turkey = state.turkey;
    state.time += dt;
    state.runTime += dt;

    // The turkey's own moves.
    if (action === ACTION_JUMP && turkey.onGround && turkey.sliding <= 0) {
      turkey.vy = JUMP_VELOCITY;
      turkey.onGround = false;
    }
    if (action === ACTION_SLIDE && turkey.onGround && turkey.sliding <= 0) {
      turkey.sliding = SLIDE_SECONDS;
    }
    if (turkey.sliding > 0) turkey.sliding = Math.max(0, turkey.sliding - dt);
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - TURKEY_HEIGHT) {
      turkey.y = GROUND_Y - TURKEY_HEIGHT;
      turkey.vy = 0;
      turkey.onGround = true;
    } else {
      turkey.onGround = false;
    }
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    turkey.runPhase += dt * (state.speed / 28);
    if (turkey.onGround) {
      turkey.dustTimer -= dt;
      if (turkey.dustTimer <= 0) {
        turkey.dustTimer = 0.16;
        state.particles.push({
          x: TURKEY_X + 12, y: GROUND_Y - 4, vx: random.range(-70, -20), vy: random.range(-50, -10),
          life: 0.4, maxLife: 0.4, size: random.range(4, 9), color: '#cbb98a',
        });
      }
    }

    // Speed and distance.
    state.speed += (targetSpeed() - state.speed) * Math.min(1, dt * 0.5);
    const advance = state.speed * dt;
    state.scroll += advance;
    state.distance += advance * METRES_PER_PIXEL;
    state.score = Math.floor(state.distance) + state.scoreBonus;

    // The farmer: stumbles close the gap, clean running opens it again.
    state.farmerGap = Math.min(FARMER_GAP_START, state.farmerGap + FARMER_GAP_RECOVER_PER_SECOND * dt);
    if (state.farmerThrowing > 0) state.farmerThrowing = Math.max(0, state.farmerThrowing - dt);
    state.farmerThrowTimer -= dt;
    if (state.farmerThrowTimer <= 0 && state.farmerGap < FARMER_THROW_GAP && state.distance > 250) {
      state.farmerThrowTimer = random.range(7, 11);
      state.farmerThrowing = 0.45;
      state.obstacles.push({
        kind: KIND_KNIFE_THROWN,
        x: Math.max(60, TURKEY_X - state.farmerGap + 60),
        y: GROUND_Y - 58,
        width: 66, height: 18, vx: state.speed + 300, passed: false,
      });
      events |= EVENT_THROW;
    }
    if (state.farmerGap <= FARMER_GRAB_GAP) {
      state.screen = SCREEN_CAUGHT;
      state.best = Math.max(state.best, state.score);
      return events | EVENT_OVER;
    }

    // Spawning: the gap between obstacles shrinks as the run gets faster,
    // but never below what a jump and a landing need.
    state.spawnIn -= advance;
    if (state.spawnIn <= 0) {
      spawnObstacle();
      const minGap = 340 + state.speed * 0.4;
      const maxGap = 560 + state.speed * 0.45;
      state.spawnIn = random.range(minGap, maxGap);
    }
    if (state.distance >= state.nextFeatherAt) {
      spawnFeather();
      state.nextFeatherAt += random.range(300, 420);
    }

    // Move obstacles, land the falling knives, roll the pins.
    const box = turkeyBox();
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = state.obstacles[i];
      if (obstacle.kind === KIND_KNIFE_FALL && !obstacle.landed) {
        obstacle.y += obstacle.vy * dt;
        obstacle.x -= advance;
        obstacle.rotation += obstacle.spin * dt;
        if (obstacle.y >= obstacle.groundY) {
          obstacle.y = obstacle.groundY;
          obstacle.landed = true;
          obstacle.kind = KIND_KNIFE_GROUND;
          burst(obstacle.x + 30, GROUND_Y - 6, '#cbb98a', 6);
        }
      } else if (obstacle.kind === KIND_ROLLING_PIN) {
        obstacle.x -= (state.speed + 150) * dt;
        obstacle.rollPhase += dt * 9;
      } else if (obstacle.kind === KIND_KNIFE_THROWN) {
        obstacle.x += obstacle.vx * dt - state.speed * dt;
      } else {
        obstacle.x -= advance;
      }
      if (obstacle.kind === KIND_KNIFE_THROWN) {
        if (obstacle.x > VIEW_WIDTH + 120) {
          state.obstacles.splice(i, 1);
          continue;
        }
      } else if (obstacle.x + obstacle.width < -80) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (obstacle.passed || turkey.invulnerable > 0) continue;
      const hitBox = {
        x: obstacle.x + 4, y: obstacle.y + 4,
        width: obstacle.width - 8, height: obstacle.height - 8,
      };
      if (obstacle.kind === KIND_MUD) {
        if (overlaps(box, hitBox)) {
          obstacle.passed = true;
          state.speed = Math.max(SPEED_START, state.speed * 0.55);
          state.farmerGap = Math.max(0, state.farmerGap - 40);
        }
        continue;
      }
      if (obstacle.kind === KIND_KNIFE_THROWN) {
        // A thrown knife flies at head height: only the slide ducks under it.
        const headBox = { x: box.x, y: box.y, width: box.width, height: 26 };
        if (overlaps(headBox, hitBox)) {
          events |= stumble(obstacle);
          if (state.screen !== SCREEN_PLAYING) return events;
        }
        continue;
      }
      if (overlaps(box, hitBox)) {
        events |= stumble(obstacle);
        if (state.screen !== SCREEN_PLAYING) return events;
      }
    }

    // Collectibles drift past and bob; the turkey grabs what it touches.
    for (let i = state.items.length - 1; i >= 0; i -= 1) {
      const item = state.items[i];
      item.x -= advance;
      item.bob += dt * 4;
      if (item.x + item.width < -60) {
        state.items.splice(i, 1);
        continue;
      }
      if (!item.taken && overlaps(box, {
        x: item.x, y: item.y + Math.sin(item.bob) * 5, width: item.width, height: item.height,
      })) {
        item.taken = true;
        state.items.splice(i, 1);
        if (item.kind === KIND_CORN) {
          state.scoreBonus += POINTS_CORN;
          burst(item.x + 15, item.y + 15, '#ffd94a', 8);
          events |= EVENT_CORN;
        } else {
          state.scoreBonus += POINTS_FEATHER;
          burst(item.x + 20, item.y + 20, '#ffb347', 12);
          events |= EVENT_FEATHER;
        }
      }
    }

    // Particles and screen shake decay.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const particle = state.particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.life -= dt;
      if (particle.life <= 0) state.particles.splice(i, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);

    // The forest gate: reach it and the turkey is free.
    if (state.distance >= GOAL_DISTANCE) {
      state.screen = SCREEN_ESCAPED;
      state.best = Math.max(state.best, state.score);
      return events | EVENT_ESCAPED;
    }
    return events;
  }

  function stepTitle(dt) {
    state.time += dt;
    for (let i = 0; i < state.leaves.length; i += 1) {
      const leaf = state.leaves[i];
      leaf.y += leaf.speed * dt;
      leaf.sway += dt * 2;
      leaf.x += Math.sin(leaf.sway) * 24 * dt;
      if (leaf.y > VIEW_HEIGHT + 20) {
        leaf.y = -20;
        leaf.x = random.range(0, VIEW_WIDTH);
      }
    }
    state.turkey.runPhase += dt * 2;
  }

  function step(dt, action) {
    if (state.screen === SCREEN_PLAYING) return stepPlaying(dt, action);
    if (state.screen === SCREEN_TITLE) {
      stepTitle(dt);
      return EVENT_NONE;
    }
    return EVENT_NONE;
  }

  return {
    state, reset, startRun, step, currentZone, zoneAt,
    SCREEN_TITLE, SCREEN_PLAYING, SCREEN_PAUSED, SCREEN_CAUGHT, SCREEN_ESCAPED,
    EVENT_NONE, EVENT_HIT, EVENT_CORN, EVENT_FEATHER, EVENT_THROW, EVENT_OVER, EVENT_ESCAPED,
  };
}
