// Abyssal Angler — Lumen Dive. Main loop, state machine and wiring.
// Title -> play -> pause -> game over, plus the deterministic ?shot=
// scenes used for the entry screenshots.

import { makeRng, liveRng } from './random.js';
import { ZONES, zoneForDepth, depthAt } from './zones.js';
import { createDiver, resetDiver, startDash, updateDiver, drawDiver, DIVER_RADIUS } from './diver.js';
import { spawnFish, updateFish, drawFish, FISH_TYPES } from './fish.js';
import { spawnMine, spawnJelly, updateMine, updateJelly, drawMine, drawJelly } from './hazards.js';
import {
  createOxygen, drainOxygen, refillOxygen, oxygenLow, oxygenEmpty,
  spawnBubble, updateBubble, drawBubble, BUBBLE_REFILL,
} from './oxygen.js';
import {
  createScore, addCatch, breakCombo, tickCombo, saveBest, multiplier,
} from './score.js';
import {
  ensureAudio, playCatch, playGold, playBubble, playHit, playAlarm,
  playDash, playGameOver, playStart, playZone, toggleMute,
} from './audio.js';
import { createInput, isDown, wasPressed, clearPressed, moveVector } from './input.js';
import { drawHud, drawCenterBanner, drawHitFlash, roundRect } from './hud.js';
import {
  drawWorld, createParticles, spawnCatchBurst, spawnHitBurst, updateParticles, drawParticles,
} from './render.js';
import { buildShotScene } from './shots.js';

const W = 1280;
const H = 480;
const DIVER_START_X = 560;
const DIVER_START_Y = 240;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function createGame() {
  return {
    mode: 'title',
    time: 0,
    rng: liveRng(),
    seed: 0,
    diver: createDiver(DIVER_START_X, DIVER_START_Y),
    score: createScore(),
    lives: 3,
    oxygen: createOxygen(),
    depth: 0,
    maxDepth: 0,
    zoneIndex: 0,
    cameraY: 0,
    fish: [],
    mines: [],
    jellies: [],
    bubbles: [],
    particles: createParticles(),
    popups: [],
    banner: null,
    hitFlash: 0,
    cause: '',
    shake: 0,
    spawnTimers: { fish: 0.4, mine: 2.0, jelly: 3.0, bubble: 1.2 },
    alarmTimer: 0,
    titleFishTimer: 0,
  };
}

let state = createGame();
const input = createInput(canvas);

function resetGame() {
  const best = state.score.best;
  state = createGame();
  state.score.best = best;
  state.mode = 'play';
  seedTitleDecor();
  playStart();
}

function seedTitleDecor() {
  // A few ambient fish for the title screen.
  const rng = makeRng(7);
  for (let i = 0; i < 6; i++) {
    const f = spawnFish(rng, 0, W, H, i % 2 === 0 ? 'left' : 'right');
    f.x = 100 + rng() * (W - 200);
    f.y = 90 + rng() * (H - 160);
    state.fish.push(f);
  }
}

seedTitleDecor();

function startGame() {
  ensureAudio();
  resetGame();
}

function endGame(cause) {
  state.mode = 'over';
  state.cause = cause;
  saveBest(state.score);
  playGameOver();
}

function hurtDiver(cause) {
  if (state.diver.invulnerable > 0 || state.mode !== 'play') return;
  state.lives -= 1;
  state.cause = cause;
  state.hitFlash = 1;
  state.shake = 9;
  breakCombo(state.score);
  state.diver.invulnerable = 2;
  spawnHitBurst(state.particles, state.diver.x, state.diver.y);
  playHit();
  if (state.lives <= 0) endGame(cause);
}

