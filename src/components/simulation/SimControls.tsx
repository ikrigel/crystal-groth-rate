'use client';

/**
 * Sliders for nucleation and growth, plus the run buttons. Rates are set on a
 * log scale because they span many orders of magnitude.
 */
import type { SimParams } from './types';

/** Slider and button styling. Touch targets are at least 44 px high. */
const FIELD = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base dark:border-slate-700 dark:bg-slate-900';
const BUTTON = 'min-h-11 rounded-md px-4 py-2 font-medium disabled:opacity-50';

/**
 * @param props.params current settings
 * @param props.onChange updates one or more settings
 * @param props.running whether the simulation is playing
 * @param props.onToggle play or pause
 * @param props.onReset start a new run with the current settings
 * @param props.recording whether a video is being recorded
 * @param props.onRecord start or stop recording
 * @param props.recordSupported false when the browser cannot record canvases
 */
export function SimControls({
  params,
  onChange,
  running,
  onToggle,
  onReset,
  recording,
  onRecord,
  recordSupported,
}: {
  params: SimParams;
  onChange: (patch: Partial<SimParams>) => void;
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  recording: boolean;
  onRecord: () => void;
  recordSupported: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Nucleation rate I: 10<sup>{params.log10I}</sup> m⁻³·s⁻¹
        <input type="range" min={10} max={14} step={0.1} value={params.log10I} className={FIELD}
          onChange={(e) => onChange({ log10I: Number(e.target.value) })} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Growth speed G: 10<sup>{params.log10G.toFixed(1)}</sup> m/s
        <input type="range" min={-8} max={-5} step={0.1} value={params.log10G} className={FIELD}
          onChange={(e) => onChange({ log10G: Number(e.target.value) })} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Speed: {params.stepsPerFrame} steps per frame
        <input type="range" min={1} max={20} step={1} value={params.stepsPerFrame} className={FIELD}
          onChange={(e) => onChange({ stepsPerFrame: Number(e.target.value) })} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Grid
        <select value={params.gridSize} className={FIELD} onChange={(e) => onChange({ gridSize: Number(e.target.value) })}>
          <option value={128}>128 × 128 (fast)</option>
          <option value={256}>256 × 256 (detailed)</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Random seed
        <input type="number" min={0} max={999999} value={params.seed} className={FIELD}
          onChange={(e) => onChange({ seed: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} />
      </label>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onToggle} className={`${BUTTON} bg-indigo-600 text-white hover:bg-indigo-500`}>
          {running ? 'Pause' : 'Play'}
        </button>
        <button type="button" onClick={onReset} className={`${BUTTON} border border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800`}>
          Reset
        </button>
        <button type="button" onClick={onRecord} disabled={!recordSupported}
          className={`${BUTTON} border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950`}>
          {recording ? 'Stop recording' : 'Record video'}
        </button>
      </div>
      {!recordSupported && <p className="text-sm text-slate-500">Video recording needs a browser with MediaRecorder support.</p>}
    </div>
  );
}
