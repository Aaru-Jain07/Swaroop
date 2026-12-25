// The whole pump room: which pumps run, how fast, hour by hour. Power price, water, tank level AND each pump's health decide together.
import { PUMP, TARIFF, DEMAND, SPEEDS } from './process.js';
/** Three equal pumps in parallel: each has its own branch, all push into one header. */
export const PLANT = { perDay: 2200, tank: 240, branch: .0030, header: .00045 };
/** Bearing life falls with the load cubed and load follows pressure (speed squared): wear per hour ~ speed^7. */
export const wear = s => s ? s ** 7 : 0;
/** What each pump does at speeds s = [s1, s2, s3], sharing one header. eff[i] scales a pump's efficiency (1 = healthy). */
export function flows(s, eff = [1, 1, 1], P = PUMP, L = PLANT) {
  const each = H => s.map(v => { const q2 = (P.shut * v * v - H) / (P.k + L.branch); return v && q2 > 0 ? Math.sqrt(q2) : 0; });
  let lo = P.static, hi = P.shut; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, Q = each(m).reduce((a, b) => a + b, 0); if (P.static + L.header * Q * Q > m) lo = m; else hi = m; }
  const H = (lo + hi) / 2, q = each(H);
  const kw = q.map((v, i) => { if (!v) return 0; const x = v / (P.qBest * s[i]), eta = Math.max(.1, P.etaMax * (1 - (x - 1) ** 2 * .9)) * eff[i], h = H + L.branch * v * v; return 9.81 * v * h / 3600 / eta / P.motor / (s[i] < 1 ? P.drive : 1); });
  // A pump pushed off its curve by the others would churn and overheat: not allowed.
  return { q, kw, total: q.reduce((a, b) => a + b, 0), power: kw.reduce((a, b) => a + b, 0), ok: s.every((v, i) => !v || q[i] > .3 * P.qBest * v) };
}
/** Rupees of remaining life used in one hour at full speed: the price of a breakdown spread over the hours left. Healthy pumps: a bearing over 20,000 h. */
export const lifePrice = p => p.left ? p.broken / Math.max(6, p.left * 24) : 2650 / 20000;
const LV = 60, NAMES = [2, 5, 7];
/** How water splits between pumps depends on their speeds alone, so each combination is worked out once and kept. A pump's health only scales its power. */
const HYD = new Map(), hyd = s => { const k = s[0] * 1e6 + s[1] * 1e3 + s[2]; let f = HYD.get(k); if (!f) HYD.set(k, f = flows(s)); return f; };
const table = pumps => { const T = [], S = pumps.map(p => p.off ? [0] : SPEEDS.filter(s => s <= (p.max ?? 1))), eff = pumps.map(p => p.eff ?? 1), W = pumps.map(lifePrice); for (const a of S[0]) for (const b of S[1]) for (const c of S[2]) { const s = [a, b, c], f = hyd(s); if (!f.ok) continue; const kw = f.kw.map((v, i) => v / eff[i]); T.push({ s, q: f.q, kw, total: f.total, power: kw[0] + kw[1] + kw[2], ok: true, on: (a > 0) + (b > 0) + (c > 0), life: wear(a) * W[0] + wear(b) * W[1] + wear(c) * W[2] }); } return T; };
/** Work through the combinations a few at a time while the page is idle, so the first plan is ready at once. */
export function* prepare() { for (const a of SPEEDS) for (const b of SPEEDS) { for (const c of SPEEDS) hyd([a, b, c]); yield; } }
/** Exact 24-hour plan over tank level (dynamic programming). pumps: [{ left, broken, off, max, eff }]. left = days left at today's way of running. */
export function planPlant({ pumps = [{}, {}, {}], perDay = PLANT.perDay, tank = PLANT.tank, tariff = TARIFF, care = 1 } = {}) {
  const T = table(pumps), step = tank / LV, lo = Math.ceil(.15 * LV), start = Math.round(.5 * LV); let V = new Float64Array(LV + 1).fill(Infinity); for (let l = start; l <= LV; l++) V[l] = 0; const pick = [];
  for (let h = 23; h >= 0; h--) {
    const use = perDay * DEMAND[h], N = new Float64Array(LV + 1).fill(Infinity), C = new Int16Array(LV + 1).fill(-1), cost = T.map(t => t.power * tariff[h] + care * t.life + t.on * .02);
    // Options that give less water for more money can never win.
    const ord = T.map((_, i) => i).sort((a, b) => cost[a] - cost[b] || T[b].total - T[a].total), keep = []; let best = -1; for (const i of ord) if (T[i].total > best + 1e-9) { best = T[i].total; keep.push(i); }
    for (const i of keep) { const up = (T[i].total - use) / step + 1e-9, ci = cost[i]; for (let l = lo; l <= LV; l++) { const m = Math.floor(l + up); if (m < lo) continue; const c = m > LV ? ci + V[LV] + .5 * (m - LV) : ci + V[m]; if (c < N[l]) { N[l] = c; C[l] = i; } } }
    V = N; pick[h] = C;
  }
  if (!isFinite(V[start])) return { feasible: false };
  const plan = []; let l = start, cost = 0, kwh = 0; const used = [0, 0, 0], water = [0, 0, 0];
  for (let h = 0; h < 24; h++) { const t = T[pick[h][l]]; l = Math.min(LV, Math.floor(l + (t.total - perDay * DEMAND[h]) / step + 1e-9)); cost += t.power * tariff[h]; kwh += t.power; t.s.forEach((s, i) => { used[i] += wear(s) / 24; water[i] += t.q[i]; }); plan.push({ h, s: t.s, q: t.q, kw: t.kw, level: l / LV, rate: tariff[h] }); }
  return { feasible: true, plan, cost, kwh, used, water };
}
/** Today's habit: every pump that works runs flat out when the tank is low and stops when it is full. */
export function habitPlant({ pumps = [{}, {}, {}], perDay = PLANT.perDay, tank = PLANT.tank, tariff = TARIFF } = {}) {
  const on3 = pumps.map(p => p.off ? 0 : 1), f = flows(on3, pumps.map(p => p.eff ?? 1)), days = 6; let l = tank * .5, on = false, cost = 0, kwh = 0, plan = [], short = false; const used = [0, 0, 0], water = [0, 0, 0];
  for (let k = 0; k < days; k++) { plan = []; for (let h = 0; h < 24; h++) { let run = 0; for (let m = 0; m < 12; m++) { if (l < tank * .6) on = true; if (l > tank * .97) on = false; if (on) { l += f.total / 12; run += 1 / 12; } l -= perDay * DEMAND[h] / 12; if (l < 0) { l = 0; short = true; } }
    if (k) { cost += f.power * run * tariff[h] / (days - 1); kwh += f.power * run / (days - 1); on3.forEach((s, i) => { used[i] += s * run / 24 / (days - 1); water[i] += f.q[i] * run / (days - 1); }); } plan.push({ h, s: on3.map(s => s * run), q: f.q.map(q => q * run), kw: f.kw.map(q => q * run), level: l / tank, rate: tariff[h] }); } }
  return { feasible: !short, plan, cost, kwh, used, water };
}
/** Days left under a plan, given days left under today's habit. Held to 2.5 times, to stay cautious. */
export const stretch = (left, habitUse, planUse) => left == null ? null : Math.min(left * 2.5, left * habitUse / Math.max(planUse, 1e-6));
/** The most water a day these pumps can deliver without the tank running low. */
export function most(o) { let a = 100, b = 5000; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (planPlant({ ...o, perDay: m }).feasible) a = m; else b = m; } return a; }
export { NAMES };

/** "What if" cases to try on the twin before trying them on the floor. f changes the inputs of planPlant. */
export const CASES = [
  { id: 'normal', f: o => o },
  { id: 'hot', f: o => ({ ...o, perDay: o.perDay * 1.15 }) },
  { id: 'price', f: o => ({ ...o, tariff: o.tariff.map((v, h) => h >= 17 ? v * 1.4 : v) }) },
  { id: 'lock', f: o => ({ ...o, pumps: o.pumps.map((p, i) => i ? p : { ...p, off: true }) }) },
  { id: 'sunday', f: o => ({ ...o, perDay: o.perDay * .45, pumps: o.pumps.map((p, i) => i ? p : { ...p, off: true }) }) },
];
