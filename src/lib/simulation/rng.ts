/**
 * Seeded random numbers for the simulation. The same seed always gives the
 * same nucleation pattern, so a run can be reproduced and its video re-recorded.
 */

/** A random source returning floats in [0, 1). */
export type Rng = () => number;

/**
 * mulberry32: a small, fast 32-bit generator. Quality is ample for placing nuclei.
 *
 * @param seed any integer; the same seed gives the same sequence
 * @returns a generator of floats in [0, 1)
 */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Standard normal sample (Box–Muller transform).
 * @param rng uniform source
 */
export function gaussian(rng: Rng): number {
  const u = Math.max(rng(), Number.EPSILON);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

/**
 * Poisson sample with mean `lambda`. Uses Knuth's method for small means and a
 * normal approximation above 30, which is accurate there and much faster.
 *
 * @param lambda expected number of events (≥ 0)
 * @param rng uniform source
 */
export function poisson(lambda: number, rng: Rng): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gaussian(rng)));
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng();
  } while (p > limit);
  return k - 1;
}
