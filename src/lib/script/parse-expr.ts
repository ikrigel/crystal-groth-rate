/**
 * Expression parser for the script language. Precedence, lowest first:
 *
 *   or  →  and  →  not  →  comparison (== != < <= > >=)  →  + -  →  * /
 *       →  unary minus  →  ^ (right-associative)  →  primary
 *
 * `-2^2` is −4, as in the formula language. `true` and `false` are 1 and 0.
 */
import type { BinOp, Expr } from './ast';
import { ScriptError } from './ast';
import type { TokenCursor } from './cursor';
import { RESERVED } from './cursor';

/**
 * Parses one expression starting at the cursor.
 *
 * @param c cursor positioned at the first token of the expression
 * @returns the expression node
 * @throws ScriptError with the line of the first problem
 */
export function parseExpr(c: TokenCursor): Expr {
  return orExpr(c);
}

/** Builds a binary node and counts it. */
function bin(c: TokenCursor, op: BinOp, left: Expr, right: Expr, line: number): Expr {
  c.countNode(line);
  return { k: 'bin', op, left, right, line };
}

/** Parses `and`-separated terms joined by `or`. */
function orExpr(c: TokenCursor): Expr {
  let left = andExpr(c);
  while (c.isKw('or')) {
    const line = c.next().line;
    left = bin(c, 'or', left, andExpr(c), line);
  }
  return left;
}

/** Parses `not`-prefixed terms joined by `and`. */
function andExpr(c: TokenCursor): Expr {
  let left = notExpr(c);
  while (c.isKw('and')) {
    const line = c.next().line;
    left = bin(c, 'and', left, notExpr(c), line);
  }
  return left;
}

/** Parses an optional `not` prefix before a comparison. */
function notExpr(c: TokenCursor): Expr {
  if (!c.isKw('not')) return compare(c);
  const line = c.next().line;
  c.enter();
  const arg = notExpr(c);
  c.leave();
  c.countNode(line);
  return { k: 'not', arg, line };
}

/** Comparison operators. Comparisons do not chain: `a < b < c` is an error. */
const COMPARE: Record<string, BinOp> = { '==': '==', '!=': '!=', '<': '<', '<=': '<=', '>': '>', '>=': '>=' };

/** Parses one optional comparison between additive expressions. */
function compare(c: TokenCursor): Expr {
  const left = additive(c);
  const t = c.peek();
  if (t.t !== 'op' || !(t.v in COMPARE)) return left;
  c.next();
  const right = additive(c);
  const after = c.peek();
  if (after.t === 'op' && after.v in COMPARE) {
    throw new ScriptError('Comparisons cannot be chained; use "and"', after.line);
  }
  return bin(c, COMPARE[t.v], left, right, t.line);
}

/** Parses `+` and `-` chains. */
function additive(c: TokenCursor): Expr {
  let left = multiplicative(c);
  while (c.isOp('+') || c.isOp('-')) {
    const op = c.nextOp();
    left = bin(c, op.v as BinOp, left, multiplicative(c), op.line);
  }
  return left;
}

/** Parses `*` and `/` chains. */
function multiplicative(c: TokenCursor): Expr {
  let left = unary(c);
  while (c.isOp('*') || c.isOp('/')) {
    const op = c.nextOp();
    left = bin(c, op.v as BinOp, left, unary(c), op.line);
  }
  return left;
}

/** Parses prefix `-` and `+`, then a power expression. */
function unary(c: TokenCursor): Expr {
  if (!c.isOp('-') && !c.isOp('+')) return power(c);
  const t = c.next();
  c.enter();
  const arg = unary(c);
  c.leave();
  if (t.t === 'op' && t.v === '+') return arg;
  c.countNode(t.line);
  return { k: 'neg', arg, line: t.line };
}

/** Parses `base ^ exponent`; the exponent may carry its own sign. */
function power(c: TokenCursor): Expr {
  const base = primary(c);
  if (!c.isOp('^')) return base;
  const line = c.next().line;
  return bin(c, '^', base, unary(c), line);
}

/** Parses numbers, text, names, calls, `true`/`false` and parenthesised expressions. */
function primary(c: TokenCursor): Expr {
  const t = c.peek();
  if (t.t === 'num') {
    c.next();
    c.countNode(t.line);
    return { k: 'num', value: t.v, line: t.line };
  }
  if (t.t === 'str') {
    c.next();
    c.countNode(t.line);
    return { k: 'str', text: t.v, line: t.line };
  }
  if (t.t === 'op' && t.v === '(') {
    c.next();
    c.enter();
    const inner = parseExpr(c);
    c.leave();
    c.expectOp(')');
    return inner;
  }
  if (t.t === 'id') return nameOrCall(c, t.v, t.line);
  throw c.unexpected('expected a value');
}

/** Parses a name, a `true`/`false` literal, or a function call starting with `name(`. */
function nameOrCall(c: TokenCursor, name: string, line: number): Expr {
  const word = name.toLowerCase();
  if (word === 'true' || word === 'false') {
    c.next();
    c.countNode(line);
    return { k: 'num', value: word === 'true' ? 1 : 0, line };
  }
  if (RESERVED.has(word)) throw c.unexpected('expected a value');
  c.next();
  c.countNode(line);
  if (!c.isOp('(')) return { k: 'var', name, line };
  c.next();
  const args: Expr[] = [];
  if (!c.isOp(')')) {
    args.push(argument(c));
    while (c.isOp(',')) {
      c.next();
      args.push(argument(c));
    }
  }
  c.expectOp(')');
  return { k: 'call', name, args, line };
}

/** Parses one call argument, tracking nesting depth. */
function argument(c: TokenCursor): Expr {
  c.enter();
  const e = parseExpr(c);
  c.leave();
  return e;
}
