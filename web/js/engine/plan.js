// Prices every possible repair day in rupees and picks the cheapest.
import { pFail } from './life.js';
export const COSTS = { part: 850, labour: 1800, hours: 3, breakdownHours: 11, lossPerHour: 4500, rush: 2.2, collateral: 6500, sundayOff: true, powerCutDay: 4, powerCutHours: 3 };
/** startDow: weekday of today (0 = Sunday). Lost output is charged only for working hours. */
export function repairDays(f, c = COSTS, startDow = 1, horizon = 21) {
  const planned = off => c.part + c.labour + Math.max(0, c.hours - off) * c.lossPerHour;
  const broken = c.part * c.rush + c.labour * 1.6 + c.collateral + c.breakdownHours * c.lossPerHour;
  const out = [];
  for (let d = 1; d <= horizon; d++) {
    const dow = (startDow + d) % 7, sunday = dow === 0 && c.sundayOff, off = sunday ? c.hours : dow === c.powerCutDay ? c.powerCutHours : 0;
    const risk = pFail(f, d), plan = planned(off);
    out.push({ day: d, dow, sunday, cut: !sunday && dow === c.powerCutDay && c.powerCutHours > 0, risk, planned: plan, expected: (1 - risk) * plan + risk * broken });
  }
  const best = out.reduce((a, b) => b.expected < a.expected - 1 ? b : a);
  return { days: out, best, broken, saving: broken - best.expected };
}
