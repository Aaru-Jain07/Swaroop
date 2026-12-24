// Vibration in, evidence out. No trained model: bearing geometry + envelope analysis + a healthy baseline.
import { rfft, envelope, spectrum, peakNear, floorNear, rms, kurtosis, velocityRms, peak, pow2 } from './dsp.js';
import { tones } from './bearing.js';

const WIN = 16384, HARM = 3;
const db = r => 20 * Math.log10(Math.max(r, 1e-9));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Envelope bands, as fractions of the sampling rate, so any recorder works. */
const BANDS = [[.025, .1], [.1, .183], [.183, .267], [.267, .35], [.35, .475], [.025, .475]];

export function windows(x, size = WIN, max = 7) {
  const n = Math.min(size, pow2(x.length)), hop = Math.max(1, Math.min(n >> 1, Math.floor((x.length - n) / Math.max(1, max - 1)) || 1)), out = [];
  for (let i = 0; i + n <= x.length && out.length < max; i += Math.max(hop, 1)) { out.push(x.subarray ? x.subarray(i, i + n) : x.slice(i, i + n)); if (x.length === n) break; }
  return out;
}
/** Average spectra of the raw signal and of its envelope in each band. */
export function analyse(x, fs) {
  const W = windows(x), env = BANDS.map(() => null); let raw = null, df = 1;
  const add = (acc, amp) => { if (!acc) return Float64Array.from(amp, v => v * v); for (let k = 0; k < amp.length; k++) acc[k] += amp[k] * amp[k]; return acc; };
  for (const w of W) {
    const s = spectrum(w, fs); df = s.df; raw = add(raw, s.amp);
    const X = rfft(w); BANDS.forEach(([a, b], i) => { env[i] = add(env[i], spectrum(envelope(X, fs, a * fs, b * fs), fs).amp); });
  }
  const fin = a => ({ amp: a.map(v => Math.sqrt(v / W.length)), df });
  const R = fin(raw), n = R.amp.length, bandE = [];
  for (let b = 0; b < 8; b++) { let e = 0; for (let k = Math.floor(b * n / 8) + 1; k < (b + 1) * n / 8; k++) e += R.amp[k] ** 2; bandE.push(10 * Math.log10(e + 1e-14)); }
  return { fs, raw: R, env: env.map(fin), rms: rms(x), peak: peak(x), kurt: W.reduce((s, w) => s + kurtosis(w), 0) / W.length, vel: velocityRms(R), bandE };
}
/** How far the first harmonics of f stand above the local floor, in dB (mean of three, each capped at 30). */
function ladder(sp, f, tol) {
  const h = []; for (let k = 1; k <= HARM; k++) { const p = peakNear(sp, f * k, tol); h.push(clamp(db(p.amp / floorNear(sp, f * k)), 0, 30)); }
  return { s: (h[0] * 1.2 + h[1] + h[2] * .8) / 3, first: h[0], at: peakNear(sp, f, tol) };
}
export const CAUSES = ['healthy', 'outer', 'inner', 'ball', 'misalign', 'unbalance', 'cavitation'];

/**
 * @param x samples in g  @param fs sampling rate  @param o {bearing, rpm, baseline, rpmTol}
 * baseline = analyse() of the same machine when healthy. Without it, general limits are used and confidence is capped.
 */
