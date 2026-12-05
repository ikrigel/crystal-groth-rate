import { describe, expect, it } from 'vitest';
import { checkFormula, evaluateFormula, formulaVariables, ExprError, MAX_SOURCE_LENGTH } from '../src/lib/expr';

describe('formula evaluation', () => {
  it('respects precedence and associativity', () => {
    expect(evaluateFormula('1 + 2 * 3')).toBe(7);
    expect(evaluateFormula('(1 + 2) * 3')).toBe(9);
    expect(evaluateFormula('2 ^ 3 ^ 2')).toBe(512); // right-associative: 2^9
    expect(evaluateFormula('-2 ^ 2')).toBe(-4);     // unary minus binds looser than ^
    expect(evaluateFormula('2 ^ -1')).toBe(0.5);
  });

  it('reads scientific notation and built-in constants', () => {
    expect(evaluateFormula('1e-6 * 2')).toBeCloseTo(2e-6, 18);
    expect(evaluateFormula('exp(0) + ln(e)')).toBe(2);
    expect(evaluateFormula('sqrt(16) + abs(-3)')).toBe(7);
    expect(evaluateFormula('min(4, 2, 8) + max(1, 5)')).toBe(7);
    expect(evaluateFormula('pow(2, 10)')).toBe(1024);
  });

  it('uses parameters, letting them override constants', () => {
    expect(evaluateFormula('G * t', { G: 3, t: 4 })).toBe(12);
    expect(evaluateFormula('pi', { pi: 3 })).toBe(3);
  });

  it('evaluates the seminar JMAK fraction', () => {
    const x = evaluateFormula('1 - exp(-(pi/3) * I * G^3 * t^4)', { I: 1e12, G: 1e-6, t: 10 });
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(1);
  });
});

describe('formula errors', () => {
  it('reports unknown names with a position', () => {
    try {
      evaluateFormula('x + 1');
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ExprError);
      expect((e as ExprError).message).toContain('Unknown name "x"');
    }
  });

  it('rejects non-finite results', () => {
    expect(() => evaluateFormula('1 / 0')).toThrow(ExprError);
    expect(() => evaluateFormula('ln(0)')).toThrow(ExprError);
  });

  it('rejects syntax errors and unknown functions', () => {
    expect(() => evaluateFormula('1 +')).toThrow(ExprError);
    expect(() => evaluateFormula('(1 + 2')).toThrow(ExprError);
    expect(() => evaluateFormula('foo(1)')).toThrow(/Unknown function/);
    expect(() => evaluateFormula('exp(1, 2)')).toThrow(/argument/);
    expect(() => evaluateFormula('1 ; 2')).toThrow(/Unexpected character/);
  });

  it('refuses overly long and overly nested input (guardrails)', () => {
    expect(() => evaluateFormula('1+'.repeat(MAX_SOURCE_LENGTH))).toThrow(/longer than/);
    expect(() => evaluateFormula('('.repeat(200) + '1' + ')'.repeat(200))).toThrow(/nested|Expected|Unexpected/);
  });
});

describe('static checks', () => {
  it('lists parameter names in order, excluding constants and functions', () => {
    expect(formulaVariables('exp(-Q/(R*T)) * G')).toEqual(['Q', 'T', 'G']);
  });

  it('flags undeclared names and returns null for valid formulas', () => {
    expect(checkFormula('G * t', ['G', 't'])).toBeNull();
    const err = checkFormula('G * t', ['G']);
    expect(err?.message).toContain('"t" is not a parameter');
    expect(checkFormula('exp(1, 2)', [])?.message).toMatch(/argument/);
  });
});
