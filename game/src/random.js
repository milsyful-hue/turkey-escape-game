// Gobble Run — a tiny seeded random number generator (mulberry32), so a
// run with ?seed=N plays exactly the same obstacles every time. The
// screenshot stager relies on that: the same seed always gives the same
// frame. Normal play seeds from the clock.
'use strict';

function createGobbleRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
  function range(min, max) {
    return min + next() * (max - min);
  }
  function integer(min, max) {
    return Math.floor(range(min, max + 1));
  }
  function pick(list) {
    return list[Math.floor(next() * list.length)];
  }
  function chance(probability) {
    return next() < probability;
  }
  return { next, range, integer, pick, chance };
}
