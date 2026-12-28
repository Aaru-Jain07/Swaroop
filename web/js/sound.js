// Plays the vibration signal itself. In the 3D view it comes from the part, so it gets louder as you lean in.
let ac, src, gain, pan; export let playing = false;
/** iPhones mute web audio when the silent switch is on, unless the page says it is playing media. Recording needs its own mode. */
export const session = m => { try { if (navigator.audioSession) navigator.audioSession.type = m; } catch {} };
const small = () => matchMedia('(pointer: coarse)').matches;
const ctx = async () => { if (navigator.audioSession?.type !== 'play-and-record') session('playback'); ac ??= new (window.AudioContext || window.webkitAudioContext)(); await ac.resume(); return ac; };
export async function hear(x, fs, { loud = 1, at = null } = {}) {
  await ctx(); const b = ac.createBuffer(1, x.length, fs), d = b.getChannelData(0); let m = .16; for (const v of x) m = Math.max(m, Math.abs(v) * .7);
  const F = Math.min(600, x.length >> 3); for (let i = 0; i < x.length; i++) d[i] = Math.tanh(x[i] / m * 1.1) * .8 * Math.min(1, i / F, (x.length - i) / F);
  hush(); const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const g = ac.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime((at || small() ? .95 : .55) * loud, ac.currentTime + .12); let out = s.connect(g);
  if (at) { pan = new PannerNode(ac, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: small() ? 4 : .75, rolloffFactor: 1.5, positionX: at.x, positionY: at.y, positionZ: at.z }); out = out.connect(pan); } else pan = null;
  out.connect(ac.destination); s.start(); src = s; gain = g; playing = true;
}
/** Where the listener's head is: call every frame with camera position, forward and up. */
export function ear(p, f, u) { if (!ac || !pan) return; const l = ac.listener; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); } }
export function hush() { if (src) { const s = src, g = gain; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { try { s.stop(); } catch {} }, 300); src = null; } playing = false; }
/** Short workshop sounds made on the spot: a bolt ratchet, a metal set-down, a switch. */
export async function tick(kind) { if (!ac) return; await ctx(); const n = { bolt: 6, set: 1, sw: 1 }[kind] || 1; for (let i = 0; i < n; i++) { const t = ac.currentTime + i * .075, N = ac.sampleRate * .09 | 0, b = ac.createBuffer(1, N, ac.sampleRate), d = b.getChannelData(0), f = { bolt: 2900, set: 340, sw: 1500 }[kind]; for (let k = 0; k < N; k++) { const q = k / ac.sampleRate; d[k] = (Math.random() * 2 - 1) * Math.exp(-q * 260) * .5 + Math.sin(q * 6.283 * f) * Math.exp(-q * (kind === 'set' ? 45 : 150)) * .5 + (kind === 'set' ? Math.sin(q * 6.283 * 870) * Math.exp(-q * 60) * .3 : 0); } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = .3; s.connect(g).connect(ac.destination); s.start(t); } }
