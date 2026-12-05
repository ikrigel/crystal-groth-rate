/**
 * Public entry point for the script language.
 *
 * - `runScript(src, options)`: parse and run, returning output and variables.
 * - `checkScript(src)`: parse only; returns the first problem or null.
 *
 * Callers can only tighten the guardrails: any limit above the default is
 * clamped down to the default.
 */
import { DEFAULT_LIMITS, ScriptError } from './ast';
import { parseScript } from './parse';
import { evaluateProgram, type RunResult } from './evaluate';
import type { RunLimits } from './guards';

export { ScriptError, MAX_SCRIPT_LENGTH, DEFAULT_LIMITS } from './ast';
export { parseScript } from './parse';
export type { RunLimits } from './guards';
export type { RunResult } from './evaluate';

/** Options for one run. Limits may be lowered, never raised. */
export interface RunOptions {
  /** Starting variables, for example formula parameter values. */
  vars?: Record<string, number>;
  /** Tighter guardrails; values above the defaults are ignored. */
  limits?: Partial<RunLimits>;
  /** Clock in milliseconds; defaults to `Date.now`. */
  now?: () => number;
}

/**
 * Parses and runs a script.
 *
 * @param src script text
 * @param options starting variables, limits and clock
 * @returns printed output, final variables and the returned value
 * @throws ScriptError on syntax errors, runtime errors or a guardrail trip
 */
export function runScript(src: string, options: RunOptions = {}): RunResult {
  const program = parseScript(src);
  const limits = clampLimits(options.limits ?? {});
  return evaluateProgram(program, limits, options.vars ?? {}, options.now ?? Date.now);
}

/**
 * Checks a script without running it.
 *
 * @param src script text
 * @returns the first problem found, or null if the script parses
 */
export function checkScript(src: string): ScriptError | null {
  try {
    parseScript(src);
    return null;
  } catch (err) {
    if (err instanceof ScriptError) return err;
    throw err;
  }
}

/**
 * Merges caller limits with the defaults, clamping each to the default so a
 * caller cannot disable the guardrails.
 *
 * @param partial limits supplied by the caller
 */
function clampLimits(partial: Partial<RunLimits>): RunLimits {
  const out = { ...DEFAULT_LIMITS } as RunLimits;
  for (const key of Object.keys(DEFAULT_LIMITS) as (keyof RunLimits)[]) {
    const v = partial[key];
    if (v !== undefined && Number.isFinite(v) && v > 0) out[key] = Math.min(v, DEFAULT_LIMITS[key]);
  }
  return out;
}
