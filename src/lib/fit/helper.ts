/**
 * Auto math helper: fits every candidate form, ranks them by R², and runs
 * plain checks on the result. Deterministic and offline: no AI service is
 * involved, so the same data always gives the same answer.
 */
import { fitForm, FORM_LABELS, type DataPoint, type FittedForm, type FormId } from './forms';

/** Forms tried by the helper, in tie-break order. */
export const ALL_FORMS: readonly FormId[] = ['linear', 'power', 'arrhenius', 'exponential'];

/** A check result shown next to the fit. `level` decides the colour. */
export interface Check {
  level: 'info' | 'warning' | 'error';
  message: string;
}

/** Output of the helper for one data set. */
export interface HelperResult {
  /** Fitted forms, best R² first. */
  ranked: FittedForm[];
  /** Forms that could not be fitted to this data, with the reason. */
  skipped: { id: FormId; label: string; reason: string }[];
  /** Checks for the best-ranked form. */
  checks: Check[];
}

/** Minimum points the helper accepts, matching the fitting code. */
export const MIN_POINTS = 3;

/**
 * Runs the helper.
 *
 * @param points measured data (x and y in the researcher's units)
 * @throws Error if there are fewer than MIN_POINTS points or any value is not finite
 */
export function runHelper(points: readonly DataPoint[]): HelperResult {
  if (points.length < MIN_POINTS) throw new Error(`At least ${MIN_POINTS} data points are needed`);
  if (points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
    throw new Error('All values must be finite numbers');
  }
  const ranked: FittedForm[] = [];
  const skipped: HelperResult['skipped'] = [];
  for (const id of ALL_FORMS) {
    try {
      ranked.push(fitForm(id, points));
    } catch (err) {
      skipped.push({ id, label: FORM_LABELS[id], reason: err instanceof Error ? err.message : 'Fit failed' });
    }
  }
  // Stable sort keeps the tie-break order when two forms have the same R².
  ranked.sort((a, b) => b.r2 - a.r2);
  const best = ranked[0];
  return { ranked, skipped, checks: best ? checksFor(best, points) : [] };
}

/**
 * Plain checks on the best form: sample size, fit quality, parameter
 * significance, plausibility of physical parameters, and range of the data.
 *
 * @param form the fitted form to check
 * @param points the data it was fitted to
 */
export function checksFor(form: FittedForm, points: readonly DataPoint[]): Check[] {
  const out: Check[] = [];
  if (points.length < 5) out.push({ level: 'warning', message: `Only ${points.length} points: the fit is weakly constrained.` });
  if (form.r2 < 0.9) out.push({ level: 'warning', message: `Poor fit (R² = ${form.r2.toFixed(3)}). Check the data or try another form.` });
  else out.push({ level: 'info', message: `Fit quality R² = ${form.r2.toFixed(4)}.` });

  for (const [name, value] of Object.entries(form.params)) {
    const se = form.paramSe[name];
    if (se > 0 && Math.abs(value / se) < 2) {
      out.push({ level: 'warning', message: `Parameter ${name} is not well determined (|value| < 2 standard errors).` });
    }
  }
  // Activation energies and rate constants should be positive for these physical forms.
  if (form.id === 'arrhenius' && form.params.B <= 0) {
    out.push({ level: 'error', message: 'The fitted activation term B is not positive, so the rate would grow with temperature in the wrong direction.' });
  }

  const xs = points.map((p) => p.x);
  out.push({
    level: 'info',
    message: `Valid for x between ${Math.min(...xs)} and ${Math.max(...xs)}. Predictions outside that range are extrapolations.`,
  });
  return out;
}

/**
 * Warns when a prediction point lies outside the measured range.
 *
 * @param points the data the form was fitted to
 * @param x point to predict at
 * @returns a warning, or null when x is inside the measured range
 */
export function rangeWarning(points: readonly DataPoint[], x: number): Check | null {
  const xs = points.map((p) => p.x);
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  if (x >= lo && x <= hi) return null;
  return { level: 'warning', message: `x = ${x} is outside the measured range [${lo}, ${hi}]: this is an extrapolation.` };
}
