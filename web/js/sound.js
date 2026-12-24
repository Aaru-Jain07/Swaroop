// Plays the vibration signal itself through the speaker. One context, opened only by a tap.
let ac, src, gain; export let playing = false;
export async function hear(x, fs, { loud = 1 } = {}) {
  ac ??= new (window.AudioContext || window.webkitAudioContext)(); await ac.resume(); const b = ac.createBuffer(1, x.length, fs), d = b.getChannelData(0); let m = .16; for (const v of x) m = Math.max(m, Math.abs(v) * .7);
  const F = Math.min(600, x.length >> 3); for (let i = 0; i < x.length; i++) d[i] = Math.tanh(x[i] / m * 1.1) * .8 * Math.min(1, i / F, (x.length - i) / F);
  const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const g = ac.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.55 * loud, ac.currentTime + .12); s.connect(g).connect(ac.destination); hush(); s.start(); src = s; gain = g; playing = true;
}
export function hush() { if (src) { const s = src, g = gain; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { try { s.stop(); } catch {} }, 300); src = null; } playing = false; }
