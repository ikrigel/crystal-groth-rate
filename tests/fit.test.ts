import { describe, expect, it } from 'vitest';
import { fitLine } from '../src/lib/fit/linear';
import { fitForm, type DataPoint } from '../src/lib/fit/forms';
import { rangeWarning, runHelper } from '../src/lib/fit/helper';

/** Samples y = f(x) at the given x values. */
function sample(xs: number[], f: (x: number) => number): DataPoint[] {
  return xs.map((x) => ({ x, y: f(x) }));
}

describe('straight-line fit', () => {
  it('recovers an exact line', () => {
    const f = fitLine([0, 1, 2, 3], [1, 3, 5, 7]);
    expect(f.intercept).toBeCloseTo(1, 10);
    expect(f.slope).toBeCloseTo(2, 10);
    expect(f.sse).toBeLessThan(1e-20);
  });

  it('rejects too few points and no spread in x', () => {
    expect(() => fitLine([1, 2], [1, 2])).toThrow(/At least 3/);
    expect(() => fitLine([2, 2, 2], [1, 2, 3])).toThrow(/no spread/);
  });
});

describe('empirical forms', () => {
  it('recovers an Arrhenius law and its activation term', () => {
    const B = 2400.5; // K, the seminar's Q/R
    const pts = sample([900, 1000, 1100, 1200, 1300], (T) => 410.69 * Math.exp(-B / T));
    const f = fitForm('arrhenius', pts);
    expect(f.params.B).toBeCloseTo(B, 3);
    expect(f.params.A).toBeCloseTo(410.69, 3);
    expect(f.r2).toBeCloseTo(1, 10);
  });

  it('recovers a power law exponent', () => {
    const pts = sample([1, 2, 4, 8, 16], (x) => 3 * x ** 1.5);
    const f = fitForm('power', pts);
    expect(f.params.n).toBeCloseTo(1.5, 10);
    expect(f.params.A).toBeCloseTo(3, 10);
  });

  it('refuses log forms for non-positive values', () => {
    expect(() => fitForm('power', [{ x: 0, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 3 }])).toThrow(/positive/);
    expect(() => fitForm('exponential', [{ x: 1, y: -1 }, { x: 2, y: 2 }, { x: 3, y: 3 }])).toThrow(/positive/);
  });

  it('reports residuals in the original units', () => {
    const pts = sample([1, 2, 3, 4], (x) => x * x);
    const f = fitForm('linear', pts);
    expect(f.residuals).toHaveLength(4);
    expect(f.residuals.every((r) => Number.isFinite(r))).toBe(true);
  });
});

describe('auto math helper', () => {
  it('ranks the Arrhenius form first for Arrhenius data', () => {
    const pts = sample([900, 1000, 1100, 1200, 1300], (T) => 50 * Math.exp(-1800 / T));
    const r = runHelper(pts);
    expect(r.ranked[0].id).toBe('arrhenius');
    expect(r.checks.some((c) => c.level === 'error')).toBe(false);
  });

  it('flags a poor fit and skips forms that cannot be fitted', () => {
    const pts = [{ x: 1, y: 5 }, { x: 2, y: -3 }, { x: 3, y: 4 }, { x: 4, y: -2 }, { x: 5, y: 6 }];
    const r = runHelper(pts);
    expect(r.skipped.map((s) => s.id)).toEqual(expect.arrayContaining(['power', 'arrhenius']));
    expect(r.checks.some((c) => c.level === 'warning' && /Poor fit/.test(c.message))).toBe(true);
  });

  it('warns about extrapolation outside the measured range', () => {
    const pts = sample([1, 2, 3], (x) => x);
    expect(rangeWarning(pts, 2)).toBeNull();
    expect(rangeWarning(pts, 10)?.level).toBe('warning');
  });

  it('rejects datasets with fewer than three points or non-finite values', () => {
    expect(() => runHelper([{ x: 1, y: 1 }, { x: 2, y: 2 }])).toThrow(/At least 3/);
    expect(() => runHelper([{ x: 1, y: NaN }, { x: 2, y: 2 }, { x: 3, y: 3 }])).toThrow(/finite/);
  });
});
