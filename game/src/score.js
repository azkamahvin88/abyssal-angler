// Score, combo multiplier and the local best. Catching fish in a row
// without taking a hit raises the multiplier: x2, x3, x5. One hit resets it.

export const COMBO_STEPS = [1, 2, 3, 5];
export const COMBO_WINDOW = 6; // seconds to keep the chain alive

export function createScore() {
  return {
    points: 0,
    combo: 0, // consecutive catches since the last hit
    comboTimer: 0,
    caught: 0,
    rarest: null,
    best: loadBest(),
  };
}

export function multiplier(score) {
  const step = Math.min(score.combo, COMBO_STEPS.length - 1);
  return COMBO_STEPS[step];
}

export function addCatch(score, fishType, fishValue, fishLabel) {
  score.combo += 1;
  score.comboTimer = COMBO_WINDOW;
  const mult = multiplier(score);
  const gained = fishValue * mult;
  score.points += gained;
  score.caught += 1;
  if (fishType === 'gold' || (fishType === 'rare' && score.rarest !== 'gold')) {
    score.rarest = fishType === 'gold' ? 'Abyss Goldfish' : 'Violetfin';
  } else if (!score.rarest) {
    score.rarest = fishLabel;
  }
  return { gained, mult };
}

export function breakCombo(score) {
  score.combo = 0;
  score.comboTimer = 0;
}

export function tickCombo(score, dt) {
  if (score.comboTimer > 0) {
    score.comboTimer -= dt;
    if (score.comboTimer <= 0) score.combo = 0;
  }
}

export function saveBest(score) {
  if (score.points > score.best) {
    score.best = score.points;
    try {
      window.localStorage.setItem('abyssal-angler-best', String(score.best));
    } catch (err) {
      // Storage may be blocked on hosted pages; the best still shows in-run.
    }
  }
  return score.best;
}

export function loadBest() {
  try {
    const raw = window.localStorage.getItem('abyssal-angler-best');
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch (err) {
    return 0;
  }
}
