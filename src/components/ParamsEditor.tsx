'use client';

/**
 * Editable table of formula parameters. Stacks into cards on phones and
 * becomes a single row per parameter from `md` upwards.
 */
import type { FormulaParam } from '@/lib/formulas/types';

const FIELD = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-base disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900';

/**
 * @param props.params current parameter list
 * @param props.onChange receives the updated list on every edit
 * @param props.readOnly hides editing controls when true
 */
export function ParamsEditor({
  params,
  onChange,
  readOnly,
}: {
  params: FormulaParam[];
  onChange: (next: FormulaParam[]) => void;
  readOnly: boolean;
}) {
  /** Replaces one field of one parameter. */
  const update = (i: number, patch: Partial<FormulaParam>) =>
    onChange(params.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-slate-500">Parameters</h2>
        {!readOnly && (
          <button
            type="button"
            onClick={() => onChange([...params, { name: `p${params.length + 1}`, value: 1, unit: '', description: '' }])}
            className="min-h-11 rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700"
          >
            Add parameter
          </button>
        )}
      </div>
      {params.length === 0 && <p className="text-sm text-slate-500">No parameters.</p>}
      <ul className="flex flex-col gap-3">
        {params.map((p, i) => (
          <li key={i} className="grid grid-cols-2 gap-2 rounded-md border border-slate-200 p-2 md:grid-cols-[1fr_1fr_6rem_2fr_auto] dark:border-slate-800">
            <input aria-label="Name" value={p.name} disabled={readOnly} onChange={(e) => update(i, { name: e.target.value })} className={`${FIELD} font-mono`} />
            <input
              aria-label="Value"
              type="number"
              step="any"
              value={Number.isFinite(p.value) ? p.value : 0}
              disabled={readOnly}
              onChange={(e) => update(i, { value: e.target.value === '' ? 0 : Number(e.target.value) })}
              className={FIELD}
            />
            <input aria-label="Unit" placeholder="unit" value={p.unit} disabled={readOnly} onChange={(e) => update(i, { unit: e.target.value })} className={FIELD} />
            <input aria-label="Description" placeholder="description" value={p.description} disabled={readOnly} onChange={(e) => update(i, { description: e.target.value })} className={`${FIELD} col-span-2 md:col-span-1`} />
            {!readOnly && (
              <button
                type="button"
                aria-label={`Remove ${p.name}`}
                onClick={() => onChange(params.filter((_, idx) => idx !== i))}
                className="min-h-11 rounded-md px-3 text-sm text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
