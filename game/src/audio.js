// Synthesised WebAudio: summon chimes, battle hits, snare snaps and a soft
// sky-arena hum. No audio files, everything is oscillators and noise.

let ctx = null;
let muted = false;

export function initAudio() {
  if (ctx || typeof window === 'undefined') return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    startAmbience();
  } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain = 0.15, freq = 900) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start();
}

function startAmbience() {
  // Slow pentatonic plucks over a low hum — the arena breathing.
  tone(110, 4, 'sine', 0.03);
  const notes = [523.25, 587.33, 659.25, 783.99, 880];
  const pluck = () => {
    if (!muted) tone(notes[Math.floor(Math.random() * notes.length)], 1.6, 'triangle', 0.035);
    setTimeout(pluck, 2600 + Math.random() * 2400);
  };
  setTimeout(pluck, 800);
}

export const sfx = {
  summon() { tone(392, 0.5, 'triangle', 0.14, 784); tone(784, 0.7, 'sine', 0.1, 1174, 0.12); noiseBurst(0.35, 0.06, 2400); },
  attack() { noiseBurst(0.18, 0.2, 500); tone(180, 0.25, 'sawtooth', 0.08, 60); },
  destroy() { noiseBurst(0.4, 0.18, 300); tone(90, 0.5, 'sine', 0.16, 40); },
  spell() { tone(880, 0.4, 'sine', 0.1, 1760); tone(1320, 0.5, 'triangle', 0.07, 1980, 0.08); },
  trap() { tone(1400, 0.12, 'square', 0.06, 700); noiseBurst(0.12, 0.12, 1800); },
  draw() { noiseBurst(0.08, 0.05, 3200); },
  hurt() { tone(220, 0.3, 'sawtooth', 0.1, 110); },
  heal() { tone(659, 0.5, 'sine', 0.09, 988); },
  click() { tone(700, 0.06, 'triangle', 0.05); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, 'triangle', 0.11, null, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.8, 'sine', 0.1, null, i * 0.18)); },
};
