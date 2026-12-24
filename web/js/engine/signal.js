// Physics-based vibration for the demo machine. Every replay is identical (seeded). Always labelled as simulated.
import { rng } from './dsp.js';
import { tones } from './bearing.js';
/** Amount of each fault is 0..1. Returns acceleration in g. */
export function synth({ fs = 12000, n = 16384, rpm = 1440, bearing = '6205', outer = 0, inner = 0, misalign = 0, unbalance = 0, cavitation = 0, noise = .035, seed = 1, t0 = 0 } = {}) {
  const x = new Float32Array(n), r = rng(seed * 7919 + 13), fr = rpm / 60, t = tones(bearing, fr), w = 2 * Math.PI;
  const acc = (mm, f) => mm * w * f / 9806.65; // mm/s peak → g
  const a1 = acc(.75 + 5.5 * unbalance, fr), a2 = acc(.28 + 4.8 * misalign, 2 * fr), a3 = acc(.12 + 1.6 * misalign, 3 * fr), av = acc(.15 + .5 * cavitation, 6 * fr);
  const p1 = r.u() * 6, p2 = r.u() * 6, p3 = r.u() * 6;
  for (let i = 0; i < n; i++) { const s = t0 + i / fs; x[i] = a1 * Math.sin(w * fr * s + p1) + a2 * Math.sin(w * 2 * fr * s + p2) + a3 * Math.sin(w * 3 * fr * s + p3) + av * Math.sin(w * 6 * fr * s) + noise * r.g(); }
  const knocks = (f, A, ring, damp, mod) => { // each ball hit rings the housing at a few kHz
    let s = r.u() / f; while (s < n / fs) { const g = A * (.8 + .4 * r.u()) * (mod ? .55 + .45 * Math.cos(w * fr * s) : 1), i0 = Math.ceil(s * fs); for (let k = 0; k < 90 && i0 + k < n; k++) { const d = (i0 + k) / fs - s; x[i0 + k] += g * Math.exp(-d * damp) * Math.sin(w * ring * d); } s += (1 + .008 * r.g()) / f; }
  };
  if (outer > 0) knocks(t.bpfo, 2.3 * outer, 3150, 950, false);
  if (inner > 0) knocks(t.bpfi, 2.1 * inner, 3900, 1100, true);
  if (cavitation > 0) { let e = 0, y1 = 0; for (let i = 0; i < n; i++) { if (r.u() < .02 * cavitation) e = 1; e *= .93; const g = r.g(); x[i] += cavitation * (.28 + .5 * e) * (g - y1); y1 = g; } }
  return x;
}
