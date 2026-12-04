// Tiny WebAudio synth: engine hum, scan pings and discovery chimes.
// Starts only after the first user gesture, as browsers require.
let ctx = null;
let engineGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 52;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 220;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    osc.connect(filter).connect(engineGain).connect(ctx.destination);
    osc.start();
  } catch { ctx = null; }
}

export function setEngine(level) {
  if (!ctx || !engineGain) return;
  engineGain.gain.setTargetAtTime(Math.min(0.05, level * 0.05), ctx.currentTime, 0.08);
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  scanTick: () => tone(880, 0.07, 'sine', 0.03),
  discovered: () => { tone(523, 0.18, 'sine', 0.09); tone(784, 0.24, 'sine', 0.09, null, 0.1); tone(1046, 0.34, 'sine', 0.08, null, 0.2); },
  collect: () => tone(660, 0.12, 'triangle', 0.09, 990),
  dock: () => { tone(392, 0.16, 'triangle', 0.08); tone(587, 0.22, 'triangle', 0.08, null, 0.12); },
  alarm: () => tone(196, 0.22, 'square', 0.05, 147),
  warp: () => tone(110, 0.9, 'sawtooth', 0.06, 880),
  denied: () => tone(220, 0.14, 'square', 0.04, 185),
};
