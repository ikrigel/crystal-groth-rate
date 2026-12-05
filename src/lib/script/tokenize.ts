/**
 * Line-aware tokenizer for the script language.
 *
 * Newlines and `;` both end a statement, so they become `nl` tokens. A `#`
 * starts a comment that runs to the end of the line. Keywords are ordinary
 * identifiers here; the parser decides what they mean, which lets variables
 * and keywords share one lexical rule.
 */
import { MAX_SCRIPT_LENGTH, ScriptError } from './ast';

/** One token. `line` is 1-based. */
export type Tok =
  | { t: 'num'; v: number; line: number }
  | { t: 'str'; v: string; line: number }
  | { t: 'id'; v: string; line: number }
  | { t: 'op'; v: string; line: number }
  | { t: 'nl'; line: number }
  | { t: 'eof'; line: number };

/** Longest accepted string literal, in characters. */
const MAX_STRING = 200;

/** Operators, longest first so `<=` wins over `<`. */
const OPS = ['==', '!=', '<>', '<=', '>=', '+', '-', '*', '/', '^', '(', ')', ',', '<', '>', '='];

const NUMBER = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/;
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*/;

/**
 * Splits script text into tokens, ending with an `eof` token.
 *
 * @param src script text
 * @returns tokens in source order
 * @throws ScriptError on an unknown character, an unterminated string, or input over MAX_SCRIPT_LENGTH
 */
export function tokenizeScript(src: string): Tok[] {
  if (src.length > MAX_SCRIPT_LENGTH) {
    throw new ScriptError(`Script is longer than ${MAX_SCRIPT_LENGTH} characters`, 1);
  }
  const out: Tok[] = [];
  let line = 1;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\n') {
      out.push({ t: 'nl', line });
      line++;
      i++;
    } else if (ch === ';') {
      out.push({ t: 'nl', line });
      i++;
    } else if (/\s/.test(ch)) {
      i++;
    } else if (ch === '#') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (ch === '"') {
      const end = src.indexOf('"', i + 1);
      const nl = src.indexOf('\n', i + 1);
      if (end < 0 || (nl >= 0 && nl < end)) throw new ScriptError('Unterminated text (missing closing ")', line);
      const text = src.slice(i + 1, end);
      if (text.length > MAX_STRING) throw new ScriptError(`Text is longer than ${MAX_STRING} characters`, line);
      out.push({ t: 'str', v: text, line });
      i = end + 1;
    } else {
      const rest = src.slice(i);
      const num = NUMBER.exec(rest);
      const id = IDENT.exec(rest);
      if (num) {
        out.push({ t: 'num', v: Number(num[0]), line });
        i += num[0].length;
      } else if (id) {
        out.push({ t: 'id', v: id[0], line });
        i += id[0].length;
      } else {
        const op = OPS.find((o) => rest.startsWith(o));
        if (!op) throw new ScriptError(`Unexpected character "${ch}"`, line);
        out.push({ t: 'op', v: op === '<>' ? '!=' : op, line });
        i += op.length;
      }
    }
  }
  out.push({ t: 'eof', line });
  return out;
}
