// TUMBLEWORKS sound: tiny WebAudio synth, no audio files.
// Every effect is an oscillator or filtered noise burst built in code.
let ctx = null;
let enabled = true;
let muted = false;

function audio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSoundEnabled(on) { enabled = on; }
export function toggleSound() { enabled = !enabled; return enabled; }
export function isSoundEnabled() { return enabled; }

function tone(freq, dur, type, gain, slideTo) {
  if (!enabled || muted) return;
  const ac = audio(); if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g); g.connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + dur + 0.02);
}

function noiseBurst(dur, gain, lowFreq) {
  if (!enabled || muted) return;
  const ac = audio(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = lowFreq || 800;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain || 0.2, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  src.connect(filter); filter.connect(g); g.connect(ac.destination);
  src.start();
}

export function playClick() { tone(660, 0.06, 'square', 0.06); }
export function playPlace() { tone(320, 0.09, 'triangle', 0.14, 180); }
export function playThud(strength) {
  const s = Math.min(1, strength || 0.3);
  noiseBurst(0.12, 0.08 + s * 0.16, 300 + s * 400);
  tone(90, 0.12, 'sine', 0.1 + s * 0.12, 45);
}
export function playBoom() {
  noiseBurst(0.7, 0.5, 500);
  tone(70, 0.6, 'sine', 0.35, 28);
  tone(220, 0.25, 'sawtooth', 0.12, 60);
}
export function playChime() {
  tone(523, 0.18, 'sine', 0.14);
  setTimeout(() => tone(659, 0.18, 'sine', 0.14), 90);
  setTimeout(() => tone(784, 0.3, 'sine', 0.16), 180);
  setTimeout(() => tone(1046, 0.4, 'sine', 0.12), 270);
}
export function playErase() { tone(500, 0.12, 'sawtooth', 0.08, 120); }
export function setMuted(m) { muted = m; }
