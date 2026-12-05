/**
 * Tokenizer for the formula language.
 *
 * Supported tokens: numbers (`2`, `2.5`, `1e-6`), identifiers (`G`, `t_0`,
 * `exp`), operators `+ - * / ^`, and punctuation `( ) ,`. Anything else is an
 * error. The language has no assignments, strings or statements, so a formula
 * can only compute a number.
 */

/** Longest accepted formula text, in characters. Guards against oversized input. */
export const MAX_SOURCE_LENGTH = 2000;

/** Error raised for invalid formulas. `position` is a 0-based index into the source. */
export class ExprError extends Error {
  /**
   * @param message human-readable description
   * @param position index in the source where the problem was found
   */
  constructor(message: string, public readonly position: number) {
    super(message);
    this.name = 'ExprError';
  }
}

/** One lexical token with its source position. */
export type Token =
  | { kind: 'num'; value: number; pos: number }
  | { kind: 'id'; value: string; pos: number }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' | '^'; pos: number }
  | { kind: 'punct'; value: '(' | ')' | ','; pos: number };

const NUMBER = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/;
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*/;

/**
 * Splits formula text into tokens.
 *
 * @param src formula text
 * @returns tokens in source order
 * @throws ExprError on an unexpected character or an over-long input
 */
export function tokenize(src: string): Token[] {
  if (src.length > MAX_SOURCE_LENGTH) {
    throw new ExprError(`The formula is longer than ${MAX_SOURCE_LENGTH} characters`, 0);
  }
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const rest = src.slice(i);
    if (/\s/.test(c)) {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = NUMBER.exec(rest);
      if (!m) throw new ExprError('Invalid number', i);
      tokens.push({ kind: 'num', value: Number(m[0]), pos: i });
      i += m[0].length;
    } else if (/[A-Za-z_]/.test(c)) {
      const m = IDENT.exec(rest)!;
      tokens.push({ kind: 'id', value: m[0], pos: i });
      i += m[0].length;
    } else if ('+-*/^'.includes(c)) {
      tokens.push({ kind: 'op', value: c as '+' | '-' | '*' | '/' | '^', pos: i });
      i++;
    } else if ('(),'.includes(c)) {
      tokens.push({ kind: 'punct', value: c as '(' | ')' | ',', pos: i });
      i++;
    } else {
      throw new ExprError(`Unexpected character "${c}"`, i);
    }
  }
  return tokens;
}
