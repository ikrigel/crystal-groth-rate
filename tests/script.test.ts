import { describe, expect, it } from 'vitest';
import { checkScript, runScript, ScriptError, MAX_SCRIPT_LENGTH } from '../src/lib/script';

/** Runs a script and returns its printed lines. */
function out(src: string, options: Parameters<typeof runScript>[1] = {}): string[] {
  return runScript(src, options).output;
}

/** Returns the ScriptError thrown by running `src`, or fails the test. */
function errorOf(src: string, options: Parameters<typeof runScript>[1] = {}): ScriptError {
  try {
    runScript(src, options);
  } catch (err) {
    if (err instanceof ScriptError) return err;
    throw err;
  }
  throw new Error('expected a ScriptError');
}

/** A clock that advances by `stepMs` on every call (for the time-limit test). */
function fakeClock(stepMs: number): () => number {
  let t = 0;
  return () => (t += stepMs);
}

describe('expressions', () => {
  it('follows precedence and the unary-minus rule', () => {
    expect(out('print 1 + 2 * 3')).toEqual(['7']);
    expect(out('print (1 + 2) * 3')).toEqual(['9']);
    expect(out('print -2^2')).toEqual(['-4']);
    expect(out('print 2^3^2')).toEqual(['512']);
  });

  it('evaluates comparisons and logic to 1 or 0', () => {
    expect(out('print 1 < 2 and not (3 == 4)')).toEqual(['1']);
    expect(out('print 0 or 5 >= 6')).toEqual(['0']);
    expect(out('print 2 != 3, true, false')).toEqual(['1 1 0']);
  });

  it('calls whitelisted functions and uses constants', () => {
    expect(out('print sqrt(16) + max(1, 9, 4)')).toEqual(['13']);
    expect(out('print exp(0) + ln(e)')).toEqual(['2']);
    expect(out('print pi > 3')).toEqual(['1']);
  });

  it('takes starting variables, such as formula parameters', () => {
    expect(runScript('print G * 2', { vars: { G: 3 } }).output).toEqual(['6']);
  });
});

describe('statements', () => {
  it('assigns with let and plain assignment', () => {
    const r = runScript('let x = 2\nx = x * 5\nprint x');
    expect(r.output).toEqual(['10']);
    expect(r.vars.x).toBe(10);
  });

  it('runs the first true branch of if / elseif / else', () => {
    const src = (n: number) => `let n = ${n}
if n < 0 then
  print "negative"
elseif n == 0 then
  print "zero"
else
  print "positive"
end if`;
    expect(out(src(-1))).toEqual(['negative']);
    expect(out(src(0))).toEqual(['zero']);
    expect(out(src(7))).toEqual(['positive']);
  });

  it('counts with an inclusive for loop and an optional step', () => {
    expect(out('for i = 1 to 10 step 3\nprint i\nend for')).toEqual(['1', '4', '7', '10']);
    expect(out('for i = 5 to 1 step -2\nprint i\nend for')).toEqual(['5', '3', '1']);
    expect(out('for i = 1 to 3\nprint i\nend for')).toEqual(['1', '2', '3']);
  });

  it('runs while and do-while loops', () => {
    expect(runScript('let s = 0\nlet i = 1\nwhile i <= 4\ns = s + i\ni = i + 1\nend while').vars.s).toBe(10);
    // do ... loop while runs the body once even when the condition is false.
    expect(out('let k = 0\ndo\nk = k + 1\nprint k\nloop while k > 5')).toEqual(['1']);
  });

  it('picks the matching switch case, multi-value cases, and default', () => {
    const src = (v: number) => `switch ${v}
case 1, 2
  print "low"
case 3
  print "mid"
default
  print "other"
end switch`;
    expect(out(src(2))).toEqual(['low']);
    expect(out(src(3))).toEqual(['mid']);
    expect(out(src(9))).toEqual(['other']);
  });

  it('accepts "select case" as an alias for switch', () => {
    expect(out('select case 4\ncase 4\nprint "four"\nend select')).toEqual(['four']);
  });

  it('breaks out of loops and returns early', () => {
    expect(out('for i = 1 to 100\nif i == 3 then\nbreak\nend if\nprint i\nend for')).toEqual(['1', '2']);
    const r = runScript('return 5\nprint 1');
    expect(r.returned).toBe(5);
    expect(r.output).toEqual([]);
  });

  it('ignores comments and treats ";" as a line break', () => {
    expect(out('let a = 1; # the answer\nprint a # trailing comment')).toEqual(['1']);
  });

  it('caps printed output and reports the truncation', () => {
    const r = runScript('for i = 1 to 5\nprint i\nend for', { limits: { maxOutputLines: 2 } });
    expect(r.output).toEqual(['1', '2']);
    expect(r.outputTruncated).toBe(true);
  });
});

