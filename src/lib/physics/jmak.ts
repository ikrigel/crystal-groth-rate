/**
 * Impingement kinetics (JMAK / Avrami) and the final grain size.
 *
 * When nuclei appear (rate I) and grow at speed G, the transformed fraction
 * X(t) follows the Johnson–Mehl–Avrami–Kolmogorov law. Its time exponent
 * depends on the nucleation mode:
 *
 * Continuous nucleation (nuclei keep appearing during growth; the seminar's
 * "during growth nucleation is continuous" case), in 3D:
 *
 *     X(t) = 1 − exp( −(π/3) · I · G³ · t⁴ )
 *
 * Site saturation (all N nuclei appear at t = 0):
 *
 *     X(t) = 1 − exp( −(4π/3) · N · G³ · t³ )
 *
 * Impingement: grains stop growing when they meet. Once X ≈ 1 the volume is
 * full and "longer time will not form larger crystals" (seminar, step 3).
 *
 * Final grain size (characteristic scale at full transformation):
 *
 *   continuous nucleation: d = (3·G / (π·I))^(1/4)     — extended-volume estimate
 *   site saturation:       d = (6 / (π·N))^(1/3)       — volume-equivalent sphere
 *
 * Both are order-of-magnitude estimates. The simulation measures the actual
 * grain sizes; these formulas give the expected scale for comparison.
 *
 * Dimensional check (continuous): G [m/s] / I [m⁻³s⁻¹] = m⁴, so the fourth
 * root is metres.
 */

/** Dimensionless transformed fraction for continuous nucleation at time t. */
export function jmakFractionContinuous(i: number, g: number, t: number): number {
  if (t <= 0 || i <= 0 || g <= 0) return 0;
  return 1 - Math.exp(-(Math.PI / 3) * i * g ** 3 * t ** 4);
}

/** Dimensionless transformed fraction for site-saturated nucleation at time t. */
export function jmakFractionSaturated(n: number, g: number, t: number): number {
  if (t <= 0 || n <= 0 || g <= 0) return 0;
  return 1 - Math.exp(-((4 * Math.PI) / 3) * n * g ** 3 * t ** 3);
}

/**
 * Time at which the transformed fraction reaches `target` (default 0.99) under
 * continuous nucleation. Inverts the JMAK law: t = [−ln(1−X)·3/(π I G³)]^(1/4).
 *
 * @returns time in seconds, or Infinity if I or G is 0
 */
export function timeToFractionContinuous(i: number, g: number, target = 0.99): number {
  if (i <= 0 || g <= 0) return Infinity;
  return (-Math.log(1 - target) * 3 / (Math.PI * i * g ** 3)) ** 0.25;
}

/**
 * Final characteristic grain size under continuous nucleation, in metres.
 *
 * @param i nucleation rate I, m⁻³s⁻¹
 * @param g growth rate G, m/s
 */
export function finalGrainSizeContinuous(i: number, g: number): number {
  if (i <= 0 || g <= 0) return Infinity;
  return (3 * g / (Math.PI * i)) ** 0.25;
}

/**
 * Final characteristic grain size under site saturation, in metres.
 *
 * @param n nucleus density N, m⁻³
 */
export function finalGrainSizeSaturated(n: number): number {
  if (n <= 0) return Infinity;
  return (6 / (Math.PI * n)) ** (1 / 3);
}

/**
 * Samples X(t) on a uniform grid from 0 to `tMax` for plotting.
 *
 * @param i nucleation rate I, m⁻³s⁻¹
 * @param g growth rate G, m/s
 * @param tMax final time, s
 * @param steps number of intervals (≥ 1); the result has steps+1 points
 * @returns array of `{ t, x }` pairs
 */
export function jmakCurve(
  i: number,
  g: number,
  tMax: number,
  steps: number,
): Array<{ t: number; x: number }> {
  const n = Math.max(1, Math.floor(steps));
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = (tMax * k) / n;
    return { t, x: jmakFractionContinuous(i, g, t) };
  });
}
