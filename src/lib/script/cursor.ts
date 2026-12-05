/**
 * Token cursor shared by the statement and expression parsers. It tracks
 * nesting depth and node count so hostile input cannot exhaust the stack.
 */
import { MAX_PARSE_DEPTH, MAX_SCRIPT_NODES, ScriptError } from './ast';
import type { Tok } from './tokenize';

/** Words that cannot be used as variable or function names. */
export const RESERVED = new Set([
  'let', 'print', 'return', 'break', 'if', 'then', 'elseif', 'else', 'end', 'for', 'to',
  'step', 'while', 'do', 'loop', 'switch', 'select', 'case', 'default', 'and', 'or', 'not',
]);

/** Reading position over a token list plus parser guardrail counters. */
export class TokenCursor {
  private pos = 0;
  private depth = 0;
  private nodes = 0;

  /** @param toks tokens from `tokenizeScript`, ending with `eof` */
  constructor(private readonly toks: Tok[]) {}

  /** Returns the token `offset` places ahead without consuming it. */
  peek(offset = 0): Tok {
    return this.toks[Math.min(this.pos + offset, this.toks.length - 1)];
  }

  /** Consumes and returns the current token. The `eof` token is never consumed. */
  next(): Tok {
    const t = this.peek();
    if (this.pos < this.toks.length - 1) this.pos++;
    return t;
  }

  /**
   * Consumes an operator token and returns its symbol and line. The caller
   * must have checked that the current token is an operator.
   */
  nextOp(): { v: string; line: number } {
    const t = this.next();
    return { v: t.t === 'op' ? t.v : '', line: t.line };
  }

  /** True if the token at `offset` is the keyword `word` (case-insensitive). */
  isKw(word: string, offset = 0): boolean {
    const t = this.peek(offset);
    return t.t === 'id' && t.v.toLowerCase() === word;
  }

  /** True if the token at `offset` is the operator or punctuation `op`. */
  isOp(op: string, offset = 0): boolean {
    const t = this.peek(offset);
    return t.t === 'op' && t.v === op;
  }

  /** Consumes the keyword `word` or throws a located error. */
  expectKw(word: string): void {
    if (!this.isKw(word)) throw this.unexpected(`expected "${word}"`);
    this.next();
  }

  /** Consumes the operator `op` or throws a located error. */
  expectOp(op: string): void {
    if (!this.isOp(op)) throw this.unexpected(`expected "${op}"`);
    this.next();
  }

  /** Consumes an identifier that is not a reserved word, or throws. */
  expectName(): string {
    const t = this.peek();
    if (t.t !== 'id' || RESERVED.has(t.v.toLowerCase())) throw this.unexpected('expected a name');
    this.next();
    return t.v;
  }

  /** Skips blank lines. */
  skipNewlines(): void {
    while (this.peek().t === 'nl') this.next();
  }

  /** Requires the end of a simple statement: a newline or end of input. */
  expectEndOfStatement(): void {
    const t = this.peek();
    if (t.t === 'nl') this.next();
    else if (t.t !== 'eof') throw this.unexpected('expected the end of the line');
  }

  /** Enters one nesting level, failing past MAX_PARSE_DEPTH. Pair with `leave`. */
  enter(): void {
    if (++this.depth > MAX_PARSE_DEPTH) {
      throw new ScriptError(`Nesting is deeper than ${MAX_PARSE_DEPTH} levels`, this.peek().line);
    }
  }

  /** Leaves one nesting level. */
  leave(): void {
    this.depth--;
  }

  /** Counts one AST node, failing past MAX_SCRIPT_NODES. */
  countNode(line: number): void {
    if (++this.nodes > MAX_SCRIPT_NODES) {
      throw new ScriptError(`Script has more than ${MAX_SCRIPT_NODES} parts`, line);
    }
  }

  /** Builds a located "unexpected token" error describing what was found. */
  unexpected(detail: string): ScriptError {
    const t = this.peek();
    const found =
      t.t === 'eof' ? 'end of script'
      : t.t === 'nl' ? 'end of line'
      : t.t === 'str' ? 'text'
      : `"${String(t.v)}"`;
    return new ScriptError(`Unexpected ${found}: ${detail}`, t.line);
  }
}
