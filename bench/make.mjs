// Builds web/data/cards.json (the 30-day history of each demo fault, read by the real engine) and bench/life-result.json.
import { writeFileSync } from 'fs';
import { cards, SCENARIOS, baseline } from '../web/js/engine/scenario.js';
import { forecast } from '../web/js/engine/life.js';
import { rng } from '../web/js/engine/dsp.js';
const out = {}; for (const id in SCENARIOS) out[id] = cards(id);
const b = baseline(); writeFileSync(new URL('../web/data/cards.json', import.meta.url), JSON.stringify({ baseline: b, cards: out }));
// 400 simulated machines run to failure: does the 80% range hold the truth about 80% of the time?
const r = rng(77); let inside = 0, n = 0, err = 0;
for (let u = 0; u < 400; u++) { const life = 14 + 26 * r.u(), rise = 24 + 10 * r.u(), start = 4 + 8 * r.u(), bend = .82 + .4 * r.u(), sd = .3 + .6 * r.u(), at = start + life * (.4 + .4 * r.u()), D = [], Y = [];
  for (let d = 0; d <= at; d += .5) { D.push(d); Y.push(Math.max(-39, -39 + (d < start ? 0 : rise * ((d - start) / life) ** bend) + sd * r.g())); }
  const f = forecast(D, Y, -39 + rise, { seed: u + 1 }), T = start + life - at; if (f.ready) { n++; if (T >= f.p10 && T <= f.p90) inside++; err += Math.abs(f.p50 - T); } }
const L = { machines: 400, forecasts: n, inside, coverage: +(inside / n).toFixed(3), meanErrorDays: +(err / n).toFixed(1), target: .8 }; writeFileSync(new URL('./life-result.json', import.meta.url), JSON.stringify(L)); console.log(L);
