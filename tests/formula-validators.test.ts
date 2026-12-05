import { describe, expect, it } from 'vitest';
import { formulaInputSchema, paramsFromExpression, PARAM_NAME_RE } from '@/lib/formulas/validators';

describe('formula input rules', () => {
  it('accepts a valid formula with declared parameters', () => {
    const r = formulaInputSchema.safeParse({
      name: 'JMAK',
      expression: '1 - exp(-G * t)',
      params: [
        { name: 'G', value: 1 },
        { name: 't', value: 2 },
      ],
    });
    expect(r.success).toBe(true);
  });

  it('rejects names used in the formula but not declared', () => {
    const r = formulaInputSchema.safeParse({ name: 'x', expression: 'G * t', params: [{ name: 'G', value: 1 }] });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('is not a parameter');
  });

  it('rejects duplicate parameter names and empty names', () => {
    const dup = formulaInputSchema.safeParse({
      name: 'x', expression: 'G', params: [{ name: 'G', value: 1 }, { name: 'G', value: 2 }],
    });
    expect(dup.success).toBe(false);
    expect(PARAM_NAME_RE.test('1abc')).toBe(false);
    expect(PARAM_NAME_RE.test('t_0')).toBe(true);
  });

  it('rejects non-finite values and empty names', () => {
    expect(formulaInputSchema.safeParse({ name: '', expression: '1', params: [] }).success).toBe(false);
    const inf = formulaInputSchema.safeParse({ name: 'x', expression: 'G', params: [{ name: 'G', value: Infinity }] });
    expect(inf.success).toBe(false);
  });

  it('pre-fills parameters from the expression, ignoring constants', () => {
    expect(paramsFromExpression('pi * R * T').map((p) => p.name)).toEqual(['T']);
    expect(paramsFromExpression('(((')).toEqual([]);
  });
});
