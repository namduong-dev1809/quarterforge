// Tiny WebAudio blips, made on the fly (no sound files): coin clinks, build thunks, a sour buzz
// for bad news and a chime when a game board is done.

let ctx = null, muted = false;

function tone(freq, dur, type = 'square', vol = 0.05, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new AudioContext();
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio unavailable: play silent */ }
}

export const sfx = {
  coin: () => { tone(1320, 0.06, 'square', 0.025); setTimeout(() => tone(1760, 0.08, 'square', 0.02), 50); },
  build: () => tone(160, 0.18, 'triangle', 0.09, -60),
  click: () => tone(660, 0.04, 'square', 0.03),
  bad: () => tone(220, 0.3, 'sawtooth', 0.04, -90),
  done: () => [523, 659, 784].forEach((f, k) => setTimeout(() => tone(f, 0.12, 'triangle', 0.06), k * 90)),
};
export function toggleMute() { muted = !muted; return muted; }
