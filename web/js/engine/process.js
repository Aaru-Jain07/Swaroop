// Runs the pump for less money: which hours, and how fast. Pump laws + hourly power price + tank limits, solved exactly.
export const PUMP = { rpm: 1440, shut: 33, k: .0025, etaMax: .74, qBest: 58, motor: .89, drive: .965, static: 9, sys: .0044 };
/** Operating point at speed ratio s: flow m³/h, head m, efficiency, input kW. */
export function duty(s, P = PUMP) {
  const q2 = (P.shut * s * s - P.static) / (P.k + P.sys); if (q2 <= 0) return { s, q: 0, h: 0, eta: 0, kw: 0 };
  const q = Math.sqrt(q2), h = P.static + P.sys * q2, x = q / (P.qBest * s), eta = Math.max(.1, P.etaMax * (1 - (x - 1) ** 2 * .9));
  return { s, q, h, eta, kw: 9.81 * q * h / 3600 / eta / P.motor / (s < 1 ? P.drive : 1), perM3: 9.81 * h / 3600 / eta / P.motor / (s < 1 ? P.drive : 1) };
}
export const SPEEDS = [0, .72, .78, .84, .9, .95, 1];
/** Rupees per unit by hour. A sample time-of-day tariff: cheaper in solar hours, dearer in the evening. */
export const TARIFF = Array.from({ length: 24 }, (_, h) => h >= 9 && h < 17 ? 6.6 : h >= 17 ? 10.2 : 8.2);
/** Share of the day's water used in each hour (factory day shift, some night use). */
export const DEMAND = (() => { const d = Array.from({ length: 24 }, (_, h) => h >= 7 && h < 19 ? 6.4 : h >= 19 && h < 23 ? 3.2 : 1.3), s = d.reduce((a, b) => a + b); return d.map(v => v / s); })();
const LV = 60;
/** Dynamic programming over tank level: the cheapest 24 h plan that never runs the tank below 15% and ends as full as it began. */
export function optimise({ perDay = 620, tank = 180, tariff = TARIFF, maxSpeed = 1, P = PUMP } = {}) {
  const step = tank / LV, lo = Math.ceil(.15 * LV), start = Math.round(.5 * LV), D = SPEEDS.filter(s => s <= maxSpeed + 1e-9).map(s => s ? duty(s, P) : { s: 0, q: 0, kw: 0 });
  let V = new Float64Array(LV + 1).fill(Infinity); for (let l = start; l <= LV; l++) V[l] = 0; const pick = [];
  for (let h = 23; h >= 0; h--) { const N = new Float64Array(LV + 1).fill(Infinity), C = new Int8Array(LV + 1).fill(-1), use = perDay * DEMAND[h];
    for (let l = lo; l <= LV; l++) D.forEach((d, i) => { const m = Math.floor(l + (d.q - use) / step + 1e-9); if (m < lo) return; const c = d.kw * tariff[h] + V[Math.min(LV, m)] + (m > LV ? .5 * (m - LV) : 0) + i * .001; if (c < N[l]) { N[l] = c; C[l] = i; } });
    V = N; pick[h] = C; }
  if (!isFinite(V[start])) return { feasible: false };
  const plan = []; let l = start, cost = 0, kwh = 0, wear = 0;
  for (let h = 0; h < 24; h++) { const d = D[pick[h][l]], use = perDay * DEMAND[h]; l = Math.min(LV, Math.floor(l + (d.q - use) / step + 1e-9)); cost += d.kw * tariff[h]; kwh += d.kw; wear += d.s ? d.s ** 7 : 0; plan.push({ h, s: d.s, kw: d.kw, level: l / LV, rate: tariff[h] }); }
  return { feasible: true, plan, cost, kwh, wear };
}
/** Today's habit: full speed, switched on when the tank is under 40%, off when full. Steady state over several days. */
export function habit({ perDay = 620, tank = 180, tariff = TARIFF, P = PUMP } = {}) {
  const d = duty(1, P); let l = tank * .5, on = false, days = 8, cost = 0, kwh = 0, wear = 0, plan = [];
  for (let k = 0; k < days; k++) { plan = []; for (let h = 0; h < 24; h++) { let run = 0; for (let m = 0; m < 12; m++) { if (l < tank * .4) on = true; if (l > tank * .97) on = false; if (on) { l += d.q / 12; run += 1 / 12; } l -= perDay * DEMAND[h] / 12; } if (k) { cost += d.kw * run * tariff[h] / (days - 1); kwh += d.kw * run / (days - 1); wear += run / (days - 1); } plan.push({ h, s: run, kw: d.kw * run, level: l / tank, rate: tariff[h] }); } }
  return { plan, cost, kwh, wear };
}
/** Running slower to reach a repair day: ball load follows pressure (speed²) and life follows load³, so wear per hour ~ speed⁷. Capped to stay cautious. */
export const lifeGain = s => Math.min(2.5, 1 / s ** 7);