function updatePlay(dt) {
  const diver = state.diver;
  const zone = ZONES[state.zoneIndex];

  // Movement.
  const mv = moveVector(input, diver, canvas);
  updateDiver(diver, mv.x, mv.y, dt);
  diver.x = Math.max(28, Math.min(W - 28, diver.x));
  diver.y = Math.max(20, Math.min(12000, diver.y));
  state.cameraY = diver.y - 240;
  state.depth = depthAt(diver.y);
  if (state.depth > state.maxDepth) state.maxDepth = state.depth;

  // Zone changes.
  const zi = zoneForDepth(state.depth);
  if (zi !== state.zoneIndex) {
    state.zoneIndex = zi;
    const z = ZONES[zi];
    state.banner = {
      text: `ZONE ${zi + 1} — ${z.name}`,
      sub: zi >= 2 ? 'Gold fish live down here. So do the mines.' : 'Darker water. Richer fish.',
      timer: 2.4,
    };
    playZone();
  }
  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }

  // Oxygen.
  drainOxygen(state.oxygen, state.zoneIndex, dt);
  if (oxygenLow(state.oxygen)) {
    state.alarmTimer -= dt;
    if (state.alarmTimer <= 0) {
      state.alarmTimer = 1.3;
      playAlarm();
    }
  }
  if (oxygenEmpty(state.oxygen)) {
    endGame('OXYGEN RAN OUT');
    return;
  }

  tickCombo(state.score, dt);

  // Spawning.
  const t = state.spawnTimers;
  t.fish -= dt;
  if (t.fish <= 0 && state.fish.length < 14) {
    t.fish = zone.spawnGap * (0.85 + state.rng() * 0.3);
    const f = spawnFish(state.rng, state.zoneIndex, W, H, state.rng() < 0.5 ? 'left' : 'right');
    f.y = state.cameraY + 60 + state.rng() * (H - 120);
    state.fish.push(f);
  }
  t.mine -= dt;
  if (t.mine <= 0 && state.mines.length < 8) {
    t.mine = 2.6 - state.zoneIndex * 0.4 + state.rng() * 0.6;
    if (state.rng() < 0.35 + zone.mineChance) {
      const m = spawnMine(state.rng, state.zoneIndex, W, H);
      m.y = state.cameraY + 80 + state.rng() * (H - 160);
      state.mines.push(m);
    }
  }
  t.jelly -= dt;
  if (t.jelly <= 0 && state.jellies.length < 5) {
    t.jelly = 3.4 - state.zoneIndex * 0.35 + state.rng();
    if (state.rng() < 0.4 + zone.jellyChance) {
      const j = spawnJelly(state.rng, state.zoneIndex, W, H, state.rng() < 0.5 ? 'left' : 'right');
      j.y = state.cameraY + 60 + state.rng() * (H - 120);
      state.jellies.push(j);
    }
  }
  t.bubble -= dt;
  if (t.bubble <= 0 && state.bubbles.length < 5) {
    t.bubble = 2.4 + state.rng() * 0.8;
    const b = spawnBubble(state.rng, W, H);
    b.y = state.cameraY + H + 20;
    state.bubbles.push(b);
  }

  // Fish.
  for (let i = state.fish.length - 1; i >= 0; i--) {
    const f = state.fish[i];
    updateFish(f, dt, state.time);
    if (f.x < -90 || f.x > W + 90) {
      state.fish.splice(i, 1);
      continue;
    }
    const d = Math.hypot(f.x - diver.x, f.y - diver.y);
    if (d < 44 + f.size * 0.5) {
      const res = addCatch(state.score, f.type, f.value, FISH_TYPES[f.type].label);
      spawnCatchBurst(state.particles, f.x, f.y, FISH_TYPES[f.type].color);
      state.popups.push({
        x: f.x, y: f.y - 20, text: `+${res.gained}`, age: 0, life: 0.9, color: f.type === 'gold' ? '#ffd94a' : '#bfefff',
      });
      if (f.type === 'gold') playGold();
      else playCatch(state.score.combo);
      state.fish.splice(i, 1);
    }
  }

  // Mines.
  for (let i = state.mines.length - 1; i >= 0; i--) {
    const m = state.mines[i];
    updateMine(m, dt, state.time);
    if (m.y < state.cameraY - 60 || m.y > state.cameraY + H + 60) {
      state.mines.splice(i, 1);
      continue;
    }
    if (Math.hypot(m.x - diver.x, m.y - diver.y) < m.radius + DIVER_RADIUS - 4) {
      hurtDiver('HIT A SEA MINE');
      state.mines.splice(i, 1);
    }
  }

  // Jellyfish.
  for (let i = state.jellies.length - 1; i >= 0; i--) {
    const j = state.jellies[i];
    updateJelly(j, dt, state.time);
    if (j.x < -90 || j.x > W + 90) {
      state.jellies.splice(i, 1);
      continue;
    }
    if (Math.hypot(j.x - diver.x, j.y - diver.y) < j.radius + DIVER_RADIUS - 6) {
      hurtDiver('STUNG BY A JELLYFISH');
      state.jellies.splice(i, 1);
    }
  }

  // Bubbles.
  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    updateBubble(b, dt, state.time);
    if (b.y < state.cameraY - 40) {
      state.bubbles.splice(i, 1);
      continue;
    }
    if (Math.hypot(b.x - diver.x, b.y - diver.y) < b.radius + 24) {
      refillOxygen(state.oxygen, BUBBLE_REFILL);
      state.popups.push({ x: b.x, y: b.y - 16, text: '+O2', age: 0, life: 0.9, color: '#a5ecff' });
      playBubble();
      state.bubbles.splice(i, 1);
    }
  }

  updateParticles(state.particles, dt);
  updatePopups(dt);
  if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt * 2.2);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
}

