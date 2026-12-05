/**
 * Interpreter for script programs: statements and control flow. Arithmetic
 * lives in `expr-eval.ts`; step, time and loop limits live in `guards.ts`.
 * Every non-finite result stops the run with an error naming the line.
 */
import { CONSTANTS } from '../expr/evaluate';
import { ScriptError, type Expr, type Program, type Stmt } from './ast';
import { evalNumber, formatNumber, hasOwn } from './expr-eval';
import { Budget, type RunLimits } from './guards';

/** Result of one run. */
export interface RunResult {
  /** Final values of all variables (starting values included). */
  vars: Record<string, number>;
  /** Printed lines, in order, capped at `maxOutputLines`. */
  output: string[];
  /** True if some output was dropped because of the line cap. */
  outputTruncated: boolean;
  /** Value given to `return`, or null if the script ended without one. */
  returned: number | null;
  /** Steps executed. */
  steps: number;
}

/** How a statement list finished: normally, by `break`, or by `return`. */
type Signal = 'normal' | 'break' | 'return';

/** How one loop iteration ended, as seen by the loop that ran it. */
type LoopStep = 'continue' | 'exit' | 'return';

/**
 * Runs a parsed program.
 *
 * @param program tree from `parseScript`
 * @param limits guardrails for this run (already clamped to the defaults)
 * @param initial starting variable values, e.g. formula parameters
 * @param now clock in milliseconds (injectable for tests)
 * @returns the run result
 * @throws ScriptError for runtime errors and guardrail trips
 */
export function evaluateProgram(
  program: Program,
  limits: RunLimits,
  initial: Record<string, number>,
  now: () => number,
): RunResult {
  const interp = new Interpreter(limits, initial, now);
  interp.block(program.body);
  return interp.finish();
}

/** Mutable state for one run: variables, output, counters and the deadline. */
class Interpreter {
  private readonly vars = new Map<string, number>();
  private readonly output: string[] = [];
  private outputTruncated = false;
  private returned: number | null = null;
  private readonly budget: Budget;

  /**
   * @param limits guardrails for this run
   * @param initial starting variables
   * @param now clock in milliseconds
   */
  constructor(private readonly limits: RunLimits, initial: Record<string, number>, now: () => number) {
    for (const [k, v] of Object.entries(initial)) this.vars.set(k, v);
    this.budget = new Budget(limits, now);
  }

  /** Builds the public result once the program has finished. */
  finish(): RunResult {
    return {
      vars: Object.fromEntries(this.vars),
      output: this.output,
      outputTruncated: this.outputTruncated,
      returned: this.returned,
      steps: this.budget.stepCount,
    };
  }

  /**
   * Executes statements in order until one of them breaks, returns, or the list ends.
   * @param body statements to run
   */
  block(body: Stmt[]): Signal {
    for (const s of body) {
      const sig = this.statement(s);
      if (sig !== 'normal') return sig;
    }
    return 'normal';
  }

  /** Executes one statement. */
  private statement(s: Stmt): Signal {
    this.budget.tick(s.line);
    switch (s.k) {
      case 'let':
        this.assign(s.name, this.num(s.value), s.line);
        return 'normal';
      case 'print':
        this.print(s.items);
        return 'normal';
      case 'return':
        this.returned = s.value ? this.num(s.value) : null;
        return 'return';
      case 'break':
        return 'break';
      case 'if':
        return this.ifStmt(s.branches, s.elseBody);
      case 'for':
        return this.forLoop(s);
      case 'while':
        return this.whileLoop(s.cond, s.body, s.line);
      case 'doWhile':
        return this.doWhileLoop(s.body, s.cond, s.line);
      case 'switch':
        return this.switchStmt(s);
    }
  }

  /** Runs the first branch whose condition is true, else the `else` body. */
  private ifStmt(branches: { cond: Expr; body: Stmt[] }[], elseBody: Stmt[] | null): Signal {
    for (const b of branches) {
      if (this.num(b.cond) !== 0) return this.block(b.body);
    }
    return elseBody ? this.block(elseBody) : 'normal';
  }

  /** Counted loop: `for name = from to to [step s]`. The bound is inclusive. */
  private forLoop(s: Extract<Stmt, { k: 'for' }>): Signal {
    const from = this.num(s.from);
    const to = this.num(s.to);
    const step = s.step ? this.num(s.step) : 1;
    if (step === 0) throw new ScriptError('The step of a "for" loop cannot be 0', s.line);
    let v = from;
    let count = 0;
    while (step > 0 ? v <= to : v >= to) {
      this.budget.checkIteration(++count, s.line);
      this.budget.tick(s.line);
      this.assign(s.name, v, s.line);
      const outcome = this.loopBody(s.body);
      if (outcome === 'exit') break;
      if (outcome === 'return') return 'return';
      v += step;
    }
    return 'normal';
  }

  /** Pre-tested loop: `while cond ... end while`. */
  private whileLoop(cond: Expr, body: Stmt[], line: number): Signal {
    let count = 0;
    while (this.num(cond) !== 0) {
      this.budget.checkIteration(++count, line);
      this.budget.tick(line);
      const outcome = this.loopBody(body);
      if (outcome === 'exit') break;
      if (outcome === 'return') return 'return';
    }
    return 'normal';
  }

  /** Post-tested loop: `do ... loop while cond`. The body runs at least once. */
  private doWhileLoop(body: Stmt[], cond: Expr, line: number): Signal {
    let count = 0;
    do {
      this.budget.checkIteration(++count, line);
      this.budget.tick(line);
      const outcome = this.loopBody(body);
      if (outcome === 'exit') break;
      if (outcome === 'return') return 'return';
    } while (this.num(cond) !== 0);
    return 'normal';
  }

  /** Runs one iteration body and translates its signal for the loop. */
  private loopBody(body: Stmt[]): LoopStep {
    const sig = this.block(body);
    if (sig === 'return') return 'return';
    if (sig === 'break') return 'exit';
    return 'continue';
  }

  /**
   * `switch`: the first case whose values include the subject runs. There is
   * no fall-through. `break` inside a case leaves the switch only.
   */
  private switchStmt(s: Extract<Stmt, { k: 'switch' }>): Signal {
    const subject = this.num(s.subject);
    let body: Stmt[] | null = null;
    for (const c of s.cases) {
      if (c.values.some((v) => this.num(v) === subject)) {
        body = c.body;
        break;
      }
    }
    body ??= s.defaultBody;
    if (!body) return 'normal';
    const sig = this.block(body);
    return sig === 'break' ? 'normal' : sig;
  }

  /**
   * `print` joins its items with single spaces and adds one output line.
   * Lines past `maxOutputLines` are dropped and flagged.
   */
  private print(items: Expr[]): void {
    const text = items
      .map((e) => (e.k === 'str' ? e.text : formatNumber(this.num(e))))
      .join(' ');
    if (this.output.length >= this.limits.maxOutputLines) {
      this.outputTruncated = true;
      return;
    }
    this.output.push(text);
  }

  /**
   * Stores a variable. Constants cannot be assigned. Values must be finite.
   * @param name variable name
   * @param value value to store
   * @param line source line for errors
   */
  private assign(name: string, value: number, line: number): void {
    if (hasOwn(CONSTANTS, name)) throw new ScriptError(`"${name}" is a constant and cannot be changed`, line);
    if (!Number.isFinite(value)) throw new ScriptError('The result is not a finite number', line);
    this.vars.set(name, value);
  }

  /**
   * Evaluates an expression against the current variables.
   * @param e expression node
   */
  private num(e: Expr): number {
    return evalNumber(e, this.vars);
  }
}
