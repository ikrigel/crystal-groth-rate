import { describe, expect, it } from 'vitest';
import { evaluateFormula } from '../src/lib/expr';
import { parseDataText, MAX_POINTS } from '../src/lib/fit/parse';
import { fitForm, type FormId } from '../src/lib/fit/forms';
import { fitNotes, formulaParams } from '../src/lib/fit/notes';

describe('data parsing', () => {
  it('reads comma, tab, semicolon and space separators', () => {
    const r = parseDataText('1, 2\n3\t4\n5;6\n7 8');
    expect(r.points).toEqual([{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 6 }, { x: 7, y: 8 }]);
    expect(r.errors).toEqual([]);
  });

  it('skips a header line, blank lines and comments', () => {
    const r = parseDataText('T, grain\n# note\n\n900, 42');
    expect(r.points).toEqual([{ x: 900, y: 42 }]);
    expect(r.errors).toEqual([]);
  });

  it('reports bad lines with their line number and keeps the good ones', () => {
    const r = parseDataText('x, y\n1, 2\nabc, 3\n4, 5');
    expect(r.points).toHaveLength(2);
    expect(r.errors[0]).toMatch(/Line 3/);
  });

  it('caps the number of points', () => {
    const text = Array.from({ length: MAX_POINTS + 5 }, (_, i) => `${i}, ${i}`).join('\n');
    const r = parseDataText(text);
    expect(r.points).toHaveLength(MAX_POINTS);
    expect(r.errors.some((e) => /Only the first/.test(e))).toBe(true);
  });
});

describe('saved expressions match the fitted curve', () => {
  const pts = [900, 1000, 1100, 1200, 1300].map((x) => ({ x, y: 50 * Math.exp(-1800 / x) + x / 100 }));
  const ids: FormId[] = ['linear', 'power', 'arrhenius', 'exponential'];
  for (const id of ids) {
    it(`evaluates ${id} to the same values as the fit`, () => {
      const f = fitForm(id, pts);
      for (const p of pts) {
        const scope = { ...f.params, x: p.x };
        expect(evaluateFormula(f.expression, scope)).toBeCloseTo(f.predict(p.x), 6);
      }
    });
  }
});

describe('saved notes and parameters', () => {
  const pts = [{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 6 }];
  const labels = { xLabel: 'T', xUnit: 'K', yLabel: 'size', yUnit: 'nm', source: 'Lab book p. 12' };
  const form = fitForm('linear', pts);

  it('records source, units, R² and the data in the notes', () => {
    const notes = fitNotes(labels, form, pts);
    expect(notes).toContain('Lab book p. 12');
    expect(notes).toContain('x: T [K]');
    expect(notes).toContain('R² = 1.0000');
    expect(notes).toContain('2\t4');
  });

  it('saves x as an input at the middle of the range, then the fitted constants', () => {
    const params = formulaParams(labels, form, pts);
    expect(params[0]).toMatchObject({ name: 'x', value: 2 });
    expect(params.slice(1).map((p) => p.name)).toEqual(['a', 'b']);
  });
});
