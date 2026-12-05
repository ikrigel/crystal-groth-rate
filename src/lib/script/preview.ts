/**
 * Live preview for the script editor. It runs on every keystroke, so it uses
 * much tighter guardrails than a saved run: a runaway script must not freeze
 * the page.
 */
import { runScript, ScriptError, type RunResult } from './index';

/** Guardrails for the live preview. */
export const PREVIEW_LIMITS = {
  maxSteps: 20_000,
  maxLoopIterations: 2_000,
  timeLimitMs: 250,
  maxOutputLines: 200,
} as const;

/** Outcome of a preview: the run result, or the problem and its line. */
export type ScriptPreview =
  | { ok: true; result: RunResult }
  | { ok: false; message: string; line: number | null };

/**
 * Runs a script with the preview guardrails and never throws.
 *
 * @param src script text
 * @param vars parameter values, e.g. from the editor's parameter table
 * @returns the result, or the error message with its line number
 */
export function previewScript(src: string, vars: Record<string, number>): ScriptPreview {
  try {
    return { ok: true, result: runScript(src, { vars, limits: PREVIEW_LIMITS }) };
  } catch (err) {
    if (err instanceof ScriptError) return { ok: false, message: err.message, line: err.line };
    return { ok: false, message: 'Unexpected error while running the script', line: null };
  }
}
