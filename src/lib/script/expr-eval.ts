/**
 * Expression evaluation for scripts. This is pure arithmetic over a variable
 * map: it never loops and never touches step counters, so the statement
 * interpreter in `evaluate.ts` owns all guardrail accounting.
 *
 * Names resolve to variables first, then to the formula engine's constants.
 * Functions come from the formula engine's whitelist, so no code is ever run.
 */
import { CONSTANTS, FUNCTIONS } from '../expr/evaluate';
import { ScriptError, type Expr } from './ast';

/**
 * Evaluates an expression to a number. Text is rejected here: it is only
 * allowed directly inside `print`.
 *
 * @param e expression node
 * @param vars current variable values
 * @returns the numeric value
 * @throws ScriptError for unknown names, text in arithmetic, bad calls or non-finite results
 */
export function evalNumber(e: Expr, vars: Map<string, number>): number {
  switch (e.k) {
    case 'num':
      return e.value;
    case 'str':
      throw new ScriptError('Text can only be used with "print"', e.line);
    case 'var':
      return lookup(e.name, vars, e.line);
    case 'neg':
      return -evalNumber(e.arg, vars);
    case 'not':
      return evalNumber(e.arg, vars) === 0 ? 1 : 0;
    case 'bin':
      return binary(e.op, evalNumber(e.left, vars), () => evalNumber(e.right, vars), e.line);
    case 'call':
      return call(e.name, e.args, vars, e.line);
  }
}

/**
 * Looks up a variable first, then a built-in constant.
 * @param name identifier
 * @param vars current variable values
 * @param line source line for errors
 */
export function lookup(name: string, vars: Map<string, number>, line: number): number {
  const v = vars.get(name);
  if (v !== undefined) return v;
  if (hasOwn(CONSTANTS, name)) return CONSTANTS[name];
  throw new ScriptError(`Unknown name "${name}"`, line);
}

/**
 * Applies a binary operator. The right operand is a thunk so `and` and `or`
 * can skip it when the left side already decides the result.
 *
 * @param op operator symbol
 * @param a left operand value
 * @param right thunk producing the right operand value
 * @param line source line for errors
 */
export function binary(op: string, a: number, right: () => number, line: number): number {
  if (op === 'and') return a !== 0 && right() !== 0 ? 1 : 0;
  if (op === 'or') return a !== 0 || right() !== 0 ? 1 : 0;
  const b = right();
  switch (op) {
    case '==': return a === b ? 1 : 0;
    case '!=': return a !== b ? 1 : 0;
    case '<': return a < b ? 1 : 0;
    case '<=': return a <= b ? 1 : 0;
    case '>': return a > b ? 1 : 0;
    case '>=': return a >= b ? 1 : 0;
  }
  const result = arithmetic(op, a, b);
  if (!Number.isFinite(result)) {
    throw new ScriptError('The result is not a finite number (overflow, division by zero or invalid domain)', line);
  }
  return result;
}

/**
 * Calls a whitelisted function, enforcing the formula engine's arity rules.
 *
 * @param name function name
 * @param args argument expressions
 * @param vars current variable values
 * @param line source line for errors
 */
export function call(name: string, args: Expr[], vars: Map<string, number>, line: number): number {
  if (!hasOwn(FUNCTIONS, name)) throw new ScriptError(`Unknown function "${name}"`, line);
  const spec = FUNCTIONS[name];
  if (spec.arity === 'any' ? args.length < 1 : args.length !== spec.arity) {
    const expected = spec.arity === 'any' ? 'at least 1' : String(spec.arity);
    throw new ScriptError(`${name} takes ${expected} argument(s)`, line);
  }
  const result = spec.fn(...args.map((a) => evalNumber(a, vars)));
  if (!Number.isFinite(result)) {
    throw new ScriptError(`${name} gave a result that is not a finite number`, line);
  }
  return result;
}

/**
 * Plain arithmetic for `+ - * / ^`.
 * @param op operator symbol
 * @param a left operand
 * @param b right operand
 */
function arithmetic(op: string, a: number, b: number): number {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return a / b;
    default: return a ** b;
  }
}

/** Formats a number for `print`: up to 10 significant digits, no trailing zeros. */
export function formatNumber(v: number): string {
  return String(Number(v.toPrecision(10)));
}

/**
 * Own-property check that ignores the prototype chain.
 * @param obj table to search
 * @param key property name
 */
export function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}
