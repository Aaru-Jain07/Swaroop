// How far the machine really moves, from the same reading the diagnosis uses. Displacements in millimetres (peak).
const G = 9806.65, W = 2 * Math.PI;
/** Times we enlarge each movement on screen, and how much we slow it down. */
export const GAIN = { body: 1000, slow: 40, knock: mm => mm > 3e-5 ? 250000 : 1000000 };
/** r = diagnose() result, base = the healthy baseline. Body: once and twice per turn. Knock: ringing above the healthy level. */
export function motion(r, base) {
  const fr = r.rpm / 60, up = r.analysis.bandE.map((e, i) => e - base.bandE[i]); let b = 1; for (let i = 1; i < 8; i++) if (up[i] > up[b]) b = i;
  const f = (b + .5) * r.analysis.fs / 16, high = b => Math.sqrt(b.slice(1).reduce((s, e) => s + 10 ** (e / 10), 0)), was = high(base.bandE), now = high(r.analysis.bandE), extra = up[b] > 2 ? Math.sqrt(Math.max(0, now * now - was * was)) : 0;
  // High-band level is an RMS of peaks; kurtosis says how much of it comes in single hits.
  const hit = extra * (r.cause === 'cavitation' ? 1.5 : Math.min(6, Math.max(1.5, r.kurt * .6)));
  return { one: r.v1 / (W * fr), two: r.v2 / (W * 2 * fr), knock: hit * G / (W * f) ** 2, perTurn: r.tones.bpfo / fr, kind: hit ? (r.cause === 'cavitation' ? 'hiss' : r.cause === 'outer' ? 'knock' : null) : null };
}
