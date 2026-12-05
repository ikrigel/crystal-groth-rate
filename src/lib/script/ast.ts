/**
 * Abstract syntax tree and shared limits for the script language.
 *
 * A script is a list of statements executed in order against one global
 * scope. Numbers are doubles; booleans are numbers (0 = false, anything else
 * = true, comparisons produce 1 or 0). Text exists only for `print`.
 */

/** Longest accepted script text, in characters. */
export const MAX_SCRIPT_LENGTH = 8000;

/** Maximum nesting of blocks and parentheses while parsing. */
export const MAX_PARSE_DEPTH = 64;

/** Maximum number of AST nodes in one script. */
export const MAX_SCRIPT_NODES = 3000;

/** Default guardrails for a run; callers may lower them, never raise them above these. */
export const DEFAULT_LIMITS: {
  /** Statements plus loop iterations executed before the run is stopped. */
  maxSteps: number;
  /** Iterations allowed in any single loop. */
  maxLoopIterations: number;
  /** Wall-clock budget in milliseconds. */
  timeLimitMs: number;
  /** Printed lines kept; further output is dropped and reported. */
  maxOutputLines: number;
} = {
  maxSteps: 100_000,
  maxLoopIterations: 10_000,
  timeLimitMs: 2_000,
  maxOutputLines: 500,
};

/** Binary operators: arithmetic, comparison and logic. */
export type BinOp =
  | '+' | '-' | '*' | '/' | '^'
  | '==' | '!=' | '<' | '<=' | '>' | '>='
  | 'and' | 'or';

/** Expression nodes. `line` is the 1-based source line, used in error messages. */
export type Expr =
  | { k: 'num'; value: number; line: number }
  | { k: 'str'; text: string; line: number }
  | { k: 'var'; name: string; line: number }
  | { k: 'neg'; arg: Expr; line: number }
  | { k: 'not'; arg: Expr; line: number }
  | { k: 'bin'; op: BinOp; left: Expr; right: Expr; line: number }
  | { k: 'call'; name: string; args: Expr[]; line: number };

/** A `case` arm of a `switch`: it matches when the subject equals any listed value. */
export interface SwitchCase {
  values: Expr[];
  body: Stmt[];
}

/** Statement nodes. */
export type Stmt =
  | { k: 'let'; name: string; value: Expr; line: number }
  | { k: 'print'; items: Expr[]; line: number }
  | { k: 'return'; value: Expr | null; line: number }
  | { k: 'break'; line: number }
  | { k: 'if'; branches: { cond: Expr; body: Stmt[] }[]; elseBody: Stmt[] | null; line: number }
  | { k: 'for'; name: string; from: Expr; to: Expr; step: Expr | null; body: Stmt[]; line: number }
  | { k: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { k: 'doWhile'; body: Stmt[]; cond: Expr; line: number }
  | { k: 'switch'; subject: Expr; cases: SwitchCase[]; defaultBody: Stmt[] | null; line: number };

/** A parsed script. */
export interface Program {
  body: Stmt[];
}

/**
 * Error for invalid scripts and for guardrail trips at run time.
 * `line` is 1-based.
 */
export class ScriptError extends Error {
  /**
   * @param message human-readable description
   * @param line 1-based source line where the problem was found
   */
  constructor(message: string, public readonly line: number) {
    super(message);
    this.name = 'ScriptError';
  }
}
