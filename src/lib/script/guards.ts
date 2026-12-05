/**
 * Run-time guardrails for scripts. One `Budget` is created per run and is
 * charged by the interpreter at every statement and loop iteration.
 *
 * - Steps: a global counter; exceeding `maxSteps` stops the run.
 * - Time: checked every 256 steps, so the clock is read rarely.
 * - Loops: each loop may not iterate more than `maxLoopIterations` times.
 */
import { ScriptError, type DEFAULT_LIMITS } from './ast';

/** Limits used for one run. */
export type RunLimits = { [K in keyof typeof DEFAULT_LIMITS]: number };

/** How often (in steps) the wall-clock budget is checked. Power of two minus one. */
const CLOCK_CHECK_MASK = 255;

/** Step, time and loop-count accounting for one run. */
export class Budget {
  private steps = 0;
  private readonly deadline: number;

  /**
   * @param limits guardrails for this run
   * @param now clock in milliseconds; the time budget starts when the Budget is created
   */
  constructor(private readonly limits: RunLimits, private readonly now: () => number) {
    this.deadline = now() + limits.timeLimitMs;
  }

  /** Steps charged so far. */
  get stepCount(): number {
    return this.steps;
  }

  /**
   * Charges one step and enforces the step and time budgets.
   * @param line source line charged with the step
   * @throws ScriptError when either budget is exhausted
   */
  tick(line: number): void {
    if (++this.steps > this.limits.maxSteps) {
      throw new ScriptError(`Step limit of ${this.limits.maxSteps} exceeded (possible infinite loop)`, line);
    }
    if ((this.steps & CLOCK_CHECK_MASK) === 0 && this.now() > this.deadline) {
      throw new ScriptError(`Time limit of ${this.limits.timeLimitMs} ms exceeded`, line);
    }
  }

  /**
   * Fails when one loop exceeds the per-loop iteration cap.
   * @param count iteration number of this loop (1-based)
   * @param line source line of the loop
   * @throws ScriptError past `maxLoopIterations`
   */
  checkIteration(count: number, line: number): void {
    if (count > this.limits.maxLoopIterations) {
      throw new ScriptError(`A loop ran more than ${this.limits.maxLoopIterations} times`, line);
    }
  }
}
