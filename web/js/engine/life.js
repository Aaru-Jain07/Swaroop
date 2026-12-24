// When did wear begin, how fast is it growing, and how many days are left (as a range, never one number).
import { rng } from './dsp.js';
/** Page–Hinkley: first day the level leaves normal for good. */
export function onset(days, y, { delta = .5, lambda = 5 } = {}) {
  let m = 0, s = 0, min = 0, at = 0; const n0 = Math.min(8, y.length); for (let i = 0; i < n0; i++) m += y[i] / n0;
  for (let i = 0; i < y.length; i++) { s += y[i] - m - delta; if (s < min) { min = s; at = i; } if (s - min > lambda) return at + 1 < days.length ? at + 1 : at; }
  return -1;
}
/**
 * Wear that grows by a fixed share each day is a straight line in decibels. Fit it from the onset, then run it to the limit
 * 2000 times with the fit error, reading noise and a 14% allowance for wear speeding up or slowing down.
 */
export function forecast(days, y, limit, { draws = 2000, seed = 5, prior = .12 } = {}) {
  const first = onset(days, y), i0 = Math.max(first, y.length - 18); if (first < 0 || y.length - first < 5) return { onset: first < 0 ? null : days[first], ready: false };
  const X = days.slice(i0), Y = y.slice(i0), n = X.length, mx = X.reduce((a, b) => a + b, 0) / n, my = Y.reduce((a, b) => a + b, 0) / n;
  let sxx = 0, sxy = 0; X.forEach((x, i) => { sxx += (x - mx) ** 2; sxy += (x - mx) * (Y[i] - my); });
  const b = sxy / sxx, a = my - b * mx; let sse = 0; X.forEach((x, i) => { sse += (Y[i] - a - b * x) ** 2; });
  const sd = Math.max(.25, Math.sqrt(sse / (n - 2))), sb = sd / Math.sqrt(sxx) * 1.4, now = a + b * X[n - 1];
  if (b < .12) return { onset: days[first], ready: false, slope: b, now };
  const r = rng(seed), L = []; for (let k = 0; k < draws; k++) { const bb = Math.max(.05, (b + sb * r.g()) * Math.exp(prior * r.g())); L.push(Math.max(0, (limit - now - sd / Math.sqrt(n) * 1.6 * r.g()) / bb)); }
  L.sort((p, q) => p - q); const q = p => L[Math.min(draws - 1, Math.floor(p * draws))];
  return { onset: days[first], ready: true, slope: b, now, limit, p10: q(.1), p50: q(.5), p90: q(.9), samples: L, fit: { a, b } };
}
/** Chance the part fails within d days. */
export function pFail(f, d) { if (!f?.ready) return 0; const s = f.samples; let lo = 0, hi = s.length; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] <= d) lo = m + 1; else hi = m; } return lo / s.length; }
