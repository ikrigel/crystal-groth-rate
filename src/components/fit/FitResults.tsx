'use client';

/**
 * Results of a fit: the ranked forms, the auto math helper's checks, residuals,
 * a predictor with range warnings, and the form that saves the chosen fit.
 */
import { useState } from 'react';
import { saveFitAction } from '@/app/(app)/fit/actions';
import { rangeWarning, type Check, type HelperResult } from '@/lib/fit/helper';
import type { DataPoint } from '@/lib/fit/forms';
import { fitNotes, formulaParams, type DataLabels } from '@/lib/fit/notes';
import { formatValue } from '@/components/FormulaEditor';

const LEVEL: Record<Check['level'], string> = {
  info: 'text-slate-600 dark:text-slate-300',
  warning: 'text-amber-700 dark:text-amber-400',
  error: 'text-red-600 dark:text-red-400',
};

/**
 * @param props.result helper output for the current data
 * @param props.points the data that was fitted
 * @param props.labels names, units and source for notes and the saved formula
 * @param props.activeId the form the researcher picked, or null for the best one
 * @param props.onSelect picks a form
 */
export function FitResults({
  result,
  points,
  labels,
  activeId,
  onSelect,
}: {
  result: HelperResult;
  points: readonly DataPoint[];
  labels: DataLabels;
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  const active = result.ranked.find((f) => f.id === activeId) ?? result.ranked[0];
  const [xText, setXText] = useState('');
  const x = Number(xText);
  const predicting = xText.trim() !== '' && Number.isFinite(x);
  const warning = predicting ? rangeWarning(points, x) : null;
  const defaultName = `${labels.yLabel || 'y'} vs ${labels.xLabel || 'x'} (${active.id})`;

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Candidate forms, best R² first</legend>
        {result.ranked.map((f, i) => (
          <label key={f.id} className="flex min-h-11 items-start gap-3 rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
            <input type="radio" name="form" className="mt-1" checked={f.id === active.id} onChange={() => onSelect(f.id)} />
            <span className="flex flex-col">
              <span className="font-medium">{f.label}{i === 0 && <span className="ms-2 text-xs text-emerald-700 dark:text-emerald-400">best</span>}</span>
              <code dir="ltr" className="font-mono text-xs">{f.formula}</code>
              <span className="text-xs text-slate-500">R² = {f.r2.toFixed(4)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {result.skipped.length > 0 && (
        <p className="text-xs text-slate-500">Not used: {result.skipped.map((s) => `${s.label} (${s.reason})`).join('; ')}</p>
      )}

      <ul className="flex flex-col gap-1 text-sm">
        {result.checks.map((c) => <li key={c.message} className={LEVEL[c.level]}>{c.message}</li>)}
      </ul>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Parameters</h3>
        <ul dir="ltr" className="font-mono text-sm">
          {Object.entries(active.params).map(([k, v]) => (
            <li key={k}>{k} = {formatValue(v)} ± {formatValue(active.paramSe[k] ?? 0)}</li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Predict y at x
          <input inputMode="decimal" value={xText} onChange={(e) => setXText(e.target.value)} className="min-h-11 rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        {predicting && <p className="text-sm">y ≈ <span dir="ltr" className="font-mono">{formatValue(active.predict(x))}</span></p>}
        {warning && <p role="status" className="text-sm text-amber-700 dark:text-amber-400">{warning.message}</p>}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" dir="ltr">
          <thead><tr className="border-b border-slate-300 dark:border-slate-700"><th className="py-1 text-start">x</th><th className="py-1 text-start">y</th><th className="py-1 text-start">ŷ</th><th className="py-1 text-start">residual</th></tr></thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={`${p.x}-${p.y}-${i}`} className="border-b border-slate-200 dark:border-slate-800">
                <td className="py-1 font-mono">{p.x}</td>
                <td className="py-1 font-mono">{p.y}</td>
                <td className="py-1 font-mono">{formatValue(active.predict(p.x))}</td>
                <td className="py-1 font-mono">{formatValue(active.residuals[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form key={active.id} action={saveFitAction} className="flex flex-col gap-3 rounded-md border border-slate-200 p-4 dark:border-slate-800">
        <h3 className="font-medium">Save this fit as a formula</h3>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Name
          <input name="name" defaultValue={defaultName} required maxLength={120} className="min-h-11 rounded-md border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <input type="hidden" name="expression" value={active.expression} />
        <input type="hidden" name="notes" value={fitNotes(labels, active, points)} />
        <input type="hidden" name="params" value={JSON.stringify(formulaParams(labels, active, points))} />
        <p className="text-xs text-slate-500">The saved formula keeps your data, source and R² in its notes. You can edit it later.</p>
        <button type="submit" className="min-h-11 w-fit rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500">Save formula</button>
      </form>
    </div>
  );
}
