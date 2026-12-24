// Bearing change on a back-pull-out pump, step by step. `move` = metres each part travels; steps add up.
export const STEPS = [
  { id: 'lock', focus: 'tbox', move: {}, cam: [-.9, .75, 1.5], at: [-.3, .35, 0] },
  { id: 'guard', focus: 'guard', move: { guard: [0, .34, 0], sensor2: [0, .34, 0] }, cam: [.15, .8, 1.5], at: [0, .35, 0] },
  { id: 'casing', focus: 'casing', move: { casing: [.42, 0, 0], pipes: [.42, 0, 0], riser: [.42, 0, 0] }, cam: [1.0, .8, 1.8], at: [.4, .33, 0] },
  { id: 'impeller', focus: 'impeller', move: { impeller: [.17, 0, 0], seal: [.09, 0, 0], cover: [.05, .0, 0] }, cam: [.95, .6, 1.2], at: [.4, .28, 0] },
  { id: 'housing', focus: 'housing', move: { housing: [0, .27, 0], sensor: [0, .27, 0] }, cam: [.55, .62, 1.05], at: [.18, .34, 0] },
  { id: 'swap', focus: 'brgAOuter', move: {}, fixed: true, cam: [.3, .42, .52], at: [.13, .27, 0] },
  { id: 'check', focus: null, home: true, fixed: true, cam: [1.15, .8, 2.0], at: [.08, .32, 0] },
];
export function offsets(i) { const o = {}; if (i < 0 || STEPS[i].home) return o; for (let k = 0; k <= i; k++) for (const [p, m] of Object.entries(STEPS[k].move)) o[p] = m.map((v, j) => v + (o[p]?.[j] ?? 0)); return o; }