function updatePopups(dt) {
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.age += dt;
    p.y -= 34 * dt;
    if (p.age >= p.life) state.popups.splice(i, 1);
  }
}

function updateTitle(dt) {
  state.titleFishTimer -= dt;
  for (let i = state.fish.length - 1; i >= 0; i--) {
    const f = state.fish[i];
    updateFish(f, dt, state.time);
    if (f.x < -90 || f.x > W + 90) state.fish.splice(i, 1);
  }
  if (state.titleFishTimer <= 0 && state.fish.length < 8) {
    state.titleFishTimer = 1.4;
    const f = spawnFish(state.rng, 0, W, H, state.rng() < 0.5 ? 'left' : 'right');
    f.y = 90 + state.rng() * (H - 160);
    state.fish.push(f);
  }
  updateParticles(state.particles, dt);
}

function render() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawWorld(ctx, state);

  ctx.save();
  ctx.translate(0, -state.cameraY);
  for (const b of state.bubbles) drawBubble(ctx, b, state.time);
  for (const m of state.mines) drawMine(ctx, m, state.time);
  for (const j of state.jellies) drawJelly(ctx, j, state.time);
  for (const f of state.fish) drawFish(ctx, f, state.time);
  drawParticles(ctx, state.particles);
  drawDiver(ctx, state.diver, state.time);
  drawPopups(ctx);
  ctx.restore();

  if (state.mode === 'play' || state.mode === 'pause') {
    drawHud(ctx, state);
    if (state.banner) {
      drawCenterBanner(ctx, state.banner.text, state.banner.sub, Math.min(1, state.banner.timer));
    }
    if (state.mode === 'pause') drawPauseOverlay();
    drawControlsHint();
  } else if (state.mode === 'title') {
    drawHud(ctx, state);
    drawTitleOverlay();
  } else if (state.mode === 'over') {
    // No HUD here: the overlay carries the final score and stats, and the
    // HUD's low-oxygen warning would collide with the cause line.
    drawGameOverOverlay();
  }
  drawHitFlash(ctx, state.hitFlash);
  ctx.restore();
}

function drawPopups(ctx2) {
  for (const p of state.popups) {
    const frac = 1 - p.age / p.life;
    ctx2.globalAlpha = frac;
    ctx2.fillStyle = p.color;
    ctx2.font = 'bold 20px sans-serif';
    ctx2.textAlign = 'center';
    ctx2.textBaseline = 'middle';
    ctx2.fillText(p.text, p.x, p.y);
  }
  ctx2.globalAlpha = 1;
}

function drawControlsHint() {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARROWS / WASD / MOUSE — SWIM    ·    SPACE — DASH    ·    P — PAUSE    ·    R — RESTART    ·    M — MUTE', W / 2, H - 12);
  ctx.restore();
}

