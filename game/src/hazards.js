// Hazards: spiked sea mines and drifting jellyfish. Both cost one heart
// on contact. Mines are the readable, stationary threat; jellyfish drift
// and pulse, and their sting is just as costly.

export function spawnMine(rng, zoneIndex, viewWidth, viewHeight) {
  return {
    kind: 'mine',
    x: 60 + rng() * (viewWidth - 120),
    y: 70 + rng() * (viewHeight - 140),
    radius: 15 + rng() * 7 + zoneIndex * 1.5,
    phase: rng() * Math.PI * 2,
    pulseSpeed: 1.6 + rng() * 1.4,
    drift: (rng() - 0.5) * 14,
    blink: rng() * Math.PI * 2,
  };
}

export function spawnJelly(rng, zoneIndex, viewWidth, viewHeight, fromSide) {
  const dir = fromSide === 'left' ? 1 : -1;
  return {
    kind: 'jelly',
    x: fromSide === 'left' ? -50 : viewWidth + 50,
    y: 60 + rng() * (viewHeight - 120),
    vx: dir * (22 + rng() * 26 + zoneIndex * 8),
    radius: 17 + rng() * 8,
    phase: rng() * Math.PI * 2,
    pulseSpeed: 2.2 + rng() * 1.2,
    swayAmp: 18 + rng() * 22,
    swaySpeed: 0.7 + rng() * 0.8,
  };
}

export function updateMine(mine, dt, time) {
  mine.x += mine.drift * dt;
  if (mine.x < 30) mine.x = 30;
  if (mine.x > 1250) mine.x = 1250;
  mine.blink += dt * 3;
}

export function updateJelly(jelly, dt, time) {
  jelly.x += jelly.vx * dt;
  jelly.y += Math.sin(time * jelly.swaySpeed + jelly.phase) * jelly.swayAmp * dt;
}

export function drawMine(ctx, mine, time) {
  const pulse = 1 + Math.sin(time * mine.pulseSpeed + mine.phase) * 0.08;
  const r = mine.radius * pulse;
  ctx.save();
  ctx.translate(mine.x, mine.y);

  // Red warning glow.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 2.6);
  glow.addColorStop(0, 'rgba(255, 60, 60, 0.5)');
  glow.addColorStop(1, 'rgba(255, 60, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Spikes.
  ctx.strokeStyle = '#ff5a4e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + mine.phase * 0.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
    ctx.stroke();
  }

  // Body.
  const body = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
  body.addColorStop(0, '#5a2320');
  body.addColorStop(1, '#1c0a09');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff6a5e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Blinking core light.
  const on = Math.sin(mine.blink) > 0;
  ctx.fillStyle = on ? '#ff2e2e' : '#7a1414';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawJelly(ctx, jelly, time) {
  const pulse = 1 + Math.sin(time * jelly.pulseSpeed + jelly.phase) * 0.14;
  const r = jelly.radius * pulse;
  ctx.save();
  ctx.translate(jelly.x, jelly.y);

  // Violet glow.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 2.4);
  glow.addColorStop(0, 'rgba(190, 90, 255, 0.42)');
  glow.addColorStop(1, 'rgba(190, 90, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Tentacles.
  ctx.strokeStyle = 'rgba(220, 160, 255, 0.75)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(time * 3 + jelly.phase + i) * 6;
    ctx.beginPath();
    ctx.moveTo(i * r * 0.32, r * 0.35);
    ctx.quadraticCurveTo(
      i * r * 0.32 + sway,
      r * 0.9,
      i * r * 0.32 + sway * 1.6,
      r * 1.5,
    );
    ctx.stroke();
  }

  // Dome.
  const dome = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
  dome.addColorStop(0, 'rgba(235, 200, 255, 0.95)');
  dome.addColorStop(0.6, 'rgba(178, 102, 255, 0.85)');
  dome.addColorStop(1, 'rgba(120, 40, 200, 0.7)');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Inner spots.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.35, r * 0.12, 0, Math.PI * 2);
  ctx.arc(r * 0.25, -r * 0.5, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
