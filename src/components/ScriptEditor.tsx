'use client';

/**
 * Script editor. Output updates as the user types, using the same interpreter
 * as the server, under tight preview guardrails so typing never stalls. Saving
 * posts to the same server action as formulas; the server re-checks the script.
 */
import { useMemo, useState } from 'react';
import type { RunResult } from '@/lib/script';
import { previewScript } from '@/lib/script/preview';
import type { FormulaParam } from '@/lib/formulas/types';
import { ParamsEditor } from './ParamsEditor';
import { ScriptHelp } from './ScriptHelp';
import { formatValue, type EditorInitial } from './FormulaEditor';

const FIELD = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900';

/**
 * @param props.initial starting name, script, notes and parameters
 * @param props.action server action to save (omit for read-only view)
 * @param props.readOnly disables editing when true
 */
export function ScriptEditor({
  initial,
  action,
  readOnly = false,
}: {
  initial: EditorInitial;
  action?: (formData: FormData) => Promise<void>;
  readOnly?: boolean;
}) {
  const [name, setName] = useState(initial.name);
  const [source, setSource] = useState(initial.expression);
  const [notes, setNotes] = useState(initial.notes);
  const [params, setParams] = useState<FormulaParam[]>(initial.params);

  // Re-run on every change with the parameter values as starting variables.
  const preview = useMemo(() => {
    const scope = Object.fromEntries(params.map((p) => [p.name, p.value]));
    return previewScript(source, scope);
  }, [source, params]);

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Name
          <input name="name" value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} maxLength={120} className={FIELD} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Script
          <textarea
            name="expression"
            rows={16}
            dir="ltr"
            spellCheck={false}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            disabled={readOnly}
            maxLength={8000}
            className={`${FIELD} font-mono`}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Notes
          <textarea name="notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={readOnly} maxLength={20000} className={FIELD} />
        </label>
        <input type="hidden" name="params" value={JSON.stringify(params)} />
      </div>

      <div className="flex flex-col gap-4">
        <section aria-live="polite" className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
          <h2 className="text-sm font-medium text-slate-500">Output</h2>
          {preview.ok ? <Output result={preview.result} /> : (
            <p role="alert" className="mt-1 text-sm text-red-600">
              {preview.line !== null ? `Line ${preview.line}: ` : ''}{preview.message}
            </p>
          )}
        </section>

        <ParamsEditor params={params} onChange={setParams} readOnly={readOnly} />
        <ScriptHelp />

        {!readOnly && (
          <button type="submit" className="min-h-11 rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500 md:self-start">
            Save changes
          </button>
        )}
      </div>
    </form>
  );
}

/**
 * Shows printed lines, the final variables, the returned value and the step count.
 * @param props.result successful preview result
 */
function Output({ result }: { result: RunResult }) {
  const vars = Object.entries(result.vars);
  return (
    <div className="mt-1 flex flex-col gap-3">
      {result.output.length > 0 ? (
        <pre dir="ltr" className="whitespace-pre-wrap font-mono text-sm">{result.output.join('\n')}</pre>
      ) : (
        <p className="text-sm text-slate-500">No output. Use <code dir="ltr">print</code> to show values.</p>
      )}
      {result.outputTruncated && <p className="text-sm text-amber-700 dark:text-amber-400">Some output was dropped (line limit).</p>}
      {result.returned !== null && (
        <p className="text-sm">Returned: <span dir="ltr" className="font-mono">{formatValue(result.returned)}</span></p>
      )}
      {vars.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm text-slate-600 dark:text-slate-300">Variables ({vars.length})</summary>
          <dl dir="ltr" className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-sm">
            {vars.map(([k, v]) => (
              <div key={k} className="contents">
                <dt>{k}</dt>
                <dd>{formatValue(v)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <p className="text-xs text-slate-500">Steps: {result.steps}</p>
    </div>
  );
}
