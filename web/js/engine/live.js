// Live listening: turns each reading into a small summary, learns what normal sounds like, then says what changed.
import { diagnose } from './diagnose.js';
import { rms } from './dsp.js';
/** Low-pass and thin a recording down to about 12 kHz. */
export function to12k(x, fs) { const k = Math.max(1, Math.round(fs / 12000)); if (k === 1) return { x: Float32Array.from(x), fs }; const taps = 8 * k + 1, h = []; let s = 0; for (let i = 0; i < taps; i++) { const n = i - (taps - 1) / 2, c = n ? Math.sin(Math.PI * n / k) / (Math.PI * n) : 1 / k, w = .54 - .46 * Math.cos(2 * Math.PI * i / (taps - 1)); h.push(c * w); s += c * w; } const y = new Float32Array(Math.floor((x.length - taps) / k)); for (let i = 0; i < y.length; i++) { let a = 0; for (let j = 0; j < taps; j++) a += h[j] * x[i * k + j]; y[i] = a / s; } return { x: y, fs: fs / k }; }
const RINGS = ['outer', 'inner', 'ball'], r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** One reading in under 1 KB. Only these numbers travel, never the sound itself. kind: 'sound' (phone) or 'accel' (sensor, in g). */
export function brief(x, fs, { kind = 'sound', bearing = '6205', rpm = 1440 } = {}) {
  const q = to12k(x, fs), loud = rms(q.x); let y = q.x; if (kind === 'sound') { const r = loud || 1; y = y.map(v => v / r * .04); }
  const d = diagnose(y.subarray(0, 32768), q.fs, { bearing, rpm, rpmTol: .03 }), off = kind === 'sound' ? 20 * Math.log10(Math.max(loud, 1e-7) / .04) : 0, best = RINGS.reduce((a, b) => d.ladders[b].s > d.ladders[a].s ? b : a), sp = d.analysis.env[d.ladders[best].band], n = 60, top = d.tones.bpfi * 3.25, e = [];
  for (let i = 0; i < n; i++) { let m = 0; for (let k = Math.max(6, Math.floor(i / n * top / sp.df)); k <= Math.ceil((i + 1) / n * top / sp.df) && k < sp.amp.length; k++) m = Math.max(m, sp.amp[k]); e.push(m); } const m = Math.max(...e) || 1;
  // A microphone cannot measure mm/s, so from sound only the bearing knocks may name a part.
  const named = d.sure && d.cause !== 'healthy' && (kind === 'accel' || RINGS.includes(d.cause) && d.ladders[d.cause].s > 18);
  return { k: kind === 'accel' ? 1 : 0, c: named ? d.cause : null, db: r1(20 * Math.log10(Math.max(loud, 1e-7))), b: d.analysis.bandE.map(v => r1(v + off)), l: RINGS.map(q => [r1(d.ladders[q].s), r1(d.ladders[q].at.f), r1(q === 'ball' ? 2 * d.tones.bsf : d.tones[q === 'outer' ? 'bpfo' : 'bpfi'])]), e: e.map(v => Math.round(v / m * 99)), top: Math.round(top) };
}
/** Is this really one of our summaries? Anything else that arrives on the link is dropped. */
export const valid = m => !!m && Number.isFinite(m.db) && Array.isArray(m.b) && m.b.length === 8 && m.b.every(Number.isFinite) && Array.isArray(m.l) && m.l.length === 3 && m.l.every(q => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)) && Array.isArray(m.e) && m.e.length === 60 && m.e.every(Number.isFinite) && Number.isFinite(m.top) && (m.c === null || ['outer', 'inner', 'ball', 'misalign', 'unbalance', 'cavitation'].includes(m.c));
export const LEARN = 4; const mid = a => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };
const away = (b, n) => Math.sqrt(b.reduce((s, v, i) => s + clamp(v - n[i], -30, 30) ** 2, 0) / 8);
/** Keeps the machine's normal and the last readings. A change needs three of the last five readings, so one slammed door does nothing. A stop needs two. */
export class Track {
  constructor(normal = null) { this.normal = normal; this.first = []; this.last = []; this.n = 0; this.state = { phase: normal ? 'wait' : 'learn', got: 0 }; }
  add(m, at = Date.now()) {
    this.n++; let N = this.normal;
    if (!N) { this.first.push(m); while (Math.max(...this.first.map(q => q.db)) - Math.min(...this.first.map(q => q.db)) > 8) this.first.shift(); // still starting up, or just switched off
      if (this.first.length < LEARN) return this.state = { phase: 'learn', got: this.first.length, m, at };
      const b = m.b.map((_, i) => mid(this.first.map(q => q.b[i]))), db = mid(this.first.map(q => q.db)); N = this.normal = { b, db, k: m.k, wide: Math.min(9, Math.max(4.5, 2.5 * Math.max(...this.first.map(q => away(q.b, b))))) }; }
    const up = m.db - N.db, far = away(m.b, N.b), raw = up < -10 ? 'stopped' : m.c ? 'fault' : far > N.wide ? 'changed' : 'normal';
    this.last.push({ raw, c: m.c, up, far, at }); if (this.last.length > 400) this.last.shift();
    const three = this.last.slice(-5), two = p => p === 'stopped' ? this.last.slice(-3).filter(q => q.raw === p).length > 1 : three.filter(q => q.raw === p).length > 2, was = this.state.phase; let phase = ['stopped', 'fault', 'changed', 'normal'].find(two) || (['learn', 'wait'].includes(was) ? 'normal' : was), part = null;
    if (phase === 'fault') { const c = three.filter(q => q.c).map(q => q.c); part = c.find((q, i) => c.indexOf(q) !== i) || null; if (!part) phase = far > N.wide ? 'changed' : 'normal'; }
    return this.state = { phase, part, up: r1(up), far: r1(far), wide: r1(N.wide), m, at };
  }
}
