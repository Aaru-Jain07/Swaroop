// The current state of the demo machine, worked out once and shared by every page.
import { forecast } from './engine/life.js';
import { repairDays, COSTS } from './engine/plan.js';
import { SCENARIOS, FAIL } from './engine/scenario.js';
export const today = new Date().getDay();
let C; export const load = async (base = '') => C ??= await fetch(base + 'data/cards.json').then(r => r.json());
export function state(id, d, costs = COSTS) {
  const all = C.cards[id], seen = all.filter(x => x.d <= d + 1e-6), card = seen[seen.length - 1], limit = all.find(x => x.d === 29.5).level, cause = SCENARIOS[id].cause;
  if (d >= FAIL) return { id, d, card, all, limit, cause, phase: 'done', f: { ready: false }, sev: 0 };
  const f = forecast(seen.map(x => x.d), seen.map(x => x.level), limit), found = card.cause === cause && card.sure, sev = Math.min(1, Math.max(0, (card.level - all[0].level) / (limit - all[0].level)));
  const phase = !found ? (f.onset != null && sev > .08 ? 'early' : 'ok') : f.ready && f.p50 < 5 ? 'fail' : 'wear';
  const plan = found && f.ready ? repairDays(f, costs, today) : null; return { id, d, card, all, limit, cause, phase, f, sev: phase === 'ok' ? 0 : sev, plan, base: C.baseline };
}
