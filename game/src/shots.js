// Deterministic screenshot scenes. Each ?shot= kind builds one frozen
// game state from a seed, so the same URL always renders the same frame.

import { makeRng, range } from './random.js';
import { createDiver } from './diver.js';
import { createScore } from './score.js';
import { createOxygen } from './oxygen.js';
import { FISH_TYPES } from './fish.js';
import { zoneForDepth, depthAt, METERS_PER_PIXEL } from './zones.js';

const W = 1280;
const H = 480;

function worldYForDepth(depthMeters) {
  return depthMeters / METERS_PER_PIXEL;
}

function baseState(mode, depthMeters, seed) {
  const diverWorldY = worldYForDepth(depthMeters);
  const cameraY = diverWorldY - 240;
  return {
    mode,
    time: 3.2,
    rng: makeRng(seed),
    seed,
    diver: createDiver(560, diverWorldY),
    score: createScore(),
    lives: 3,
    oxygen: createOxygen(),
    depth: depthMeters,
    maxDepth: depthMeters,
    zoneIndex: zoneForDepth(depthMeters),
    cameraY,
    fish: [],
    mines: [],
    jellies: [],
    bubbles: [],
    particles: [],
    popups: [],
    banner: null,
    hitFlash: 0,
    cause: '',
    shake: 0,
    spawnTimers: { fish: 0, mine: 0, jelly: 0, bubble: 0 },
    alarmTimer: 0,
  };
}

function addFish(state, type, screenX, screenY, dir) {
  const def = FISH_TYPES[type];
  state.fish.push({
    kind: 'fish',
    type,
    value: def.value,
    x: screenX,
    y: state.cameraY + screenY,
    vx: dir * (def.speedMin + 20),
    vy: 0,
    size: (def.minSize + def.maxSize) / 2,
    phase: 0.6,
    bobAmp: 8,
    bobSpeed: 1.4,
  });
}

function addMine(state, screenX, screenY, radius) {
  state.mines.push({
    kind: 'mine',
    x: screenX,
    y: state.cameraY + screenY,
    radius: radius || 19,
    phase: 0.4,
    pulseSpeed: 2,
    drift: 0,
    blink: 1,
  });
}

function addJelly(state, screenX, screenY, dir) {
  state.jellies.push({
    kind: 'jelly',
    x: screenX,
    y: state.cameraY + screenY,
    vx: dir * 30,
    radius: 21,
    phase: 0.8,
    pulseSpeed: 2.6,
    swayAmp: 20,
    swaySpeed: 0.9,
  });
}

function addBubble(state, screenX, screenY, radius) {
  state.bubbles.push({
    kind: 'bubble',
    x: screenX,
    y: state.cameraY + screenY,
    radius: radius || 12,
    vy: -40,
    wobble: 0.5,
    wobbleSpeed: 1.8,
  });
}

// Title screen: the diver hovering in the sunlit shallows with fish
// schooling around, full HUD, best score on show.
export function buildTitleScene(seed) {
  const state = baseState('title', 12, seed);
  const rng = state.rng;
  state.score.best = 2840;
  // Diver parked at the lower left, clear of the title text.
  state.diver.x = 170;
  state.diver.y = state.cameraY + 330;
  addFish(state, 'common', 820, 150, -1);
  addFish(state, 'common', 940, 220, -1);
  addFish(state, 'common', 740, 300, 1);
  addFish(state, 'rare', 1020, 130, -1);
  addFish(state, 'common', 300, 330, 1);
  addFish(state, 'common', 180, 180, 1);
  addBubble(state, 700, 340, 11);
  addBubble(state, 880, 380, 14);
  addMine(state, 1120, 360, 17);
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      x: range(rng, 0, W),
      y: state.cameraY + range(rng, 0, H),
      vx: 0,
      vy: -8,
      life: 2,
      age: range(rng, 0, 1),
      size: 1.5 + rng() * 2,
      color: '#bfe6ff',
    });
  }
  return state;
}

// Mid-play: Twilight zone, combo x3, a gold fish in reach, a mine close
// by, oxygen at a comfortable 62.
export function buildPlayScene(seed) {
  const state = baseState('play', 184, seed);
  state.score.points = 1250;
  state.score.combo = 2; // multiplier x3
  state.score.comboTimer = 4.2;
  state.score.caught = 31;
  state.score.rarest = 'Violetfin';
  state.oxygen.value = 62;
  state.maxDepth = 184;
  state.diver.x = 520;
  addFish(state, 'gold', 700, 235, -1);
  addFish(state, 'common', 860, 160, -1);
  addFish(state, 'common', 950, 300, 1);
  addFish(state, 'rare', 1080, 200, -1);
  addFish(state, 'common', 330, 150, 1);
  addFish(state, 'common', 240, 330, -1);
  addFish(state, 'rare', 420, 360, 1);
  addMine(state, 660, 330, 20);
  addMine(state, 1150, 120, 17);
  addJelly(state, 980, 330, -1);
  addBubble(state, 760, 380, 12);
  addBubble(state, 180, 260, 10);
  state.popups.push({ x: 620, y: state.cameraY + 200, text: '+75', age: 0, life: 1, color: '#ffd94a' });
  return state;
}

// Deep dive: the Abyss, oxygen nearly gone, one heart left, gold fish
// and jellyfish in the dark. The tense shot.
export function buildDeepScene(seed) {
  const state = baseState('play', 648, seed);
  state.score.points = 2310;
  state.score.combo = 3; // multiplier x5
  state.score.comboTimer = 3.1;
  state.score.caught = 44;
  state.score.rarest = 'Abyss Goldfish';
  state.oxygen.value = 18;
  state.lives = 1;
  state.maxDepth = 648;
  state.diver.x = 480;
  addFish(state, 'gold', 660, 210, -1);
  addFish(state, 'gold', 1050, 300, 1);
  addFish(state, 'rare', 880, 150, -1);
  addFish(state, 'common', 300, 330, 1);
  addJelly(state, 760, 320, -1);
  addJelly(state, 1120, 170, 1);
  addMine(state, 620, 360, 21);
  addMine(state, 980, 380, 18);
  addBubble(state, 200, 200, 13);
  state.popups.push({ x: 600, y: state.cameraY + 180, text: '+250', age: 0, life: 1, color: '#ffd94a' });
  return state;
}

// Game over: the final score big, with depth, catch and rarest stats.
export function buildEndScene(seed) {
  const state = baseState('over', 712, seed);
  state.score.points = 2840;
  state.score.caught = 47;
  state.score.rarest = 'Abyss Goldfish';
  state.score.best = 2840;
  state.maxDepth = 712;
  state.lives = 0;
  state.oxygen.value = 0;
  state.cause = 'OXYGEN RAN OUT';
  // Diver parked at the lower left, clear of the big final score.
  state.diver.x = 170;
  state.diver.y = state.cameraY + 390;
  addFish(state, 'common', 900, 160, -1);
  addFish(state, 'rare', 1020, 280, -1);
  addBubble(state, 760, 360, 12);
  return state;
}

export function buildShotScene(kind, seed) {
  if (kind === 'play') return buildPlayScene(seed);
  if (kind === 'deep') return buildDeepScene(seed);
  if (kind === 'end') return buildEndScene(seed);
  return buildTitleScene(seed);
}

export { depthAt };
