/**
 * Builds the notes saved with a fitted formula: where the data came from, its
 * units, the chosen form, its fit quality, and the data itself. Keeping this
 * with the formula means the provenance stays with the model.
 */
import type { DataPoint, FittedForm } from './forms';

/** Labels and source the researcher gave the data. */
export interface DataLabels {
  xLabel: string;
  xUnit: string;
  yLabel: string;
  yUnit: string;
  source: string;
}

/**
 * Notes text for a saved fit.
 *
 * @param labels names, units and source of the data
 * @param form the chosen fitted form
 * @param points the measured data
 */
export function fitNotes(labels: DataLabels, form: FittedForm, points: readonly DataPoint[]): string {
  const table = points.map((p) => `  ${p.x}\t${p.y}`).join('\n');
  return [
    `Empirical fit (${form.label}).`,
    `Source: ${labels.source.trim() || 'not given'}`,
    `x: ${labels.xLabel || 'x'} [${labels.xUnit || 'no unit'}]`,
    `y: ${labels.yLabel || 'y'} [${labels.yUnit || 'no unit'}]`,
    `R² = ${form.r2.toFixed(4)}, from ${points.length} points. Valid for the measured x range only.`,
    'Data (x, y):',
    table,
  ].join('\n');
}

/**
 * Parameters saved with a fitted formula: the input variable `x` (starting
 * at the middle of the measured range, so the saved formula evaluates
 * immediately), then each fitted constant.
 *
 * @param labels names and units of the data
 * @param form the chosen fitted form
 * @param points the measured data
 */
export function formulaParams(
  labels: DataLabels,
  form: FittedForm,
  points: readonly DataPoint[],
): { name: string; value: number; unit: string; description: string }[] {
  const xs = points.map((p) => p.x);
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  return [
    { name: 'x', value: mid, unit: labels.xUnit, description: `input: ${labels.xLabel || 'x'}` },
    ...Object.entries(form.params).map(([name, value]) => ({
      name,
      value,
      unit: '',
      description: 'fitted constant',
    })),
  ];
}
