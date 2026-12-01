// Glowing fish: the catch. Three kinds, each with its own value, colour,
// speed and depth range. Gold abyss fish only swim in the deep zones,
// so the points pay for the risk of diving down.

export const FISH_TYPES = {
  common: {
    label: 'Glowfish',
    value: 10,
    color: '#4de3ff',
    glow: 'rgba(77, 227, 255, 0.55)',
    minSize: 13,
    maxSize: 19,
    speedMin: 55,
    speedMax: 95,
    minZone: 0,
  },
  rare: {
    label: 'Violetfin',
    value: 25,
    color: '#c86bff',
    glow: 'rgba(200, 107, 255, 0.55)',
    minSize: 15,
    maxSize: 21,
    speedMin: 80,
    speedMax: 130,
    minZone: 0,
  },
  gold: {
    label: 'Abyss Goldfish',
    value: 50,
    color: '#ffd94a',
    glow: 'rgba(255, 217, 74, 0.65)',
    minSize: 16,
    maxSize: 22,
    speedMin: 110,
    speedMax: 165,
    minZone: 2,
  },
};

export function pickFishType(rng, zoneIndex) {
  const zone = zoneIndex;
  const roll = rng();
  const goldChance = zone >= 2 ? (zone === 2 ? 0.08 : 0.16) : 0;
  if (roll < goldChance) return 'gold';
  const rareChance = zone === 0 ? 0.12 : zone === 1 ? 0.2 : zone === 2 ? 0.26 : 0.3;
  if (roll < goldChance + rareChance) return 'rare';
  return 'common';
}

export function spawnFish(rng, zoneIndex, viewWidth, viewHeight, fromSide) {
  const type = pickFishType(rng, zoneIndex);
  const def = FISH_TYPES[type];
  const size = def.minSize + rng() * (def.maxSize - def.minSize);
  const dir = fromSide === 'left' ? 1 : -1;
  const speed = (def.speedMin + rng() * (def.speedMax - def.minSize)) * (0.9 + zoneIndex * 0.25);
  return {
    kind: 'fish',
    type,
    value: def.value,
    x: fromSide === 'left' ? -40 : viewWidth + 40,
    y: 60 + rng() * (viewHeight - 120),
    vx: dir * speed,
    vy: 0,
    size,
    phase: rng() * Math.PI * 2,
    bobAmp: 6 + rng() * 14,
    bobSpeed: 1.2 + rng() * 1.6,
  };
}

export function updateFish(fish, dt, time) {
  fish.x += fish.vx * dt;
  fish.y += Math.sin(time * fish.bobSpeed + fish.phase) * fish.bobAmp * dt;
}

export function drawFish(ctx, fish, time) {
  const def = FISH_TYPES[fish.type];
  const dir = fish.vx >= 0 ? 1 : -1;
  const wiggle = Math.sin(time * 9 + fish.phase) * 0.35;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(dir, 1);

  // Glow halo.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, fish.size * 2.6);
  glow.addColorStop(0, def.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, fish.size * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Tail.
  ctx.fillStyle = def.color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(-fish.size * 0.7, 0);
  ctx.lineTo(-fish.size * 1.5, -fish.size * 0.55 + wiggle * fish.size);
  ctx.lineTo(-fish.size * 1.5, fish.size * 0.55 + wiggle * fish.size);
  ctx.closePath();
  ctx.fill();

  // Body.
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, fish.size, fish.size * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly stripe.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(fish.size * 0.1, fish.size * 0.18, fish.size * 0.6, fish.size * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye.
  ctx.fillStyle = '#06121d';
  ctx.beginPath();
  ctx.arc(fish.size * 0.55, -fish.size * 0.12, fish.size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(fish.size * 0.58, -fish.size * 0.16, fish.size * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Gold fish wear a crown of light.
  if (fish.type === 'gold') {
    ctx.strokeStyle = 'rgba(255, 240, 160, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-fish.size * 0.2, -fish.size * 0.55);
    ctx.lineTo(0, -fish.size * 1.0);
    ctx.lineTo(fish.size * 0.2, -fish.size * 0.55);
    ctx.stroke();
  }
  ctx.restore();
}
