'use client';

/**
 * Interactive formula editor. Results update as the user types, using the
 * same evaluator as the server, so what the user sees is what gets saved.
 *
 * The form posts to a server action; parameters are serialised into a hidden
 * JSON field because nested arrays cannot be sent as plain form fields.
 */
import { useMemo, useState } from 'react';
import { CONSTANTS, evaluateFormula, ExprError, formulaVariables } from '@/lib/expr';
import type { FormulaParam } from '@/lib/formulas/types';
import { ParamsEditor } from './ParamsEditor';
import { FormulaHelp } from './FormulaHelp';

/** Starting values for the editor. */
export interface EditorInitial {
  name: string;
  expression: string;
  notes: string;
  params: FormulaParam[];
}

/** Formats a result for display: fixed notation in a normal range, scientific otherwise. */
export function formatValue(v: number): string {
  const a = Math.abs(v);
  if (v !== 0 && (a >= 1e6 || a < 1e-3)) return v.toExponential(4);
  return String(Number(v.toPrecision(6)));
}

const FIELD = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900';

/**
 * @param props.initial starting name, formula, notes and parameters
 * @param props.action server action to save (omit for read-only view)
 * @param props.readOnly disables editing when true
 */
export function FormulaEditor({
  initial,
  action,
  readOnly = false,
}: {
  initial: EditorInitial;
  action?: (formData: FormData) => Promise<void>;
  readOnly?: boolean;
}) {
  const [name, setName] = useState(initial.name);
  const [expression, setExpression] = useState(initial.expression);
  const [notes, setNotes] = useState(initial.notes);
  const [params, setParams] = useState<FormulaParam[]>(initial.params);

  // Recomputed on every change; errors are shown in place of the value.
  const result = useMemo<{ value: number } | { error: string }>(() => {
    const scope = Object.fromEntries(params.map((p) => [p.name, p.value]));
    try {
      return { value: evaluateFormula(expression, scope) };
    } catch (e) {
      return { error: e instanceof ExprError ? e.message : 'Invalid formula' };
    }
  }, [expression, params]);

  // Names the formula uses that have no parameter row and are not constants.
  const missing = useMemo(() => {
    try {
      return formulaVariables(expression).filter(
        (n) => !params.some((p) => p.name === n) && !(n in CONSTANTS),
      );
    } catch {
      return [];
    }
  }, [expression, params]);

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Name
          <input name="name" value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} maxLength={120} className={FIELD} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Formula
          <textarea
            name="expression"
            rows={3}
            dir="ltr"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            disabled={readOnly}
            maxLength={2000}
            className={`${FIELD} font-mono`}
          />
        </label>
        {missing.length > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Add these parameters: {missing.join(', ')}
          </p>
        )}
        <label className="flex flex-col gap-1 text-sm font-medium">
          Notes
          <textarea name="notes" rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={readOnly} maxLength={20000} className={FIELD} />
        </label>
        <input type="hidden" name="params" value={JSON.stringify(params)} />
      </div>

      <div className="flex flex-col gap-4">
        <section aria-live="polite" className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
          <h2 className="text-sm font-medium text-slate-500">Result</h2>
          {'value' in result ? (
            <p dir="ltr" className="mt-1 font-mono text-2xl">{formatValue(result.value)}</p>
          ) : (
            <p role="alert" className="mt-1 text-sm text-red-600">{result.error}</p>
          )}
        </section>

        <ParamsEditor params={params} onChange={setParams} readOnly={readOnly} />
        <FormulaHelp />

        {!readOnly && (
          <button type="submit" className="min-h-11 rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500 md:self-start">
            Save changes
          </button>
        )}
      </div>
    </form>
  );
}
