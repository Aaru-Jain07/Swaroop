// Signal maths used everywhere: browser, server, tests. No dependencies.
const TW = new Map();
const twiddle = n => { let t = TW.get(n); if (!t) { const c = new Float64Array(n / 2), s = new Float64Array(n / 2); for (let k = 0; k < n / 2; k++) { c[k] = Math.cos(2 * Math.PI * k / n); s[k] = -Math.sin(2 * Math.PI * k / n); } TW.set(n, t = [c, s]); } return t; };
export function fft(re, im) {
  const n = re.length, [cs, sn] = twiddle(n);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = n / len;
    for (let i = 0; i < n; i += len) for (let k = 0, m = 0; k < half; k++, m += step) {
      const p = i + k, q = p + half;
      const xr = re[q] * cs[m] - im[q] * sn[m], xi = re[q] * sn[m] + im[q] * cs[m];
      re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
    }
  }
}
export const pow2 = n => 2 ** Math.floor(Math.log2(n));
export function mean(x) { let s = 0; for (const v of x) s += v; return s / x.length; }
export function rms(x) { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); }
export function peak(x) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return m; }
export function kurtosis(x) {
  const m = mean(x); let a = 0, b = 0;
  for (const v of x) { const d = (v - m) ** 2; a += d; b += d * d; }
  return b * x.length / (a * a || 1);
}
export const median = a => { const s = Float64Array.from(a).sort(); return s[s.length >> 1]; };

/** One-sided amplitude spectrum with a Hann window. Bin k is k*fs/n hertz. */
export function spectrum(x, fs) {
  const n = pow2(x.length), re = new Float64Array(n), im = new Float64Array(n), m = mean(x);
  for (let i = 0; i < n; i++) re[i] = (x[i] - m) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n));
  fft(re, im);
  const amp = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) amp[k] = 4 * Math.hypot(re[k], im[k]) / n;
  return { amp, df: fs / n };
}
/** Velocity RMS in mm/s over 10–1000 Hz from acceleration in g (the ISO 20816 quantity). */
export function velocityRms(sp) {
  let s = 0;
  for (let k = 1; k < sp.amp.length; k++) {
    const f = k * sp.df; if (f < 10 || f > 1000) continue;
    s += (sp.amp[k] * 9806.65 / (2 * Math.PI * f)) ** 2 / 2;
  }
  return Math.sqrt(s / 1.5); // 1.5 = noise bandwidth of the Hann window
}
/** Envelope of the band [lo,hi]: |analytic signal|, by zeroing the FFT outside the band. */
export function envelope(X, fs, lo, hi) {
  const n = X.re.length, re = new Float64Array(n), im = new Float64Array(n);
  const a = Math.max(1, Math.round(lo * n / fs)), b = Math.min(n / 2 - 1, Math.round(hi * n / fs));
  // conj trick: ifft(z) = conj(fft(conj z))/n, and only the magnitude is needed
  for (let k = a; k <= b; k++) { re[k] = 2 * X.re[k]; im[k] = -2 * X.im[k]; }
  fft(re, im);
  const e = new Float64Array(n);
  for (let i = 0; i < n; i++) e[i] = Math.hypot(re[i], im[i]) / n;
  return e;
}
export function rfft(x) {
  const n = pow2(x.length), re = new Float64Array(n), im = new Float64Array(n), m = mean(x);
  for (let i = 0; i < n; i++) re[i] = x[i] - m;
  fft(re, im); return { re, im };
}
/** Largest amplitude within ±tol (fraction) of f. */
export function peakNear(sp, f, tol = 0.012, minBins = 1.5) {
  const w = Math.max(minBins, f * tol / sp.df), c = f / sp.df;
  let best = 0, at = f;
  for (let k = Math.max(1, Math.floor(c - w)); k <= Math.min(sp.amp.length - 1, Math.ceil(c + w)); k++)
    if (sp.amp[k] > best) { best = sp.amp[k]; at = k * sp.df; }
  return { amp: best, f: at };
}
/** Median amplitude around f: the local noise floor. */
export function floorNear(sp, f, span = 25) {
  const c = Math.round(f / sp.df / 6) * 6, w = Math.max(12, Math.round(span / sp.df)), m = sp.floors ??= new Map();
  if (m.has(c)) return m.get(c);
  const v = median(sp.amp.slice(Math.max(1, c - w), Math.min(sp.amp.length, c + w))) || 1e-12;
  m.set(c, v); return v;
}
/** Seeded random numbers, so every replay is identical. */
export function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u());
  return { u, g };
}