export function diagnose(x, fs, { bearing = '6205', rpm = 1440, baseline = null, rpmTol = .02 } = {}) {
  const A = analyse(x, fs);
  // The motor slips under load, so find the true speed near the plate speed from the knock pattern itself.
  let best = null;
  const steps = rpmTol ? 9 : 0;
  for (let q = -steps; q <= steps; q++) {
    const fr = rpm / 60 * (1 + (steps ? q / steps : 0) * rpmTol), t = tones(bearing, fr); let tot = 0; const c = {};
    for (const [k, f] of [['outer', t.bpfo], ['inner', t.bpfi], ['ball', 2 * t.bsf]]) {
      c[k] = A.env.map((sp, i) => ({ ...ladder(sp, f, .004), band: i, f })).sort((a, b) => b.s - a.s)[0]; tot = Math.max(tot, c[k].s);
    }
    tot -= Math.abs(q) * .06; if (!best || tot > best.tot) best = { tot, fr, t, c };
  }
  const { fr, t, c } = best;
  const v = f => { const p = peakNear(A.raw, f, .015); return p.amp * 9806.65 / (2 * Math.PI * f); };
  const v1 = v(fr), v2 = v(2 * fr), v3 = v(3 * fr);
  const hf = (A.bandE[5] + A.bandE[6] + A.bandE[7]) / 3;
  const base = baseline || { bandE: null, vel: 1.4, kurt: 3, rms: null };
  const shift = base.bandE ? Math.sqrt(A.bandE.reduce((s, e, i) => s + clamp(e - base.bandE[i], -2, 30) ** 2, 0) / 8) : null;
  const hfUp = base.bandE ? hf - (base.bandE[5] + base.bandE[6] + base.bandE[7]) / 3 : 0;
  // Evidence → score for each cause (log-odds style, all terms visible in `why`).
  const side = (() => { const e = A.env[c.inner.band], f = c.inner.at.f; return clamp(db(Math.max(peakNear(e, f - fr, .004).amp, peakNear(e, f + fr, .004).amp) / floorNear(e, f)), 0, 30); })();
  const o0 = c.outer.s, i0 = c.inner.s, b0 = c.ball.s;
  const S = {
    healthy: (base.bandE ? 11 : 13.4) + (A.kurt < 3.6 ? 1.5 : -1.5) + (shift == null ? 0 : shift < 2.5 ? 5 : shift < 4 ? 1 : -4),
    outer: o0 + (o0 > i0 + 3 ? 1.5 : 0),
    inner: i0 + (side > 8 && i0 > 12 ? 1.5 : 0),
    ball: b0 + (shift != null && shift > 6 && o0 < 13 && i0 < 13 ? 5 : 0) - (Math.max(o0, i0) > 16 ? 4 : 0),
    misalign: clamp(12 + 8 * Math.log2((v2 + .02) / (base.v2 ?? .35)) , 0, 26) * (v2 > .45 * v1 ? 1 : .55),
    unbalance: clamp(11 + 8 * Math.log2((v1 + .02) / (base.v1 ?? .9)), 0, 26) * (v1 > 2.2 * v2 ? 1 : .55),
    cavitation: Math.max(o0, i0, b0) < 13 ? clamp(6 + hfUp * 1.15, 0, 26) * (A.kurt < 6 ? 1 : .6) : 0,
  };
  const w = CAUSES.map(k => Math.exp((S[k]) / 1.9)), sum = w.reduce((a, b) => a + b, 0);
  const ranked = CAUSES.map((k, i) => ({ cause: k, p: w[i] / sum * (baseline ? 1 : .9), score: S[k] })).sort((a, b) => b.p - a.p);
  // Name the part only when its pattern is clear; otherwise say 'wear, part unclear' and ask for a closer look.
  const sure = ranked[0].cause === 'healthy' || (ranked[0].score >= 15 && ranked[0].score - ranked[1].score >= 2.5);
  return { cause: ranked[0].cause, sure, ranked, rpm: fr * 60, tones: t, ladders: c, sidebands: side, vel: A.vel, kurt: A.kurt, rms: A.rms, v1, v2, v3, shift, hfUp, zone: zone(A.vel), analysis: A };
}
export const baselineOf = (x, fs, rpm) => { const a = analyse(x, fs), fr = rpm / 60, v = f => peakNear(a.raw, f, .015).amp * 9806.65 / (2 * Math.PI * f); return { bandE: a.bandE, vel: a.vel, kurt: a.kurt, rms: a.rms, v1: Math.max(.25, v(fr)), v2: Math.max(.12, v(2 * fr)) }; };
/**
 * One number to follow for each fault: the strength of its own symptom, in decibels, with the healthy level taken out.
 * Wear that grows by a fixed share a day is then a straight line. Below the detection floor it returns that floor.
 */
export function symptom(cause, d, base) {
  const A = d.analysis, L = (v, floor) => 20 * Math.log10(Math.max(v, floor)), less = (v, b) => Math.sqrt(Math.max(0, v * v - b * b));
  if (cause === 'misalign') return L(less(d.v2, base.v2), .22);
  if (cause === 'unbalance') return L(less(d.v1, base.v1), .5);
  if (cause === 'cavitation') { const p = b => 10 ** ((b[5] + b[6] + b[7]) / 30); return 10 * Math.log10(Math.max(p(A.bandE) - p(base.bandE), .22 * p(base.bandE))); }
  const f = cause === 'inner' ? d.tones.bpfi : cause === 'ball' ? 2 * d.tones.bsf : d.tones.bpfo, sp = A.env[5]; let e = 0;
  for (let k = 1; k <= HARM; k++) e += Math.max(0, peakNear(sp, f * k, .006).amp ** 2 - (2.6 * floorNear(sp, f * k)) ** 2);
  // A knock weaker than the background shows up squared in the envelope; undo that so early and late days share one scale.
  const E = Math.sqrt(e), c = base.rms * .9; return L((E + Math.sqrt(E * E + 4 * E * c)) / 2, base.rms * .28);
}
/** Severity zones in mm/s RMS. Limits follow the widely used values for small machines (1.4 / 2.8 / 4.5). */
export const zone = v => v < 1.4 ? 'A' : v < 2.8 ? 'B' : v < 4.5 ? 'C' : 'D';
