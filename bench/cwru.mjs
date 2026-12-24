// Scores the engine on the public Case Western Reserve University bearing recordings.
// Loads 0 and 1 hp were used while tuning; loads 2 and 3 hp are the held-out test. Usage: node bench/cwru.mjs <folder of .f32 files>
import { readFileSync, writeFileSync } from 'fs';
import { diagnose, baselineOf } from '../web/js/engine/diagnose.js';
const dir = process.argv[2] || '/home/claude/data/bin/', idx = JSON.parse(readFileSync(dir + 'index.json')), SEG = 49152, FS = 12000;
const load = n => { const b = readFileSync(dir + n + '.f32'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const truth = n => n.includes('Normal') ? 'healthy' : n.includes('_IR_') ? 'inner' : n.includes('_B_') ? 'ball' : 'outer';
const res = [];
for (const f of idx) {
  const base = load(f.rpm + '_Normal'), half = base.length >> 1, bl = baselineOf(base.subarray(0, half), FS, f.rpm);
  let x = load(f.name); if (f.name.includes('Normal')) x = x.subarray(half);
  for (let i = 0; i + SEG <= x.length; i += SEG) { const d = diagnose(x.subarray(i, i + SEG), FS, { bearing: '6205', rpm: f.rpm, baseline: bl, rpmTol: .01 }); res.push({ file: f.name, rpm: f.rpm, truth: truth(f.name), got: d.cause, sure: d.sure, p: d.ranked[0].p, o: d.ladders.outer.s, i: d.ladders.inner.s, b: d.ladders.ball.s, shift: d.shift, kurt: d.kurt, S: Object.fromEntries(d.ranked.map(r => [r.cause, +r.score.toFixed(1)])) }); }
}
const T = ['healthy', 'outer', 'inner', 'ball'], rep = (name, R) => {
  const m = {}; for (const t of T) { const q = R.filter(r => r.truth === t); m[t] = { n: q.length, right: q.filter(r => r.got === t).length, flagged: q.filter(r => r.got !== 'healthy').length }; }
  const f = R.filter(r => r.truth !== 'healthy'); return { name, clips: R.length, detected: f.filter(r => r.got !== 'healthy').length, faulty: f.length, falseAlarms: m.healthy.flagged, healthy: m.healthy.n, typeRight: f.filter(r => r.got === r.truth).length, named: f.filter(r => r.sure && r.got !== 'healthy').length, namedRight: f.filter(r => r.sure && r.got === r.truth).length, byType: m };
};
const out = { dataset: 'CWRU Bearing Data Center, 12 kHz drive-end, 6205-2RS bearing', clipSeconds: SEG / FS, tuned: rep('0 and 1 hp (used while tuning)', res.filter(r => r.rpm > 1760)), heldOut: rep('2 and 3 hp (held out)', res.filter(r => r.rpm < 1760)) };
if (process.argv.includes('-v')) for (const r of res.filter(r => r.rpm > 1760 && r.got !== r.truth)) console.log(r.file, r.got, 'o', r.o.toFixed(0), 'i', r.i.toFixed(0), 'b', r.b.toFixed(0), 'shift', r.shift.toFixed(1), 'k', r.kurt.toFixed(1), JSON.stringify(r.S));
writeFileSync(new URL('./cwru-result.json', import.meta.url), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.tuned), '\n', JSON.stringify(out.heldOut));
