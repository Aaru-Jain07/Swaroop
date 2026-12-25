// The demo machine's story: 30 days to failure, then the repair. Pure functions of the day, so time can be scrubbed.
import { synth } from './signal.js';
import { baselineOf, diagnose, symptom } from './diagnose.js';
export const FS = 12000, RPM = 1440, BRG = '6205', END = 34, FAIL = 30;
const ramp = (d, a, b) => { const u = Math.min(1, Math.max(0, (d - a) / (b - a))); return u * u * (3 - 2 * u); };
const grow = (d, start, from = .012) => d < start ? 0 : Math.min(1, from * Math.exp((d - start) * Math.log(1 / from) / (FAIL - start)));
export const SCENARIOS = {
  bearing: { part: 'brgAOuter', cause: 'outer', fault: d => ({ outer: grow(d, 8), noise: .035 + .02 * ramp(d, 24, 30) }), heat: d => 38 * grow(d, 12) },
  align: { part: 'coupling', cause: 'misalign', fault: d => ({ misalign: grow(d, 5, .02) }), heat: d => 26 * grow(d, 10) },
  suction: { part: 'impeller', cause: 'cavitation', fault: d => ({ cavitation: grow(d, 6, .015) }), heat: d => 9 * grow(d, 10) },
};
/** The sound of the machine on day d. After the repair (day 30) it is healthy again. */
export function signalAt(id, d, n = 16384, k = 0) { const f = d >= FAIL ? {} : SCENARIOS[id].fault(d); return synth({ fs: FS, rpm: RPM * (1 - .003 * Math.sin(d)), bearing: BRG, n, seed: 100 + Math.round(d * 4) + k * 997, ...f }); }
let base; export const baseline = () => base ??= baselineOf(synth({ fs: FS, rpm: RPM, bearing: BRG, n: 49152, seed: 3 }), FS, RPM);
export const readDay = (id, d) => diagnose(signalAt(id, d, 32768), FS, { bearing: BRG, rpm: RPM, baseline: baseline(), rpmTol: .01 });
/** The few results the page shows or moves by, kept with each card so scrubbing the days never waits for the full analysis. */
const n5 = v => +v.toPrecision(6), brief = r => ({ rpm: n5(r.rpm), v1: n5(r.v1), v2: n5(r.v2), up: n5(r.hfUp), kurt: n5(r.kurt), f: n5(r.ladders.outer.at.f), bpfo: n5(r.tones.bpfo), bandE: r.analysis.bandE.map(n5) });
/** A stored card in the same shape as a fresh reading (without its spectra). */
export const fromCard = c => ({ cause: c.cause, rpm: c.r.rpm, v1: c.r.v1, v2: c.r.v2, hfUp: c.r.up, kurt: c.r.kurt, tones: { bpfo: c.r.bpfo }, ladders: { outer: { at: { f: c.r.f } } }, analysis: { bandE: c.r.bandE, fs: FS } });
/** One card per half day: what a sensor would have stored. */
export function cards(id) {
  const out = []; for (let d = 0; d <= END; d += .5) { const r = readDay(id, d); out.push({ d, vel: +r.vel.toFixed(2), kurt: +r.kurt.toFixed(2), rms: +r.rms.toFixed(3), shift: +r.shift.toFixed(2), level: +symptom(SCENARIOS[id].cause, r, baseline()).toFixed(2), knock: +r.ladders.outer.s.toFixed(1), cause: r.cause, sure: r.sure, p: +r.ranked[0].p.toFixed(3), r: brief(r), temp: +(41 + 2 * Math.sin(d * 1.7) + (d < FAIL ? SCENARIOS[id].heat(d) : 0)).toFixed(1) }); } return out;
}