function drawTitleOverlay() {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 8, 18, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('M A K E . F U N   A R C A D E', W / 2, 106);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.shadowColor = 'rgba(77, 227, 255, 0.9)';
  ctx.shadowBlur = 24;
  ctx.fillText('ABYSSAL ANGLER', W / 2, 156);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('— LUMEN DIVE —', W / 2, 196);

  ctx.fillStyle = '#dff4ff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Catch the glowing fish. Dodge the mines and jellyfish. Mind your oxygen.', W / 2, 238);
  ctx.fillText('The deeper you dive, the richer the catch — and the darker the water.', W / 2, 264);

  const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO DIVE', W / 2, 318);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#9fd8ef';
  ctx.font = '15px sans-serif';
  ctx.fillText('MOVE  Arrows / WASD / Mouse      DASH  Space      PAUSE  P      RESTART  R', W / 2, 360);
  ctx.fillText('Glowfish +10   ·   Violetfin +25   ·   Abyss Goldfish +50 (deep only)   ·   Chain catches for x2 / x3 / x5', W / 2, 386);

  if (state.score.best > 0) {
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`BEST DIVE: ${state.score.best}`, W / 2, 424);
  }
  ctx.restore();
}

function drawPauseOverlay() {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 8, 18, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px sans-serif';
  ctx.shadowColor = 'rgba(77, 227, 255, 0.9)';
  ctx.shadowBlur = 18;
  ctx.fillText('PAUSED', W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bfe6ff';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep diving, or R to start over', W / 2, 262);
  ctx.restore();
}

function drawGameOverOverlay() {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 4, 10, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ff6a5e';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(state.cause || 'DIVE OVER', W / 2, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 90, 0.7)';
  ctx.shadowBlur = 20;
  ctx.fillText('DIVE OVER', W / 2, 132);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('F I N A L   S C O R E', W / 2, 178);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px sans-serif';
  ctx.shadowColor = 'rgba(255, 217, 74, 0.9)';
  ctx.shadowBlur = 22;
  ctx.fillText(String(state.score.points), W / 2, 232);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#dff4ff';
  ctx.font = '19px sans-serif';
  const stats = [
    `MAX DEPTH  ${Math.floor(state.maxDepth)} m  ·  ZONE ${state.zoneIndex + 1} ${ZONES[state.zoneIndex].name}`,
    `FISH CAUGHT  ${state.score.caught}  ·  RAREST  ${state.score.rarest || '—'}`,
    `BEST DIVE  ${state.score.best}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, W / 2, 296 + i * 30));

  const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS R TO DIVE AGAIN', W / 2, 412);
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ------------------------------------------------------------------ loop

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  state.time += dt;

  if (wasPressed(input, 'KeyM')) toggleMute();
  if (wasPressed(input, 'KeyR') && state.mode !== 'title') startGame();
  if (state.mode === 'title') {
    if (wasPressed(input, 'Enter', 'Space') || input.mouseDown) startGame();
    updateTitle(dt);
  } else if (state.mode === 'play') {
    if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) {
      state.mode = 'pause';
    } else {
      if (wasPressed(input, 'Space')) {
        ensureAudio();
        if (startDash(state.diver)) playDash();
      }
      updatePlay(dt);
    }
  } else if (state.mode === 'pause') {
    if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape') || wasPressed(input, 'Enter')) {
      state.mode = 'play';
    }
  } else if (state.mode === 'over') {
    if (wasPressed(input, 'Enter', 'Space') || input.mouseDown) startGame();
    updateTitle(dt);
  }
  if (wasPressed(input, 'Space')) ensureAudio();

  clearPressed(input);
  render();
  requestAnimationFrame(frame);
}

// Debug hook for automated play-testing: lets a test driver read the live
// game state (mode, score, lives, oxygen) without touching the game.
window.__abyssal = {
  getState: () => ({
    mode: state.mode,
    score: state.score.points,
    lives: state.lives,
    oxygen: Math.round(state.oxygen.value),
    depth: Math.floor(state.depth),
    zone: state.zoneIndex + 1,
    fish: state.fish.length,
    mines: state.mines.length,
  }),
};

// Deterministic screenshot mode: ?shot=start|play|deep|end&seed=N
const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
if (shotKind) {
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  state = buildShotScene(shotKind, seed);
  state.rng = makeRng(seed);
  render();
} else {
  requestAnimationFrame(frame);
}
