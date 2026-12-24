// Bearing geometry (n balls, ball d mm, pitch D mm). Typical deep-groove values; makers differ slightly.
export const BEARINGS = {
  '6203': [8, 6.746, 28.5], '6204': [8, 7.938, 33.5], '6205': [9, 7.94, 39.04], '6206': [9, 9.525, 46],
  '6207': [9, 11.112, 53.5], '6208': [9, 12.0, 60], '6305': [7, 11.509, 38.5], '6306': [8, 12.303, 52],
  '6307': [8, 13.494, 57.5], '6308': [8, 15.081, 65.5], '6309': [8, 17.462, 72.5], '6310': [8, 19.05, 80],
};
/** The four tones a damaged bearing repeats at, for shaft speed fr in hertz. */
export function tones(bearing, fr) {
  const [n, d, D] = Array.isArray(bearing) ? bearing : BEARINGS[bearing];
  const r = d / D;
  return { ftf: fr / 2 * (1 - r), bpfo: n * fr / 2 * (1 - r), bpfi: n * fr / 2 * (1 + r), bsf: fr / (2 * r) * (1 - r * r) };
}
