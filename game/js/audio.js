// audio.js — all sound is synthesized with WebAudio; no audio files.
// Gentle water noise, cast whoosh, nibble blips, the bite splash, reel
// clicks whose rate follows tension, and a soft chime when a catch lands.

let ctx = null, master = null, waterGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Looping filtered noise = lapping water.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 520;
    waterGain = ctx.createGain(); waterGain.gain.value = 0.05;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = 0.13; lfoG.gain.value = 0.022;
    lfo.connect(lfoG); lfoG.connect(waterGain.gain);
    src.connect(filt); filt.connect(waterGain); waterGain.connect(master);
    src.start(); lfo.start();
  } catch (e) { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}

function noiseBurst(dur, freq, vol, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

export const sfx = {
  cast()    { noiseBurst(0.35, 1400, 0.10); tone(620, 0.3, 'sine', 0.05, 240); },
  plop()    { tone(340, 0.16, 'sine', 0.18, 90); noiseBurst(0.12, 700, 0.08); },
  nibble()  { tone(880, 0.07, 'triangle', 0.07); },
  bite()    { noiseBurst(0.3, 900, 0.22); tone(1180, 0.14, 'triangle', 0.14); tone(1560, 0.2, 'triangle', 0.12, null, 0.07); },
  hook()    { tone(520, 0.18, 'triangle', 0.16, 900); noiseBurst(0.2, 1100, 0.14); },
  miss()    { tone(300, 0.25, 'sine', 0.1, 160); },
  snap()    { noiseBurst(0.08, 2600, 0.25); tone(1400, 0.3, 'sawtooth', 0.06, 200); },
  splash(big = 1) { noiseBurst(0.35 * big, 800, 0.16 * big); },
  reelTick(tension) { tone(1500 + tension * 9, 0.03, 'square', 0.028); },
  strain()  { tone(96, 0.22, 'sawtooth', 0.05, 82); },
  landed(rarity = 0) {
    const base = [523, 587, 659, 784];
    base.forEach((f, i) => tone(f * (1 + rarity * 0.12), 0.34, 'triangle', 0.14, null, i * 0.09));
    if (rarity >= 2) [1046, 1318, 1568].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, 0.36 + i * 0.1));
    noiseBurst(0.4, 650, 0.15);
  },
  coin()    { tone(1320, 0.09, 'square', 0.06); tone(1760, 0.16, 'square', 0.06, null, 0.07); },
  buy()     { tone(784, 0.12, 'triangle', 0.12); tone(1046, 0.2, 'triangle', 0.12, null, 0.08); },
  quest()   { [659, 784, 988].forEach((f, i) => tone(f, 0.26, 'triangle', 0.12, null, i * 0.08)); },
  ui()      { tone(700, 0.05, 'triangle', 0.05); },
  dayEnd()  { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, 'sine', 0.1, null, i * 0.16)); },
};
