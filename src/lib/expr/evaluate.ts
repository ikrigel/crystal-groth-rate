/**
 * Evaluator for formula ASTs.
 *
 * Names resolve in this order: the caller's parameter values, then built-in
 * constants (`pi`, `e`, `kB` = Boltzmann constant J/K, `R` = gas constant
 * J/(mol·K)). Parameters win, so a user can override a constant on purpose.
 *
 * Functions are a fixed whitelist. The evaluator never calls JavaScript
 * `eval`, so formula text cannot run code.
 */
import { ExprError } from './tokenize';
import { parse, type Node } from './parse';

/** Values for named parameters. */
export type Scope = Record<string, number>;

/** Built-in constants, available in every formula. */
export const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  kB: 1.380649e-23,
  R: 8.314462618,
};

/** Whitelisted functions. `arity` is the exact argument count, or 'any' (at least one). */
export const FUNCTIONS: Record<string, { arity: number | 'any'; fn: (...a: number[]) => number }> = {
  exp: { arity: 1, fn: Math.exp },
  ln: { arity: 1, fn: Math.log },
  log10: { arity: 1, fn: Math.log10 },
  sqrt: { arity: 1, fn: Math.sqrt },
  abs: { arity: 1, fn: Math.abs },
  pow: { arity: 2, fn: Math.pow },
  min: { arity: 'any', fn: Math.min },
  max: { arity: 'any', fn: Math.max },
};

/**
 * Evaluates one AST node.
 *
 * @param node AST node from `parse`
 * @param scope parameter values
 * @returns the numeric value (may be NaN or ±Infinity; `evaluateFormula` rejects those)
 * @throws ExprError for unknown names, unknown functions or wrong argument counts
 */
export function evaluateNode(node: Node, scope: Scope): number {
  switch (node.type) {
    case 'num':
      return node.value;
    case 'var': {
      if (node.name in scope) return scope[node.name];
      if (node.name in CONSTANTS) return CONSTANTS[node.name];
      throw new ExprError(`Unknown name "${node.name}"`, node.pos);
    }
    case 'neg':
      return -evaluateNode(node.arg, scope);
    case 'bin': {
      const a = evaluateNode(node.left, scope);
      const b = evaluateNode(node.right, scope);
      switch (node.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return a / b;
        case '^': return a ** b;
      }
      break;
    }
    case 'call': {
      const spec = FUNCTIONS[node.name];
      if (!spec) throw new ExprError(`Unknown function "${node.name}"`, node.pos);
      if (spec.arity === 'any' ? node.args.length < 1 : node.args.length !== spec.arity) {
        const expected = spec.arity === 'any' ? 'at least 1' : String(spec.arity);
        throw new ExprError(`${node.name} takes ${expected} argument(s)`, node.pos);
      }
      return spec.fn(...node.args.map((a) => evaluateNode(a, scope)));
    }
  }
  throw new ExprError('Unsupported expression', 0);
}

/**
 * Parses and evaluates a formula. The result must be a finite number.
 *
 * @param src formula text
 * @param scope parameter values
 * @returns the finite result
 * @throws ExprError on syntax errors, unknown names, or a non-finite result
 *   (overflow, division by zero, or a domain error such as ln(0))
 */
export function evaluateFormula(src: string, scope: Scope = {}): number {
  const value = evaluateNode(parse(src), scope);
  if (!Number.isFinite(value)) {
    throw new ExprError('The result is not a finite number (overflow, division by zero or invalid domain)', 0);
  }
  return value;
}
