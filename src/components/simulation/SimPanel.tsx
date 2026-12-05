'use client';

/**
 * Simulation page: canvas, controls, live readouts and video recording.
 *
 * The loop runs in the browser with requestAnimationFrame. Each frame
 * computes `stepsPerFrame` steps of DT_S simulated seconds, so playback speed
 * is set by the simulation, not by the monitor's refresh rate.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { GrainSimulation, type SimStats } from '@/lib/simulation/grains';
import { finalGrainSizeContinuous } from '@/lib/physics/jmak';
import { drawGrains } from './drawGrains';
import { SimControls } from './SimControls';
import { useRecorder } from './useRecorder';
import { DEFAULT_PARAMS, type SimParams } from './types';
import { postTour } from '../tour/postTour';

/** Square domain side, m (1 mm). */
const DOMAIN_M = 1e-3;
/** Film thickness used to turn the volumetric rate I into an areal rate, m. */
const THICKNESS_M = 1e-6;
/** Simulated time per step, s. */
const DT_S = 0.5;
/** Run stops at this simulated time, s. */
const MAX_TIME_S = 5000;
/** Run is finished once this fraction of the domain is transformed. */
const FINISH_FRACTION = 0.99;

/**
 * Builds a fresh simulation from the settings.
 * @param p current settings
 */
function makeSim(p: SimParams): GrainSimulation {
  return new GrainSimulation({
    gridSize: p.gridSize,
    lengthM: DOMAIN_M,
    nucleationPerM3S: 10 ** p.log10I,
    thicknessM: THICKNESS_M,
    seed: p.seed,
  });
}

/** Readout row: label and value. */
function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 py-2 text-sm dark:border-slate-800">
      <dt className="text-slate-600 dark:text-slate-300">{label}</dt>
      <dd dir="ltr" className="font-mono">{value}</dd>
    </div>
  );
}

/** The interactive simulation page. */
export function SimPanel() {
  const [params, setParams] = useState<SimParams>(DEFAULT_PARAMS);
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState<SimStats | null>(null);
  const [message, setMessage] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<GrainSimulation | null>(null);
  const recorder = useRecorder(canvasRef);
  const { stop: stopRecording, start: startRecording } = recorder;

  /** Starts a fresh run with the current nucleation, grid and seed settings. */
  const reset = useCallback(() => {
    const sim = makeSim(params);
    simRef.current = sim;
    if (canvasRef.current) drawGrains(canvasRef.current, sim);
    setStats(sim.stats());
    setMessage('');
    setRunning(false);
    stopRecording();
  }, [params, stopRecording]);

  // First run on mount. It is drawn directly, without setState, so readouts start at zero.
  // Later changes to nucleation, grid or seed apply on the next Reset.
  useEffect(() => {
    const sim = makeSim(DEFAULT_PARAMS);
    simRef.current = sim;
    if (canvasRef.current) drawGrains(canvasRef.current, sim);
  }, []);

  // Animation loop: advances the simulation and redraws while `running`.
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      const sim = simRef.current;
      const canvas = canvasRef.current;
      if (!sim || !canvas) return;
      const growth = 10 ** params.log10G;
      for (let k = 0; k < params.stepsPerFrame; k++) sim.step(DT_S, growth);
      drawGrains(canvas, sim);
      const s = sim.stats();
      setStats(s);
      if (s.transformed >= FINISH_FRACTION || s.timeS >= MAX_TIME_S) {
        setRunning(false);
        setMessage(s.transformed >= FINISH_FRACTION ? 'Fully transformed (99% or more).' : 'Stopped at the time limit.');
        stopRecording();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, params.log10G, params.stepsPerFrame, stopRecording]);

  const finished = stats !== null && (stats.transformed >= FINISH_FRACTION || stats.timeS >= MAX_TIME_S);

  /** Play or pause. A finished run starts again from the beginning. */
  const toggle = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (finished) reset();
    setRunning(true);
    // First Play counts toward the getting-started guide; the server ignores repeats.
    void postTour({ action: 'complete', step: 'run-simulation' });
  };

  /** Start recording from a fresh run, or stop the current recording. */
  const toggleRecording = () => {
    if (recorder.state === 'recording') {
      stopRecording();
      return;
    }
    if (finished) reset();
    startRecording();
    setRunning(true);
  };

  const I = 10 ** params.log10I;
  const G = 10 ** params.log10G;
  // The seminar's formula is a 3D estimate; this is a 2D slice, so compare only the order of magnitude.
  const estimateUm = finalGrainSizeContinuous(I, G) * 1e6;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <section className="flex flex-col gap-3">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Grain map: each colour is one grain, grey is untransformed material"
          width={params.gridSize}
          height={params.gridSize}
          style={{ imageRendering: 'pixelated' }}
          className="aspect-square w-full max-w-[min(100%,560px)] rounded-md border border-slate-300 bg-slate-800 dark:border-slate-700"
        />
        <p aria-live="polite" className="min-h-6 text-sm text-slate-600 dark:text-slate-300">{message}</p>
        {recorder.url && (
          <a href={recorder.url} download="grain-growth.webm" className="inline-flex min-h-11 w-fit items-center rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">
            Download recording (.webm)
          </a>
        )}
      </section>

      <div className="flex flex-col gap-6">
        <SimControls
          params={params}
          onChange={(patch) => setParams((p) => ({ ...p, ...patch }))}
          running={running}
          onToggle={toggle}
          onReset={reset}
          recording={recorder.state === 'recording'}
          onRecord={toggleRecording}
          recordSupported={recorder.supported}
        />
        <dl className="flex flex-col">
          <Readout label="Simulated time" value={`${(stats?.timeS ?? 0).toFixed(1)} s`} />
          <Readout label="Transformed" value={`${(100 * (stats?.transformed ?? 0)).toFixed(1)} %`} />
          <Readout label="Grains" value={String(stats?.grainCount ?? 0)} />
          <Readout label="Mean grain diameter" value={stats && stats.meanDiameterM > 0 ? `${(stats.meanDiameterM * 1e6).toFixed(1)} µm` : '—'} />
          <Readout label="Seminar-type estimate" value={`${estimateUm.toPrecision(3)} µm`} />
        </dl>
        <p className="text-xs text-slate-500">
          Changes to nucleation, grid or seed apply on Reset. Growth speed and playback speed apply immediately.
          The estimate is the 3D formula from the physics library; this is a 2D slice, so compare orders of magnitude.
        </p>
      </div>
    </div>
  );
}
