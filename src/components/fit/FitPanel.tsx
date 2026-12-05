'use client';

/**
 * Data entry for the fitting page. The fit updates as the researcher types,
 * so the ranking and checks always match the data on screen.
 */
import { useMemo, useState } from 'react';
import { parseDataText } from '@/lib/fit/parse';
import { runHelper, MIN_POINTS, type HelperResult } from '@/lib/fit/helper';
import type { DataLabels } from '@/lib/fit/notes';
import { celsiusToKelvin } from '@/lib/physics/constants';
import { SEMINAR_TIO2_GRAIN_NM } from '@/lib/physics/presets';
import { FitResults } from './FitResults';

const FIELD = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base dark:border-slate-700 dark:bg-slate-900';

/** Labels for the sample data: TiO₂ grain size against firing temperature (seminar presets). */
const EXAMPLE_LABELS: DataLabels = {
  xLabel: 'Temperature',
  xUnit: 'K',
  yLabel: 'Grain size',
  yUnit: 'nm',
  source: 'Seminar presets: TiO₂ grain size vs firing temperature (Herman, 2009)',
};

/** The seminar points, converted from °C to K, one per line. */
const EXAMPLE_TEXT = Object.entries(SEMINAR_TIO2_GRAIN_NM)
  .map(([celsius, nm]) => `${celsiusToKelvin(Number(celsius)).toFixed(2)}, ${nm}`)
  .join('\n');

/** The fitting page's data-entry half: labels, pasted data, and live results. */
export function FitPanel() {
  const [text, setText] = useState('');
  const [labels, setLabels] = useState<DataLabels>({ xLabel: '', xUnit: '', yLabel: '', yUnit: '', source: '' });
  const [selected, setSelected] = useState<string | null>(null);

  const parsed = useMemo(() => parseDataText(text), [text]);
  const fit = useMemo<{ result: HelperResult } | { error: string }>(() => {
    if (parsed.points.length < MIN_POINTS) return { error: `Enter at least ${MIN_POINTS} points to fit.` };
    try {
      return { result: runHelper(parsed.points) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Fit failed' };
    }
  }, [parsed.points]);

  /** Fills the form with the seminar example. */
  const loadExample = () => {
    setText(EXAMPLE_TEXT);
    setLabels(EXAMPLE_LABELS);
    setSelected(null);
  };

  const setLabel = (key: keyof DataLabels) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setLabels((l) => ({ ...l, [key]: e.target.value }));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <section className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium">x name<input className={FIELD} value={labels.xLabel} onChange={setLabel('xLabel')} placeholder="Temperature" /></label>
          <label className="flex flex-col gap-1 text-sm font-medium">x unit<input className={FIELD} value={labels.xUnit} onChange={setLabel('xUnit')} placeholder="K" /></label>
          <label className="flex flex-col gap-1 text-sm font-medium">y name<input className={FIELD} value={labels.yLabel} onChange={setLabel('yLabel')} placeholder="Grain size" /></label>
          <label className="flex flex-col gap-1 text-sm font-medium">y unit<input className={FIELD} value={labels.yUnit} onChange={setLabel('yUnit')} placeholder="nm" /></label>
        </div>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Source (paper, figure, or lab notebook)
          <input className={FIELD} value={labels.source} onChange={setLabel('source')} maxLength={300} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Data: one point per line, “x, y”
          <textarea
            rows={12}
            dir="ltr"
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'900, 42\n1000, 58\n1100, 81'}
            className={`${FIELD} font-mono`}
          />
        </label>
        {parsed.errors.length > 0 && (
          <ul role="alert" className="list-disc ps-5 text-sm text-amber-700 dark:text-amber-400">
            {parsed.errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        <button type="button" onClick={loadExample} className="min-h-11 w-fit rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
          Load seminar example
        </button>
      </section>

      <section aria-live="polite" className="min-w-0">
        {'error' in fit ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">{fit.error}</p>
        ) : (
          <FitResults
            result={fit.result}
            points={parsed.points}
            labels={labels}
            activeId={selected}
            onSelect={setSelected}
          />
        )}
      </section>
    </div>
  );
}
