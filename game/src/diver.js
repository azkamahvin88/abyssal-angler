// The diver: a small scuba diver with a lamp. Movement, dash, lamp glow,
// damage flashes and the little kick of the fins.

export const DIVER_RADIUS = 20;
export const DIVER_SPEED = 265;
export const DIVER_DASH_SPEED = 640;
export const DIVER_DASH_TIME = 0.16;
export const DIVER_DASH_COOLDOWN = 1.1;

export function createDiver(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 1,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
    kickPhase: 0,
    lampFlicker: 0,
  };
}

export function resetDiver(diver, x, y) {
  diver.x = x;
  diver.y = y;
  diver.vx = 0;
  diver.vy = 0;
  diver.facing = 1;
  diver.dashTime = 0;
  diver.dashCooldown = 0;
  diver.invulnerable = 0;
}

export function startDash(diver) {
  if (diver.dashCooldown > 0 || diver.dashTime > 0) return false;
  diver.dashTime = DIVER_DASH_TIME;
  diver.dashCooldown = DIVER_DASH_COOLDOWN;
  return true;
}

export function updateDiver(diver, moveX, moveY, dt) {
  const mag = Math.hypot(moveX, moveY);
  let tx = 0;
  let ty = 0;
  if (mag > 0.01) {
    tx = (moveX / mag) * DIVER_SPEED;
    ty = (moveY / mag) * DIVER_SPEED;
  }
  if (diver.dashTime > 0) {
    diver.dashTime -= dt;
    const dirX = mag > 0.01 ? moveX / mag : diver.facing;
    const dirY = mag > 0.01 ? moveY / mag : 0;
    tx = dirX * DIVER_DASH_SPEED;
    ty = dirY * DIVER_DASH_SPEED;
  }
  if (diver.dashCooldown > 0) diver.dashCooldown -= dt;
  if (diver.invulnerable > 0) diver.invulnerable -= dt;

  // Smooth acceleration toward the target velocity: same-frame response,
  // no floaty lag.
  const k = 1 - Math.exp(-14 * dt);
  diver.vx += (tx - diver.vx) * k;
  diver.vy += (ty - diver.vy) * k;
  diver.x += diver.vx * dt;
  diver.y += diver.vy * dt;
  if (Math.abs(diver.vx) > 12) diver.facing = diver.vx > 0 ? 1 : -1;
  diver.kickPhase += dt * (6 + Math.hypot(diver.vx, diver.vy) / 40);
  diver.lampFlicker = Math.sin(diver.kickPhase * 0.7) * 0.05;
}

export function drawDiver(ctx, diver, time) {
  const blink = diver.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(diver.x, diver.y);
  if (blink) ctx.globalAlpha = 0.35;

  // Lamp glow, the diver's signature halo.
  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 150);
  glow.addColorStop(0, 'rgba(255, 240, 170, 0.34)');
  glow.addColorStop(0.5, 'rgba(255, 220, 120, 0.10)');
  glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.fill();

  // Light cone ahead of the lamp.
  ctx.save();
  ctx.rotate(diver.facing === 1 ? 0 : Math.PI);
  const cone = ctx.createLinearGradient(14, 0, 190, 0);
  cone.addColorStop(0, `rgba(255, 244, 190, ${0.22 + diver.lampFlicker})`);
  cone.addColorStop(1, 'rgba(255, 244, 190, 0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(190, -46);
  ctx.lineTo(190, 46);
  ctx.lineTo(14, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const s = diver.facing;
  ctx.scale(s, 1);
  const kick = Math.sin(diver.kickPhase) * 7;

  // Fins.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(-34, -10 + kick);
  ctx.lineTo(-30, 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(-34, 10 - kick);
  ctx.lineTo(-30, -2);
  ctx.closePath();
  ctx.fill();

  // Body (wetsuit).
  ctx.fillStyle = '#1d4e6b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f7ea8';
  ctx.beginPath();
  ctx.ellipse(2, -3, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tank on the back.
  ctx.fillStyle = '#c8d2d8';
  ctx.fillRect(-14, -16, 22, 7);
  ctx.fillStyle = '#e8b23a';
  ctx.fillRect(-14, -16, 4, 7);

  // Helmet + lamp.
  ctx.fillStyle = '#f4f7f8';
  ctx.beginPath();
  ctx.arc(15, -2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12303f';
  ctx.beginPath();
  ctx.arc(18, -2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath();
  ctx.arc(24, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Arm reaching forward with the net.
  ctx.strokeStyle = '#1d4e6b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, 4);
  ctx.lineTo(22, 10);
  ctx.stroke();
  ctx.strokeStyle = '#dfe9ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(30, 12, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(22, 10);
  ctx.lineTo(30, 12);
  ctx.stroke();

  ctx.restore();
}
