// Keeps the record of one repair: time per step, who did it, wrong parts touched, unsafe moves stopped. Pure data, no page code.
import { STEPS } from './repair.js';
/** What to do when somebody touches a part that is not in the current step. 'ok' = the right part, 'stop' = unsafe, 'wrong' = a slip. */
export function judge(step, part) {
  const k = STEPS[step]; if (!k || !part) return 'ok'; const d = k.do;
  if (part === d.anchor || d.parts?.includes(part) || (k.bolts && /^cb\d/.test(part)) || (d.anchor === 'isolator' && /isolator/.test(part))) return 'ok';
  return k.safe ? 'stop' : 'wrong';
}
export function jobLog(now) {
  const L = { began: now, ended: 0, steps: STEPS.map(s => ({ id: s.id, safe: !!s.safe, ms: 0, by: '', wrong: 0 })), stops: 0, wrong: 0 }; let at = 0, since = now;
  return {
    data: L,
    /** The step on screen changed, forwards or back. */
    open(i, t) { if (L.steps[at] && !L.ended) L.steps[at].ms += t - since; at = i; since = t; },
    touch(part) { const r = judge(at, part); if (r === 'stop') { L.stops++; L.steps[at].wrong++; } if (r === 'wrong') { L.wrong++; L.steps[at].wrong++; } return r; },
    done(i, hand) { L.steps[i].by = hand ? 'hand' : 'auto'; },
    end(t) { this.open(at, t); L.ended = t; return L; },
  };
}
export const span = ms => { const s = Math.max(0, Math.round(ms / 1000)); return [Math.floor(s / 60), s % 60]; };
