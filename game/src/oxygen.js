// Oxygen: the clock that ends every dive. It drains steadily, faster in
// the deep zones, and only bubbles refill it. Run dry and the dive ends.

export const OXYGEN_MAX = 100;
export const OXYGEN_DRAIN_BASE = 1.6; // points per second in the sunlit zone
export const BUBBLE_REFILL = 14;

export function createOxygen() {
  return { value: OXYGEN_MAX, lowWarned: false };
}

export function drainOxygen(oxygen, zoneIndex, dt) {
  const rate = OXYGEN_DRAIN_BASE * (1 + zoneIndex * 0.35);
  oxygen.value = Math.max(0, oxygen.value - rate * dt);
  return oxygen.value;
}

export function refillOxygen(oxygen, amount) {
  oxygen.value = Math.min(OXYGEN_MAX, oxygen.value + amount);
}

export function oxygenLow(oxygen) {
  return oxygen.value <= 25;
}

export function oxygenEmpty(oxygen) {
  return oxygen.value <= 0;
}

export function spawnBubble(rng, viewWidth, viewHeight) {
  return {
    kind: 'bubble',
    x: 50 + rng() * (viewWidth - 100),
    y: viewHeight + 20,
    radius: 9 + rng() * 7,
    vy: -(34 + rng() * 30),
    wobble: rng() * Math.PI * 2,
    wobbleSpeed: 1.5 + rng() * 2,
  };
}

export function updateBubble(bubble, dt, time) {
  bubble.y += bubble.vy * dt;
  bubble.x += Math.sin(time * bubble.wobbleSpeed + bubble.wobble) * 18 * dt;
}

export function drawBubble(ctx, bubble, time) {
  ctx.save();
  ctx.translate(bubble.x, bubble.y);
  const g = ctx.createRadialGradient(
    -bubble.radius * 0.3,
    -bubble.radius * 0.3,
    bubble.radius * 0.1,
    0,
    0,
    bubble.radius,
  );
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.5, 'rgba(160, 220, 255, 0.35)');
  g.addColorStop(1, 'rgba(160, 220, 255, 0.08)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, bubble.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Little "O2" tag so the pickup reads at a glance.
  ctx.fillStyle = '#dff4ff';
  ctx.font = `bold ${Math.max(9, bubble.radius * 0.8)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('O2', 0, 1);
  ctx.restore();
}
