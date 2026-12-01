// World rendering: the water column itself — depth-graded gradient,
// sun rays near the surface, drifting marine snow, distant rock
// silhouettes and swaying kelp at the trench floor, plus the particles
// a catch or a hit throws off.

import { ZONES } from './zones.js';

const W = 1280;
const H = 480;

export function createParticles() {
  return [];
}

export function spawnCatchBurst(particles, x, y, color) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 60 + Math.random() * 140;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 30,
      life: 0.5 + Math.random() * 0.3,
      age: 0,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

export function spawnHitBurst(particles, x, y) {
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 220;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.4 + Math.random() * 0.4,
      age: 0,
      size: 2 + Math.random() * 4,
      color: i % 3 === 0 ? '#ffffff' : '#ff5a4e',
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy = p.vy * (1 - 2.2 * dt) - 24 * dt;
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const frac = 1 - p.age / p.life;
    ctx.globalAlpha = frac;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * frac + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, state) {
  const zone = ZONES[state.zoneIndex];
  const depth = state.depth;

  // Water gradient for the current zone.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, zone.top);
  grad.addColorStop(1, zone.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Sun rays, only where the sun still reaches.
  if (zone.rayAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = zone.rayAlpha;
    ctx.fillStyle = '#cfeeff';
    for (let i = 0; i < 5; i++) {
      const x0 = 120 + i * 240 + Math.sin(state.time * 0.2 + i * 1.7) * 30;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 70, 0);
      ctx.lineTo(x0 + 200, H);
      ctx.lineTo(x0 + 60, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Distant rock silhouettes, parallax with depth.
  drawRocks(ctx, state);

  // Marine snow: tiny drifting motes, seeded per depth band so the
  // scene stays stable while the diver swims.
  drawSnow(ctx, state);

  // Kelp swaying at the bottom edge in the shallow zones.
  if (state.zoneIndex <= 1) drawKelp(ctx, state);

  // Vignette: the deep is dark at the edges.
  const vig = ctx.createRadialGradient(
    W / 2, H / 2, H * 0.45,
    W / 2, H / 2, W * 0.62,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(0,0,0,${0.25 + state.zoneIndex * 0.12})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function drawRocks(ctx, state) {
  const offset = (state.cameraY * 0.35) % 320;
  ctx.fillStyle = 'rgba(2, 10, 20, 0.55)';
  for (let i = -1; i < 5; i++) {
    const x = i * 320 + 80 - offset;
    const h = 60 + ((i * 67) % 50);
    ctx.beginPath();
    ctx.moveTo(x - 130, H);
    ctx.lineTo(x - 40, H - h);
    ctx.lineTo(x + 50, H - h * 0.7);
    ctx.lineTo(x + 140, H);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSnow(ctx, state) {
  // Deterministic pseudo-random motes from a fixed hash of index + band.
  const band = Math.floor(state.cameraY / 480);
  ctx.fillStyle = 'rgba(220, 240, 255, 0.5)';
  for (let i = 0; i < 70; i++) {
    const h1 = hash(i * 3 + band * 91);
    const h2 = hash(i * 7 + band * 57);
    const x = h1 * W;
    const y = ((h2 * H + state.time * (6 + h1 * 10)) % H);
    const r = 0.6 + h1 * 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKelp(ctx, state) {
  ctx.strokeStyle = 'rgba(30, 120, 80, 0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 150 + ((i * 53) % 40);
    const sway = Math.sin(state.time * 1.1 + i * 1.3) * 14;
    const h = 50 + ((i * 37) % 60);
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.5, H - h * 0.6, x + sway, H - h);
    ctx.stroke();
  }
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
