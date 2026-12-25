// Bearing change on an end-suction pump, step by step. `move` = metres each part travels; steps add up.
// `do` = what the person does with their hands: drag parts along a direction, tap bolts, or tap a switch.
// `safe` steps come first and cannot be skipped: touching any other part before they are done is stopped.
const cas = { casing: [.42, 0, 0], riser: [.42, 0, 0], pipes: [.42, 0, 0] };
export const STEPS = [
  { id: 'lock', safe: 1, move: {}, do: { tap: 1, anchor: 'isolator', at: [0, .18, .03] }, cam: [-.55, .55, 1.25], at: [-.52, .33, .05] },
  { id: 'dead', safe: 1, move: {}, do: { tap: 1, anchor: 'tbox', at: [0, .05, 0] }, cam: [-.75, .72, 1.15], at: [-.3, .36, 0] },
  { id: 'drain', safe: 1, move: {}, do: { tap: 1, anchor: 'riser', parts: ['riser', 'pipes'], at: [0, -.03, .1] }, cam: [.72, .62, 1.2], at: [.41, .36, 0] },
  { id: 'guard', move: { guard: [0, .34, 0], sensor2: [0, .34, 0] }, do: { anchor: 'guard', parts: ['guard', 'sensor2'], dir: [0, 1, 0], dist: .34 }, cam: [.15, .7, 1.35], at: [0, .36, 0] },
  { id: 'casing', move: cas, bolts: true, do: { anchor: 'casing', parts: ['casing', 'riser', 'pipes'], dir: [1, 0, 0], dist: .42 }, cam: [-.22, .6, 1.02], at: [.31, .3, 0] },
  { id: 'impeller', move: { impeller: [.17, 0, 0], seal: [.09, 0, 0], cover: [.05, 0, 0] }, do: { anchor: 'impeller', parts: ['impeller', 'seal', 'cover'], dir: [1, 0, 0], dist: .17, share: { impeller: 1, seal: .53, cover: .29 } }, cam: [.85, .55, 1.0], at: [.42, .28, 0] },
  { id: 'housing', move: { housing: [0, .27, 0], sensor: [0, .27, 0] }, do: { anchor: 'housing', parts: ['housing', 'sensor'], dir: [0, 1, 0], dist: .27 }, cam: [.5, .6, 1.0], at: [.18, .36, 0] },
  { id: 'swap', move: {}, do: { tap: 1, anchor: 'brgAOuter', parts: ['brgAOuter', 'brgABalls', 'brgAInner'], at: [0, .06, 0] }, cam: [.33, .43, .55], at: [.13, .28, 0] },
  { id: 'check', home: true, move: {}, do: { tap: 1, anchor: 'isolator', at: [0, .18, .03] }, cam: [-.35, .7, 1.75], at: [-.1, .3, 0] },
];
/** Where every part sits once steps 0..i are done. */
export function offsets(i) { const o = {}; if (i < 0 || STEPS[Math.min(i, STEPS.length - 1)].home) return o; for (let k = 0; k <= i; k++) for (const [p, m] of Object.entries(STEPS[k].move)) o[p] = m.map((v, j) => v + (o[p]?.[j] ?? 0)); return o; }
