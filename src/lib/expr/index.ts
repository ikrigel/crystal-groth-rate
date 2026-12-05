/**
 * Public entry point for the formula language.
 *
 * - `evaluateFormula(src, params)`: compute a number.
 * - `formulaVariables(src)`: list the free names a formula needs
 *   (parameters), excluding constants and function names.
 * - `checkFormula(src, paramNames)`: return the first problem, or null.
 */
import { ExprError } from './tokenize';
import { parse, type Node } from './parse';
import { CONSTANTS, FUNCTIONS } from './evaluate';

export { evaluateFormula, evaluateNode, CONSTANTS, FUNCTIONS } from './evaluate';
export { ExprError, tokenize, MAX_SOURCE_LENGTH } from './tokenize';
export { parse, MAX_DEPTH, MAX_NODES } from './parse';
export type { Scope } from './evaluate';

/**
 * Collects the free variable names in an AST, in first-appearance order.
 * Function names are not variables; constants are excluded.
 */
function collect(node: Node, out: string[]): void {
  switch (node.type) {
    case 'var':
      if (!(node.name in CONSTANTS) && !out.includes(node.name)) out.push(node.name);
      return;
    case 'neg':
      collect(node.arg, out);
      return;
    case 'bin':
      collect(node.left, out);
      collect(node.right, out);
      return;
    case 'call':
      node.args.forEach((a) => collect(a, out));
      return;
    default:
      return;
  }
}

/**
 * Lists the parameter names a formula uses.
 *
 * @param src formula text
 * @returns names in first-appearance order (may be empty)
 * @throws ExprError if the formula does not parse
 */
export function formulaVariables(src: string): string[] {
  const out: string[] = [];
  collect(parse(src), out);
  return out;
}

/**
 * Checks a formula without evaluating it: parses, verifies function names and
 * argument counts, and confirms every name is a known parameter or constant.
 *
 * @param src formula text
 * @param paramNames names the user has declared as parameters
 * @returns the first problem found, or null when the formula is valid
 */
export function checkFormula(src: string, paramNames: string[]): ExprError | null {
  try {
    const ast = parse(src);
    const known = new Set([...paramNames, ...Object.keys(CONSTANTS)]);
    const names: string[] = [];
    collect(ast, names);
    const unknown = names.find((n) => !known.has(n));
    if (unknown) {
      return new ExprError(`"${unknown}" is not a parameter. Add it to the parameter list.`, src.indexOf(unknown));
    }
    checkCalls(ast);
    return null;
  } catch (err) {
    return err instanceof ExprError ? err : new ExprError(String(err), 0);
  }
}

/** Verifies every function call has a known name and a valid argument count. */
function checkCalls(node: Node): void {
  switch (node.type) {
    case 'neg':
      checkCalls(node.arg);
      return;
    case 'bin':
      checkCalls(node.left);
      checkCalls(node.right);
      return;
    case 'call': {
      const spec = FUNCTIONS[node.name];
      if (!spec) throw new ExprError(`Unknown function "${node.name}"`, node.pos);
      if (spec.arity === 'any' ? node.args.length < 1 : node.args.length !== spec.arity) {
        throw new ExprError(`${node.name} takes ${spec.arity === 'any' ? 'at least 1' : spec.arity} argument(s)`, node.pos);
      }
      node.args.forEach(checkCalls);
      return;
    }
    default:
      return;
  }
}
