// Synthesized WebAudio: granite rumble, stone clicks, brush swish, a
// scoring chime and a club-room murmur. No audio files, nothing loads over
// the network, and everything starts only after a user gesture.

let ctx = null;
let master = null;
let rumbleGain = null;
let rumbleFilter = null;
let muted = false;

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  let seed = 22222;
  for (let i = 0; i < data.length; i++) {
    // Pinkish noise from a small deterministic generator, low-passed in place.
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const white = (seed / 0x40000000) - 1;
    last = last * 0.72 + white * 0.28;
    data[i] = last * 2.4;
  }
  return buffer;
}

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(ctx.destination);
  // Continuous stone rumble, gain driven by the sliding stone's speed.
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(2);
  source.loop = true;
  rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = 'lowpass';
  rumbleFilter.frequency.value = 320;
  rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0;
  source.connect(rumbleFilter).connect(rumbleGain).connect(master);
  source.start();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.8;
}

export function setRumble(speed, sweeping) {
  if (!ctx || !rumbleGain) return;
  const level = Math.min(0.5, speed / 700) * (speed > 8 ? 1 : 0);
  rumbleGain.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
  rumbleFilter.frequency.setTargetAtTime(
    sweeping ? 900 : 320 + speed * 0.7, ctx.currentTime, 0.1);
}

// Granite on granite: a short bright clack scaled by impact.
export function stoneClick(impact) {
  if (!ctx || impact <= 0.02) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + impact * 900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05 + impact * 0.4, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.12);
}

export function brushSwish(strength) {
  if (!ctx || strength <= 0.05) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(0.18);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.02 + strength * 0.1, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  source.connect(filter).connect(gain).connect(master);
  source.start(t);
}

export function uiClick() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 660;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.09);
}

// Two soft notes when an end is scored; a warm swell for a big takeout.
export function scoreChime(playerScored) {
  if (!ctx) return;
  const notes = playerScored ? [523.25, 783.99] : [392, 329.63];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.16;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.75);
  });
}

export function crowdSwell() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(1.6);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(600, t);
  filter.frequency.linearRampToValueAtTime(1100, t + 0.5);
  filter.Q.value = 0.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.14, t + 0.45);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
  source.connect(filter).connect(gain).connect(master);
  source.start(t);
}
