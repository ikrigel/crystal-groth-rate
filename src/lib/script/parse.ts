/**
 * Statement parser for the script language. Every block ends with an explicit
 * terminator, so nesting is never guessed from indentation:
 *
 *   let x = expr                 x = expr
 *   print expr, expr, ...        return [expr]        break
 *   if cond then ... elseif cond then ... else ... end if
 *   for i = a to b [step s] ... end for
 *   while cond ... end while
 *   do ... loop while cond
 *   switch expr  (or: select case expr)
 *     case v1, v2 ... case v3 ... default ... end switch
 *
 * Statements end at a newline or `;`. `#` starts a comment.
 */
import type { Expr, Program, Stmt, SwitchCase } from './ast';
import { tokenizeScript } from './tokenize';
import { TokenCursor } from './cursor';
import { parseExpr } from './parse-expr';

/** Keywords that close the block currently being parsed. */
const BLOCK_END = ['end', 'else', 'elseif', 'case', 'default', 'loop'];

/**
 * Parses a whole script.
 *
 * @param src script text
 * @returns the program tree
 * @throws ScriptError with the line of the first syntax problem
 */
export function parseScript(src: string): Program {
  const c = new TokenCursor(tokenizeScript(src));
  const body = block(c, []);
  if (c.peek().t !== 'eof') throw c.unexpected('this keyword does not belong here');
  return { body };
}

/**
 * Parses statements until a block terminator from `stops` (or end of input).
 * Terminators that are not in `stops` are errors, so a stray `end` is caught.
 */
function block(c: TokenCursor, stops: string[]): Stmt[] {
  const out: Stmt[] = [];
  for (;;) {
    c.skipNewlines();
    const t = c.peek();
    if (t.t === 'eof') break;
    if (t.t === 'id' && stops.includes(t.v.toLowerCase())) break;
    out.push(statement(c));
  }
  return out;
}

/** Parses one statement, dispatching on its first keyword. */
function statement(c: TokenCursor): Stmt {
  const t = c.peek();
  if (t.t === 'id') {
    switch (t.v.toLowerCase()) {
      case 'let': return letStmt(c);
      case 'print': return printStmt(c);
      case 'return': return returnStmt(c);
      case 'break': {
        c.next();
        c.expectEndOfStatement();
        return { k: 'break', line: t.line };
      }
      case 'if': return ifStmt(c);
      case 'for': return forStmt(c);
      case 'while': return whileStmt(c);
      case 'do': return doStmt(c);
      case 'switch': return switchStmt(c);
      case 'select': return switchStmt(c);
    }
    if (c.isOp('=', 1)) return assignStmt(c);
  }
  throw c.unexpected('expected a statement');
}

/** `let name = expr` */
function letStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  const name = c.expectName();
  c.expectOp('=');
  const value = parseExpr(c);
  c.expectEndOfStatement();
  return { k: 'let', name, value, line };
}

/** `name = expr` (reassignment; creates the variable if it does not exist yet) */
function assignStmt(c: TokenCursor): Stmt {
  const line = c.peek().line;
  const name = c.expectName();
  c.expectOp('=');
  const value = parseExpr(c);
  c.expectEndOfStatement();
  return { k: 'let', name, value, line };
}

/** `print a, b, ...`: values and text, separated by commas. */
function printStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  const items: Expr[] = [parseExpr(c)];
  while (c.isOp(',')) {
    c.next();
    items.push(parseExpr(c));
  }
  c.expectEndOfStatement();
  return { k: 'print', items, line };
}

/** `return` with an optional value; ends the run. */
function returnStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  const t = c.peek();
  const bare = t.t === 'nl' || t.t === 'eof' || (t.t === 'id' && BLOCK_END.includes(t.v.toLowerCase()));
  const value = bare ? null : parseExpr(c);
  c.expectEndOfStatement();
  return { k: 'return', value, line };
}

/** `if cond then ... [elseif cond then ...]* [else ...] end if` */
function ifStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  const branches: { cond: Expr; body: Stmt[] }[] = [];
  branches.push(thenBranch(c));
  while (c.isKw('elseif')) {
    c.next();
    branches.push(thenBranch(c));
  }
  let elseBody: Stmt[] | null = null;
  if (c.isKw('else')) {
    c.next();
    c.expectEndOfStatement();
    elseBody = block(c, ['end']);
  }
  c.expectKw('end');
  c.expectKw('if');
  c.expectEndOfStatement();
  return { k: 'if', branches, elseBody, line };
}

/** Parses `cond then NEWLINE body`, stopping at the next branch keyword. */
function thenBranch(c: TokenCursor): { cond: Expr; body: Stmt[] } {
  const cond = parseExpr(c);
  c.expectKw('then');
  c.expectEndOfStatement();
  return { cond, body: block(c, ['elseif', 'else', 'end']) };
}

/** `for name = from to to [step s] ... end for` */
function forStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  const name = c.expectName();
  c.expectOp('=');
  const from = parseExpr(c);
  c.expectKw('to');
  const to = parseExpr(c);
  let step: Expr | null = null;
  if (c.isKw('step')) {
    c.next();
    step = parseExpr(c);
  }
  c.expectEndOfStatement();
  const body = block(c, ['end']);
  c.expectKw('end');
  c.expectKw('for');
  c.expectEndOfStatement();
  return { k: 'for', name, from, to, step, body, line };
}

/** `while cond ... end while` */
function whileStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  const cond = parseExpr(c);
  c.expectEndOfStatement();
  const body = block(c, ['end']);
  c.expectKw('end');
  c.expectKw('while');
  c.expectEndOfStatement();
  return { k: 'while', cond, body, line };
}

/** `do ... loop while cond`: the body always runs once. */
function doStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  c.expectEndOfStatement();
  const body = block(c, ['loop']);
  c.expectKw('loop');
  c.expectKw('while');
  const cond = parseExpr(c);
  c.expectEndOfStatement();
  return { k: 'doWhile', body, cond, line };
}

/**
 * `switch subject` or `select case subject`, then `case` arms and an optional
 * `default`, closed by `end switch` (or `end select`).
 */
function switchStmt(c: TokenCursor): Stmt {
  const line = c.next().line;
  if (c.isKw('case')) c.next();
  const subject = parseExpr(c);
  c.expectEndOfStatement();
  const cases: SwitchCase[] = [];
  let defaultBody: Stmt[] | null = null;
  c.skipNewlines();
  while (c.isKw('case')) {
    c.next();
    const values = [parseExpr(c)];
    while (c.isOp(',')) {
      c.next();
      values.push(parseExpr(c));
    }
    c.expectEndOfStatement();
    cases.push({ values, body: block(c, ['case', 'default', 'end']) });
    c.skipNewlines();
  }
  if (c.isKw('default')) {
    c.next();
    c.expectEndOfStatement();
    defaultBody = block(c, ['end']);
  }
  c.expectKw('end');
  if (c.isKw('switch') || c.isKw('select')) c.next();
  else throw c.unexpected('expected "switch" or "select" after "end"');
  c.expectEndOfStatement();
  return { k: 'switch', subject, cases, defaultBody, line };
}