describe('guardrails', () => {
  it('stops an infinite while loop at the per-loop iteration cap', () => {
    const err = errorOf('while 1\nlet x = 1\nend while', { limits: { maxLoopIterations: 50 } });
    expect(err.message).toMatch(/ran more than 50 times/);
  });

  it('stops a run that exceeds the step budget', () => {
    const err = errorOf('let i = 0\nwhile i < 1000\ni = i + 1\nend while', {
      limits: { maxSteps: 30, maxLoopIterations: 5000 },
    });
    expect(err.message).toMatch(/Step limit/);
  });

  it('stops a run that exceeds the wall-clock budget', () => {
    const err = errorOf('while 1\nlet x = 1\nend while', {
      limits: { maxLoopIterations: 1_000_000 },
      now: fakeClock(1000),
    });
    expect(err.message).toMatch(/Time limit/);
  });

  it('does not let callers raise a limit above the default', () => {
    const err = errorOf('while 1\nlet x = 1\nend while', { limits: { maxLoopIterations: 1e9 } });
    expect(err.message).toMatch(/ran more than 10000 times/);
  });

  it('rejects non-finite results with the line of the problem', () => {
    const err = errorOf('let a = 1\nlet b = a / 0');
    expect(err.line).toBe(2);
    expect(err.message).toMatch(/not a finite number/);
  });

  it('refuses over-long scripts and over-deep nesting', () => {
    expect(() => runScript('print 1' + ' '.repeat(MAX_SCRIPT_LENGTH))).toThrow(ScriptError);
    expect(checkScript('print ' + '('.repeat(200) + '1' + ')'.repeat(200))?.message).toMatch(/Nesting/);
  });
});

describe('errors and checks', () => {
  it('reports unknown names, unknown functions, wrong arity and text in maths', () => {
    expect(errorOf('print nope').message).toMatch(/Unknown name "nope"/);
    expect(errorOf('print foo(1)').message).toMatch(/Unknown function "foo"/);
    expect(errorOf('print sqrt(1, 2)').message).toMatch(/sqrt takes 1 argument/);
    expect(errorOf('let a = "x" + 1').message).toMatch(/only be used with "print"/);
  });

  it('refuses to change constants', () => {
    expect(errorOf('pi = 3').message).toMatch(/is a constant/);
  });

  it('reports missing terminators and stray keywords with a line number', () => {
    const missing = checkScript('let a = 1\nif a > 0 then\nprint a');
    expect(missing?.line).toBe(3);
    expect(checkScript('let a = 1\nend')?.message).toMatch(/Unexpected "end"/);
    expect(checkScript('for i = 1 to 3\nprint i\nend while')).not.toBeNull();
  });

  it('rejects chained comparisons and unterminated text', () => {
    expect(checkScript('print 1 < 2 < 3')?.message).toMatch(/cannot be chained/);
    expect(checkScript('print "open')?.message).toMatch(/Unterminated text/);
  });

  it('returns null for a valid script', () => {
    expect(checkScript('let a = 1\nprint a')).toBeNull();
  });
});

describe('live preview', () => {
  it('returns the result when the script runs', async () => {
    const { previewScript } = await import('../src/lib/script/preview');
    const p = previewScript('print G * 2', { G: 4 });
    expect(p.ok && p.result.output).toEqual(['8']);
  });

  it('reports errors with the line instead of throwing', async () => {
    const { previewScript } = await import('../src/lib/script/preview');
    const p = previewScript('let a = 1\nlet b = a / 0', {});
    expect(p.ok).toBe(false);
    expect(!p.ok && p.line).toBe(2);
  });

  it('stops a runaway script under the preview limits', async () => {
    const { previewScript } = await import('../src/lib/script/preview');
    const p = previewScript('while 1\nlet x = 1\nend while', {});
    expect(!p.ok && p.message).toMatch(/ran more than 2000 times/);
  });
});
