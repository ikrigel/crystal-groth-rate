/**
 * Recursive-descent parser producing an AST for the formula language.
 *
 * Grammar (lowest to highest precedence):
 *
 *   expr     := term (('+' | '-') term)*
 *   term     := unary (('*' | '/') unary)*
 *   unary    := ('-' | '+') unary | power
 *   power    := primary ('^' unary)?          (right-associative)
 *   primary  := number | name | name '(' args ')' | '(' expr ')'
 *
 * With this grammar `-2^2` is −4 (as in mathematics), and `2^-1` is 0.5.
 *
 * Guardrails: the parser stops at MAX_DEPTH nested levels and MAX_NODES nodes,
 * so a hostile formula cannot exhaust the stack or memory.
 */
import { ExprError, tokenize, type Token } from './tokenize';

/** Maximum nesting depth of parentheses, function calls and unary chains. */
export const MAX_DEPTH = 64;

/** Maximum number of AST nodes in one formula. */
export const MAX_NODES = 1000;

/** AST node types. */
export type Node =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string; pos: number }
  | { type: 'neg'; arg: Node }
  | { type: 'bin'; op: '+' | '-' | '*' | '/' | '^'; left: Node; right: Node }
  | { type: 'call'; name: string; args: Node[]; pos: number };

/**
 * Parses formula text into an AST.
 *
 * @param src formula text
 * @returns the root node
 * @throws ExprError with the position of the first problem
 */
export function parse(src: string): Node {
  return new Parser(tokenize(src), src.length).parseAll();
}

/** Internal parser state: a cursor over tokens plus guardrail counters. */
class Parser {
  private i = 0;
  private nodes = 0;

  /**
   * @param tokens token list from `tokenize`
   * @param end source length, used for "unexpected end" error positions
   */
  constructor(private readonly tokens: Token[], private readonly end: number) {}

  /** Parses the whole token list; leftover tokens are an error. */
  parseAll(): Node {
    const node = this.additive(0);
    const extra = this.peek();
    if (extra) throw new ExprError(`Unexpected "${String(extra.value)}"`, extra.pos);
    return node;
  }

  /** Counts a node and enforces the node and depth limits. */
  private track(depth: number, pos: number): void {
    this.nodes++;
    if (this.nodes > MAX_NODES) throw new ExprError(`Formula has more than ${MAX_NODES} parts`, pos);
    if (depth > MAX_DEPTH) throw new ExprError(`Formula is nested more than ${MAX_DEPTH} levels deep`, pos);
  }

  /** Returns the next token without consuming it. */
  private peek(): Token | undefined {
    return this.tokens[this.i];
  }

  /** Consumes and returns the next token. */
  private next(): Token {
    return this.tokens[this.i++];
  }

  /** True when the next token is an operator from `ops`. */
  private atOp(...ops: string[]): boolean {
    const t = this.peek();
    return !!t && t.kind === 'op' && ops.includes(t.value);
  }

  /** Consumes the given punctuation or throws. */
  private expect(value: '(' | ')' | ','): void {
    const t = this.peek();
    if (!t || t.kind !== 'punct' || t.value !== value) {
      throw new ExprError(`Expected "${value}"`, t ? t.pos : this.end);
    }
    this.i++;
  }

  /** `expr := term (('+' | '-') term)*` */
  private additive(depth: number): Node {
    let left = this.multiplicative(depth);
    while (this.atOp('+', '-')) {
      const op = this.next() as Token & { kind: 'op' };
      const right = this.multiplicative(depth);
      left = { type: 'bin', op: op.value, left, right };
      this.track(depth, op.pos);
    }
    return left;
  }

  /** `term := unary (('*' | '/') unary)*` */
  private multiplicative(depth: number): Node {
    let left = this.unary(depth);
    while (this.atOp('*', '/')) {
      const op = this.next() as Token & { kind: 'op' };
      const right = this.unary(depth);
      left = { type: 'bin', op: op.value, left, right };
      this.track(depth, op.pos);
    }
    return left;
  }

  /** `unary := ('-' | '+') unary | power` */
  private unary(depth: number): Node {
    if (this.atOp('-', '+')) {
      const op = this.next() as Token & { kind: 'op' };
      const arg = this.unary(depth + 1);
      this.track(depth + 1, op.pos);
      return op.value === '-' ? { type: 'neg', arg } : arg;
    }
    return this.power(depth);
  }

  /** `power := primary ('^' unary)?` — the exponent may itself be signed. */
  private power(depth: number): Node {
    const base = this.primary(depth);
    if (this.atOp('^')) {
      const op = this.next() as Token & { kind: 'op' };
      const exponent = this.unary(depth + 1);
      this.track(depth + 1, op.pos);
      return { type: 'bin', op: '^', left: base, right: exponent };
    }
    return base;
  }

  /** Numbers, names, function calls and parenthesised expressions. */
  private primary(depth: number): Node {
    const t = this.next();
    if (!t) throw new ExprError('Unexpected end of formula', this.end);
    if (t.kind === 'num') {
      this.track(depth, t.pos);
      return { type: 'num', value: t.value };
    }
    if (t.kind === 'id') {
      const after = this.peek();
      if (after && after.kind === 'punct' && after.value === '(') {
        return this.call(t.value, t.pos, depth);
      }
      this.track(depth, t.pos);
      return { type: 'var', name: t.value, pos: t.pos };
    }
    if (t.kind === 'punct' && t.value === '(') {
      const inner = this.additive(depth + 1);
      this.expect(')');
      return inner;
    }
    throw new ExprError(`Unexpected "${String(t.value)}"`, t.pos);
  }

  /** Parses `name(arg, arg, ...)`; the opening parenthesis is the next token. */
  private call(name: string, pos: number, depth: number): Node {
    this.expect('(');
    const args: Node[] = [];
    if (!(this.peek()?.kind === 'punct' && (this.peek() as Token & { value: string }).value === ')')) {
      args.push(this.additive(depth + 1));
      while (this.peek()?.kind === 'punct' && (this.peek() as Token & { value: string }).value === ',') {
        this.i++;
        args.push(this.additive(depth + 1));
      }
    }
    this.expect(')');
    this.track(depth, pos);
    return { type: 'call', name, args, pos };
  }
}
