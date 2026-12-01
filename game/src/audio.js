// Synthetic sound: pure WebAudio, no audio files, no network.
// Every effect is a tiny oscillator envelope built on the fly.

let audioCtx = null;
let masterGain = null;
let muted = false;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    audioCtx = new Ctor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.35;
    masterGain.connect(audioCtx.destination);
    return true;
  } catch (err) {
    return false;
  }
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.35;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type, volume, slideTo) {
  if (!audioCtx || !masterGain || muted) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch (err) {
    // Audio is decoration; never let it break the game.
  }
}

function noiseBurst(duration, volume, lowFreq) {
  if (!audioCtx || !masterGain || muted) return;
  try {
    const now = audioCtx.currentTime;
    const len = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
  } catch (err) {
    // Audio is decoration; never let it break the game.
  }
}

export function playCatch(combo) {
  const base = 520 + Math.min(combo, 8) * 55;
  tone(base, 0.12, 'sine', 0.5, base * 1.6);
  tone(base * 2, 0.08, 'triangle', 0.18);
}

export function playGold() {
  tone(660, 0.14, 'sine', 0.5, 990);
  setTimeout(() => tone(990, 0.16, 'sine', 0.45, 1320), 70);
  setTimeout(() => tone(1320, 0.22, 'sine', 0.4, 1760), 150);
}

export function playBubble() {
  tone(300, 0.18, 'sine', 0.35, 720);
}

export function playHit() {
  noiseBurst(0.3, 0.6, 900);
  tone(160, 0.3, 'sawtooth', 0.4, 55);
}

export function playAlarm() {
  tone(880, 0.12, 'square', 0.16, 880);
  setTimeout(() => tone(660, 0.12, 'square', 0.16, 660), 160);
}

export function playDash() {
  noiseBurst(0.14, 0.3, 2400);
}

export function playGameOver() {
  tone(392, 0.3, 'triangle', 0.4, 392);
  setTimeout(() => tone(311, 0.3, 'triangle', 0.4, 311), 220);
  setTimeout(() => tone(233, 0.55, 'triangle', 0.4, 220), 440);
}

export function playStart() {
  tone(262, 0.12, 'triangle', 0.4, 262);
  setTimeout(() => tone(392, 0.12, 'triangle', 0.4, 392), 110);
  setTimeout(() => tone(523, 0.2, 'triangle', 0.4, 523), 220);
}

export function playZone() {
  tone(440, 0.1, 'sine', 0.3, 587);
  setTimeout(() => tone(587, 0.16, 'sine', 0.3, 587), 100);
}
