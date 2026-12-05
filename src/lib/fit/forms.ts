/**
 * Candidate empirical forms for measured data. Each form is fitted by a
 * straight line in a transformed space, so the fit is exact least squares
 * there. Note: fitting in log space weights small values more heavily than
 * fitting the original values directly. R² is always reported in the original
 * y space so forms can be compared fairly.
 */
import { fitLine } from './linear';

/** One data point, with x and y in the units the researcher entered. */
export interface DataPoint {
  x: number;
  y: number;
}

/** A fitted form: its name, parameters, and how to evaluate it. */
export interface FittedForm {
  id: FormId;
  label: string;
  /** Display text, with the fitted numbers filled in. */
  formula: string;
  /** Expression for the formula engine: ASCII, parameters by name, variable x. */
  expression: string;
  /** Parameter values, by name. */
  params: Record<string, number>;
  /** Standard errors of the parameters, in the transformed space. */
  paramSe: Record<string, number>;
  /** Coefficient of determination in the original y space (1 = perfect). */
  r2: number;
  /** Residuals y − ŷ in the original y space, in input order. */
  residuals: number[];
  /** Evaluates the fitted form at x. */
  predict: (x: number) => number;
}

/** Identifiers of the forms. */
export type FormId = 'linear' | 'power' | 'arrhenius' | 'exponential';

/** Human-readable names of the forms, for the UI. */
export const FORM_LABELS: Record<FormId, string> = {
  linear: 'Linear: y = a + b·x',
  power: 'Power law: y = A·xⁿ',
  arrhenius: 'Arrhenius: y = A·exp(−B/x)',
  exponential: 'Exponential: y = A·exp(k·x)',
};

/** Coefficient of determination of predictions against data. */
export function r2Of(points: readonly DataPoint[], predict: (x: number) => number): number {
  const ys = points.map((p) => p.y);
  const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
  let ssTot = 0;
  let ssRes = 0;
  for (const p of points) {
    ssTot += (p.y - mean) ** 2;
    ssRes += (p.y - predict(p.x)) ** 2;
  }
  return ssTot === 0 ? (ssRes === 0 ? 1 : 0) : 1 - ssRes / ssTot;
}

/** Builds a fitted form from its predictor and parameters. */
function build(
  id: FormId,
  formula: string,
  expression: string,
  params: Record<string, number>,
  paramSe: Record<string, number>,
  points: readonly DataPoint[],
  predict: (x: number) => number,
): FittedForm {
  return {
    id,
    label: FORM_LABELS[id],
    formula,
    expression,
    params,
    paramSe,
    r2: r2Of(points, predict),
    residuals: points.map((p) => p.y - predict(p.x)),
    predict,
  };
}

/**
 * Fits one form. Forms that need positive values (power, Arrhenius, exponential
 * in log space) throw when a value is not positive.
 *
 * @param id which form
 * @param points data points (at least 3, with spread in x)
 */
export function fitForm(id: FormId, points: readonly DataPoint[]): FittedForm {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const needPositive = (vals: number[], what: string) => {
    if (vals.some((v) => !(v > 0))) throw new Error(`${what} must be positive for this form`);
  };
  switch (id) {
    case 'linear': {
      const f = fitLine(xs, ys);
      const predict = (x: number) => f.intercept + f.slope * x;
      return build(id, `y = ${f.intercept.toPrecision(4)} + ${f.slope.toPrecision(4)}·x`, 'a + b * x',
        { a: f.intercept, b: f.slope }, { a: f.seIntercept, b: f.seSlope }, points, predict);
    }
    case 'power': {
      needPositive(xs, 'x'); needPositive(ys, 'y');
      const f = fitLine(xs.map(Math.log), ys.map(Math.log));
      const A = Math.exp(f.intercept);
      const predict = (x: number) => A * x ** f.slope;
      return build(id, `y = ${A.toPrecision(4)}·x^${f.slope.toPrecision(4)}`, 'A * x ^ n',
        { A, n: f.slope }, { lnA: f.seIntercept, n: f.seSlope }, points, predict);
    }
    case 'arrhenius': {
      needPositive(xs, 'x'); needPositive(ys, 'y');
      // ln y = ln A − B·(1/x): the slope is −B, so B = −slope.
      const f = fitLine(xs.map((x) => 1 / x), ys.map(Math.log));
      const A = Math.exp(f.intercept);
      const B = -f.slope;
      const predict = (x: number) => A * Math.exp(-B / x);
      return build(id, `y = ${A.toPrecision(4)}·exp(−${B.toPrecision(4)}/x)`, 'A * exp(-B / x)',
        { A, B }, { lnA: f.seIntercept, B: f.seSlope }, points, predict);
    }
    case 'exponential': {
      needPositive(ys, 'y');
      const f = fitLine(xs, ys.map(Math.log));
      const A = Math.exp(f.intercept);
      const predict = (x: number) => A * Math.exp(f.slope * x);
      return build(id, `y = ${A.toPrecision(4)}·exp(${f.slope.toPrecision(4)}·x)`, 'A * exp(k * x)',
        { A, k: f.slope }, { lnA: f.seIntercept, k: f.seSlope }, points, predict);
    }
  }
}
