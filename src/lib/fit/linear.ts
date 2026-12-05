/**
 * Ordinary least squares for a straight line y = a + b·x, with the standard
 * errors of the two parameters. The empirical fit forms reduce to this by
 * transforming the data (for example ln y against 1/T for Arrhenius).
 */

/** Result of a straight-line fit. */
export interface LineFit {
  intercept: number;
  slope: number;
  /** Standard error of the intercept. */
  seIntercept: number;
  /** Standard error of the slope. */
  seSlope: number;
  /** Residual sum of squares in the fitted (transformed) space. */
  sse: number;
}

/**
 * Fits y = a + b·x by least squares.
 *
 * @param x x values (at least 3 distinct values)
 * @param y y values, same length as x
 * @throws Error if there are fewer than 3 points or x has no spread
 */
export function fitLine(x: readonly number[], y: readonly number[]): LineFit {
  const n = x.length;
  if (n !== y.length) throw new Error('x and y must have the same length');
  if (n < 3) throw new Error('At least 3 points are needed');
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (x[i] - mx) ** 2;
    sxy += (x[i] - mx) * (y[i] - my);
  }
  if (sxx === 0) throw new Error('The x values have no spread');
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let sse = 0;
  for (let i = 0; i < n; i++) sse += (y[i] - (intercept + slope * x[i])) ** 2;
  const s2 = sse / (n - 2);
  const seSlope = Math.sqrt(s2 / sxx);
  const seIntercept = Math.sqrt(s2 * (1 / n + (mx * mx) / sxx));
  return { intercept, slope, seIntercept, seSlope, sse };
}
